#!/usr/bin/env node
/**
 * revisar-miniatura.mjs — la PUERTA de una miniatura de YouTube, sin renderizar.
 *
 * Uso (desde la raíz del repo):
 *   node manuales/motion-graphics/scripts/revisar-miniatura.mjs                                          # la demo
 *   node manuales/motion-graphics/scripts/revisar-miniatura.mjs remotion/src/proyectos/NNN/miniatura-NNN.ts --marca remotion/src/marcas/<canal>.ts
 *   node manuales/motion-graphics/scripts/revisar-miniatura.mjs <miniatura.ts> --marca <marca.ts> --tabla   # además, la maqueta resuelta
 *
 * Pasa `revisaMiniatura()` (remotion/src/motor/miniatura-youtube.ts) sobre cada plan que
 * exporte el archivo: 0-4 palabras y una acentuada, cuerpo legible a 168×94,
 * esquina inferior derecha libre, un atractor que une dos cosas, tinta cálida
 * que salta sobre oscuro, contorno o velo. El mismo validador que la
 * composición imprime al abrirse en el Studio, pero ANTES: un cuerpo que no se
 * lee a 168×94 no se ve en el still a tamaño completo.
 *
 * `--marca` mide con la letra de ESE canal y juzga SUS tintas, que es con lo
 * que se va a pintar. Sin él, la marca de ejemplo del producto.
 *
 * QUÉ NO MIRA, porque no está en el plan: si la imagen domina de verdad, si el
 * sujeto se separa del fondo y si la miniatura promete lo que el vídeo da. Eso
 * se juzga en el still y en su versión a 168×94:
 *   ffmpeg -i out/miniatura-NNN.png -vf scale=168:94:flags=area out/miniatura-NNN-168.png
 *
 * SALE CON 1 SI HAY AVISOS, para que sirva de puerta y no de informe. Lee
 * TypeScript con el esbuild que Remotion ya trae (mismo truco que
 * revisar-subtitulos.mjs): el plan y el validador son datos puros.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { RAIZ, borrar, carpetaTemporal, flags, posix, relativa } from "../../../herramientas/comun.mjs";

const remotionDir = path.join(RAIZ, "remotion");
const f = flags();

const OPCIONES = ["_", "marca", "tabla"];
const raras = Object.keys(f).filter((k) => !OPCIONES.includes(k));
if (raras.length) {
  console.error(`✖ Opción desconocida: ${raras.map((k) => `--${k}`).join(", ")}. Valen --marca y --tabla.`);
  process.exit(1);
}
if (f.marca === true) {
  console.error("✖ --marca necesita la ruta del archivo de la marca (p. ej. remotion/src/marcas/ejemplo.ts).");
  process.exit(1);
}

const muestra = (p) => {
  const r = relativa(p);
  return r.startsWith("..") ? posix(path.resolve(p)) : r;
};

/** Acepta la ruta tal cual, bajo la raíz o bajo remotion/. */
const resuelve = (rel) => {
  const candidatas = path.isAbsolute(rel)
    ? [rel]
    : [...new Set([path.resolve(process.cwd(), rel), path.join(RAIZ, rel), path.join(remotionDir, rel)])];
  const hallada = candidatas.find((c) => fs.existsSync(c));
  if (!hallada) {
    console.error(`✖ No existe: ${rel}`);
    for (const c of candidatas) console.error(`     · ${muestra(c)}`);
    process.exit(1);
  }
  return hallada;
};

// `flags()` toma como valor de una opción el argumento que la sigue: en
// `--tabla plan.ts` la ruta acaba en `f.tabla`. Se recoge de ahí en vez de
// revisar la demo en silencio.
const posicional = f._[0] ?? (typeof f.tabla === "string" ? f.tabla : undefined);
const planTs = resuelve(posicional ?? "remotion/src/motor/demos/miniatura-demo.ts");
const marcaTs = resuelve(typeof f.marca === "string" ? f.marca : "remotion/src/marcas/ejemplo.ts");

const require = createRequire(path.join(remotionDir, "package.json"));
const esbuild = require("esbuild");
const tmp = carpetaTemporal("miniatura-");
const entry = path.join(tmp, "entry.ts");
fs.writeFileSync(
  entry,
  `export * as plan from ${JSON.stringify(planTs)};\n` +
    `export * as marca from ${JSON.stringify(marcaTs)};\n` +
    `export { revisaMiniatura, maquetaMiniatura, cuentaPalabras, PEQUENA } from ${JSON.stringify(path.join(remotionDir, "src", "motor", "miniatura-youtube.ts"))};\n`
);
const bundle = path.join(tmp, "out.cjs");
let mod;
try {
  await esbuild.build({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", outfile: bundle, logLevel: "error" });
  mod = require(bundle);
} finally {
  borrar(tmp);
}

// El plan se reconoce por su forma: un objeto con `fondo` (aunque sea null).
const esPlan = (v) => v && typeof v === "object" && !Array.isArray(v) && "fondo" in v;
const planes = Object.entries(mod.plan).filter(([, v]) => esPlan(v));
if (planes.length === 0) {
  console.error(`✖ ${muestra(planTs)} no exporta ningún plan de miniatura ({ fondo, palabras?, acento?, … })`);
  process.exit(1);
}
const canal = Object.values(mod.marca).find((v) => v && typeof v === "object" && v.color && v.letra && typeof v.nombre === "string");
if (!canal) {
  console.error(`✖ ${muestra(marcaTs)} no exporta ninguna marca ({ nombre, color, letra… })`);
  process.exit(1);
}

let total = 0;
for (const [nombre, plan] of planes) {
  const avisos = mod.revisaMiniatura(plan, canal);
  const m = mod.maquetaMiniatura(plan, canal);
  const palabras = plan.palabras ?? [];
  console.log(`\n🖼  ${muestra(planTs)} · ${nombre} · marca «${canal.nombre}»`);
  console.log(
    `   ${mod.cuentaPalabras(palabras)} palabra(s) en ${m.lineas.length} línea(s)` +
      (m.lineas.length ? ` a ${m.px} px (mayúscula ≈ ${((m.px * 0.727 * mod.PEQUENA.ancho) / 1280).toFixed(1).replace(".", ",")} px a 168×94)` : "") +
      ` · velo ${plan.velo ? `${Math.round(plan.velo * 100)} %` : "no"} · atractor ${plan.atractor ? plan.atractor.tipo : "no"}\n`
  );
  if (f.tabla) {
    for (const l of m.lineas) {
      const txt = l.palabras.map((p) => (p.acento ? `[${p.texto}]` : p.texto)).join(" ");
      console.log(`   x ${String(Math.round(l.x)).padStart(4)} y ${String(l.y).padStart(4)} · ${String(Math.round(l.ancho)).padStart(4)}/${m.zona.ancho} px · ${txt}`);
    }
    if (m.caja) console.log(`   caja del texto: x ${Math.round(m.caja.x)}-${Math.round(m.caja.x + m.caja.ancho)} · y ${m.caja.y}-${m.caja.y + m.caja.alto}\n`);
  }
  if (avisos.length === 0) console.log("✅ Miniatura limpia: palabras, cuerpo, esquina, atractor, tinta y velo.\n");
  else {
    console.log(`⚠️  ${avisos.length} aviso(s):\n`);
    for (const a of avisos) console.log(`   · ${a}`);
    console.log("");
  }
  total += avisos.length;
}
process.exit(total === 0 ? 0 : 1);
