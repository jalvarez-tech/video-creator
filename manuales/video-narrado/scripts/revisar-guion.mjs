#!/usr/bin/env node
/**
 * revisar-guion.mjs — la puerta del TEXTO de una pieza narrada, antes de gastar
 * un solo carácter de voz.
 *
 * Uso (desde la raíz del repo):
 *   node manuales/video-narrado/scripts/revisar-guion.mjs proyectos/NNN/guion-vo.txt --formato short-60 [--ppm 150] [--pausa 0.38] [--json]
 *   node manuales/video-narrado/scripts/revisar-guion.mjs prueba
 *
 *   --formato   short-micro (8-20 s) · short-30 (25-40 s) · short-60 (60-65 s) ·
 *               short-largo (65-180 s) · largo (8-15 min)
 *   --ppm       palabras por minuto de la voz (def. 150: narración en español)
 *   --pausa     respiro entre tomas en segundos (def. 0.38, el de generar-vo.mjs)
 *
 * Entrada: el MISMO archivo que locutan `elevenlabs.py guion` y `generar-vo.mjs`
 * (`id|texto`, una toma por línea, «#» es comentario). Un comentario
 * `# capítulo: Título` abre un capítulo del vídeo largo.
 *
 * POR QUÉ: la voz de pago se factura por carácter y el plan sale de medirla
 * (generar-vo.mjs). Un guion que no cabe en la duración, que dice «300.000»
 * (la voz lo lee mal), que tarda 5 s en enganchar o cuyos capítulos no cumplen
 * las reglas de YouTube se descubre aquí gratis, no después de locutar. La
 * duración que da es una ESTIMACIÓN por palabras: la real es la de generar-vo.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { esMain, flags, log, abortar, leerTexto } from "../../../herramientas/comun.mjs";

export const FORMATOS = {
  // gancho = segundos en los que la primera frase tiene que estar DICHA (5 s en Shorts, 30 s en largos).
  "short-micro": { min: 8, max: 20, gancho: 3 },
  "short-30": { min: 25, max: 40, gancho: 5 },
  "short-60": { min: 60, max: 65, gancho: 5 },
  "short-largo": { min: 65, max: 180, gancho: 5 },
  largo: { min: 480, max: 900, gancho: 30 },
};

const MULETILLAS = [
  [/¿?\s*sab[ií]as que/i, "«¿Sabías que…?» suena a plantilla"],
  [/\bincre[ií]ble\b/i, "«increíble» (hace sobreactuar a la voz)"],
  [/\bimpactante\b/i, "«impactante»"],
  [/\bhoy (vamos a|te voy a|veremos)\b/i, "«hoy vamos a…»: entra directo al primer dato"],
  [/\bpaso a paso\b/i, "«paso a paso»: entra directo al primer dato"],
  [/\b(dale|deja tu) like\b|\bsuscr[ií]bete\b|\bactiva la campan/i, "petición de like o suscripción dentro del guion (va en la descripción o en la pantalla final)"],
];

/** Parseo idéntico al de elevenlabs.py / generar-vo.mjs, más los capítulos. */
export function parsearGuion(texto) {
  const tomas = [], capitulos = [];
  texto.replace(/^﻿/, "").replace(/\r/g, "").split("\n").forEach((cruda, i) => {
    const l = cruda.trim();
    if (!l) return;
    if (l.startsWith("#")) {
      const m = l.match(/^#\s*cap[ií]tulo\s*:\s*(.+)$/i);
      if (m) capitulos.push({ titulo: m[1].trim(), antesDe: tomas.length, linea: i + 1 });
      return;
    }
    const k = l.indexOf("|");
    const id = (k < 0 ? l : l.slice(0, k)).trim();
    const t = k < 0 ? "" : l.slice(k + 1).trim();
    tomas.push({ id, texto: t, linea: i + 1 });
  });
  return { tomas, capitulos };
}

const palabras = (t) => (t.match(/[\p{L}\p{N}]+(?:[''’-][\p{L}\p{N}]+)*/gu) || []).length;

export function revisarGuion(texto, o = {}) {
  const formato = o.formato || "short-60";
  const F = FORMATOS[formato];
  if (!F) throw new Error(`--formato tiene que ser uno de: ${Object.keys(FORMATOS).join(", ")}`);
  const ppm = Number(o.ppm ?? 150), pausa = Number(o.pausa ?? 0.38);
  const { tomas, capitulos } = parsearGuion(texto);
  const errores = [], avisos = [], info = [];
  if (!tomas.length) errores.push("el guion no tiene tomas (líneas `id|texto`)");

  const ids = new Set();
  let t = 0;
  const inicio = [];
  for (const [i, tm] of tomas.entries()) {
    if (!tm.id) errores.push(`línea ${tm.linea}: toma sin id`);
    else if (!/^[A-Za-z0-9_-]+$/.test(tm.id)) avisos.push(`línea ${tm.linea}: el id «${tm.id}» lleva caracteres raros (se usa como nombre de archivo)`);
    if (ids.has(tm.id)) errores.push(`línea ${tm.linea}: id repetido «${tm.id}»`);
    ids.add(tm.id);
    const n = palabras(tm.texto);
    tm.palabras = n;
    tm.segundos = (n / ppm) * 60;
    inicio.push(t);
    t += tm.segundos + (i < tomas.length - 1 ? pausa : 0);
    if (!tm.texto) continue;
    const cifras = tm.texto.match(/\d[\d.,]*/g);
    if (cifras) avisos.push(`toma ${tm.id}: números en cifras (${cifras.join(", ")}): escríbelos en letras, la voz los lee mal`);
    const simbolos = tm.texto.match(/[%€$£°²³]|\bkm\b|\bkg\b|\bm2\b/g);
    if (simbolos) avisos.push(`toma ${tm.id}: símbolos o unidades (${[...new Set(simbolos)].join(" ")}): escríbelos como se dicen`);
    const siglas = (tm.texto.match(/\b\p{Lu}{2,}\b/gu) || []).filter((s) => s.length <= 6);
    if (siglas.length) avisos.push(`toma ${tm.id}: siglas (${[...new Set(siglas)].join(", ")}): escribe cómo deben sonar («la ONU» o «la o ene u»)`);
    if (/[¡!]/.test(tm.texto)) avisos.push(`toma ${tm.id}: exclamaciones (hacen sobreactuar a la voz)`);
    for (const [re, que] of MULETILLAS) if (re.test(tm.texto)) avisos.push(`toma ${tm.id}: ${que}`);
    if (n > 25) avisos.push(`toma ${tm.id}: ${n} palabras; una idea por frase (8-16) y una frase por plano`);
  }
  const total = t;
  const caracteres = tomas.reduce((a, x) => a + x.texto.length, 0);

  if (tomas.length) {
    if (total < F.min * 0.95 || total > F.max * 1.05) errores.push(`duración estimada ${total.toFixed(1)} s a ${ppm} ppm; el formato ${formato} pide ${F.min}-${F.max} s (ajusta el guion antes de locutar)`);
    const primera = tomas.find((x) => x.texto);
    if (primera && primera.segundos > F.gancho) avisos.push(`el gancho (toma ${primera.id}) dura ~${primera.segundos.toFixed(1)} s: en ${formato} tiene que estar dicho antes de ${F.gancho} s`);
  }

  // Capítulos: solo en largo, y con las reglas de YouTube (0:00, ≥ 3, ≥ 10 s).
  const caps = capitulos.map((c, i) => {
    const desde = c.antesDe < inicio.length ? inicio[c.antesDe] : total;
    const hasta = i + 1 < capitulos.length ? (capitulos[i + 1].antesDe < inicio.length ? inicio[capitulos[i + 1].antesDe] : total) : total;
    return { titulo: c.titulo, desde, duracion: hasta - desde };
  });
  if (formato === "largo") {
    if (!caps.length) avisos.push("sin capítulos (`# capítulo: Título` antes de la primera toma de cada sección): salen de las secciones y ayudan en la búsqueda");
    else {
      if (capitulos[0].antesDe !== 0) errores.push("el primer `# capítulo:` tiene que ir antes de la primera toma (empieza en 0:00)");
      if (caps.length < 3) errores.push(`hacen falta al menos 3 capítulos (hay ${caps.length})`);
      for (const c of caps) {
        if (c.duracion < 10) errores.push(`el capítulo «${c.titulo}» dura ~${c.duracion.toFixed(0)} s (mínimo 10)`);
        if (c.duracion > 180) avisos.push(`el capítulo «${c.titulo}» dura ~${Math.round(c.duracion)} s: mete un re-enganche cada 60-90 s`);
      }
    }
  } else if (caps.length) avisos.push("los Shorts no tienen capítulos: los `# capítulo:` se ignoran");

  info.push(`${tomas.length} tomas · ${tomas.reduce((a, x) => a + x.palabras, 0)} palabras · ~${total.toFixed(1)} s estimados · ${caracteres} caracteres con voz (lo que factura una voz de pago)`);
  return { errores, avisos, info, tomas, capitulos: caps, duracion: total, caracteres };
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export function prueba() {
  const corto = [
    "# un Short de prueba",
    "01|Estás en la playa y el mar se retira de golpe.",
    "02|¿Sabías que eso pasa 300.000 veces? ¡Increíble!",
    "02|Repetida.",
  ].join("\n");
  const r = revisarGuion(corto, { formato: "short-60" });
  assert.ok(r.errores.some((e) => /id repetido/.test(e)));
  assert.ok(r.errores.some((e) => /duración estimada/.test(e)));
  for (const p of [/en cifras/, /exclamaciones/, /Sabías que/, /increíble/]) assert.ok(r.avisos.some((a) => p.test(a)), `falta ${p}`);
  const frase = "Esta es una frase de prueba con doce palabras para medir el tiempo";
  const largo = ["# capítulo: Intro", ...Array.from({ length: 10 }, (_, i) => `S1-${i}|${frase}`), "# capítulo: Medio", ...Array.from({ length: 120 }, (_, i) => `S2-${i}|${frase}`), "# capítulo: Final", ...Array.from({ length: 10 }, (_, i) => `S3-${i}|${frase}`)].join("\n");
  const rl = revisarGuion(largo, { formato: "largo" });
  assert.deepEqual(rl.errores, [], rl.errores.join("; "));
  assert.equal(rl.capitulos.length, 3);
  assert.ok(rl.avisos.some((a) => /re-enganche/.test(a)));
  const sinCero = revisarGuion("01|Hola.\n# capítulo: Tarde\n02|Adiós.", { formato: "largo" });
  assert.ok(sinCero.errores.some((e) => /0:00/.test(e)));
  assert.equal(parsearGuion("﻿a | b | c\r\n#x\n").tomas[0].texto, "b | c");
  return true;
}

function main() {
  const f = flags();
  const [archivo] = f._;
  if (archivo === "prueba") { prueba(); log.ok("autoprueba de revisar-guion.mjs superada"); return; }
  if (!archivo) abortar("uso: revisar-guion.mjs proyectos/NNN/guion-vo.txt --formato short-60|largo|…");
  const ruta = path.resolve(archivo);
  if (!fs.existsSync(ruta)) abortar(`no existe ${archivo}`);
  let r;
  try { r = revisarGuion(leerTexto(ruta), f); } catch (e) { abortar(e.message); }
  if (f.json) { console.log(JSON.stringify(r, null, 2)); if (r.errores.length) process.exit(1); return; }
  for (const e of r.errores) log.error(e);
  for (const a of r.avisos) log.aviso(a);
  for (const i of r.info) log.info(i);
  if (r.capitulos.length && (f.formato || "short-60") === "largo") {
    console.log("\nCapítulos (estimados; los reales salen de generar-vo.mjs):");
    for (const c of r.capitulos) console.log(`  ${mmss(c.desde)} ${c.titulo}`);
  }
  if (r.errores.length) process.exit(1);
  log.ok("guion listo para enseñarlo al usuario (y, con su sí, para locutar)");
}

if (esMain(import.meta.url)) main();
