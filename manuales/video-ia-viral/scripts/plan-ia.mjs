#!/usr/bin/env node
/**
 * plan-ia.mjs — el PLAN de una pieza de vídeo IA viral como datos, y su puerta.
 *
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs nuevo NNN --plantilla A [--formato 1:1] [--fps 30] [--bpm 160 --tiempos 8] [--planos 13] [--forzar]
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs tempo <pista|vídeo> [--min 70] [--max 190] [--fps 30] [--tiempos 8]
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs rejilla --bpm 160 [--tiempos 8] [--fps 30] [--planos 13] [--golpe 0]
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs revisar [plan.json] [--final] [--json]
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs registrar <plan.json> <id> <archivo> --herramienta <tool> --modelo <modelo> [--tipo clip|still|referencia] [--prompt "…" | --prompt-archivo x.txt] [--semilla N] [--coste "…"] [--parametros '{…}'] [--referencias a.png,b.png]
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs metraje <plan.json> [--salida remotion/src/proyectos/NNN/metraje-NNN.ts]
 *
 * POR QUÉ UN JSON Y NO UN .ts. El plan nace ANTES de que exista una línea de
 * código y lo va reescribiendo el agente mientras genera: cada clip que sale
 * del generador (por el MCP que esté conectado) se registra con su prompt, su
 * modelo y su sha256, y el plano apunta a él. Un .ts habría que parsearlo para
 * reescribirlo; un JSON se lee y se escribe entero sin riesgo. El .ts que lee
 * el motor (`metraje-NNN.ts`) se GENERA desde aquí con `metraje`, y la puerta
 * genérica del montaje (`revisar-metraje.mjs`) lo mide después como a cualquier
 * otro.
 *
 * QUÉ MIRA `revisar` (cada comprobación existe porque su fallo no se ve en un
 * fotograma, o se ve cuando ya se ha pagado la generación):
 *   formato     relación de aspecto y fps admitidos; la comp manda, no el clip
 *   rejilla     con `tempo`, cada corte cae a ≤ 2 frames de su golpe (R33): el
 *               formato corta en el pulso y un corte fuera se nota sin saber por qué
 *   planos      ids únicos, `reason` y `accion` escritos, duraciones legibles
 *   personajes  existen, y TODOS son ficticios (§9 de la skill: nada de personas reales)
 *   cautelas    etiqueta de IA en el pie, música con licencia, obra ajena con permiso
 *   prompts     avisa de marcas reales y de pistas de «parecido a» alguien real
 *   --final     además: cada plano tiene su clip en disco, registrado en el
 *               manifiesto con el mismo sha256, con metraje suficiente y con el
 *               texto de la escena revisado letra a letra
 *
 * Sale con 1 si hay errores (los avisos no la tumban). Sin argumento revisa el
 * ejemplo de la skill (`ejemplos/plan-ejemplo.json`), que es ficticio.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { RAIZ, abortar, binario, ejecutar, escribirJSON, esMain, flags, leerJSON, log, numeroProyecto, posix, sha256DeArchivo } from "../../../herramientas/comun.mjs";

const SKILL = path.join(RAIZ, "manuales", "video-ia-viral");
const EJEMPLO = path.join(SKILL, "ejemplos", "plan-ejemplo.json");
const FICHA = path.join(SKILL, "artefactos", "01-ficha.md");

/** Lado por relación de aspecto. 1080 de base: lo que pide la publicación, no lo que da el modelo. */
export const FORMATOS = { "1:1": [1080, 1080], "9:16": [1080, 1920], "4:5": [1080, 1350], "16:9": [1920, 1080] };
/** fps de la COMP. El clip llega con el suyo y el motor lo re-tiempa (`desde` va en segundos). */
const FPS_VALIDOS = [24, 25, 30];
/** Tolerancia de un corte contra su golpe, en frames (la misma de diseno-sonoro y R33). */
const TOLERANCIA_GOLPE = 2;

/**
 * Las nueve plantillas (SKILL.md §3 y plantillas.md). Los rangos salen de las
 * piezas medidas; son el punto de partida de `nuevo` y la vara de los avisos de
 * `revisar`, no una ley.
 *   planos     cuántos planos de contenido (sin la firma)
 *   segundos   duración total habitual
 *   segPlano   duración típica de un plano cuando no manda el tempo
 *   tiempos    tiempos de la música por plano cuando sí manda
 *   manda      quién marca el corte: el tempo de la música, la voz o el texto
 */
export const PLANTILLAS = {
  A: { slug: "catalogo", nombre: "Catálogo de clichés con un arquetipo", planos: [10, 15], segundos: [25, 45], segPlano: 3, tiempos: 8, formato: "1:1", audio: "musica", manda: "tempo" },
  B: { slug: "promesa", nombre: "Promesa literalizada con un objeto", planos: [8, 13], segundos: [20, 35], segPlano: 2.5, tiempos: 4, formato: "1:1", audio: "musica", manda: "tempo" },
  C: { slug: "caida", nombre: "Auge y caída", planos: [10, 15], segundos: [25, 45], segPlano: 3, tiempos: 8, formato: "1:1", audio: "musica", manda: "tempo" },
  D: { slug: "saga", nombre: "Saga con personaje fijo", planos: [18, 40], segundos: [55, 130], segPlano: 3.2, tiempos: 8, formato: "1:1", audio: "musica+dialogo", manda: "tempo" },
  E: { slug: "metafora", nombre: "Metáfora literal con voz en off", planos: [15, 32], segundos: [50, 105], segPlano: 3.3, tiempos: 0, formato: "9:16", audio: "voz-en-off", manda: "voz" },
  F: { slug: "calvario", nombre: "Un personaje, N situaciones", planos: [10, 13], segundos: [35, 50], segPlano: 3.6, tiempos: 8, formato: "1:1", audio: "musica", manda: "tempo" },
  G: { slug: "a-camara", nombre: "A cámara con insertos", planos: [10, 20], segundos: [60, 200], segPlano: 2.8, tiempos: 0, formato: "9:16", audio: "a-camara", manda: "voz" },
  H: { slug: "vigilancia", nombre: "Suspense de cámara de seguridad + confesión", planos: [12, 30], segundos: [40, 60], segPlano: 2, tiempos: 0, formato: "9:16", audio: "voz-en-off", manda: "voz" },
  I: { slug: "curaduria", nombre: "Curaduría de obra ajena + oferta", planos: [1, 3], segundos: [15, 60], segPlano: 20, tiempos: 0, formato: "4:5", audio: "musica", manda: "texto" },
  // J: el arco de proceso (estado inicial → etapas → reveal) manda sobre el corte, y el sonido es el
  // del propio clip (ASMR, agua, herramientas): por eso «ambiente» y sin pista aparte (proceso-con-reveal.md).
  J: { slug: "proceso", nombre: "Proceso satisfactorio con reveal", planos: [3, 20], segundos: [10, 65], segPlano: 3, tiempos: 0, formato: "9:16", audio: "ambiente", manda: "proceso" },
};
const TIPOS_AUDIO = ["musica", "musica+dialogo", "voz-en-off", "a-camara", "dialogo", "ambiente"];

/**
 * Marcas que los modelos pintan con gusto y que en una pieza publicada son un
 * problema de marca registrada. No es una lista cerrada: es la que salió en las
 * piezas medidas. Se avisa; si la marca va a propósito (parodia), se declara en
 * `cautelas.marcasReales` con su porqué y el aviso desaparece.
 */
const MARCAS_VIGILADAS = ["FIFA", "McDonald", "Coca-Cola", "Pepsi", "Nike", "Adidas", "ChatGPT", "OpenAI", "Disney", "Marvel", "Netflix", "Apple", "iPhone", "Google", "Instagram", "TikTok", "YouTube", "Amazon", "Tesla", "Starbucks", "Ferrari", "Rolex"];
/** Pistas de que un prompt intenta parecerse a una persona real (§9: no se hace). */
const PISTAS_PERSONA_REAL = [/look-?alike/i, /resembl/i, /\bparecid[oa]s? a\b/i, /\bcon la cara de\b/i, /\bface of\b/i, /\bcelebrity\b/i, /\bfamos[oa]\b/i, /\bdeep ?fake\b/i, /\bface ?swap\b/i, /\bpresident[ea]? real\b/i, /\breal (?:politician|person|people)\b/i];

const desdeRaiz = (p) => (path.isAbsolute(p) ? p : path.join(RAIZ, p));
const relRaiz = (p) => posix(path.relative(RAIZ, desdeRaiz(p)));
const vacio = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");
const seg = (frames, fps) => (frames / fps).toFixed(2).replace(".", ",");

// ─── Cuentas de la rejilla ───────────────────────────────────────────────────

/** Frames por tiempo de la música (no entero en general: 160 BPM a 30 fps = 11,25). */
export const framesPorTiempo = (bpm, fps) => (fps * 60) / bpm;

/**
 * Los frames de corte de una rejilla de `n` planos. Se redondea la posición
 * ACUMULADA, no la duración de cada plano: redondear plano a plano arrastra el
 * error y a los diez planos el corte ya va un frame por delante del golpe.
 */
export function cortesDeRejilla({ bpm, tiempos, fps, planos, golpe = 0 }) {
  const paso = framesPorTiempo(bpm, fps) * tiempos;
  const origen = golpe * fps;
  return Array.from({ length: planos + 1 }, (_, i) => Math.round(origen + i * paso));
}

// ─── Medidas del disco ───────────────────────────────────────────────────────

/** ffprobe de un archivo de imagen o vídeo. `null` si no hay ffprobe o no se puede leer. */
export function medir(archivo) {
  const r = ejecutar("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration", "-of", "json", archivo]);
  if (r.status !== 0) return null;
  try {
    const d = JSON.parse(r.stdout);
    const v = (d.streams || []).find((s) => s.codec_type === "video");
    const [num, den] = String(v?.r_frame_rate || "0/1").split("/").map(Number);
    return {
      ancho: v?.width ?? null,
      alto: v?.height ?? null,
      fps: den ? Math.round((num / den) * 1000) / 1000 : null,
      duracion: d.format?.duration ? Number(d.format.duration) : null,
      audio: (d.streams || []).some((s) => s.codec_type === "audio"),
    };
  } catch {
    return null;
  }
}

const rutaManifiesto = (rutaPlan) => path.join(path.dirname(desdeRaiz(rutaPlan)), "manifiesto.json");
function leerManifiesto(rutaPlan) {
  const p = rutaManifiesto(rutaPlan);
  return fs.existsSync(p) ? leerJSON(p) : { version: 1, generaciones: [] };
}

// ─── revisar ─────────────────────────────────────────────────────────────────

/**
 * La puerta. Devuelve { errores, avisos, info } con mensajes legibles; no
 * imprime ni sale (lo hace `cmdRevisar`), para que `metraje` la reutilice.
 */
export async function revisarPlan(plan, { rutaPlan, final = false } = {}) {
  const errores = [];
  const avisos = [];
  const info = [];
  const E = (m) => errores.push(m);
  const A = (m) => avisos.push(m);

  if (plan?.version !== 1) E(`«version» tiene que ser 1 (el formato de este script), no ${JSON.stringify(plan?.version)}`);
  const pl = PLANTILLAS[plan?.plantilla];
  if (!pl) E(`«plantilla» tiene que ser una de ${Object.keys(PLANTILLAS).join(", ")} (SKILL.md §3), no ${JSON.stringify(plan?.plantilla)}`);
  for (const campo of ["idea", "gancho", "remate"]) if (vacio(plan?.[campo])) (final ? E : A)(`«${campo}» está vacío: es el apartado 1 de la ficha y se decide ANTES de generar`);

  // Formato: la comp manda.
  const f = plan?.formato || {};
  const fps = Number(f.fps);
  if (!FPS_VALIDOS.includes(fps)) E(`formato.fps = ${f.fps}: la comp va a ${FPS_VALIDOS.join(", ")} fps; el clip se re-tiempa, la comp no se adapta a él`);
  const ratio = Object.entries(FORMATOS).find(([, [w, h]]) => w === f.ancho && h === f.alto)?.[0];
  if (!ratio) E(`formato ${f.ancho}×${f.alto} no es ninguno de ${Object.entries(FORMATOS).map(([k, [w, h]]) => `${k} (${w}×${h})`).join(", ")}`);
  else if (pl && ratio !== pl.formato) info.push(`formato ${ratio}; la plantilla ${plan.plantilla} suele ir en ${pl.formato}`);

  // Audio y cautelas de música.
  const audio = plan?.audio || {};
  if (!TIPOS_AUDIO.includes(audio.tipo)) E(`audio.tipo tiene que ser ${TIPOS_AUDIO.join(" · ")}, no ${JSON.stringify(audio.tipo)}`);
  const lleva = (t) => String(audio.tipo || "").includes(t);
  const caut = plan?.cautelas || {};
  if (lleva("musica")) {
    if (vacio(audio.licencia)) (final ? E : A)("audio.licencia vacío: la música necesita licencia o ser de la biblioteca de la plataforma (§9.3)");
    if (caut.musicaConLicencia !== true) (final ? E : A)("cautelas.musicaConLicencia no es true: una canción de tendencia sin licencia tumba la pieza por copyright (§9.3)");
  }
  if (final && !vacio(audio.pista) && !fs.existsSync(desdeRaiz(audio.pista))) E(`audio.pista no existe en disco: ${audio.pista}`);
  // I no lleva pista propia y J suena con el audio de sus clips (proceso-con-reveal.md §4).
  if (final && vacio(audio.pista) && !["I", "J"].includes(plan?.plantilla)) E("audio.pista vacío: sin pista no hay rejilla que comprobar ni pieza que renderizar");

  // Personajes: todos ficticios.
  const personajes = Array.isArray(plan?.personajes) ? plan.personajes : [];
  const idsPersonaje = new Set();
  for (const p of personajes) {
    if (vacio(p.id)) E("un personaje sin «id»");
    else if (idsPersonaje.has(p.id)) E(`personaje «${p.id}» repetido`);
    idsPersonaje.add(p.id);
    if (p.ficticio !== true) E(`personaje «${p.id}»: «ficticio» tiene que ser true. Este formato no pone a personas reales identificables (§9.1)`);
    if (vacio(p.descripcion)) (final ? E : A)(`personaje «${p.id}» sin «descripcion»: es la biblia que se repite en cada prompt (generacion.md §1)`);
    if (final && vacio(p.referencia)) A(`personaje «${p.id}» sin imagen de «referencia»: sin ella cambia de cara entre planos`);
    if (!vacio(p.referencia) && !fs.existsSync(desdeRaiz(p.referencia))) E(`personaje «${p.id}»: la referencia no existe en disco (${p.referencia})`);
  }
  if (caut.personasReales !== false) E("cautelas.personasReales tiene que ser false (§9.1): sátira sí, metraje falso de una persona real no");

  // Pie.
  const pie = plan?.pie || {};
  if (pie.etiquetaIA !== true) E("pie.etiquetaIA tiene que ser true: la pieza se publica con la etiqueta de contenido generado con IA (§9.4)");
  if (vacio(pie.texto)) (final ? E : A)("pie.texto vacío: el pie es parte de la pieza (§8 de la ficha)");

  // Obra ajena (plantilla I o cualquier pieza que incruste algo que no es tuyo).
  if (plan?.plantilla === "I" && vacio(caut.obraAjena)) E("plantilla I: cautelas.obraAjena tiene que decir el permiso y el crédito del autor (§9.5)");

  // Planos.
  const planos = Array.isArray(plan?.planos) ? plan.planos : [];
  if (planos.length === 0) E("el plan no tiene planos");
  const ids = new Set();
  let total = 0;
  const marcasDeclaradas = new Set((caut.marcasReales || []).map((m) => String(m.marca || m).toLowerCase()));
  const manifiesto = final && rutaPlan ? leerManifiesto(rutaPlan) : null;
  for (const [i, p] of planos.entries()) {
    const id = p.id || `#${i + 1}`;
    if (vacio(p.id)) E(`plano ${id} sin «id»`);
    else if (ids.has(p.id)) E(`plano «${p.id}» repetido`);
    ids.add(p.id);
    if (!Number.isInteger(p.dur) || p.dur <= 0) E(`plano «${id}»: «dur» tiene que ser un entero de frames > 0, no ${JSON.stringify(p.dur)}`);
    else {
      total += p.dur;
      if (fps && p.dur < 0.2 * fps) E(`plano «${id}»: ${seg(p.dur, fps)} s no se ve (mínimo 0,2 s, y solo en una ráfaga)`);
      else if (fps && p.dur < 0.8 * fps && p.rafaga !== true) A(`plano «${id}»: ${seg(p.dur, fps)} s es corto para leerse; si es una ráfaga a propósito, márcalo con "rafaga": true`);
      if (fps && p.dur > 6 * fps) A(`plano «${id}»: ${seg(p.dur, fps)} s es largo para este formato (se pierde gente a partir de 4-5 s)`);
    }
    if (vacio(p.reason)) E(`plano «${id}» sin «reason»: por qué este plano, aquí y así`);
    if (vacio(p.accion)) E(`plano «${id}» sin «accion»: la micro-acción que se ve en el plano (plantillas.md)`);
    for (const pj of p.personajes || []) if (!idsPersonaje.has(pj)) E(`plano «${id}» usa el personaje «${pj}», que no está en «personajes»`);
    const texto = Array.isArray(p.textoEnImagen) ? p.textoEnImagen : [];
    for (const t of texto) if (String(t).trim().split(/\s+/).length > 6) A(`plano «${id}»: «${t}» es largo para un cartel (3-4 palabras se leen en 1 s; los modelos las escriben mejor)`);
    if (final && texto.length && p.textoRevisado !== true) E(`plano «${id}»: el texto de la escena (${texto.map((t) => `«${t}»`).join(", ")}) no está revisado letra a letra en el fotograma ("textoRevisado": true)`);
    if (plan?.plantilla !== "I" && plan?.plantilla !== "G") {
      if (vacio(p.promptImagen) && vacio(p.promptVideo)) (final ? E : A)(`plano «${id}» sin prompt (promptImagen o promptVideo)`);
    }
    const prompts = `${p.promptImagen || ""} ${p.promptVideo || ""}`;
    for (const re of PISTAS_PERSONA_REAL) if (re.test(prompts)) A(`plano «${id}»: el prompt dice «${prompts.match(re)[0]}». ¿Alude a una persona real? (§9.1)`);
    for (const m of MARCAS_VIGILADAS) {
      if (marcasDeclaradas.has(m.toLowerCase())) continue;
      // Sensible a mayúsculas: una marca es un nombre propio, y así «an apple on the table» no avisa.
      if (new RegExp(`\\b${m.replace(/[-]/g, "\\-")}\\b`).test(`${prompts} ${texto.join(" ")}`)) A(`plano «${id}»: aparece la marca «${m}». Cámbiala por una inventada o decláralo en cautelas.marcasReales con su porqué (§9.5)`);
    }
    // En disco (solo cuando ya hay clip o se pide la final).
    if (!vacio(p.clip)) {
      const ruta = desdeRaiz(p.clip);
      if (!fs.existsSync(ruta)) E(`plano «${id}»: el clip no existe en disco (${p.clip})`);
      else if (final) {
        const m = medir(ruta);
        const necesita = (Number(p.desde) || 0) + (Number.isInteger(p.dur) && fps ? p.dur / fps : 0) * (Number(p.velocidad) || 1);
        if (m?.duracion != null && m.duracion + 1e-3 < necesita) E(`plano «${id}»: el clip dura ${m.duracion.toFixed(2)} s y el plano pide ${necesita.toFixed(2)} s (desde + dur): congelaría el último fotograma (R20)`);
        // El motor cubre el cuadro (cover): si el clip es más pequeño que la comp en
        // CUALQUIER lado, se escala hacia arriba y se nota en la final.
        if (m?.ancho && f.ancho && (m.ancho < f.ancho || m.alto < f.alto))
          A(`plano «${id}»: el clip mide ${m.ancho}×${m.alto} y la comp ${f.ancho}×${f.alto}: se va a escalar hacia arriba (motor.md §2)`);
        const reg = manifiesto?.generaciones?.find((g) => g.archivo === relRaiz(ruta));
        if (!reg) E(`plano «${id}»: el clip no está en el manifiesto (plan-ia.mjs registrar …): sin él no se sabe qué prompt ni qué modelo lo hizo`);
        else if (reg.sha256 !== (await sha256DeArchivo(ruta))) E(`plano «${id}»: el clip en disco no es el registrado (sha256 distinto): vuelve a registrarlo`);
      }
    } else if (final && plan?.plantilla !== "I") E(`plano «${id}» sin clip: falta generarlo y registrarlo`);
  }

  // Rejilla de tempo.
  if (plan?.tempo && fps && planos.length && planos.every((p) => Number.isInteger(p.dur))) {
    const { bpm, golpe = 0 } = plan.tempo;
    if (!(bpm > 0)) E(`tempo.bpm = ${bpm}: mide la pista antes (audio.md §2)`);
    else {
      const fpt = framesPorTiempo(bpm, fps);
      let en = 0;
      for (const p of planos) {
        en += p.dur;
        const tiempo = (en - golpe * fps) / fpt;
        const desvio = (tiempo - Math.round(tiempo)) * fpt;
        if (Math.abs(desvio) > TOLERANCIA_GOLPE + 1e-6 && !p.fueraDeRejilla)
          E(`plano «${p.id}»: su corte (frame ${en}) cae a ${desvio > 0 ? "+" : ""}${desvio.toFixed(1)} f del golpe más cercano (tolerancia ±${TOLERANCIA_GOLPE}). Usa «rejilla», o declara "fueraDeRejilla": "por qué"`);
      }
      info.push(`rejilla: ${bpm} BPM a ${fps} fps = ${fpt.toFixed(2).replace(".", ",")} f por tiempo`);
    }
  } else if (pl?.manda === "tempo" && !plan?.tempo) A(`la plantilla ${plan.plantilla} corta en el tempo y el plan no tiene «tempo»: mide la pista y añade { "bpm": …, "tiemposPorPlano": … } (audio.md §2)`);

  // Totales contra la plantilla.
  if (pl && fps && total) {
    const s = total / fps;
    if (planos.length < pl.planos[0] || planos.length > pl.planos[1]) A(`${planos.length} planos; la plantilla ${plan.plantilla} suele tener ${pl.planos[0]}-${pl.planos[1]}`);
    if (s < pl.segundos[0] || s > pl.segundos[1]) A(`${seg(total, fps)} s de planos; la plantilla ${plan.plantilla} suele durar ${pl.segundos[0]}-${pl.segundos[1]} s`);
    if (planos[0]?.dur > 3.5 * fps && !planos[0].ganchoLento) A(`el primer plano dura ${seg(planos[0].dur, fps)} s: el gancho se decide en 3 s; si el suspense es a propósito, márcalo con "ganchoLento": true`);
    info.push(`${planos.length} planos · ${seg(total, fps)} s + firma ${seg(Number(plan?.firma?.dur) || 0, fps)} s`);
  }
  if (plan?.firma && !Number.isInteger(plan.firma.dur)) E("firma.dur tiene que ser un entero de frames (0 si la pieza no lleva firma)");
  return { errores, avisos, info };
}

async function cmdRevisar(f) {
  const ruta = f._[1] ? desdeRaiz(f._[1]) : EJEMPLO;
  if (!fs.existsSync(ruta)) abortar(`no existe el plan ${f._[1]}`);
  let plan;
  try {
    plan = leerJSON(ruta);
  } catch (e) {
    abortar(`el plan no es JSON válido: ${e.message}`);
  }
  const r = await revisarPlan(plan, { rutaPlan: ruta, final: !!f.final });
  if (f.json) {
    console.log(JSON.stringify({ plan: relRaiz(ruta), final: !!f.final, ...r }, null, 2));
    process.exit(r.errores.length ? 1 : 0);
  }
  log.titulo(`Plan ${relRaiz(ruta)}${f.final ? " (final)" : ""}`);
  for (const m of r.info) log.info(m);
  for (const m of r.avisos) log.aviso(m);
  for (const m of r.errores) log.error(m);
  if (r.errores.length) {
    console.log(`\n${r.errores.length} error(es), ${r.avisos.length} aviso(s).`);
    process.exit(1);
  }
  log.ok(`sin errores (${r.avisos.length} aviso(s))`);
}

// ─── nuevo ───────────────────────────────────────────────────────────────────

function cmdNuevo(f) {
  let nnn;
  try {
    nnn = numeroProyecto(f._[1]);
  } catch (e) {
    abortar(e);
  }
  const id = String(f.plantilla || "").toUpperCase();
  const pl = PLANTILLAS[id];
  if (!pl) abortar(`--plantilla tiene que ser una de: ${Object.entries(PLANTILLAS).map(([k, v]) => `${k} (${v.nombre})`).join(" · ")}`);
  const formato = String(f.formato || pl.formato);
  if (!FORMATOS[formato]) abortar(`--formato tiene que ser ${Object.keys(FORMATOS).join(", ")}`);
  const fps = Number(f.fps || 30);
  if (!FPS_VALIDOS.includes(fps)) abortar(`--fps tiene que ser ${FPS_VALIDOS.join(", ")}`);
  const nPlanos = Number(f.planos || Math.round((pl.planos[0] + pl.planos[1]) / 2));
  if (!(nPlanos >= 1)) abortar("--planos tiene que ser un número ≥ 1");

  const dir = path.join(RAIZ, "proyectos", nnn, "ia");
  const rutaPlan = path.join(dir, `plan-${nnn}.json`);
  if (fs.existsSync(rutaPlan) && !f.forzar) abortar(`ya existe ${relRaiz(rutaPlan)} (usa --forzar para sobrescribirlo)`);

  let tempo = null;
  let durs;
  if (f.bpm) {
    const tiempos = Number(f.tiempos || pl.tiempos || 8);
    tempo = { bpm: Number(f.bpm), tiemposPorPlano: tiempos, golpe: Number(f.golpe || 0) };
    const cortes = cortesDeRejilla({ bpm: tempo.bpm, tiempos, fps, planos: nPlanos, golpe: tempo.golpe });
    durs = cortes.slice(1).map((c, i) => c - cortes[i]);
    if (tempo.golpe) durs[0] = cortes[1]; // el primer plano arranca en 0 aunque el primer golpe no
  } else durs = Array(nPlanos).fill(Math.round(pl.segPlano * fps));

  const [ancho, alto] = FORMATOS[formato];
  const plan = {
    version: 1,
    proyecto: nnn,
    plantilla: id,
    idea: "",
    gancho: "",
    remate: "",
    formato: { ancho, alto, fps },
    tempo,
    audio: { tipo: pl.audio, pista: "", licencia: "", voz: "" },
    personajes: [{ id: "protagonista", descripcion: "", referencia: "", ficticio: true }],
    planos: durs.map((dur, i) => ({
      id: `p${String(i + 1).padStart(2, "0")}`,
      dur,
      encuadre: "",
      accion: "",
      personajes: ["protagonista"],
      textoEnImagen: [],
      textoRevisado: false,
      promptImagen: "",
      promptVideo: "",
      clip: "",
      desde: 0,
      zoom: [1, 1.02],
      reason: "",
    })),
    firma: { texto: "", dur: Math.round(1.2 * fps) },
    pie: { texto: "", cta: "", etiquetaIA: true },
    cautelas: { personasReales: false, marcasReales: [], obraAjena: "", musicaConLicencia: false },
  };
  for (const sub of ["biblia", "stills", "clips"]) fs.mkdirSync(path.join(dir, sub), { recursive: true });
  escribirJSON(rutaPlan, plan);
  const artefactos = path.join(RAIZ, "proyectos", nnn, "artefactos");
  const ficha = path.join(artefactos, "01-ficha-ia.md");
  fs.mkdirSync(artefactos, { recursive: true });
  if (!fs.existsSync(ficha)) fs.copyFileSync(FICHA, ficha);

  log.ok(`plan ${relRaiz(rutaPlan)} · plantilla ${id} (${pl.nombre}) · ${formato} ${ancho}×${alto} · ${fps} fps · ${nPlanos} planos`);
  if (tempo) log.info(`rejilla: ${tempo.tiemposPorPlano} tiempos por plano a ${tempo.bpm} BPM → ${durs.map((d) => d).join(" · ")} frames`);
  else if (pl.manda === "tempo") log.aviso("sin --bpm: mide el tempo de la pista y vuelve a crearlo con --bpm (o escribe «tempo» en el plan)");
  log.info(`ficha: ${relRaiz(ficha)} (los 9 apartados, ANTES de generar nada)`);
  log.info(`carpetas: ${relRaiz(dir)}/{biblia,stills,clips} · manifiesto: ${relRaiz(path.join(dir, "manifiesto.json"))} (lo crea «registrar»)`);
  console.log(`\nSiguiente: rellena la ficha y el plan, y pásale la puerta:\n  node manuales/video-ia-viral/scripts/plan-ia.mjs revisar ${relRaiz(rutaPlan)}`);
}

// ─── rejilla ─────────────────────────────────────────────────────────────────

function cmdRejilla(f) {
  const bpm = Number(f.bpm);
  if (!(bpm > 0)) abortar("--bpm es obligatorio (mídelo: audio.md §2)");
  const tiempos = Number(f.tiempos || 8);
  const fps = Number(f.fps || 30);
  const planos = Number(f.planos || 12);
  const golpe = Number(f.golpe || 0);
  const cortes = cortesDeRejilla({ bpm, tiempos, fps, planos, golpe });
  const fpt = framesPorTiempo(bpm, fps);
  log.titulo(`Rejilla · ${bpm} BPM · ${tiempos} tiempos por plano · ${fps} fps (${fpt.toFixed(3)} f por tiempo, ${seg(fpt * tiempos, fps)} s por plano)`);
  console.log("plano  en(f)  dur(f)  en(s)");
  for (let i = 0; i < planos; i++) {
    const en = i === 0 ? 0 : cortes[i];
    const dur = cortes[i + 1] - en;
    console.log(`p${String(i + 1).padStart(2, "0")}  ${String(en).padStart(6)}  ${String(dur).padStart(6)}  ${seg(en, fps).padStart(6)}`);
  }
  console.log(`fin    ${String(cortes[planos]).padStart(6)}          ${seg(cortes[planos], fps).padStart(6)}`);
}

// ─── tempo ───────────────────────────────────────────────────────────────────

/**
 * Estima el tempo y el primer golpe de compás de una pista, para la rejilla.
 *
 * Cómo: el audio mono a 11 025 Hz, su envolvente de ATAQUES (energía de la
 * derivada por ventanas de 128 muestras, en dB, solo las subidas), la
 * autocorrelación de esa envolvente entre --min y --max BPM, y un afinado fino
 * (pasos de 0,02 BPM) con un peine sobre la envolvente interpolada. El afinado
 * importa: 0,5 BPM de error son 1,4 frames de deriva a los 40 s, y la puerta
 * solo tolera 2. La fase se elige entre los 4 tiempos del compás con un peine
 * de compás: el corte cae en el primer tiempo, no en uno cualquiera.
 *
 * Es una ESTIMACIÓN con una música de pulso constante. Una pieza rubato, un
 * swing o un tema sin batería dan un número que no hay que creerse: lo dice la
 * «claridad», y entonces manda el oído (o la voz, o el texto).
 */
/** Las muestras PCM float de la pista. Con spawn y no con ejecutar(): ese devuelve texto y corrompería los bytes. */
async function leerMuestras(archivo, SR) {
  const ff = binario("ffmpeg");
  if (!ff) throw new Error("no encuentro ffmpeg (node herramientas/setup.mjs)");
  return new Promise((resolver, rechazar) => {
    const p = spawn(ff, ["-v", "error", "-nostdin", "-i", archivo, "-vn", "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { windowsHide: true });
    const trozos = [];
    let err = "";
    p.stdout.on("data", (d) => trozos.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", rechazar);
    p.on("close", (code) => {
      if (code !== 0) return rechazar(new Error(`ffmpeg no pudo leer el audio: ${err.trim().slice(-300)}`));
      const buf = Buffer.concat(trozos);
      resolver(new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4)));
    });
  });
}

export async function medirTempo(archivo, { min = 70, max = 190, compas = 4 } = {}) {
  const SR = 11025;
  const HOP = 128;
  const x = await leerMuestras(archivo, SR);
  if (x.length < SR * 4) throw new Error("la pista dura menos de 4 s: no hay tempo que medir");
  const tasa = SR / HOP; // ventanas por segundo (≈ 86)
  // 1. Envolvente de ataques: energía de la derivada (un paso alto barato) en dB, solo subidas.
  const n = Math.floor(x.length / HOP);
  const db = new Float64Array(n);
  const lin = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    let e = 0;
    for (let j = i * HOP + 1; j < (i + 1) * HOP; j++) {
      const d = x[j] - x[j - 1];
      s += d * d;
      e += x[j] * x[j];
    }
    lin[i] = e / HOP;
    db[i] = 10 * Math.log10(s / HOP + 1e-10);
  }
  // Dos envolventes: la de la derivada en dB (iguala golpes fuertes y suaves y
  // ve los agudos: buena para el PERIODO) y la de la energía de banda completa,
  // lineal (conserva la fuerza y el grave: es la que distingue el primer tiempo
  // del compás, donde suele caer el bombo acentuado).
  const env = new Float64Array(n);
  const fuerza = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    env[i] = Math.max(0, db[i] - db[i - 1]);
    fuerza[i] = Math.max(0, lin[i] - lin[i - 1]);
  }
  let media = 0;
  for (const v of env) media += v;
  media /= n;
  const e = env.map((v) => v - media);
  // 2. Autocorrelación en el rango de BPM.
  const lagMin = Math.floor((60 / max) * tasa);
  const lagMax = Math.ceil((60 / min) * tasa);
  const ac = new Float64Array(lagMax + 2);
  for (let lag = lagMin; lag <= lagMax + 1; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += e[i] * e[i + lag];
    ac[lag] = s / (n - lag);
  }
  let mejor = lagMin;
  for (let lag = lagMin; lag <= lagMax; lag++) if (ac[lag] > ac[mejor]) mejor = lag;
  // 3. Afinado con un peine sobre la envolvente interpolada.
  const valor = (t, v = env) => {
    const i = Math.floor(t);
    const f = t - i;
    return i + 1 < n ? v[i] * (1 - f) + v[i + 1] * f : 0;
  };
  // El máximo en ±1 ventana alrededor de cada golpe: un ataque real dura 1-2 ventanas
  // y la interpolación sola lo diluye si el peine cae entre las dos.
  const pico = (t, v) => Math.max(valor(t - 1, v), valor(t, v), valor(t + 1, v));
  const peine = (periodo, fase, v = env, ancho = false) => {
    let s = 0;
    let k = 0;
    for (let t = fase; t < n - 2; t += periodo, k++) s += ancho ? pico(t, v) : valor(t, v);
    return k ? s / k : 0;
  };
  const mejorFase = (periodo, pasos = 48) => {
    let b = { fase: 0, s: -Infinity };
    for (let q = 0; q < pasos; q++) {
      const fase = (q / pasos) * periodo;
      const s = peine(periodo, fase);
      if (s > b.s) b = { fase, s };
    }
    return b;
  };
  const afinar = (central, ancho) => {
    let b = { bpm: central, fase: 0, s: -Infinity };
    for (let bpm = central - ancho; bpm <= central + ancho; bpm += 0.02) {
      const f = mejorFase((60 / bpm) * tasa);
      if (f.s > b.s) b = { bpm, fase: f.fase, s: f.s };
    }
    return b;
  };
  // El pico de la autocorrelación puede ser la mitad, el doble o un tresillo del
  // pulso que se oye (una canción a 133 da su pico a 89 = 133 × 2/3 si tiene swing).
  // Se puntúan los cinco candidatos con el peine y un sesgo hacia ~120 BPM (una
  // octava de ancho), que es donde el oído coloca el pulso de casi todo el pop.
  const bpm0 = (60 * tasa) / mejor;
  const sesgo = (bpm) => Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
  const candidatos = [1, 0.5, 2, 2 / 3, 1.5]
    .map((k) => bpm0 * k)
    .filter((b) => b >= min && b <= max)
    .map((b) => {
      const a = afinar(b, b === bpm0 ? 2 : 1);
      return { ...a, nota: a.s * sesgo(a.bpm) };
    })
    .sort((p, q) => q.nota - p.nota);
  const fino = candidatos[0];
  const periodo = (60 / fino.bpm) * tasa;
  // 4. El primer tiempo del compás: de los `compas` tiempos, el que mejor peina a escala de compás.
  let fase = fino.fase;
  let sCompas = -Infinity;
  for (let j = 0; j < compas; j++) {
    const f = (fino.fase + j * periodo) % (periodo * compas);
    const s = peine(periodo * compas, f, fuerza, true);
    if (s > sCompas) {
      sCompas = s;
      fase = f;
    }
  }
  // Claridad: cuánto más ataque hay en los golpes que en la pista de media.
  // Medido: canciones con batería 3-8,5; una voz sola, 2,45; un clic sintético, 11-17.
  let mediaEnv = 0;
  for (const v of env) mediaEnv += v;
  mediaEnv /= n;
  const claridad = peine(periodo, fino.fase, env, true) / Math.max(1e-9, mediaEnv);
  return {
    bpm: Math.round(fino.bpm * 100) / 100,
    golpe: Math.round((fase / tasa) * 1000) / 1000,
    claridad: Math.round(claridad * 100) / 100,
    alternativas: candidatos.slice(1).map((c) => ({ bpm: Math.round(c.bpm * 100) / 100, relativa: Math.round((c.nota / fino.nota) * 100) / 100 })),
    duracion: x.length / SR,
  };
}

async function cmdTempo(f) {
  const archivo = f._[1];
  if (!archivo) abortar("uso: plan-ia.mjs tempo <pista|vídeo> [--min 70] [--max 190] [--fps 30] [--tiempos 8]");
  if (!fs.existsSync(desdeRaiz(archivo))) abortar(`no existe ${archivo}`);
  let m;
  try {
    m = await medirTempo(desdeRaiz(archivo), { min: Number(f.min || 70), max: Number(f.max || 190) });
  } catch (e) {
    abortar(e);
  }
  const fps = Number(f.fps || 30);
  const tiempos = Number(f.tiempos || 8);
  const fpt = framesPorTiempo(m.bpm, fps);
  log.titulo(`Tempo de ${relRaiz(desdeRaiz(archivo))} (${m.duracion.toFixed(1)} s)`);
  log.info(`≈ ${String(m.bpm).replace(".", ",")} BPM · primer golpe de compás a ${String(m.golpe).replace(".", ",")} s · claridad ${String(m.claridad).replace(".", ",")} (≥ 3: pulso claro)`);
  log.info(`a ${fps} fps: ${fpt.toFixed(2).replace(".", ",")} f por tiempo · ${tiempos} tiempos = ${(fpt * tiempos).toFixed(2).replace(".", ",")} f (${((60 / m.bpm) * tiempos).toFixed(2).replace(".", ",")} s) por plano`);
  if (m.alternativas.length)
    log.info(`otras lecturas del pulso (mitad, doble, tresillo): ${m.alternativas.map((a) => `${String(a.bpm).replace(".", ",")} BPM (${String(a.relativa).replace(".", ",")})`).join(" · ")}. Si una pasa de 0,85, decide escuchando dónde cae el golpe fuerte`);
  // Medido: canciones con batería 3-8,5; una voz sola sin música, 2,45.
  if (m.claridad < 2.8) log.aviso("pulso poco claro (una voz sola da ≈ 2,5): no cortes contra esta rejilla sin oírla, o que mande la voz o el texto");
  console.log(`\nPara el plan:\n  node manuales/video-ia-viral/scripts/plan-ia.mjs nuevo NNN --plantilla A --bpm ${m.bpm} --tiempos ${tiempos} --golpe ${m.golpe} --fps ${fps}`);
}

// ─── registrar ───────────────────────────────────────────────────────────────

async function cmdRegistrar(f) {
  const [, rutaPlanArg, id, archivoArg] = f._;
  if (!rutaPlanArg || !id || !archivoArg) abortar("uso: plan-ia.mjs registrar <plan.json> <id> <archivo> --herramienta <tool> --modelo <modelo> [--tipo clip|still|referencia]");
  if (/^https?:/i.test(archivoArg)) abortar("registra el ARCHIVO descargado, no la URL: las URLs del generador caducan (generacion.md §3)");
  const rutaPlan = desdeRaiz(rutaPlanArg);
  const plan = leerJSON(rutaPlan);
  const archivo = desdeRaiz(archivoArg);
  if (!fs.existsSync(archivo)) abortar(`no existe ${archivoArg}`);
  const tipo = String(f.tipo || "clip");
  if (!["clip", "still", "referencia"].includes(tipo)) abortar("--tipo tiene que ser clip, still o referencia");
  if (vacio(f.herramienta) || f.herramienta === true) abortar("--herramienta es obligatoria: el nombre de la herramienta del MCP (o del script) que lo generó");
  if (vacio(f.modelo) || f.modelo === true) abortar("--modelo es obligatorio: el modelo que lo generó (si el MCP no lo dice, «desconocido»)");

  const objetivo = tipo === "referencia" ? (plan.personajes || []).find((p) => p.id === id) : (plan.planos || []).find((p) => p.id === id);
  if (!objetivo) abortar(`no hay ${tipo === "referencia" ? "personaje" : "plano"} «${id}» en el plan`);
  let prompt = typeof f.prompt === "string" ? f.prompt : "";
  if (f["prompt-archivo"]) prompt = fs.readFileSync(desdeRaiz(f["prompt-archivo"]), "utf8").trim();
  // Sin --prompt, el del plan: un clip sale de su prompt de vídeo y, si no lo hay
  // (texto → vídeo directo o imagen → vídeo sin indicación), del de imagen.
  if (!prompt) prompt = tipo === "clip" ? objetivo.promptVideo || objetivo.promptImagen || "" : tipo === "still" ? objetivo.promptImagen || "" : objetivo.descripcion || "";
  let parametros = {};
  if (f.parametros) {
    try {
      parametros = JSON.parse(f.parametros);
    } catch {
      abortar("--parametros tiene que ser un objeto JSON, p. ej. '{\"duracion\":5,\"aspect_ratio\":\"1:1\"}'");
    }
  }
  const entrada = {
    archivo: relRaiz(archivo),
    tipo,
    [tipo === "referencia" ? "personaje" : "plano"]: id,
    sha256: await sha256DeArchivo(archivo),
    bytes: fs.statSync(archivo).size,
    medida: medir(archivo),
    herramienta: String(f.herramienta),
    modelo: String(f.modelo),
    prompt,
    parametros,
    semilla: f.semilla != null && f.semilla !== true ? String(f.semilla) : null,
    referencias: typeof f.referencias === "string" ? f.referencias.split(",").map((s) => relRaiz(s.trim())) : [],
    coste: typeof f.coste === "string" ? f.coste : null,
    fecha: new Date().toISOString(),
  };
  if (!prompt) log.aviso("sin prompt: el registro no permitirá regenerar el plano");
  const man = leerManifiesto(rutaPlan);
  man.generaciones = (man.generaciones || []).filter((g) => g.archivo !== entrada.archivo);
  man.generaciones.push(entrada);
  escribirJSON(rutaManifiesto(rutaPlan), man);

  if (tipo === "clip") objetivo.clip = entrada.archivo;
  else if (tipo === "still") objetivo.still = entrada.archivo;
  else objetivo.referencia = entrada.archivo;
  escribirJSON(rutaPlan, plan);

  const m = entrada.medida;
  // De una imagen, ffprobe da un fps y una duración que no significan nada: solo se enseñan en un clip.
  const deClip = tipo === "clip" && m;
  log.ok(`${tipo} «${id}» registrado: ${entrada.archivo}${m ? ` · ${m.ancho}×${m.alto}` : ""}${deClip && m.fps ? ` · ${m.fps} fps` : ""}${deClip && m.duracion ? ` · ${m.duracion.toFixed(2)} s` : ""}${deClip && m.audio ? " · con audio" : ""}`);
  if (tipo === "clip" && m?.duracion != null && Number.isInteger(objetivo.dur)) {
    const necesita = (Number(objetivo.desde) || 0) + (objetivo.dur / plan.formato.fps) * (Number(objetivo.velocidad) || 1);
    if (m.duracion + 1e-3 < necesita) log.aviso(`el clip dura ${m.duracion.toFixed(2)} s y el plano pide ${necesita.toFixed(2)} s: alarga la generación o acorta el plano`);
  }
}

// ─── metraje ─────────────────────────────────────────────────────────────────

async function cmdMetraje(f) {
  const rutaPlanArg = f._[1];
  if (!rutaPlanArg) abortar("uso: plan-ia.mjs metraje <plan.json> [--salida remotion/src/proyectos/NNN/metraje-NNN.ts]");
  const rutaPlan = desdeRaiz(rutaPlanArg);
  const plan = leerJSON(rutaPlan);
  const r = await revisarPlan(plan, { rutaPlan, final: false });
  if (r.errores.length) {
    for (const m of r.errores) log.error(m);
    abortar("el plan no pasa la puerta: arréglalo antes de generar el metraje");
  }
  const sinClip = plan.planos.filter((p) => vacio(p.clip)).map((p) => p.id);
  if (sinClip.length) abortar(`planos sin clip: ${sinClip.join(", ")} (genera y registra cada uno antes)`);
  let nnn;
  try {
    nnn = numeroProyecto(plan.proyecto);
  } catch (e) {
    abortar(e);
  }
  const fps = plan.formato.fps;
  const publico = path.join(RAIZ, "remotion", "public", `ia-${nnn}`);
  fs.mkdirSync(publico, { recursive: true });
  let en = 0;
  const lineas = [];
  for (const p of plan.planos) {
    const origen = desdeRaiz(p.clip);
    const nombre = `${p.id}${path.extname(origen).toLowerCase() || ".mp4"}`;
    const destino = path.join(publico, nombre);
    // Se copia (no se enlaza): remotion/public es lo que el bundler sirve, y un
    // enlace a proyectos/ no sobrevive a la copia del bundle en todos los sistemas.
    if (!fs.existsSync(destino) || (await sha256DeArchivo(destino)) !== (await sha256DeArchivo(origen))) fs.copyFileSync(origen, destino);
    const campos = [
      `id: ${JSON.stringify(p.id)}`,
      `src: ${JSON.stringify(`ia-${nnn}/${nombre}`)}`,
      `desde: ${Number(p.desde) || 0}`,
      `en: ${en}`,
      `dur: ${p.dur}`,
      `zoom: [${(p.zoom || [1, 1.02]).join(", ")}]`,
    ];
    if (p.velocidad && p.velocidad !== 1) campos.push(`velocidad: ${p.velocidad}`);
    if (p.entra && p.entra !== "corte") campos.push(`entra: ${JSON.stringify(p.entra)}`);
    if (p.pan) campos.push(`pan: ${p.pan}`);
    campos.push(`reason: ${JSON.stringify(p.reason)}`);
    lineas.push(`  { ${campos.join(", ")} },`);
    en += p.dur;
  }
  const firma = plan.firma || { texto: "", dur: 0 };
  const salida = desdeRaiz(f.salida || path.join("remotion", "src", "proyectos", nnn, `metraje-${nnn}.ts`));
  const ts = `/**
 * metraje-${nnn}.ts — GENERADO por
 *   node manuales/video-ia-viral/scripts/plan-ia.mjs metraje ${relRaiz(rutaPlan)}
 * No se edita a mano: los cambios van al plan y se vuelve a generar. Plantilla
 * ${plan.plantilla} (${PLANTILLAS[plan.plantilla].nombre}). Los clips están copiados en
 * remotion/public/ia-${nnn}/ con el nombre de su plano.
 */
import type { Corte } from "../../motor/metraje";

/** fps de la comp: el del plan. Los clips llegan con el suyo y el motor los re-tiempa. */
export const FPS_${nnn} = ${fps};
export const ANCHO_${nnn} = ${plan.formato.ancho};
export const ALTO_${nnn} = ${plan.formato.alto};
/** La firma de cierre (motor.md §4): después del último plano, sobre negro. */
export const FIRMA_${nnn} = { en: ${en}, dur: ${Number(firma.dur) || 0}, texto: ${JSON.stringify(firma.texto || "")} } as const;
/** Frames de la comp: planos + firma. */
export const DURACION_${nnn} = ${en + (Number(firma.dur) || 0)};

export const metraje${nnn}: Corte[] = [
${lineas.join("\n")}
];
`;
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  fs.writeFileSync(salida, ts);
  log.ok(`${relRaiz(salida)} · ${plan.planos.length} cortes · ${en} f de planos + ${Number(firma.dur) || 0} f de firma`);
  console.log(
    `\nSiguiente, la puerta del montaje:\n  node remotion/src/motor/metraje/revisar-metraje.mjs ${relRaiz(salida)} metraje${nnn} --fps ${fps} --ancho ${plan.formato.ancho} --alto ${plan.formato.alto}`
  );
}

// ─── main ────────────────────────────────────────────────────────────────────

const USO = `Uso: node manuales/video-ia-viral/scripts/plan-ia.mjs <orden> …
  nuevo NNN --plantilla A..I [--formato 1:1|9:16|4:5|16:9] [--fps 30] [--bpm N --tiempos 8 --golpe 0] [--planos N] [--forzar]
  tempo <pista|vídeo> [--min 70] [--max 190] [--fps 30] [--tiempos 8]
  rejilla --bpm N [--tiempos 8] [--fps 30] [--planos 12] [--golpe 0]
  revisar [plan.json] [--final] [--json]        (sin plan: el ejemplo de la skill)
  registrar <plan.json> <id> <archivo> --herramienta T --modelo M [--tipo clip|still|referencia] [--prompt "…"|--prompt-archivo f] [--semilla N] [--coste "…"] [--parametros '{…}'] [--referencias a,b]
  metraje <plan.json> [--salida remotion/src/proyectos/NNN/metraje-NNN.ts]`;

if (esMain(import.meta.url)) {
  const f = flags();
  const orden = f._[0];
  const ordenes = { nuevo: cmdNuevo, tempo: cmdTempo, rejilla: cmdRejilla, revisar: cmdRevisar, registrar: cmdRegistrar, metraje: cmdMetraje };
  if (!orden || f.help || !ordenes[orden]) {
    console.log(USO);
    process.exit(orden && !f.help ? 1 : 0);
  }
  await ordenes[orden](f);
}
