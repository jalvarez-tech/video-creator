#!/usr/bin/env node
/**
 * hoja-3d.mjs — LA HOJA DE REVISIÓN de una escena 3D: los fotogramas clave de
 * una composición, renderizados con la tarjeta gráfica y juntos en una imagen.
 *
 *   node manuales/motion-graphics/scripts/hoja-3d.mjs <Composición> [opciones]
 *
 *   --escena <ruta.ts>   lee los `momentos` de la escena (escena3d-NNN.ts) y
 *                        renderiza esos instantes; es lo normal
 *   --en 0.4,2.6,5.2     o los segundos a mano
 *   --escala 0.5         tamaño de cada fotograma (1 = tamaño real)
 *   --salida <carpeta>   por defecto remotion/out/hoja-3d/<Composición>/
 *   --gl angle           angle (GPU, por defecto) · swangle (CPU, lento)
 *
 * Sin `--escena` ni `--en`, cinco instantes repartidos por la duración.
 *
 * Por qué existe: una escena 3D no se aprueba mirando el código. Esto es el
 * paso «un fotograma antes que un render» (AGENTS.md §5.2) para el 3D: UN
 * bundle, N stills con `--gl=angle` (sin él no hay WebGL2 y la escena no
 * arranca) y una hoja para puntuar las seis reglas de dirección de arte de
 * `manuales/motion-graphics/escenas-3d.md`. Borra el bundle al terminar: cada
 * uno ocupa disco de verdad y en este sistema eso ya ha dado problemas.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { RAIZ, abortar, ejecutar, esMain, log, relativa } from "../../../herramientas/comun.mjs";

const arg = (nombre, defecto) => {
  const i = process.argv.indexOf(nombre);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : defecto;
};

/** Lee `momentos` (y la duración) de un archivo de escena sin montar three.js. */
export async function momentosDe(rutaEscena, root = RAIZ) {
  const require = createRequire(path.join(root, "remotion", "package.json"));
  const esbuild = require("esbuild");
  const salida = path.join(root, "remotion", "out", `.escena-${process.pid}.cjs`);
  fs.mkdirSync(path.dirname(salida), { recursive: true });
  await esbuild.build({ entryPoints: [path.resolve(rutaEscena)], bundle: true, platform: "node", format: "cjs", outfile: salida, logLevel: "error" });
  try {
    const mod = require(salida);
    const escena = Object.values(mod).find((v) => v && typeof v === "object" && v.ajustes && typeof v.crear === "function");
    if (!escena) abortar(`${rutaEscena} no exporta ninguna escena (un objeto con ajustes y crear).`);
    return { momentos: escena.momentos ?? [], duracion: escena.ajustes.duracion, nombre: escena.nombre };
  } finally {
    fs.rmSync(salida, { force: true });
  }
}

async function main() {
  const id = process.argv[2];
  if (!id || id.startsWith("--")) abortar("Uso: node manuales/motion-graphics/scripts/hoja-3d.mjs <Composición> [--escena ruta.ts | --en s1,s2…] [--escala 0.5]");
  const escala = Number(arg("--escala", 0.5));
  const gl = arg("--gl", "angle");
  const salida = path.resolve(arg("--salida", path.join(RAIZ, "remotion", "out", "hoja-3d", id)));
  const rutaEscena = arg("--escena", "");
  const en = arg("--en", "");

  let instantes = null;
  if (rutaEscena) {
    const m = await momentosDe(rutaEscena);
    instantes = m.momentos.map((x) => ({ t: x.t, nombre: x.nombre }));
    if (!instantes.length) log.aviso(`«${m.nombre}» no declara momentos: van cinco repartidos.`);
  } else if (en) {
    instantes = en.split(",").map((s) => ({ t: Number(s.trim()), nombre: "" }));
  }

  const require = createRequire(path.join(RAIZ, "remotion", "package.json"));
  const { bundle } = require("@remotion/bundler");
  const { renderStill, selectComposition } = require("@remotion/renderer");

  console.log(`\n🧊 hoja 3D de «${id}» · gl=${gl} · escala ${escala}`);
  const servido = await bundle({ entryPoint: path.join(RAIZ, "remotion", "src", "index.ts") });
  try {
    const comp = await selectComposition({ serveUrl: servido, id, chromiumOptions: { gl }, logLevel: "error" });
    const dur = comp.durationInFrames / comp.fps;
    if (!instantes || !instantes.length) instantes = [0.04, 0.25, 0.5, 0.75, 0.96].map((k) => ({ t: +(k * dur).toFixed(2), nombre: "" }));
    fs.rmSync(salida, { recursive: true, force: true });
    fs.mkdirSync(salida, { recursive: true });
    const hechos = [];
    for (const [i, m] of instantes.entries()) {
      const frame = Math.max(0, Math.min(comp.durationInFrames - 1, Math.round(m.t * comp.fps)));
      const archivo = path.join(salida, `${String(i + 1).padStart(3, "0")}.png`);
      const t0 = Date.now();
      await renderStill({ composition: comp, serveUrl: servido, output: archivo, frame, scale: escala, imageFormat: "png", chromiumOptions: { gl }, logLevel: "error" });
      hechos.push(archivo);
      console.log(`   ✓ ${String(i + 1).padStart(2)} · ${m.t.toFixed(2)} s (f${frame})${m.nombre ? ` · ${m.nombre}` : ""} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
    // La hoja: los fotogramas en rejilla (3 columnas en horizontal, 5 en vertical).
    const vertical = comp.height > comp.width;
    const cols = Math.min(hechos.length, vertical ? 5 : 3);
    const filas = Math.ceil(hechos.length / cols);
    const hoja = path.join(salida, "hoja.jpg");
    const r = ejecutar("ffmpeg", ["-nostdin", "-v", "error", "-y", "-framerate", "1", "-i", path.join(salida, "%03d.png"), "-vf", `tile=${cols}x${filas}:padding=8:margin=8:color=0x101014`, "-frames:v", "1", "-q:v", "3", hoja]);
    if (r.status !== 0) log.aviso(`no se pudo montar la hoja con ffmpeg: ${String(r.stderr ?? "").slice(0, 200)}`);
    console.log(`\n   fotogramas: ${relativa(salida)}\n   HOJA: ${relativa(hoja)}\n`);
  } finally {
    fs.rmSync(servido, { recursive: true, force: true });
  }
}

if (esMain(import.meta.url)) {
  main().catch((e) => {
    console.error(`\n✗ ${e && e.stack ? e.stack : e}`);
    process.exit(1);
  });
}
