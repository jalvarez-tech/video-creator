#!/usr/bin/env node
/**
 * canal.mjs — el estado de un canal (ideas, piezas, reglas, avance al YPP) y la
 * puerta del paquete de publicación de cada pieza.
 *
 * Uso (desde la raíz del repo):
 *   node manuales/youtube-channel/scripts/canal.mjs nuevo <canal> --nicho <id> [--nombre "…"] [--idioma es]
 *   node manuales/youtube-channel/scripts/canal.mjs idea <canal> --titulo "…" --objeto "…" --categoria "…" --puntos 5,4,4,5,3,5 [--fuentes url,url]
 *   node manuales/youtube-channel/scripts/canal.mjs idea <canal> --elegir I003   (o --descartar I003)
 *   node manuales/youtube-channel/scripts/canal.mjs ideas <canal>
 *   node manuales/youtube-channel/scripts/canal.mjs pieza <canal> --nueva --idea I003 [--proyecto 012] [--formato short-60]
 *   node manuales/youtube-channel/scripts/canal.mjs pieza <canal> P001 --estado guion|voz|montaje|empaquetado|publicado|archivada [--si] [--url …]
 *   node manuales/youtube-channel/scripts/canal.mjs medir <canal> <tabla.csv>
 *   node manuales/youtube-channel/scripts/canal.mjs medir <canal> P001 --visto 82 --vistas 5400 --ctr 6.1 --retencion 41 --suscriptores 12
 *   node manuales/youtube-channel/scripts/canal.mjs medir <canal> --ypp --suscriptores 812 --horas 1530 --vistas-shorts 2400000
 *   node manuales/youtube-channel/scripts/canal.mjs regla <canal> --texto "…" --evidencia P001,P002 [--caduca AAAA-MM-DD] [--sustituye R002]
 *   node manuales/youtube-channel/scripts/canal.mjs tablero <canal> [--json]
 *   node manuales/youtube-channel/scripts/canal.mjs revisar <canal>
 *   node manuales/youtube-channel/scripts/canal.mjs paquete proyectos/NNN/publicar/paquete.json
 *   node manuales/youtube-channel/scripts/canal.mjs prueba
 *
 *   --fecha AAAA-MM-DD   en cualquier orden: «hoy» para el cálculo (días desde la publicación, caducidades).
 *
 * POR QUÉ UN JSON Y NO UN TABLERO EN MARKDOWN: el estado de un canal es lo que el
 * agente lee antes de proponer, escribir o medir. En prosa libre se pierden las
 * dos reglas que más canales salvan: no repetir el OBJETO de las 5 últimas piezas
 * y no sacar una regla de un solo vídeo. Aquí son comprobaciones, no buenas
 * intenciones. El archivo vive en `canales/<canal>/canal.json`, zona del usuario
 * (herramientas/zonas.mjs): nunca sale con el producto.
 *
 * POR QUÉ LAS PUERTAS PIDEN --si: pasar a «guion» (visto bueno), a «voz» (gasto
 * de una locución) y a «publicado» (subida) son decisiones del usuario
 * (AGENTS.md §5.6). El flag no lo comprueba nadie más que tú: es la constancia de
 * que el usuario dijo que sí, igual que el «--final» de los generadores.
 *
 * Solo librería estándar de Node (más ffprobe/ffmpeg para medir miniaturas).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { RAIZ, esMain, flags, log, abortar, leerJSON, escribirJSON, escribirAtomico, leerTexto, posix, ejecutar, binario, borrar } from "../../../herramientas/comun.mjs";

const ESTE = fileURLToPath(import.meta.url);
const SKILL = path.resolve(path.dirname(ESTE), "..");
let CARPETA_CANALES = path.join(RAIZ, "canales");

export const ESTADOS = ["tema", "guion", "voz", "montaje", "empaquetado", "publicado", "medido"];
const PUERTAS = { guion: "visto bueno del guion", voz: "gasto de la locución", publicado: "subida" };
const CRITERIOS = ["se entiende en 1 s", "tensión", "se puede mostrar", "universal", "fuente", "cambia de categoría"];
const UMBRAL_IDEA = 25;
const VENTANA_OBJETO = 5;
const MAX_REGLAS_RONDA = 3;
const CADUCIDAD_REGLA_DIAS = 90;

/**
 * Umbrales del YPP por fecha (verificados el 2026-12-10; ver monetizacion.md §2).
 * Son datos y no prosa para que el tablero cambie solo el 1-feb-2027.
 */
export const YPP = [
  { desde: "0000-01-01", nombre: "anuncios (YPP)", suscriptores: 1000, horas: 4000, vistasShorts: 10_000_000 },
  { desde: "2027-02-01", nombre: "anuncios (YPP, nuevos solicitantes)", suscriptores: 1000, horas: 8000, vistasShorts: 20_000_000 },
];
export const FAN_FUNDING = { nombre: "fan funding (YPP ampliado)", suscriptores: 500, subidas90: 3, horas: 3000, vistasShorts: 3_000_000 };

class ErrorCanal extends Error {}
const falla = (m) => { throw new ErrorCanal(m); };

// ─── utilidades ──────────────────────────────────────────────────────────────

export const normalizar = (s) =>
  String(s ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/^(el|la|los|las|un|una|the|a|an) /, "");

const hoyISO = () => new Date().toISOString().slice(0, 10);
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s ?? "")) && !Number.isNaN(Date.parse(s));
const dias = (desde, hasta) => Math.floor((Date.parse(hasta) - Date.parse(desde)) / 86_400_000);
const sumarDias = (f, n) => new Date(Date.parse(f) + n * 86_400_000).toISOString().slice(0, 10);
const lista = (v) => (v === undefined || v === true ? [] : String(v).split(",").map((x) => x.trim()).filter(Boolean));
const num = (v, nombre) => {
  if (v === undefined) return undefined;
  const n = Number(String(v).replace(",", "."));
  if (!Number.isFinite(n)) falla(`--${nombre} tiene que ser un número, no «${v}»`);
  return n;
};
const mediana = (xs) => {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const siguienteId = (prefijo, items) => {
  const max = items.reduce((m, x) => Math.max(m, Number(String(x.id).slice(prefijo.length)) || 0), 0);
  return prefijo + String(max + 1).padStart(3, "0");
};
export const idDeVideo = (url) => {
  const m = String(url ?? "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|\/embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};
const esShort = (formato) => /^(short|reel)/.test(String(formato ?? ""));

// ─── nichos (encabezado de nichos/<id>.md) ───────────────────────────────────

export function leerNichos(carpeta = path.join(SKILL, "nichos")) {
  const r = {};
  for (const f of fs.readdirSync(carpeta)) {
    if (!f.endsWith(".md") || f.startsWith("_") || f === "README.md") continue;
    const texto = leerTexto(path.join(carpeta, f));
    const m = texto.match(/^---\n([\s\S]*?)\n---/);
    if (!m) continue;
    const meta = {};
    for (const linea of m[1].split("\n")) {
      const kv = linea.match(/^([a-zA-Z]+):\s*(.*)$/);
      if (!kv) continue;
      const v = kv[2].trim();
      meta[kv[1]] = v.startsWith("[") ? v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean) : v;
    }
    if (meta.id) r[meta.id] = { ...meta, archivo: f };
  }
  return r;
}

// ─── canal.json ──────────────────────────────────────────────────────────────

const validarSlug = (slug) => {
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(String(slug ?? ""))) falla(`el canal es un nombre corto en minúsculas y con guiones (p. ej. «curiosidades-es»), no «${slug ?? ""}»`);
  return slug;
};
const rutaCanal = (slug) => path.join(CARPETA_CANALES, validarSlug(slug), "canal.json");
export function leerCanal(slug) {
  const p = rutaCanal(slug);
  if (!fs.existsSync(p)) falla(`no existe el canal «${slug}» (${posix(path.relative(RAIZ, p))}). Créalo con: canal.mjs nuevo ${slug} --nicho <id>`);
  return leerJSON(p);
}
const guardarCanal = (canal) => escribirJSON(rutaCanal(canal.slug), canal);

export function nuevo(slug, o = {}) {
  validarSlug(slug);
  const p = rutaCanal(slug);
  if (fs.existsSync(p)) falla(`el canal «${slug}» ya existe: no lo piso (${posix(path.relative(RAIZ, p))})`);
  const nichos = leerNichos();
  if (!o.nicho || !nichos[o.nicho]) falla(`--nicho tiene que ser uno de: ${Object.keys(nichos).join(", ")}`);
  if (nichos[o.nicho].ypp === "no") falla(`el nicho «${o.nicho}» está marcado como no monetizable (ypp: no)`);
  const base = leerJSON(path.join(SKILL, "plantillas", "canal-ejemplo.json"));
  const canal = {
    ...base,
    slug,
    nombre: o.nombre || slug,
    nicho: o.nicho,
    // La promesa y el público son del usuario: la plantilla trae los de un canal de ejemplo.
    promesa: "",
    publico: "",
    formatos: nichos[o.nicho].formatos || base.formatos,
    idioma: o.idioma || base.idioma,
    creado: o.fecha,
    ideas: [],
    piezas: [],
    reglas: [],
    ypp: { suscriptores: 0, horas12m: 0, vistasShorts90d: 0, fecha: o.fecha },
  };
  fs.mkdirSync(path.dirname(p), { recursive: true });
  escribirJSON(p, canal);
  return { canal, ruta: p, aviso: nichos[o.nicho].ypp === "riesgo" ? `el nicho «${o.nicho}» es de riesgo para monetizar: lee su ficha (nichos/${nichos[o.nicho].archivo}) con el usuario` : null };
}

// ─── ideas ───────────────────────────────────────────────────────────────────

/** Objetos de las últimas N piezas no archivadas, en orden de creación. */
const ultimasPiezas = (canal, excepto, n = VENTANA_OBJETO) =>
  canal.piezas.filter((p) => p.estado !== "archivada" && p.id !== excepto).slice(-n);

export function puntuarIdea(canal, idea) {
  const repetido = ultimasPiezas(canal).some((p) => normalizar(p.objeto) === normalizar(idea.objeto));
  const c7 = repetido ? 0 : 5;
  const total = idea.puntos.reduce((a, b) => a + b, 0) + c7;
  return { objetoNuevo: c7, total, eliminada: repetido };
}

export function idea(slug, o) {
  const canal = leerCanal(slug);
  if (o.elegir || o.descartar) {
    const id = o.elegir || o.descartar;
    const i = canal.ideas.find((x) => x.id === id) || falla(`no hay idea ${id} en «${slug}»`);
    if (o.elegir) {
      const p = puntuarIdea(canal, i);
      if (p.eliminada) falla(`la idea ${id} repite el objeto «${i.objeto}» de las ${VENTANA_OBJETO} últimas piezas: queda fuera`);
    }
    i.estado = o.elegir ? "elegida" : "descartada";
    i.fechaEstado = o.fecha;
    guardarCanal(canal);
    return { idea: i };
  }
  for (const k of ["titulo", "objeto", "categoria"]) if (!o[k] || o[k] === true) falla(`falta --${k}`);
  const puntos = lista(o.puntos).map(Number);
  if (puntos.length !== CRITERIOS.length || puntos.some((x) => !Number.isInteger(x) || x < 1 || x > 5))
    falla(`--puntos son ${CRITERIOS.length} notas de 1 a 5, separadas por comas, en este orden: ${CRITERIOS.join(" · ")} (el 7.º, objeto nuevo, lo calcula el script)`);
  const nueva = { id: siguienteId("I", canal.ideas), titulo: o.titulo, objeto: o.objeto, categoria: o.categoria, puntos, fuentes: lista(o.fuentes), estado: "propuesta", fecha: o.fecha };
  const p = puntuarIdea(canal, nueva);
  Object.assign(nueva, { total: p.total, eliminada: p.eliminada });
  const anterior = ultimasPiezas(canal).at(-1);
  const avisos = [];
  if (p.eliminada) avisos.push(`repite el objeto «${o.objeto}» de las ${VENTANA_OBJETO} últimas piezas: queda fuera (criterio 7)`);
  if (anterior && normalizar(anterior.categoria) === normalizar(o.categoria)) avisos.push(`misma categoría que la última pieza (${anterior.id}, «${anterior.categoria}»)`);
  if (!nueva.fuentes.length) avisos.push("sin fuentes: el criterio «fuente» pide 3 números con fuente antes del guion");
  canal.ideas.push(nueva);
  guardarCanal(canal);
  return { idea: nueva, avisos };
}

export const rankingIdeas = (canal) =>
  canal.ideas
    .filter((i) => i.estado === "propuesta")
    .map((i) => ({ ...i, ...puntuarIdea(canal, i) }))
    .sort((a, b) => b.total - a.total);

// ─── piezas ──────────────────────────────────────────────────────────────────

export function pieza(slug, id, o) {
  const canal = leerCanal(slug);
  if (o.nueva) {
    const i = canal.ideas.find((x) => x.id === o.idea) || falla(`--idea tiene que ser el id de una idea del canal (p. ej. I001), no «${o.idea ?? ""}»`);
    const p = puntuarIdea(canal, i);
    if (p.eliminada) falla(`la idea ${i.id} repite el objeto «${i.objeto}» de las ${VENTANA_OBJETO} últimas piezas`);
    if (o.proyecto !== undefined && !/^\d{3}$/.test(String(o.proyecto))) falla(`--proyecto son tres dígitos (p. ej. 012), no «${o.proyecto}»`);
    const nueva = {
      id: siguienteId("P", canal.piezas), idea: i.id, titulo: i.titulo, objeto: i.objeto, categoria: i.categoria,
      formato: o.formato || canal.formatos?.[0] || "short-60", proyecto: o.proyecto ? String(o.proyecto) : null,
      estado: "tema", historial: [{ estado: "tema", fecha: o.fecha }], url: null, publicado: null, metricas: [], veredicto: null,
    };
    i.estado = "elegida";
    canal.piezas.push(nueva);
    guardarCanal(canal);
    return { pieza: nueva };
  }
  const pz = canal.piezas.find((x) => x.id === id) || falla(`no hay pieza «${id ?? ""}» en «${slug}»`);
  const destino = o.estado;
  if (!destino || destino === true) falla("falta --estado");
  if (destino === "medido") falla("«medido» lo pone `canal.mjs medir` cuando la pieza tiene ≥ 3 días y métricas");
  if (destino !== "archivada" && !ESTADOS.includes(destino)) falla(`--estado tiene que ser uno de ${ESTADOS.filter((e) => e !== "medido").join(", ")} o archivada`);
  const avisos = [];
  if (destino !== "archivada") {
    const de = ESTADOS.indexOf(pz.estado), a = ESTADOS.indexOf(destino);
    if (pz.estado === "archivada") falla(`${pz.id} está archivada`);
    if (a > de + 1) falla(`${pz.id} está en «${pz.estado}»: el siguiente paso es «${ESTADOS[de + 1]}», no «${destino}» (no se saltan puertas)`);
    if (a <= de) avisos.push(`${pz.id} vuelve de «${pz.estado}» a «${destino}» (retrabajo)`);
    if (a === de + 1 && PUERTAS[destino] && o.si !== true) falla(`pasar a «${destino}» es una puerta humana (${PUERTAS[destino]}): repite con --si cuando el usuario haya dicho que sí`);
    if (destino === "publicado") {
      if (!idDeVideo(o.url)) falla("para «publicado» hace falta --url con el enlace del vídeo (youtube.com/watch?v=…, youtu.be/… o /shorts/…)");
      pz.url = o.url;
      pz.publicado = o.fecha;
    }
  }
  pz.estado = destino;
  pz.historial.push({ estado: destino, fecha: o.fecha });
  guardarCanal(canal);
  return { pieza: pz, avisos };
}

// ─── medir ───────────────────────────────────────────────────────────────────

/** CSV con comillas (RFC 4180), separador «,» o «;» detectado en la cabecera. */
export function parsearCSV(texto) {
  const t = texto.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((x) => x.trim() !== ""));
}

/** Cabeceras del CSV de Studio, en español y en inglés (normalizadas). */
const COLUMNAS = {
  id: ["contenido", "content", "id del video", "video id"],
  titulo: ["titulo del video", "video title", "titulo"],
  vistas: ["visualizaciones", "views", "vistas"],
  horas: ["tiempo de visualizacion horas", "watch time hours"],
  suscriptores: ["suscriptores", "subscribers"],
  impresiones: ["impresiones", "impressions"],
  ctr: ["porcentaje de clics de las impresiones", "impressions click through rate", "ctr de las impresiones"],
  pmv: ["porcentaje medio visto", "average percentage viewed", "porcentaje promedio visto"],
  dmv: ["duracion media de las visualizaciones", "average view duration", "duracion promedio de la visualizacion"],
  visto: ["visto frente a deslizado", "viewed vs swiped away", "se quedaron a ver", "stayed to watch"],
};
const aSegundos = (s) => {
  const p = String(s ?? "").trim().split(":").map(Number);
  if (p.some((x) => !Number.isFinite(x)) || !p.length) return undefined;
  return p.reduce((a, b) => a * 60 + b, 0);
};
const aNumero = (s) => {
  if (s === undefined || String(s).trim() === "") return undefined;
  let v = String(s).trim().replace(/%$/, "").replace(/\s/g, "");
  // Studio exporta según el idioma de la cuenta: «10.500» y «72,5» en español, «10,500» y «72.5» en inglés.
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)) v = v.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, "");
  else if (/^-?\d+,\d+$/.test(v)) v = v.replace(",", ".");
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

export function leerTablaStudio(texto) {
  const [cab, ...filas] = parsearCSV(texto);
  const norm = cab.map(normalizar);
  const col = {};
  for (const [k, alias] of Object.entries(COLUMNAS)) {
    const i = norm.findIndex((h) => alias.some((a) => h === a || h.startsWith(a)));
    if (i >= 0) col[k] = i;
  }
  if (col.id === undefined && col.titulo === undefined) falla("el CSV no tiene ni la columna del ID del vídeo («Contenido»/«Content») ni la del título: ¿es la «Tabla de datos» de Studio?");
  return filas
    .map((f) => {
      const g = (k) => (col[k] === undefined ? undefined : f[col[k]]);
      return {
        id: g("id")?.trim(), titulo: g("titulo")?.trim(),
        vistas: aNumero(g("vistas")), horas: aNumero(g("horas")), suscriptores: aNumero(g("suscriptores")),
        impresiones: aNumero(g("impresiones")), ctr: aNumero(g("ctr")), retencion: aNumero(g("pmv")),
        duracionMedia: aSegundos(g("dmv")), visto: aNumero(g("visto")),
      };
    })
    .filter((r) => r.id && !/^total/i.test(r.id));
}

export function veredicto(pz, m, medianaVistas) {
  if (m.dias < 3) return null;
  const vistasAltas = medianaVistas && m.vistas !== undefined && m.vistas >= 3 * medianaVistas;
  if (esShort(pz.formato)) {
    if (m.visto !== undefined) return m.visto > 85 || vistasAltas ? "REVENTÓ" : m.visto >= 70 ? "NORMAL" : "FALLÓ";
    return vistasAltas ? "REVENTÓ" : null;
  }
  if (vistasAltas || (m.ctr >= 10 && m.retencion >= 50)) return "REVENTÓ";
  if ((m.ctr !== undefined && m.ctr < 5) || (m.retencion !== undefined && m.retencion < 35)) return "FALLÓ";
  return m.ctr !== undefined || m.retencion !== undefined ? "NORMAL" : null;
}

function registrarMedida(canal, pz, datos, fecha) {
  if (!pz.publicado) falla(`${pz.id} no está publicada: no hay nada que medir`);
  const limpio = Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined));
  const m = { fecha, dias: dias(pz.publicado, fecha), ...limpio };
  delete m.id; delete m.titulo;
  const otras = canal.piezas.filter((p) => p.id !== pz.id && esShort(p.formato) === esShort(pz.formato)).map((p) => p.metricas?.at(-1)?.vistas);
  const med = otras.filter((x) => x !== undefined).length >= 3 ? mediana(otras) : null;
  m.veredicto = veredicto(pz, m, med);
  pz.metricas = (pz.metricas || []).filter((x) => x.fecha !== fecha);
  pz.metricas.push(m);
  if (m.veredicto) {
    pz.veredicto = m.veredicto;
    if (pz.estado === "publicado") { pz.estado = "medido"; pz.historial.push({ estado: "medido", fecha }); }
  }
  return m;
}

export function medir(slug, objetivo, o) {
  const canal = leerCanal(slug);
  const resultado = { medidas: [], sinCasar: [] };
  if (o.ypp) {
    canal.ypp = {
      suscriptores: num(o.suscriptores, "suscriptores") ?? canal.ypp?.suscriptores ?? 0,
      horas12m: num(o.horas, "horas") ?? canal.ypp?.horas12m ?? 0,
      vistasShorts90d: num(o["vistas-shorts"], "vistas-shorts") ?? canal.ypp?.vistasShorts90d ?? 0,
      fecha: o.fecha,
    };
    guardarCanal(canal);
    return { ...resultado, ypp: canal.ypp };
  }
  if (objetivo && /\.(csv|tsv|txt)$/i.test(objetivo)) {
    const filas = leerTablaStudio(leerTexto(path.resolve(objetivo)));
    for (const f of filas) {
      const pz = canal.piezas.find((p) => (p.url && idDeVideo(p.url) === f.id) || (f.titulo && normalizar(p.tituloPublicado || p.titulo) === normalizar(f.titulo)));
      if (!pz || !pz.publicado) { resultado.sinCasar.push(f.titulo || f.id); continue; }
      resultado.medidas.push({ pieza: pz.id, ...registrarMedida(canal, pz, f, o.fecha) });
    }
  } else {
    const pz = canal.piezas.find((p) => p.id === objetivo) || falla(`no hay pieza «${objetivo ?? ""}»: pasa un id (P001) o el CSV de Studio`);
    const datos = {
      visto: num(o.visto, "visto"), vistas: num(o.vistas, "vistas"), ctr: num(o.ctr, "ctr"),
      retencion: num(o.retencion, "retencion"), suscriptores: num(o.suscriptores, "suscriptores"), horas: num(o.horas, "horas"),
    };
    if (Object.values(datos).every((v) => v === undefined)) falla("sin datos: --visto, --vistas, --ctr, --retencion, --suscriptores o --horas");
    resultado.medidas.push({ pieza: pz.id, ...registrarMedida(canal, pz, datos, o.fecha) });
  }
  guardarCanal(canal);
  return resultado;
}

// ─── reglas ──────────────────────────────────────────────────────────────────

export function regla(slug, o) {
  const canal = leerCanal(slug);
  if (!o.texto || o.texto === true) falla("falta --texto (una acción comprobable: «el fotograma 0 enseña el objeto entero»)");
  const evidencia = lista(o.evidencia);
  for (const e of evidencia) {
    const pz = canal.piezas.find((p) => p.id === e) || falla(`--evidencia: no hay pieza ${e}`);
    if (!pz.veredicto) falla(`--evidencia: ${e} todavía no tiene veredicto (mídela a los ≥ 3 días)`);
  }
  if (new Set(evidencia).size < 2) falla("una regla necesita al menos 2 piezas que la apoyen: nunca se saca de un solo vídeo");
  const deHoy = canal.reglas.filter((r) => r.desde === o.fecha && !r.sustituidaPor).length;
  if (deHoy >= MAX_REGLAS_RONDA) falla(`ya hay ${deHoy} reglas nuevas con fecha ${o.fecha}: máximo ${MAX_REGLAS_RONDA} por ronda`);
  if (o.caduca !== undefined && !esFecha(o.caduca)) falla(`--caduca es una fecha AAAA-MM-DD, no «${o.caduca}»`);
  const nueva = { id: siguienteId("R", canal.reglas), texto: o.texto, n: new Set(evidencia).size, evidencia: [...new Set(evidencia)], desde: o.fecha, caduca: o.caduca || sumarDias(o.fecha, CADUCIDAD_REGLA_DIAS) };
  if (o.sustituye) {
    const vieja = canal.reglas.find((r) => r.id === o.sustituye) || falla(`--sustituye: no hay regla ${o.sustituye}`);
    vieja.sustituidaPor = nueva.id;
  }
  canal.reglas.push(nueva);
  guardarCanal(canal);
  return { regla: nueva };
}

// ─── tablero ─────────────────────────────────────────────────────────────────

export function umbralYPP(fecha) {
  return YPP.filter((u) => u.desde <= fecha).at(-1);
}

export function tablero(slug, o) {
  const canal = leerCanal(slug);
  const nichos = leerNichos();
  const u = umbralYPP(o.fecha);
  const y = canal.ypp || {};
  const pct = (a, b) => Math.min(100, Math.round(((a || 0) / b) * 1000) / 10);
  const publicadas90 = canal.piezas.filter((p) => p.publicado && dias(p.publicado, o.fecha) <= 90).length;
  return {
    canal: { slug: canal.slug, nombre: canal.nombre, nicho: canal.nicho, ypp: nichos[canal.nicho]?.ypp ?? "?", promesa: canal.promesa, formato: canal.formato },
    avance: {
      umbral: u.nombre,
      suscriptores: { valor: y.suscriptores || 0, meta: u.suscriptores, pct: pct(y.suscriptores, u.suscriptores) },
      horas: { valor: y.horas12m || 0, meta: u.horas, pct: pct(y.horas12m, u.horas) },
      vistasShorts: { valor: y.vistasShorts90d || 0, meta: u.vistasShorts, pct: pct(y.vistasShorts90d, u.vistasShorts) },
      fanFunding: (y.suscriptores || 0) >= FAN_FUNDING.suscriptores && publicadas90 >= FAN_FUNDING.subidas90 && ((y.horas12m || 0) >= FAN_FUNDING.horas || (y.vistasShorts90d || 0) >= FAN_FUNDING.vistasShorts),
      cambio2027: o.fecha < "2027-02-01" ? "desde el 1-feb-2027 los nuevos solicitantes necesitan 8.000 h o 20 M de vistas de Shorts" : null,
      fechaDatos: y.fecha || null,
    },
    ideas: rankingIdeas(canal).filter((i) => !i.eliminada).slice(0, 3),
    piezas: ESTADOS.concat("archivada").map((e) => ({ estado: e, puerta: PUERTAS[ESTADOS[ESTADOS.indexOf(e) + 1]] || null, piezas: canal.piezas.filter((p) => p.estado === e).map((p) => ({ id: p.id, titulo: p.titulo, proyecto: p.proyecto, veredicto: p.veredicto })) })).filter((g) => g.piezas.length),
    porMedir: canal.piezas.filter((p) => p.estado === "publicado" && dias(p.publicado, o.fecha) >= 3).map((p) => p.id),
    reglas: canal.reglas.filter((r) => !r.sustituidaPor && r.caduca >= o.fecha),
  };
}

function imprimirTablero(t) {
  log.titulo(`Canal «${t.canal.nombre}» · nicho ${t.canal.nicho} (YPP: ${t.canal.ypp})`);
  if (t.canal.promesa) log.info(`Promesa: ${t.canal.promesa}`);
  const a = t.avance;
  console.log(`\nAvance hacia ${a.umbral}${a.fechaDatos ? ` (datos del ${a.fechaDatos})` : " (sin datos: canal.mjs medir <canal> --ypp …)"}`);
  console.log(`  suscriptores  ${a.suscriptores.valor} / ${a.suscriptores.meta} (${a.suscriptores.pct} %)`);
  console.log(`  horas 12 m    ${a.horas.valor} / ${a.horas.meta} (${a.horas.pct} %)   o`);
  console.log(`  Shorts 90 d   ${a.vistasShorts.valor.toLocaleString("es")} / ${a.vistasShorts.meta.toLocaleString("es")} (${a.vistasShorts.pct} %)`);
  console.log(`  fan funding   ${a.fanFunding ? "cumplido" : "todavía no"}`);
  if (a.cambio2027) log.aviso(a.cambio2027);
  console.log("\nMejores ideas propuestas");
  if (!t.ideas.length) console.log("  (ninguna: canal.mjs idea <canal> …)");
  for (const i of t.ideas) console.log(`  ${i.id}  ${i.total}/35${i.total < UMBRAL_IDEA ? " (bajo el umbral de 25)" : ""}  ${i.titulo}  [${i.objeto} · ${i.categoria}]`);
  console.log("\nPiezas");
  if (!t.piezas.length) console.log("  (ninguna)");
  for (const g of t.piezas) {
    console.log(`  ${g.estado}${g.puerta ? `  → siguiente puerta: ${g.puerta}` : ""}`);
    for (const p of g.piezas) console.log(`    ${p.id}${p.proyecto ? ` (proyecto ${p.proyecto})` : ""}  ${p.titulo}${p.veredicto ? `  · ${p.veredicto}` : ""}`);
  }
  if (t.porMedir.length) log.aviso(`por medir (≥ 3 días publicadas): ${t.porMedir.join(", ")}`);
  console.log("\nReglas vigentes");
  if (!t.reglas.length) console.log("  (ninguna todavía)");
  for (const r of t.reglas) console.log(`  ${r.id}  ${r.texto}  (n=${r.n}, hasta ${r.caduca})`);
}

// ─── revisar ─────────────────────────────────────────────────────────────────

export function revisar(slug, o) {
  const canal = leerCanal(slug);
  const errores = [], avisos = [];
  const nichos = leerNichos();
  if (canal.slug !== slug) errores.push(`canal.json dice slug «${canal.slug}» pero la carpeta es «${slug}»`);
  const n = nichos[canal.nicho];
  if (!n) errores.push(`el nicho «${canal.nicho}» no existe en manuales/youtube-channel/nichos/`);
  else if (n.ypp === "no") errores.push(`el nicho «${canal.nicho}» no es monetizable (ypp: no)`);
  else if (n.ypp === "riesgo") avisos.push(`nicho de riesgo para monetizar: repasa las defensas de nichos/${n.archivo}`);
  if (!String(canal.promesa ?? "").trim()) avisos.push("sin «promesa»: es lo que leen el público y el revisor del YPP; lo que se sale de ella rinde menos");
  if (typeof canal.paraNinos !== "boolean") errores.push("«paraNinos» tiene que ser true o false (politicas.md §5): decláralo a conciencia");
  for (const k of ["ideas", "piezas", "reglas"]) if (!Array.isArray(canal[k])) errores.push(`«${k}» tiene que ser una lista`);
  if (errores.length) return { errores, avisos };

  const ids = new Set();
  const vivas = canal.piezas.filter((p) => p.estado !== "archivada");
  canal.piezas.forEach((p) => {
    if (ids.has(p.id)) errores.push(`pieza repetida: ${p.id}`);
    ids.add(p.id);
    if (p.estado !== "archivada" && !ESTADOS.includes(p.estado)) errores.push(`${p.id}: estado desconocido «${p.estado}»`);
    if (["publicado", "medido"].includes(p.estado) && (!idDeVideo(p.url) || !esFecha(p.publicado))) errores.push(`${p.id}: está «${p.estado}» sin URL o sin fecha de publicación`);
    if (p.estado === "medido" && !p.veredicto) errores.push(`${p.id}: «medido» sin veredicto`);
  });
  vivas.forEach((p, i) => {
    const previas = vivas.slice(Math.max(0, i - VENTANA_OBJETO), i);
    const choque = previas.find((q) => normalizar(q.objeto) === normalizar(p.objeto));
    if (choque) {
      const yaFuera = ["publicado", "medido"].includes(p.estado);
      (yaFuera ? avisos : errores).push(`${p.id} repite el objeto «${p.objeto}» de ${choque.id} (dentro de las ${VENTANA_OBJETO} anteriores)${yaFuera ? ": ya está publicada, que no vuelva a pasar" : ""}`);
    }
    if (i > 0 && normalizar(vivas[i - 1].categoria) === normalizar(p.categoria)) avisos.push(`${p.id} tiene la misma categoría que ${vivas[i - 1].id} («${p.categoria}»)`);
  });

  const publicadas = canal.piezas.filter((p) => esFecha(p.publicado));
  const semana = publicadas.filter((p) => dias(p.publicado, o.fecha) < 7 && dias(p.publicado, o.fecha) >= 0).length;
  const cad = canal.cadencia || {};
  const maxSemana = ((cad.largosSemana || 0) + (cad.shortsSemana || 0)) * 1.5;
  if (maxSemana > 0 && semana > maxSemana) avisos.push(`${semana} piezas publicadas en 7 días, más de 1,5 veces la cadencia del canal: el volumen de plantilla es lo que vigila la política de contenido inauténtico`);
  const porDia = {};
  publicadas.forEach((p) => { porDia[p.publicado] = (porDia[p.publicado] || 0) + 1; });
  for (const [d, c] of Object.entries(porDia)) if (c >= 3) avisos.push(`${c} piezas publicadas el ${d}: repártelas`);

  const porRonda = {};
  canal.reglas.forEach((r) => {
    if (!r.n || r.n < 2) errores.push(`${r.id}: una regla con n=${r.n ?? 0} (hacen falta ≥ 2 piezas)`);
    if (!r.sustituidaPor && esFecha(r.caduca) && r.caduca < o.fecha) avisos.push(`${r.id} caducó el ${r.caduca}: renuévala con datos nuevos o retírala`);
    if (!r.sustituidaPor) porRonda[r.desde] = (porRonda[r.desde] || 0) + 1;
  });
  for (const [d, c] of Object.entries(porRonda)) if (c > MAX_REGLAS_RONDA) avisos.push(`${c} reglas del ${d}: máximo ${MAX_REGLAS_RONDA} por ronda`);
  const porMedir = canal.piezas.filter((p) => p.estado === "publicado" && dias(p.publicado, o.fecha) >= 3).map((p) => p.id);
  if (porMedir.length) avisos.push(`por medir: ${porMedir.join(", ")}`);
  return { errores, avisos };
}

// ─── paquete ─────────────────────────────────────────────────────────────────

const largoTexto = (s) => [...String(s ?? "")].length;
export const marcaTiempo = (seg, conHoras) => {
  const s = Math.round(seg), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
  return conHoras ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m + h * 60}:${r}`;
};
const segundosDe = (t) => (typeof t === "number" ? t : aSegundos(t));

/** Lo que YouTube cuenta en las etiquetas: comas entre ellas y comillas en las que llevan espacios. */
export const largoEtiquetas = (tags) => tags.reduce((a, t) => a + largoTexto(t) + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);

function sondear(archivo) {
  const r = ejecutar("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", archivo]);
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    return { ancho: j.streams?.[0]?.width, alto: j.streams?.[0]?.height, duracion: Number(j.format?.duration) || undefined };
  } catch { return null; }
}

export function armarDescripcion(pq, duracion) {
  const bloques = [];
  if (pq.gancho) bloques.push(pq.gancho);
  if (pq.resumen) bloques.push(pq.resumen);
  if (pq.formato === "largo" && pq.capitulos?.length) {
    const conHoras = (duracion ?? 0) >= 3600;
    bloques.push(pq.capitulos.map((c) => `${marcaTiempo(segundosDe(c.t), conHoras)} ${c.titulo}`).join("\n"));
  }
  if (pq.cta) bloques.push(pq.cta);
  if (pq.enlaces?.length) bloques.push(pq.enlaces.map((e) => `${e.texto}: ${e.url}${e.afiliado ? " (enlace de afiliado)" : ""}`).join("\n"));
  if (pq.avisos?.length) bloques.push(pq.avisos.join("\n"));
  if (pq.creditos?.length) bloques.push(["Créditos:", ...pq.creditos].join("\n"));
  if (pq.hashtags?.length) bloques.push(pq.hashtags.join(" "));
  return bloques.join("\n\n") + "\n";
}

export function paquete(archivo, o = {}) {
  const ruta = path.resolve(archivo);
  if (!fs.existsSync(ruta)) falla(`no existe ${archivo}`);
  const pq = leerJSON(ruta);
  const dir = path.dirname(ruta);
  const errores = [], avisos = [], info = [];
  const desdeRaizORel = (p) => (path.isAbsolute(p) ? p : fs.existsSync(path.join(RAIZ, p)) ? path.join(RAIZ, p) : path.join(dir, p));

  if (!["short", "largo"].includes(pq.formato)) errores.push("«formato» tiene que ser «short» o «largo»");
  // Duración: la del vídeo si está, si no la declarada.
  let duracion = typeof pq.duracion === "number" ? pq.duracion : undefined;
  if (pq.video) {
    const v = desdeRaizORel(pq.video);
    if (!fs.existsSync(v)) errores.push(`«video» no existe: ${pq.video}`);
    else {
      const s = binario("ffprobe") ? sondear(v) : null;
      if (!s) avisos.push("no pude medir el vídeo con ffprobe (node herramientas/setup.mjs)");
      else {
        duracion = s.duracion ?? duracion;
        if (pq.formato === "short" && s.ancho > s.alto) errores.push(`un Short es vertical o cuadrado; el vídeo es ${s.ancho}×${s.alto}`);
      }
    }
  }
  if (pq.formato === "short" && duracion > 180) errores.push(`un Short dura como mucho 3 min; este dura ${Math.round(duracion)} s`);
  if (pq.formato === "largo" && duracion !== undefined && duracion < 480) info.push("menos de 8 min: sin anuncios a mitad de vídeo (no estires el guion para llegar)");

  // Título
  const titulo = String(pq.titulo ?? "");
  if (!largoTexto(titulo)) errores.push("falta «titulo»");
  if (largoTexto(titulo) > 100) errores.push(`el título tiene ${largoTexto(titulo)} caracteres (máximo 100)`);
  if (/[<>]/.test(titulo)) errores.push("YouTube no admite «<» ni «>» en el título");
  const mayusculas = (titulo.match(/\b\p{Lu}{2,}\b/gu) || []).filter((w) => !/^\d+$/.test(w));
  if (mayusculas.length > 3) avisos.push(`${mayusculas.length} palabras en MAYÚSCULAS en el título (máximo 2-3)`);
  if (pq.palabraClave) {
    const pc = normalizar(pq.palabraClave);
    if (!normalizar([...titulo].slice(0, 60).join("")).includes(pc)) avisos.push(`la palabra clave «${pq.palabraClave}» no está en los primeros 60 caracteres del título`);
    if (!normalizar(pq.gancho).includes(pc)) avisos.push("la palabra clave no está en el gancho (primera línea de la descripción)");
  }
  if (!pq.gancho) avisos.push("sin «gancho»: la primera línea de la descripción es lo único que se ve antes de «más»");

  // Capítulos
  const caps = pq.capitulos || [];
  if (pq.formato === "short" && caps.length) avisos.push("los Shorts no tienen capítulos: se ignoran");
  if (pq.formato === "largo") {
    if (!caps.length) avisos.push("sin capítulos: salen de las secciones del guion (guiones.md §4) y ayudan en la búsqueda");
    else {
      const t = caps.map((c) => segundosDe(c.t));
      if (t.some((x) => x === undefined)) errores.push("capítulos: cada «t» es un número de segundos o «M:SS»");
      else {
        if (t[0] !== 0) errores.push("capítulos: el primero tiene que empezar en 0:00");
        if (caps.length < 3) errores.push(`capítulos: hacen falta al menos 3 (hay ${caps.length})`);
        for (let i = 0; i < t.length; i++) {
          const fin = i + 1 < t.length ? t[i + 1] : duracion;
          if (i + 1 < t.length && t[i + 1] <= t[i]) errores.push(`capítulos: «${caps[i + 1].titulo}» no va después de «${caps[i].titulo}»`);
          else if (fin !== undefined && fin - t[i] < 10) errores.push(`capítulos: «${caps[i].titulo}» dura ${Math.round(fin - t[i])} s (mínimo 10)`);
          if (!String(caps[i].titulo ?? "").trim()) errores.push(`capítulos: el ${i + 1}.º no tiene título`);
        }
        if (duracion !== undefined && t.at(-1) >= duracion) errores.push("capítulos: el último empieza después del final del vídeo");
      }
    }
  }

  // Hashtags y etiquetas
  const hs = pq.hashtags || [];
  const malos = hs.filter((h) => !/^#[\p{L}\p{N}_]+$/u.test(h));
  if (malos.length) errores.push(`hashtags mal formados (empiezan por # y no llevan espacios): ${malos.join(", ")}`);
  if (hs.length > 60) errores.push(`${hs.length} hashtags: con más de 60 YouTube los ignora todos`);
  else if (hs.length > 15) avisos.push(`${hs.length} hashtags: más de 15 se ignoran`);
  else if (hs.length < 3 || hs.length > 5) avisos.push(`${hs.length} hashtags: lo eficaz son 3-5 (los 3 primeros salen sobre el título)`);
  const tags = pq.etiquetas || [];
  const lt = largoEtiquetas(tags);
  if (lt > 500) errores.push(`las etiquetas suman ${lt} caracteres (máximo 500, contando comas y comillas)`);

  // Enlaces
  for (const e of pq.enlaces || []) if (!/^https?:\/\//.test(String(e.url))) errores.push(`enlace sin http(s): «${e.texto}»`);

  // Casillas
  if (typeof pq.paraNinos !== "boolean") errores.push("«paraNinos» tiene que ser true o false: es una declaración legal (politicas.md §5)");
  if (!["no-aplica", "marcar"].includes(pq.etiquetaIA)) errores.push("«etiquetaIA» tiene que ser «no-aplica» o «marcar» (politicas.md §3)");
  if (pq.sinteticoRealista === true && pq.etiquetaIA !== "marcar") errores.push("hay planos generados realistas («sinteticoRealista»): «etiquetaIA» tiene que ser «marcar»");
  if (pq.etiquetaIA === "marcar") info.push("Studio: marca «Contenido alterado o sintético» = Sí al subir");
  if (pq.contenidoPagado === true) info.push("Studio: marca «Promoción pagada» al subir");
  if (pq.contenidoPagado !== undefined && typeof pq.contenidoPagado !== "boolean") errores.push("«contenidoPagado» tiene que ser true o false");
  if (!pq.idioma) avisos.push("sin «idioma»");

  // Descripción
  const descripcion = armarDescripcion(pq, duracion);
  if (largoTexto(descripcion) > 5000) errores.push(`la descripción tiene ${largoTexto(descripcion)} caracteres (máximo 5.000)`);
  if (/[<>]/.test(descripcion)) errores.push("YouTube no admite «<» ni «>» en la descripción");

  // Miniaturas
  const minis = pq.miniaturas || [];
  const vistas = [];
  if (pq.formato === "largo" && !minis.length) errores.push("un vídeo largo necesita miniatura (1280×720, ≤ 2 MB)");
  if (pq.formato === "short" && minis.length) info.push("Shorts: la portada se elige al subir desde la app; en el feed manda el fotograma 0");
  if (minis.length > 3) avisos.push("más de 3 miniaturas: «Probar y comparar» admite 3");
  for (const m of minis) {
    const p = desdeRaizORel(m);
    if (!fs.existsSync(p)) { errores.push(`no existe la miniatura ${m}`); continue; }
    if (!/\.(jpe?g|png|gif|bmp)$/i.test(p)) errores.push(`${m}: formato no admitido (JPG o PNG)`);
    const peso = fs.statSync(p).size;
    if (peso > 2 * 1024 * 1024) errores.push(`${m}: pesa ${(peso / 1048576).toFixed(2)} MB (máximo 2 MB)`);
    if (!binario("ffprobe")) { avisos.push("sin ffprobe: no mido las miniaturas"); continue; }
    const s = sondear(p);
    if (!s?.ancho) { errores.push(`${m}: no pude leer la imagen`); continue; }
    if (s.ancho < 640) errores.push(`${m}: ${s.ancho}×${s.alto}, el mínimo es 640 de ancho`);
    if (Math.abs(s.ancho / s.alto - 16 / 9) > 0.02) avisos.push(`${m}: ${s.ancho}×${s.alto} no es 16:9`);
    else if (s.ancho !== 1280) info.push(`${m}: ${s.ancho}×${s.alto} (lo recomendado es 1280×720)`);
    // La versión de 168×94 es la de la lista de sugeridos en el móvil: si ahí no se entiende, no sirve.
    // En JPG: un PNG que sale de ffmpeg con su etiqueta de color se ve más oscuro en el navegador.
    const pequena = p.replace(/\.[^.]+$/, "-168x94.jpg");
    if (o.sinVistas) continue;
    const r = ejecutar("ffmpeg", ["-v", "error", "-y", "-i", p, "-vf", "scale=168:94:flags=lanczos", "-frames:v", "1", "-q:v", "3", pequena]);
    if (r.status === 0) vistas.push(posix(path.relative(RAIZ, pequena)));
    else avisos.push(`${m}: no pude hacer la versión de 168×94`);
  }

  const salida = path.join(dir, "descripcion.txt");
  if (!errores.length) escribirAtomico(salida, descripcion);
  return { errores, avisos, info, descripcion, salida: errores.length ? null : salida, vistas, duracion };
}

// ─── autoprueba ──────────────────────────────────────────────────────────────

export function prueba() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "canal-prueba-"));
  const antes = CARPETA_CANALES;
  CARPETA_CANALES = path.join(tmp, "canales");
  try {
    const F = (d) => ({ fecha: d });
    // nuevo
    const { canal } = nuevo("prueba-es", { nicho: "que-pasaria-si", nombre: "Prueba", ...F("2026-12-01") });
    assert.equal(canal.piezas.length, 0);
    assert.throws(() => nuevo("prueba-es", { nicho: "que-pasaria-si", ...F("2026-12-01") }), /ya existe/);
    assert.throws(() => nuevo("otro", { nicho: "no-existe", ...F("2026-12-01") }), /--nicho/);
    assert.throws(() => nuevo("Mal Nombre", { nicho: "que-pasaria-si", ...F("2026-12-01") }), /minúsculas/);
    // ideas y piezas: el objeto no se repite en las 5 últimas
    const i1 = idea("prueba-es", { titulo: "¿Qué pasa si el Sol se apaga?", objeto: "el Sol", categoria: "espacio", puntos: "5,5,4,5,4,5", fuentes: "https://example.org/a", ...F("2026-12-01") }).idea;
    assert.equal(i1.total, 33);
    assert.throws(() => idea("prueba-es", { titulo: "x", objeto: "y", categoria: "z", puntos: "5,5,5", ...F("2026-12-01") }), /--puntos/);
    const p1 = pieza("prueba-es", null, { nueva: true, idea: i1.id, proyecto: "012", formato: "short-60", ...F("2026-12-01") }).pieza;
    assert.equal(p1.estado, "tema");
    const i2 = idea("prueba-es", { titulo: "El Sol, parte 2", objeto: "sol", categoria: "espacio", puntos: "5,5,5,5,5,5", ...F("2026-12-02") });
    assert.equal(i2.idea.eliminada, true);
    assert.ok(i2.avisos.some((a) => /misma categoría/.test(a)));
    assert.throws(() => pieza("prueba-es", null, { nueva: true, idea: i2.idea.id, ...F("2026-12-02") }), /repite el objeto/);
    // puertas: no se saltan y las humanas piden --si
    assert.throws(() => pieza("prueba-es", p1.id, { estado: "voz", ...F("2026-12-02") }), /no se saltan/);
    assert.throws(() => pieza("prueba-es", p1.id, { estado: "guion", ...F("2026-12-02") }), /--si/);
    for (const e of ["guion", "voz", "montaje", "empaquetado"]) pieza("prueba-es", p1.id, { estado: e, si: true, ...F("2026-12-02") });
    assert.throws(() => pieza("prueba-es", p1.id, { estado: "publicado", si: true, url: "https://example.org", ...F("2026-12-03") }), /--url/);
    pieza("prueba-es", p1.id, { estado: "publicado", si: true, url: "https://youtube.com/shorts/abcdefghijk", ...F("2026-12-03") });
    // medir: antes de 3 días no hay veredicto; después sí
    let m = medir("prueba-es", p1.id, { visto: "88", vistas: "5400", ...F("2026-12-04") }).medidas[0];
    assert.equal(m.veredicto, null);
    m = medir("prueba-es", p1.id, { visto: "88", vistas: "9000", ...F("2026-12-07") }).medidas[0];
    assert.equal(m.veredicto, "REVENTÓ");
    assert.equal(leerCanal("prueba-es").piezas[0].estado, "medido");
    // CSV de Studio en español, con separador decimal de coma
    const csv = "Contenido,Título del vídeo,Visualizaciones,Porcentaje medio visto (%),Visto (frente a deslizado) (%)\nTotal,,10000,,\nabcdefghijk,¿Qué pasa si el Sol se apaga?,\"10.500\",\"101,2\",\"72,5\"\n";
    const tabla = leerTablaStudio(csv);
    assert.equal(tabla.length, 1);
    assert.equal(tabla[0].vistas, 10500);
    assert.equal(tabla[0].visto, 72.5);
    const csvRuta = path.join(tmp, "tabla.csv");
    fs.writeFileSync(csvRuta, csv);
    m = medir("prueba-es", csvRuta, F("2026-12-08")).medidas[0];
    assert.equal(m.veredicto, "NORMAL");
    // reglas: nunca de un solo vídeo
    assert.throws(() => regla("prueba-es", { texto: "x", evidencia: p1.id, ...F("2026-12-08") }), /al menos 2/);
    const i3 = idea("prueba-es", { titulo: "¿Y si la Luna choca?", objeto: "la Luna", categoria: "espacio cercano", puntos: "5,5,5,5,4,4", ...F("2026-12-08") }).idea;
    const p2 = pieza("prueba-es", null, { nueva: true, idea: i3.id, ...F("2026-12-08") }).pieza;
    for (const e of ["guion", "voz", "montaje", "empaquetado"]) pieza("prueba-es", p2.id, { estado: e, si: true, ...F("2026-12-08") });
    pieza("prueba-es", p2.id, { estado: "publicado", si: true, url: "https://youtu.be/ABCDEFGHIJK", ...F("2026-12-08") });
    medir("prueba-es", p2.id, { visto: "91", ...F("2026-12-12") });
    const rg = regla("prueba-es", { texto: "El fotograma 0 enseña el astro entero", evidencia: `${p1.id},${p2.id}`, ...F("2026-12-12") }).regla;
    assert.equal(rg.n, 2);
    assert.equal(rg.caduca, "2027-03-12");
    // YPP por fecha
    assert.equal(umbralYPP("2027-01-31").horas, 4000);
    assert.equal(umbralYPP("2027-02-01").horas, 8000);
    medir("prueba-es", null, { ypp: true, suscriptores: "600", horas: "3100", ...F("2026-12-12") });
    assert.equal(tablero("prueba-es", F("2026-12-12")).avance.fanFunding, false); // 2 subidas en 90 días, hacen falta 3
    // revisar: limpio
    const rv = revisar("prueba-es", F("2026-12-12"));
    assert.deepEqual(rv.errores, []);
    // paquete
    assert.throws(() => paquete(path.join(tmp, "no-esta.json")), /no existe/);
    const dirPq = path.join(tmp, "publicar2");
    fs.mkdirSync(dirPq, { recursive: true });
    const base = {
      formato: "largo", duracion: 615, titulo: "¿Qué pasaría si la Luna chocara con la Tierra?", palabraClave: "la Luna chocara",
      gancho: "Qué pasaría si la Luna chocara con la Tierra, minuto a minuto.", resumen: "Un resumen.",
      capitulos: [{ t: 0, titulo: "Intro" }, { t: "1:05", titulo: "El acercamiento" }, { t: "4:30", titulo: "El choque" }],
      hashtags: ["#luna", "#ciencia", "#espacio"], etiquetas: ["luna", "choque de la luna"], miniaturas: [],
      paraNinos: false, etiquetaIA: "no-aplica", sinteticoRealista: false, contenidoPagado: false, idioma: "es",
    };
    const escribir = (obj) => { const p = path.join(dirPq, "paquete.json"); fs.writeFileSync(p, JSON.stringify(obj)); return p; };
    // sin miniatura: error en largo
    let r = paquete(escribir(base), { sinVistas: true });
    assert.ok(r.errores.some((e) => /miniatura/.test(e)));
    // con miniatura generada por ffmpeg (si lo hay)
    if (binario("ffmpeg") && binario("ffprobe")) {
      const mini = path.join(dirPq, "mini.jpg");
      ejecutar("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=orange:s=1280x720", "-frames:v", "1", mini], { check: true });
      r = paquete(escribir({ ...base, miniaturas: [mini] }));
      assert.deepEqual(r.errores, []);
      assert.ok(fs.existsSync(path.join(dirPq, "mini-168x94.jpg")));
      assert.ok(r.descripcion.includes("0:00 Intro\n1:05 El acercamiento\n4:30 El choque"));
      assert.ok(fs.existsSync(path.join(dirPq, "descripcion.txt")));
    }
    // capítulos mal formados, IA realista sin etiqueta, título largo, < >
    r = paquete(escribir({ ...base, capitulos: [{ t: 5, titulo: "a" }, { t: 9, titulo: "b" }], sinteticoRealista: true, titulo: "x".repeat(100) + "<" }), { sinVistas: true });
    for (const patron of [/0:00/, /al menos 3/, /dura 4 s/, /«marcar»/, /101 caracteres/, /«<»/]) assert.ok(r.errores.some((e) => patron.test(e)), `falta el error ${patron}`);
    assert.equal(largoEtiquetas(["luna", "choque de la luna"]), 4 + 17 + 2 + 1);
    assert.equal(idDeVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3"), "dQw4w9WgXcQ");
    assert.equal(marcaTiempo(3725, true), "1:02:05");
  } finally {
    CARPETA_CANALES = antes;
    borrar(tmp);
  }
  return true;
}

// ─── CLI ─────────────────────────────────────────────────────────────────────

function imprimirListas({ errores = [], avisos = [], info = [] }) {
  for (const e of errores) log.error(e);
  for (const a of avisos) log.aviso(a);
  for (const i of info) log.info(i);
}

function main() {
  const f = flags();
  const [orden, a1, a2] = f._;
  const fecha = f.fecha === undefined ? hoyISO() : esFecha(f.fecha) ? f.fecha : abortar(`--fecha es AAAA-MM-DD, no «${f.fecha}»`);
  const o = { ...f, fecha };
  try {
    switch (orden) {
      case "nuevo": {
        const r = nuevo(a1, o);
        log.ok(`canal «${a1}» creado en ${posix(path.relative(RAIZ, r.ruta))}`);
        if (r.aviso) log.aviso(r.aviso);
        log.info("Rellena la promesa, el público, la cadencia, «paraNinos» y la marca en canal.json; después: canal.mjs idea …");
        break;
      }
      case "idea": {
        const r = idea(a1, o);
        if (o.elegir || o.descartar) { log.ok(`${r.idea.id} → ${r.idea.estado}`); break; }
        (r.idea.eliminada ? log.error : log.ok)(`${r.idea.id}  ${r.idea.total}/35  ${r.idea.titulo}`);
        for (const a of r.avisos) log.aviso(a);
        if (!r.idea.eliminada && r.idea.total < UMBRAL_IDEA) log.aviso(`bajo el umbral de ${UMBRAL_IDEA}: busca una idea mejor antes de producir`);
        break;
      }
      case "ideas": {
        const canal = leerCanal(a1);
        log.titulo(`Ideas propuestas de «${canal.nombre}»`);
        for (const i of rankingIdeas(canal)) console.log(`${i.eliminada ? "✗" : i.total >= UMBRAL_IDEA ? "✓" : "·"} ${i.id}  ${i.total}/35  ${i.titulo}  [${i.objeto} · ${i.categoria}]`);
        break;
      }
      case "pieza": {
        const r = pieza(a1, a2, o);
        log.ok(`${r.pieza.id} → ${r.pieza.estado}${r.pieza.proyecto ? ` (proyecto ${r.pieza.proyecto})` : ""}`);
        for (const a of r.avisos || []) log.aviso(a);
        if (r.pieza.estado === "publicado") log.info("Mide a partir de los 3 días: canal.mjs medir …");
        break;
      }
      case "medir": {
        const r = medir(a1, a2, o);
        if (r.ypp) { log.ok(`avance YPP guardado (${r.ypp.fecha})`); break; }
        for (const m of r.medidas) console.log(`${m.pieza}  día ${m.dias}  ${m.veredicto ?? (m.dias < 3 ? "sin veredicto: antes de 3 días no se juzga" : "sin veredicto: faltan métricas")}`);
        if (r.sinCasar.length) log.aviso(`filas sin pieza publicada: ${r.sinCasar.slice(0, 8).join(" · ")}${r.sinCasar.length > 8 ? "…" : ""}`);
        break;
      }
      case "regla": {
        const r = regla(a1, o);
        log.ok(`${r.regla.id} (n=${r.regla.n}, hasta ${r.regla.caduca}): ${r.regla.texto}`);
        break;
      }
      case "tablero": {
        const t = tablero(a1, o);
        if (o.json) console.log(JSON.stringify(t, null, 2));
        else imprimirTablero(t);
        break;
      }
      case "revisar": {
        const r = revisar(a1, o);
        imprimirListas(r);
        if (r.errores.length) process.exit(1);
        log.ok(`canal «${a1}» sin errores${r.avisos.length ? ` (${r.avisos.length} avisos)` : ""}`);
        break;
      }
      case "paquete": {
        if (!a1) abortar("uso: canal.mjs paquete proyectos/NNN/publicar/paquete.json");
        const r = paquete(a1, o);
        imprimirListas(r);
        if (r.errores.length) process.exit(1);
        log.ok(`descripción armada en ${posix(path.relative(RAIZ, r.salida))} (${largoTexto(r.descripcion)} caracteres)`);
        for (const v of r.vistas) log.info(`mírala en pequeño: ${v}`);
        break;
      }
      case "prueba":
        prueba();
        log.ok("autoprueba de canal.mjs superada");
        break;
      default:
        console.log(leerTexto(ESTE).split("\n").slice(2, 21).map((l) => l.replace(/^ \* ?/, "")).join("\n"));
        if (orden) process.exit(1);
    }
  } catch (e) {
    if (e instanceof ErrorCanal) abortar(e.message);
    throw e;
  }
}

if (esMain(import.meta.url)) main();
