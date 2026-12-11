#!/usr/bin/env node
/**
 * revisar-final.mjs — la PUERTA del vídeo YA EXPORTADO, justo antes de subirlo
 * a una plataforma. Mide el archivo, no el plan.
 *
 * Uso (desde la raíz del repo):
 *   node manuales/edicion-video/scripts/revisar-final.mjs proyectos/NNN/finales/NNN.mp4
 *   node manuales/edicion-video/scripts/revisar-final.mjs <final.mp4> --plataforma youtube-short
 *   node manuales/edicion-video/scripts/revisar-final.mjs <final.mp4> --fundidos 0-0.4,58.9-59.4
 *   node manuales/edicion-video/scripts/revisar-final.mjs <final.mp4> --congelados-permitidos 41.2-43
 *   node manuales/edicion-video/scripts/revisar-final.mjs <final.mp4> --json
 *   node manuales/edicion-video/scripts/revisar-final.mjs prueba           # autoprueba (genera sus clips)
 *
 *   --plataforma P   youtube-short · tiktok-rewards · youtube-largo · reel
 *   --lufs N         sonoridad objetivo, con ±1 LU; sin él vale de −16 a −13 (−14/−15 ±1)
 *   --fundidos R     tramos «a-b» en segundos (con punto, separados por comas) donde
 *                    el negro es a propósito: no cuentan como negro ni como congelado
 *   --congelados-permitidos [R]   tramos donde la imagen puede estar quieta; sin
 *                    tramos, todo congelado pasa de error a aviso
 *   --json           el veredicto como JSON y nada más
 *
 * POR QUÉ EXISTE. Las demás puertas miran el PLAN antes del render; lo que se
 * sube es el ARCHIVO, y entre uno y otro se rompen cosas que ningún plan sabe:
 * una mezcla que acaba a −19 LUFS porque una pista salió muda (las plataformas
 * normalizan hacia −14 bajando lo fuerte, pero lo flojo NO lo suben: suena
 * apagado al lado del vídeo anterior), un pico a 0 dBTP que recorta cuando la
 * plataforma lo recodifica, un clip más corto que su corte que deja negro o la
 * última imagen quieta, un concat que deja el fps variable, la prueba a 720p
 * subida en lugar de la final. Y las reglas de cada plataforma, que cuestan
 * dinero si se incumplen: un Short de más de 3 min se publica como vídeo largo,
 * TikTok Creator Rewards solo paga vídeos de más de 1 min y YouTube no deja
 * poner anuncios a mitad (mid-rolls) por debajo de 8 min.
 *
 * QUÉ MIDE, en una pasada de ffprobe y otra de ffmpeg (solo librería estándar
 * de Node; los binarios los resuelve `binario()` de herramientas/comun.mjs):
 *
 *   duración      contra la plataforma (`--plataforma`)
 *   formato       orientación (vertical, cuadrado, horizontal) y proporción
 *   resolución    el lado corto: < 720 es error (¿la prueba?), < 1080 aviso
 *   fps           CONSTANTES, leídos de las marcas de tiempo de cada paquete y
 *                 no de la cabecera (que dice 30 aunque falten fotogramas)
 *   rotación      y píxel no cuadrado (SAR): cada reproductor los trata a su modo
 *   códecs        H.264/HEVC/VP9/AV1 en 4:2:0 de 8 bits, audio AAC/Opus/MP3
 *   audio         que exista, que dure lo que la imagen y que no tenga huecos
 *                 de silencio digital ≥ 2 s (`silencedetect`)
 *   sonoridad     integrada con `ebur128`: −14/−15 LUFS ±1, pico verdadero ≤ −1 dBTP
 *   negros        `blackdetect` de negro PURO: aviso si pasa del 3 % fuera de
 *                 los fundidos declarados (los tramos sueltos se listan igual)
 *   congelados    `freezedetect`: cualquier imagen quieta ≥ 0,5 s es error, salvo
 *                 dentro de un fundido o de `--congelados-permitidos`
 *
 * QUÉ NO MIRA: el contenido (textos, caras, palabras), la sincronía entre voz y
 * boca, los derechos de la música ni si el plano se lee en un móvil. Eso se
 * juzga viendo la pieza.
 *
 * SALE CON 1 SI HAY ERRORES. Los avisos se enseñan y no paran: un fundido a
 * negro sin declarar o un vídeo de 6 min son decisiones, no fallos.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RAIZ, binario, borrar, carpetaTemporal, ejecutar, esMain, flags, log, posix, relativa } from "../../../herramientas/comun.mjs";

const USO = `Uso: node manuales/edicion-video/scripts/revisar-final.mjs <final.mp4> [opciones]
       node manuales/edicion-video/scripts/revisar-final.mjs prueba

  --plataforma P                youtube-short · tiktok-rewards · youtube-largo · reel
  --lufs N                      objetivo de sonoridad (±1 LU); por defecto de −16 a −13
  --fundidos a-b[,c-d]          segundos donde el negro es a propósito
  --congelados-permitidos [a-b] segundos donde la imagen puede estar quieta (sin tramos: todo pasa a aviso)
  --json                        el veredicto como JSON`;

/** Las plataformas y lo que de verdad exige cada una (lo demás es aviso). */
export const PLATAFORMAS = {
  "youtube-short": "YouTube Short",
  "tiktok-rewards": "TikTok (Creator Rewards)",
  "youtube-largo": "YouTube (vídeo largo)",
  reel: "Reel (Instagram/Facebook)",
};

/**
 * Umbrales, cada uno con su motivo. Están aquí y no repartidos por el código
 * para que se puedan discutir de un vistazo.
 */
export const UMBRALES = {
  // YouTube, TikTok e Instagram reproducen hacia −14 LUFS. Por encima los bajan
  // (y se pierde pegada por nada); por debajo de −16 suenan flojos al lado.
  lufsMin: -16,
  lufsMax: -13,
  // Al recodificar a AAC/Opus la plataforma reconstruye picos entre muestras:
  // con menos de 1 dB de margen el pico verdadero recorta.
  picoMax: -1,
  // ebur128 da −70 LUFS cuando todo cae bajo su puerta absoluta: no hay sonido.
  silencioLufs: -70,
  // Negro PURO: el 98 % de los píxeles por debajo del 5 % de luma. Una noche
  // oscura no llega; un hueco entre dos cortes sí.
  negroPixel: 0.05,
  negroImagen: 0.98,
  negroMin: 0.1,
  negroMaxProporcion: 0.03,
  // Medio segundo quieto ya se lee como «se ha colgado».
  congeladoMin: 0.5,
  congeladoRuido: "-60dB",
  // Silencio DIGITAL (−60 dBFS): el aire de una sala queda por encima. Dos
  // segundos sin nada suelen ser una pista que se acabó antes que la imagen.
  silencioUmbral: "-60dB",
  silencioMin: 2,
  // Entre la pista de audio y la de imagen: el priming del AAC son ~21 ms.
  desfaseAudio: 0.2,
  // Las plataformas no miden la duración igual que ffprobe: medio segundo de margen.
  margenLimite: 0.5,
  ladoMinimo: 720,
  ladoRecomendado: 1080,
  fpsMax: 60,
};

const FILTROS = ["ebur128", "blackdetect", "freezedetect", "silencedetect"];
const CODECS_VIDEO = new Set(["h264", "hevc", "vp9", "av1"]);
const PIXFMT_OK = new Set(["yuv420p", "yuvj420p"]);
const CODECS_AUDIO = new Set(["aac", "opus", "mp3"]);

// ───────────────────────────── utilidades ─────────────────────────────

/** Una ruta para ENSEÑAR: relativa a la raíz si cae dentro, absoluta con «/» si no. */
function muestra(p) {
  const r = relativa(p);
  return r.startsWith("..") ? posix(path.resolve(p)) : r;
}

const num = (x) => {
  const n = Number(x);
  return x !== undefined && x !== null && x !== "" && Number.isFinite(n) ? n : null;
};

/** «30000/1001» → 29.97; «0/0» → null. */
function fraccion(s) {
  const [a, b] = String(s || "").split("/").map(Number);
  return Number.isFinite(a) && Number.isFinite(b) && b !== 0 && a !== 0 ? a / b : null;
}

const mcd = (a, b) => (b ? mcd(b, a % b) : a);
const seg = (x) => `${x.toFixed(2)} s`;
const tramo = ([a, b]) => `${a.toFixed(2)}–${b.toFixed(2)} s`;
const listaTramos = (ts, max = 4) => ts.slice(0, max).map(tramo).join(" · ") + (ts.length > max ? ` · … y ${ts.length - max} más` : "");

/** «2-3.5,10-12» → [[2, 3.5], [10, 12]]; null si no tiene esa forma. */
export function leerTramos(texto) {
  if (typeof texto !== "string" || !texto.trim()) return null;
  const tramos = [];
  for (const parte of texto.split(",")) {
    const m = parte.trim().match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (!(b > a)) return null;
    tramos.push([a, b]);
  }
  return tramos;
}

/** Une tramos que se pisan (con `holgura` s de más a cada lado). */
function unir(tramos, holgura = 0) {
  const t = tramos.map(([a, b]) => [a - holgura, b + holgura]).sort((x, y) => x[0] - y[0]);
  const r = [];
  for (const x of t) {
    if (r.length && x[0] <= r[r.length - 1][1]) r[r.length - 1][1] = Math.max(r[r.length - 1][1], x[1]);
    else r.push([...x]);
  }
  return r;
}

/** Cuánto de `[a, b]` queda FUERA de los tramos dados. */
function fueraDe([a, b], tramos, holgura = 0) {
  let cubierto = 0;
  for (const [x, y] of unir(tramos, holgura)) cubierto += Math.max(0, Math.min(b, y) - Math.max(a, x));
  return Math.max(0, b - a - cubierto);
}

function ultimaLinea(texto) {
  return String(texto || "").trim().split(/\r?\n/).filter(Boolean).pop() || "";
}

function requiereBinarios() {
  const ffmpeg = binario("ffmpeg");
  const ffprobe = binario("ffprobe");
  if (!ffmpeg || !ffprobe) throw new Error(`no encuentro ${!ffmpeg ? "ffmpeg" : "ffprobe"}: instálalo con «node herramientas/setup.mjs»`);
  const r = ejecutar(ffmpeg, ["-hide_banner", "-filters"]);
  // La misma lectura de «-filters» que hacen setup.mjs y el doctor.
  const presentes = new Set([...r.stdout.matchAll(/^\s*[A-Z.]{2,3}\s+(\S+)\s/gm)].map((m) => m[1]));
  const faltan = FILTROS.filter((x) => !presentes.has(x));
  if (faltan.length) throw new Error(`el ffmpeg de ${posix(ffmpeg)} no trae ${faltan.join(", ")}: «node herramientas/setup.mjs» instala uno completo`);
  return { ffmpeg, ffprobe };
}

// ───────────────────────────── medir ─────────────────────────────

function rotacionDe(s) {
  const sd = (s.side_data_list || []).find((d) => d.rotation !== undefined);
  const grados = sd ? Number(sd.rotation) : s.tags?.rotate !== undefined ? Number(s.tags.rotate) : 0;
  return Number.isFinite(grados) ? ((Math.round(grados) % 360) + 360) % 360 : 0;
}

/**
 * ¿Fps constantes? Se mira el intervalo entre fotogramas consecutivos en las
 * marcas de tiempo de los paquetes (ordenadas: con fotogramas B llegan
 * desordenadas). Un salto de más de un cuarto de fotograma respecto a la mediana
 * es un fotograma que falta o sobra. El redondeo de una base de tiempo de 1 ms a
 * 29,97 fps (33/34 ms) se queda muy por debajo.
 */
function medirCadencia(ffprobe, archivo, v) {
  const r = ejecutar(ffprobe, ["-v", "error", "-select_streams", String(v.index), "-show_entries", "packet=pts", "-of", "csv=p=0", archivo]);
  const base = fraccion(v.time_base);
  const pts = r.stdout
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/,$/, ""))
    .filter((l) => l !== "" && l !== "N/A")
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (r.status !== 0 || !base || pts.length < 3) return null;
  const deltas = [];
  for (let i = 1; i < pts.length; i++) deltas.push(pts[i] - pts[i - 1]);
  const orden = [...deltas].sort((a, b) => a - b);
  const mediana = orden[Math.floor(orden.length / 2)];
  if (!(mediana > 0)) return null;
  const saltos = [];
  for (let i = 0; i < deltas.length; i++) {
    if (Math.abs(deltas[i] - mediana) > 0.25 * mediana) saltos.push({ t: pts[i] * base, fotogramas: deltas[i] / mediana });
  }
  return { fotogramas: pts.length, fps: 1 / (mediana * base), saltos };
}

/** Recorre el log de ffmpeg y empareja «…_start» con «…_end» (o el final del archivo). */
function tramosDelLog(texto, inicio, fin, hasta) {
  const tramos = [];
  let abierto = null;
  const re = new RegExp(`${inicio}:\\s*(-?[\\d.]+)|${fin}:\\s*(-?[\\d.]+)`, "g");
  for (const m of texto.matchAll(re)) {
    if (m[1] !== undefined) abierto = Math.max(0, Number(m[1]));
    else if (abierto !== null) {
      tramos.push([abierto, Number(m[2])]);
      abierto = null;
    }
  }
  if (abierto !== null && hasta > abierto) tramos.push([abierto, hasta]);
  return tramos;
}

const dB = (s) => (s === undefined ? null : /inf/.test(s) ? -Infinity : Number(s));

/**
 * Mide el archivo. Devuelve datos y nada más: el juicio es de `juzgar()`, que
 * así se prueba sin volver a medir.
 */
export function medir(archivo) {
  const { ffmpeg, ffprobe } = requiereBinarios();
  const pr = ejecutar(ffprobe, ["-v", "error", "-show_format", "-show_streams", "-of", "json", archivo]);
  if (pr.status !== 0) throw new Error(`ffprobe no puede leer ${muestra(archivo)}: ${ultimaLinea(pr.stderr)}`);
  const info = JSON.parse(pr.stdout);
  const streams = info.streams || [];
  const v = streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic);
  if (!v) throw new Error(`${muestra(archivo)} no tiene pista de vídeo`);
  const a = streams.find((s) => s.codec_type === "audio");

  const duracion = num(info.format?.duration) ?? num(v.duration) ?? 0;
  const rotacion = rotacionDe(v);
  const [sarN, sarD] = String(v.sample_aspect_ratio || "1:1").split(":").map(Number);
  const sar = sarN > 0 && sarD > 0 ? sarN / sarD : 1;
  // Lo que se VE: el píxel no cuadrado estira el ancho y 90/270° intercambian lados.
  let anchoVisto = Math.round(v.width * sar);
  let altoVisto = v.height;
  if (rotacion === 90 || rotacion === 270) [anchoVisto, altoVisto] = [altoVisto, anchoVisto];

  const video = {
    codec: v.codec_name,
    pixfmt: v.pix_fmt,
    ancho: v.width,
    alto: v.height,
    sar: v.sample_aspect_ratio || "1:1",
    rotacion,
    anchoVisto,
    altoVisto,
    fpsCabecera: fraccion(v.avg_frame_rate) ?? fraccion(v.r_frame_rate),
    duracion: num(v.duration) ?? duracion,
    cadencia: medirCadencia(ffprobe, archivo, v),
  };
  const audio = a
    ? { codec: a.codec_name, canales: a.channels, muestreo: num(a.sample_rate), duracion: num(a.duration) ?? duracion }
    : null;

  // Una sola pasada de ffmpeg para todo lo que hay que decodificar.
  const vf = `blackdetect=d=${UMBRALES.negroMin}:pic_th=${UMBRALES.negroImagen}:pix_th=${UMBRALES.negroPixel},freezedetect=n=${UMBRALES.congeladoRuido}:d=${UMBRALES.congeladoMin}`;
  const args = ["-hide_banner", "-nostats", "-nostdin", "-i", archivo, "-map", `0:${v.index}`, "-vf", vf];
  // framelog=verbose: sin él, ebur128 escribe una línea cada 100 ms.
  if (a) args.push("-map", `0:${a.index}`, "-af", `ebur128=peak=true:framelog=verbose,silencedetect=n=${UMBRALES.silencioUmbral}:d=${UMBRALES.silencioMin}`);
  args.push("-f", "null", "-");
  const r = ejecutar(ffmpeg, args);
  if (r.status !== 0) throw new Error(`ffmpeg no pudo decodificar ${muestra(archivo)}: ${ultimaLinea(r.stderr)}`);
  const log_ = r.stderr;

  let sonoridad = null;
  if (a) {
    const i = log_.lastIndexOf("Summary:");
    const resumen = i >= 0 ? log_.slice(i) : "";
    sonoridad = {
      integrada: dB(resumen.match(/\bI:\s+(-?inf|-?[\d.]+)\s+LUFS/)?.[1]),
      rango: dB(resumen.match(/\bLRA:\s+(-?inf|-?[\d.]+)\s+LU\b/)?.[1]),
      picoVerdadero: dB(resumen.match(/\bPeak:\s+(-?inf|-?[\d.]+)\s+dBFS/)?.[1]),
    };
    if (sonoridad.integrada === null) throw new Error("ebur128 no devolvió su resumen: ¿ffmpeg demasiado antiguo? («node herramientas/setup.mjs»)");
  }

  return {
    archivo: muestra(archivo),
    bytes: fs.statSync(archivo).size,
    duracion,
    video,
    audio,
    sonoridad,
    negros: [...log_.matchAll(/black_start:\s*(-?[\d.]+)\s+black_end:\s*(-?[\d.]+)/g)].map((m) => [Math.max(0, Number(m[1])), Number(m[2])]),
    congelados: tramosDelLog(log_, "freeze_start", "freeze_end", video.duracion),
    silencios: a ? tramosDelLog(log_, "silence_start", "silence_end", audio.duracion) : [],
  };
}

// ───────────────────────────── juzgar ─────────────────────────────

/**
 * Convierte las medidas en comprobaciones { id, estado, titulo, valor, nota }.
 * estado: ok · aviso · error · info. Función pura: la autoprueba la usa con
 * medidas reales y con medidas retocadas a mano.
 *
 * opciones: { plataforma, lufs, fundidos: [[a,b]], congeladosPermitidos: true | [[a,b]] }
 */
export function juzgar(m, opciones = {}) {
  const { plataforma = null, lufs = null, fundidos = [], congeladosPermitidos = null } = opciones;
  const c = [];
  const pon = (id, estado, titulo, valor, nota = "") => c.push({ id, estado, titulo, valor, nota });
  const d = m.duracion;
  const { anchoVisto: an, altoVisto: al } = m.video;
  const orientacion = al > an ? "vertical" : al === an ? "cuadrado" : "horizontal";
  const k = mcd(an, al) || 1;
  const proporcion = `${an / k}:${al / k}`;
  const fps = m.video.cadencia?.fps ?? m.video.fpsCabecera ?? 30;
  const holgura = 1 / fps; // un fotograma de tolerancia en los tramos declarados
  const M = UMBRALES.margenLimite;

  // Duración contra la plataforma.
  if (plataforma === "youtube-short") {
    if (d > 180) pon("duracion", "error", "duración", seg(d), "más de 180 s: YouTube no lo publica como Short");
    else if (d > 180 - M) pon("duracion", "aviso", "duración", seg(d), "pegado al límite de 180 s: recorta medio segundo");
    else pon("duracion", "ok", "duración", seg(d), "≤ 180 s para un Short");
  } else if (plataforma === "tiktok-rewards") {
    if (d <= 60) pon("duracion", "error", "duración", seg(d), "Creator Rewards solo paga vídeos de más de 60 s");
    else if (d < 60 + M) pon("duracion", "aviso", "duración", seg(d), "pegado al mínimo de 60 s: alarga medio segundo");
    else pon("duracion", "ok", "duración", seg(d), "> 60 s para Creator Rewards");
  } else if (plataforma === "youtube-largo") {
    if (d < 480) pon("duracion", "aviso", "duración", seg(d), "menos de 8 min: YouTube no deja poner anuncios a mitad (mid-rolls)");
    else pon("duracion", "ok", "duración", seg(d), "≥ 8 min: admite mid-rolls");
  } else if (plataforma === "reel") {
    if (d > 180) pon("duracion", "aviso", "duración", seg(d), "más de 3 min: Instagram no lo trata como reel");
    else pon("duracion", "ok", "duración", seg(d), "≤ 3 min");
  } else pon("duracion", "info", "duración", seg(d), "sin --plataforma no se compara con ningún límite");

  // Orientación.
  const formato = `${an}×${al} (${proporcion})`;
  if (plataforma === "youtube-short" && orientacion === "horizontal") pon("formato", "error", "formato", formato, "un Short tiene que ser vertical o cuadrado");
  else if ((plataforma === "tiktok-rewards" || plataforma === "reel") && orientacion !== "vertical") pon("formato", "aviso", "formato", formato, `${orientacion}: se verá con bandas en una pantalla vertical`);
  else if (plataforma === "youtube-largo" && orientacion !== "horizontal" && d <= 180) pon("formato", "aviso", "formato", formato, `${orientacion} y ≤ 3 min: YouTube lo clasificará como Short`);
  else pon("formato", "ok", "formato", formato, orientacion);

  // Resolución: el lado corto.
  const corto = Math.min(an, al);
  if (corto < UMBRALES.ladoMinimo) pon("resolucion", "error", "resolución", `lado corto ${corto}`, "por debajo de 720: ¿es la prueba y no la final?");
  else if (corto < UMBRALES.ladoRecomendado) pon("resolucion", "aviso", "resolución", `lado corto ${corto}`, "por debajo de 1080: la plataforma lo enseña blando");
  else pon("resolucion", "ok", "resolución", `lado corto ${corto}`);

  // Fps constantes.
  const cad = m.video.cadencia;
  if (!cad) pon("fps", "aviso", "fps", m.video.fpsCabecera ? `${m.video.fpsCabecera.toFixed(3)} (cabecera)` : "?", "no pude leer las marcas de tiempo de los fotogramas");
  else if (cad.saltos.length) {
    const s0 = cad.saltos[0];
    pon("fps", "error", "fps", `${cad.fps.toFixed(3)} VARIABLES`, `${cad.saltos.length} salto(s), el primero en ${seg(s0.t)} (${s0.fotogramas.toFixed(1)} fotogramas): normaliza con ffmpeg -fps_mode cfr`);
  } else if (cad.fps > UMBRALES.fpsMax + 0.5) pon("fps", "aviso", "fps", `${cad.fps.toFixed(3)} constantes`, "más de 60: las plataformas lo bajan");
  else pon("fps", "ok", "fps", `${Number(cad.fps.toFixed(3))} constantes`, `${cad.fotogramas} fotogramas`);

  // Rotación y píxel no cuadrado.
  const rarezas = [];
  if (m.video.rotacion) rarezas.push(`rotación de ${m.video.rotacion}° en el contenedor`);
  if (!["1:1", "0:1", "N/A"].includes(m.video.sar)) rarezas.push(`píxel no cuadrado (SAR ${m.video.sar}): se ve ${an}×${al}`);
  if (rarezas.length) pon("rotacion", "aviso", "rotación", rarezas.join(" · "), "cada reproductor lo interpreta a su modo: exporta con la geometría aplicada");
  else pon("rotacion", "ok", "rotación", "ninguna, píxel cuadrado");

  // Códecs.
  const rarosC = [];
  if (!CODECS_VIDEO.has(m.video.codec)) rarosC.push(`vídeo ${m.video.codec}`);
  if (!PIXFMT_OK.has(m.video.pixfmt)) rarosC.push(`píxel ${m.video.pixfmt} (la plataforma espera 4:2:0 de 8 bits)`);
  if (m.audio && !CODECS_AUDIO.has(m.audio.codec)) rarosC.push(`audio ${m.audio.codec}`);
  const codecs = `${m.video.codec} ${m.video.pixfmt}${m.audio ? ` · ${m.audio.codec} ${m.audio.muestreo ? `${m.audio.muestreo / 1000} kHz` : ""} ${m.audio.canales === 2 ? "estéreo" : m.audio.canales === 1 ? "mono" : `${m.audio.canales} canales`}` : ""}`;
  if (rarosC.length) pon("codecs", "aviso", "códecs", codecs, `${rarosC.join(" · ")}: puede rechazarlo o recodificarlo peor`);
  else pon("codecs", "ok", "códecs", codecs);

  // Audio: que exista y que dure lo que la imagen.
  if (!m.audio) pon("audio", "error", "audio", "sin pista de audio", "las plataformas lo tratan como vídeo mudo y no se le puede poner sonido después");
  else {
    const dif = m.audio.duracion - m.video.duracion;
    if (Math.abs(dif) > UMBRALES.desfaseAudio) pon("audio", "aviso", "audio", `${seg(m.audio.duracion)} frente a ${seg(m.video.duracion)} de imagen`, dif < 0 ? "el audio se acaba antes que la imagen" : "el audio sigue sonando sin imagen");
    else pon("audio", "ok", "audio", `presente, ${seg(m.audio.duracion)}`);
  }

  // Sonoridad y pico verdadero.
  if (m.sonoridad) {
    const { integrada: I, picoVerdadero: P, rango } = m.sonoridad;
    const [lo, hi] = lufs !== null ? [lufs - 1, lufs + 1] : [UMBRALES.lufsMin, UMBRALES.lufsMax];
    const centro = (lo + hi) / 2;
    const objetivo = lufs !== null ? `objetivo ${lufs} ±1 LUFS` : "objetivo −14/−15 ±1 LUFS";
    const lra = Number.isFinite(rango) ? ` · LRA ${rango.toFixed(1)} LU` : "";
    if (!(I > UMBRALES.silencioLufs)) pon("sonoridad", "error", "sonoridad", "silencio", "la pista de audio no suena");
    else if (I < lo) pon("sonoridad", "error", "sonoridad", `${I.toFixed(1)} LUFS${lra}`, `${objetivo}: sube ≈ ${(centro - I).toFixed(1)} dB, hasta ${centro} (la plataforma no lo subirá)`);
    else if (I > hi) pon("sonoridad", "error", "sonoridad", `${I.toFixed(1)} LUFS${lra}`, `${objetivo}: baja ≈ ${(I - centro).toFixed(1)} dB, hasta ${centro} (la plataforma lo bajará igual)`);
    else pon("sonoridad", "ok", "sonoridad", `${I.toFixed(1)} LUFS${lra}`, objetivo);
    if (!(I > UMBRALES.silencioLufs)) {
      /* sin sonido no hay pico que juzgar */
    } else if (P > UMBRALES.picoMax) pon("pico", "error", "pico verdadero", `${P.toFixed(1)} dBTP`, `por encima de ${UMBRALES.picoMax} dBTP: limita con techo −1,5 dBFS (alimiter con latency=1, que si no retrasa el audio) o baja la mezcla`);
    else pon("pico", "ok", "pico verdadero", `${Number.isFinite(P) ? P.toFixed(1) : "−∞"} dBTP`, `≤ ${UMBRALES.picoMax} dBTP`);
  }

  // Silencios de audio fuera de los fundidos.
  if (m.audio) {
    const silencios = m.silencios.filter((t) => fueraDe(t, fundidos, holgura) >= UMBRALES.silencioMin);
    if (silencios.length) pon("silencios", "aviso", "silencios", `${silencios.length} de ≥ ${UMBRALES.silencioMin} s`, listaTramos(silencios));
    else pon("silencios", "ok", "silencios", "ninguno de ≥ 2 s");
  }

  // Negro puro fuera de los fundidos declarados.
  const negrosFuera = m.negros.filter((t) => fueraDe(t, fundidos, holgura) > 0);
  const totalNegro = m.negros.reduce((s, t) => s + fueraDe(t, fundidos, holgura), 0);
  const pct = d > 0 ? totalNegro / d : 0;
  const declarado = m.negros.length - negrosFuera.length;
  const notaDecl = declarado ? ` (${declarado} dentro de los fundidos)` : "";
  if (pct > UMBRALES.negroMaxProporcion) pon("negros", "aviso", "negros", `${(pct * 100).toFixed(1)} % (${seg(totalNegro)})`, `más del 3 % fuera de los fundidos: ${listaTramos(negrosFuera)}; si son a propósito, --fundidos`);
  else if (negrosFuera.length) pon("negros", "ok", "negros", `${(pct * 100).toFixed(1)} %`, `bajo el 3 %, pero mira: ${listaTramos(negrosFuera)}`);
  else pon("negros", "ok", "negros", `ninguno${notaDecl}`);

  // Imagen congelada.
  const permitidos = Array.isArray(congeladosPermitidos) ? congeladosPermitidos : [];
  const exentos = [...fundidos, ...permitidos];
  const quietos = m.congelados.filter((t) => fueraDe(t, exentos, holgura) >= UMBRALES.congeladoMin);
  const tolerados = m.congelados.length - quietos.length;
  const notaTol = tolerados ? ` (${tolerados} dentro de fundidos o permitidos)` : "";
  if (quietos.length) {
    const total = quietos.reduce((s, [a, b]) => s + (b - a), 0);
    const estado = congeladosPermitidos === true ? "aviso" : "error";
    const consejo = congeladosPermitidos === true ? "permitidos con --congelados-permitidos" : "si son a propósito, --congelados-permitidos a-b";
    pon("congelados", estado, "congelados", `${quietos.length} (${seg(total)})`, `${listaTramos(quietos)}; ${consejo}`);
  } else pon("congelados", "ok", "congelados", `ninguno de ≥ ${UMBRALES.congeladoMin} s${notaTol}`);

  const errores = c.filter((x) => x.estado === "error").length;
  const avisos = c.filter((x) => x.estado === "aviso").length;
  return { comprobaciones: c, errores, avisos, ok: errores === 0 };
}

// ───────────────────────────── salida ─────────────────────────────

const ICONO = { ok: "✅", aviso: "⚠️ ", error: "❌", info: "· " };

function imprimir(m, veredicto, opciones) {
  const plat = opciones.plataforma ? PLATAFORMAS[opciones.plataforma] : "ninguna";
  const fps = m.video.cadencia?.fps ?? m.video.fpsCabecera;
  console.log(`\nrevisar-final — ${m.archivo}`);
  console.log(`  ${m.video.anchoVisto}×${m.video.altoVisto} · ${fps ? Number(fps.toFixed(3)) : "?"} fps · ${seg(m.duracion)} · ${(m.bytes / 1e6).toFixed(1)} MB · plataforma: ${plat}`);
  if (opciones.fundidos.length) console.log(`  fundidos declarados: ${listaTramos(opciones.fundidos, 8)}`);
  if (Array.isArray(opciones.congeladosPermitidos)) console.log(`  congelados permitidos: ${listaTramos(opciones.congeladosPermitidos, 8)}`);
  console.log("");
  const anchoT = Math.max(...veredicto.comprobaciones.map((x) => x.titulo.length));
  const anchoV = Math.min(34, Math.max(...veredicto.comprobaciones.map((x) => x.valor.length)));
  for (const x of veredicto.comprobaciones) {
    console.log(`  ${ICONO[x.estado]} ${x.titulo.padEnd(anchoT)}  ${x.valor.padEnd(anchoV)}  ${x.nota}`.trimEnd());
  }
  const { errores: e, avisos: a } = veredicto;
  const resumen = `${e} error${e === 1 ? "" : "es"} · ${a} aviso${a === 1 ? "" : "s"}`;
  console.log("");
  if (e) log.error(`NO se sube: ${resumen}`);
  else log.ok(`Lista para subir (${resumen})`);
}

/** Infinity no existe en JSON: se escribe null. */
const aJSON = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" && !Number.isFinite(x) ? null : x), 2);

// ───────────────────────────── autoprueba ─────────────────────────────

/**
 * Genera con `ffmpeg -f lavfi` un clip bueno y uno malo y comprueba que el
 * juicio sale como debe. El malo lleva, a propósito y en sitios conocidos:
 * fotogramas que faltan (fps variable), una imagen quieta de 2 a 3,5 s, negro
 * de 3,5 a 5 s, audio a −30 LUFS y silencio desde 3,5 s.
 */
function autoprueba() {
  const { ffmpeg } = requiereBinarios();
  const tmp = carpetaTemporal("revisar-final-");
  const fallos = [];
  const comprueba = (cond, texto) => {
    if (cond) log.ok(texto);
    else {
      log.error(texto);
      fallos.push(texto);
    }
  };
  // 1080×1920 para que la resolución no avise; ultrafast para que tarde segundos.
  const S = "s=1080x1920:r=30";
  const generar = (destino, grafo, extra = []) => {
    const r = ejecutar(ffmpeg, ["-hide_banner", "-nostdin", "-y", "-filter_complex", grafo, "-map", "[v]", "-map", "[a]", ...extra, "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-shortest", destino]);
    if (r.status !== 0) throw new Error(`no pude generar ${path.basename(destino)} (¿ffmpeg sin libx264?): ${ultimaLinea(r.stderr)}`);
  };
  try {
    log.titulo("revisar-final · autoprueba");
    const bueno = path.join(tmp, "bueno.mp4");
    const malo = path.join(tmp, "malo.mp4");
    const mudo = path.join(tmp, "mudo.mp4");
    // Seno de 1 kHz a 0,2 en los dos canales: −14 LUFS y −14 dBTP.
    generar(bueno, `testsrc2=${S}:d=4[v];aevalsrc=0.2*sin(2*PI*1000*t):c=stereo:s=48000:d=4[a]`);
    // passthrough: que el hueco de los fotogramas 10-14 llegue tal cual al mp4.
    generar(
      malo,
      `testsrc2=${S}:d=2,select=not(between(n\\,10\\,14)),tpad=stop_mode=clone:stop_duration=1.5[q];` +
        `color=c=black:${S}:d=1.5[n];testsrc2=${S}:d=1[f];[q][n][f]concat=n=3:v=1:a=0[v];` +
        `aevalsrc=0.0317*sin(2*PI*1000*t):c=stereo:s=48000:d=3.5,apad=whole_dur=6[a]`,
      ["-fps_mode", "passthrough"]
    );
    const rm = ejecutar(ffmpeg, ["-hide_banner", "-nostdin", "-y", "-i", bueno, "-an", "-c", "copy", mudo]);
    if (rm.status !== 0) throw new Error(`no pude generar mudo.mp4: ${ultimaLinea(rm.stderr)}`);

    const mb = medir(bueno);
    const mm = medir(malo);
    const mu = medir(mudo);
    const ids = (v, estado) => v.comprobaciones.filter((x) => x.estado === estado).map((x) => x.id);
    const base = { fundidos: [], congeladosPermitidos: null };

    // El bueno.
    const vb = juzgar(mb, { ...base, plataforma: "youtube-short" });
    comprueba(vb.errores === 0 && vb.avisos === 0, `bueno: sin errores ni avisos como Short (${ids(vb, "error").concat(ids(vb, "aviso")).join(", ") || "limpio"})`);
    comprueba(Math.abs(mb.sonoridad.integrada + 14) <= 0.5, `bueno: mide ${mb.sonoridad.integrada} LUFS (esperado −14)`);
    comprueba(ids(juzgar(mb, { ...base, plataforma: "tiktok-rewards" }), "error").includes("duracion"), "bueno: 4 s no valen para TikTok Creator Rewards");
    const vl = juzgar(mb, { ...base, plataforma: "youtube-largo" });
    comprueba(ids(vl, "aviso").includes("duracion") && ids(vl, "aviso").includes("formato"), "bueno: como vídeo largo avisa de los mid-rolls y de que sería un Short");
    const tumbado = { ...mb, video: { ...mb.video, anchoVisto: 1920, altoVisto: 1080 } };
    comprueba(ids(juzgar(tumbado, { ...base, plataforma: "youtube-short" }), "error").includes("formato"), "un 16:9 no pasa como Short");

    // El malo.
    const vm = juzgar(mm, { ...base, plataforma: "youtube-short" });
    const em = ids(vm, "error");
    const am = ids(vm, "aviso");
    comprueba(em.includes("congelados"), `malo: detecta la imagen quieta (${listaTramos(mm.congelados)})`);
    comprueba(mm.congelados.some(([a]) => a > 1.85 && a < 2.05), "malo: el congelado empieza hacia los 2 s");
    comprueba(em.includes("fps"), `malo: detecta el fps variable (${mm.video.cadencia?.saltos.length ?? 0} salto/s)`);
    comprueba(em.includes("sonoridad"), `malo: detecta el audio flojo (${mm.sonoridad.integrada} LUFS)`);
    comprueba(am.includes("negros"), `malo: avisa del negro (${listaTramos(mm.negros)})`);
    comprueba(mm.negros.some(([a, b]) => Math.abs(a - 3.5) < 0.1 && Math.abs(b - 5) < 0.1), "malo: el negro va de 3,5 a 5 s");
    comprueba(am.includes("silencios"), `malo: avisa del silencio (${listaTramos(mm.silencios)})`);

    // Las exenciones.
    const conFundido = juzgar(mm, { ...base, fundidos: [[3.5, 5]] });
    comprueba(!ids(conFundido, "aviso").includes("negros"), "malo con --fundidos 3.5-5: el negro declarado ya no avisa");
    comprueba(ids(conFundido, "error").includes("congelados"), "malo con --fundidos 3.5-5: el congelado de 2 s sigue siendo error");
    const conPermiso = juzgar(mm, { ...base, fundidos: [[3.5, 5]], congeladosPermitidos: [[1.9, 3.5]] });
    comprueba(!ids(conPermiso, "error").includes("congelados"), "malo con --congelados-permitidos 1.9-3.5: ya no es error");
    const todoPermitido = juzgar(mm, { ...base, congeladosPermitidos: true });
    comprueba(ids(todoPermitido, "aviso").includes("congelados") && !ids(todoPermitido, "error").includes("congelados"), "malo con --congelados-permitidos sin tramos: pasa a aviso");

    // Sin audio.
    comprueba(ids(juzgar(mu, base), "error").includes("audio"), "mudo: sin pista de audio es error");

    // La línea de órdenes de verdad: códigos de salida y JSON.
    const yo = fileURLToPath(import.meta.url);
    const cliBueno = ejecutar(process.execPath, [yo, bueno, "--plataforma", "youtube-short"]);
    comprueba(cliBueno.status === 0, `CLI: el bueno sale con 0 (salió con ${cliBueno.status})`);
    const cliMalo = ejecutar(process.execPath, [yo, "--json", malo]);
    let json = null;
    try {
      json = JSON.parse(cliMalo.stdout);
    } catch {
      /* lo dice la comprobación */
    }
    comprueba(cliMalo.status === 1 && json?.errores > 0, `CLI: el malo sale con 1 y --json da un JSON con sus errores (salió con ${cliMalo.status})`);
  } catch (e) {
    fallos.push(e.message);
    log.error(e.message);
  } finally {
    borrar(tmp);
  }
  console.log("");
  if (fallos.length) {
    log.error(`autoprueba: ${fallos.length} fallo(s)`);
    process.exit(1);
  }
  log.ok("autoprueba en verde");
}

// ───────────────────────────── principal ─────────────────────────────

function principal() {
  const f = flags();
  if (f.help || f.ayuda) {
    console.log(USO);
    return;
  }
  // flags() se come el siguiente argumento como valor: «--json final.mp4» le
  // daría el archivo a --json. Las opciones sin valor lo devuelven a su sitio.
  for (const k of ["json"]) {
    if (typeof f[k] === "string") {
      f._.push(f[k]);
      f[k] = true;
    }
  }
  if (typeof f["congelados-permitidos"] === "string" && !leerTramos(f["congelados-permitidos"])) {
    const v = f["congelados-permitidos"];
    if (fs.existsSync(v) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(v)) {
      f._.push(v);
      f["congelados-permitidos"] = true;
    }
  }
  const OPCIONES = ["_", "plataforma", "lufs", "fundidos", "congelados-permitidos", "json"];
  const raras = Object.keys(f).filter((k) => !OPCIONES.includes(k));
  if (raras.length) salir(`opción desconocida: ${raras.map((k) => `--${k}`).join(", ")}\n\n${USO}`);

  if (f._[0] === "prueba" && !fs.existsSync("prueba")) return autoprueba();
  if (f._.length !== 1) salir(USO);

  const plataforma = f.plataforma === undefined ? null : String(f.plataforma);
  if (plataforma !== null && !PLATAFORMAS[plataforma]) salir(`--plataforma no conoce «${f.plataforma}»: valen ${Object.keys(PLATAFORMAS).join(", ")}`);
  const lufs = f.lufs === undefined ? null : num(f.lufs);
  if (f.lufs !== undefined && (lufs === null || lufs >= 0)) salir(`--lufs necesita un número negativo (p. ej. -14), no «${f.lufs}»`);
  const fundidos = f.fundidos === undefined ? [] : leerTramos(String(f.fundidos));
  if (!fundidos) salir(`--fundidos se escribe en segundos, «a-b» con punto y separados por comas (p. ej. 0-0.4,58.9-59.4), no «${f.fundidos}»`);
  let congeladosPermitidos = null;
  if (f["congelados-permitidos"] === true) congeladosPermitidos = true;
  else if (f["congelados-permitidos"] !== undefined) {
    congeladosPermitidos = leerTramos(String(f["congelados-permitidos"]));
    if (!congeladosPermitidos) salir(`--congelados-permitidos va solo o con tramos «a-b» en segundos, no «${f["congelados-permitidos"]}»`);
  }

  const archivo = [path.resolve(f._[0]), path.join(RAIZ, f._[0])].find((p) => fs.existsSync(p));
  if (!archivo) salir(`no existe: ${f._[0]}`);

  const opciones = { plataforma, lufs, fundidos, congeladosPermitidos };
  let m;
  try {
    m = medir(archivo);
  } catch (e) {
    salir(e.message);
  }
  const veredicto = juzgar(m, opciones);
  if (f.json) console.log(aJSON({ archivo: m.archivo, plataforma, ok: veredicto.ok, errores: veredicto.errores, avisos: veredicto.avisos, comprobaciones: veredicto.comprobaciones, medidas: m }));
  else imprimir(m, veredicto, opciones);
  process.exit(veredicto.ok ? 0 : 1);
}

function salir(mensaje) {
  log.error(mensaje);
  process.exit(1);
}

if (esMain(import.meta.url)) principal();
