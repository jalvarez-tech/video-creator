/**
 * TEXTO CON VOLUMEN y NEÓN DE VERDAD, con la Inter que ya empaqueta el motor.
 *
 * Por qué Inter y no otra: va dentro del bundle (`fuentes-inter.datos.ts`, los
 * mismos bytes que pinta la capa de gráficos), tiene tildes, eñes, ¿ y ¡, y su
 * licencia OFL ya está declarada. Los contornos se leen con opentype.js en el
 * momento, sin pedir nada por red, y se convierten al formato de fuente de
 * three.js (`Font`). Se lee cada peso una vez y se guarda.
 */
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { parse } from "opentype.js";
import type { ComandoTrazo, FuenteOpentype } from "opentype.js";
import { INTER_OTF } from "../fuentes-inter.datos";
import { mezclaBlanco } from "./nucleo";
import type { ColorEntrada, Vec3 } from "./nucleo";
import { mat } from "./materiales";
import { base } from "./movimiento";
import { malla, tubo } from "./piezas";

export type PesoTexto3D = 400 | 500 | 600 | 700 | 800 | 900;

/** Lo que se convierte: ASCII, Latin-1 (tildes, eñes, ¿¡, «») y algo de tipografía. */
const JUEGO = (() => {
  let s = "";
  for (let c = 32; c < 127; c++) s += String.fromCharCode(c);
  for (let c = 160; c < 256; c++) s += String.fromCharCode(c);
  return s + "€–—‘’“”•…→←↑↓×−";
})();

const bytesDe = (b64: string): ArrayBuffer => {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
};

/**
 * Los contornos de una fuente CFF (las OTF de Inter) giran al revés que los de
 * TrueType, que es lo que espera three.js para distinguir letra de agujero: sin
 * darles la vuelta, la «o» sale maciza.
 */
const invertirContornos = (cmds: ComandoTrazo[]): ComandoTrazo[] => {
  const out: ComandoTrazo[] = [];
  let sub: ComandoTrazo[] = [];
  const volcar = () => {
    if (sub.length < 2) {
      sub = [];
      return;
    }
    const pts: { x: number; y: number }[] = [{ x: sub[0].x ?? 0, y: sub[0].y ?? 0 }];
    const segs = sub.slice(1).filter((c) => c.type !== "Z");
    segs.forEach((c) => pts.push({ x: c.x ?? 0, y: c.y ?? 0 }));
    const fin = pts[pts.length - 1];
    out.push({ type: "M", x: fin.x, y: fin.y });
    for (let i = segs.length - 1; i >= 0; i--) {
      const c = segs[i];
      const hacia = pts[i];
      if (c.type === "Q") out.push({ type: "Q", x1: c.x1, y1: c.y1, x: hacia.x, y: hacia.y });
      else if (c.type === "C") out.push({ type: "C", x1: c.x2, y1: c.y2, x2: c.x1, y2: c.y1, x: hacia.x, y: hacia.y });
      else out.push({ type: "L", x: hacia.x, y: hacia.y });
    }
    out.push({ type: "Z" });
    sub = [];
  };
  for (const c of cmds) {
    if (c.type === "M") {
      volcar();
      sub = [c];
    } else if (c.type === "Z") {
      sub.push(c);
      volcar();
    } else sub.push(c);
  }
  volcar();
  return out;
};

/** opentype → el JSON de fuente de three.js (misma escala que su TTFLoader: resolución 1000). */
const aFuenteThree = (f: FuenteOpentype): Font => {
  const k = 100000 / ((f.unitsPerEm || 2048) * 72);
  const r = Math.round;
  const glifos: Record<string, { ha: number; x_min: number; x_max: number; o: string }> = {};
  for (const ch of JUEGO) {
    if (!f.hasChar(ch)) continue;
    const g = f.charToGlyph(ch);
    const cmds = f.outlinesFormat === "cff" ? invertirContornos(g.path.commands) : g.path.commands;
    let o = "";
    for (const c of cmds) {
      // En el formato de three: m/l x y · q x y cx cy · b x y c1x c1y c2x c2y (el punto final va primero).
      const tipo = c.type === "C" ? "b" : c.type.toLowerCase();
      o += tipo + " ";
      if (c.x !== undefined && c.y !== undefined) o += r(c.x * k) + " " + r(c.y * k) + " ";
      if (c.x1 !== undefined && c.y1 !== undefined) o += r(c.x1 * k) + " " + r(c.y1 * k) + " ";
      if (c.x2 !== undefined && c.y2 !== undefined) o += r(c.x2 * k) + " " + r(c.y2 * k) + " ";
    }
    glifos[ch] = { ha: r((g.advanceWidth ?? 0) * k), x_min: r((g.xMin ?? 0) * k), x_max: r((g.xMax ?? 0) * k), o };
  }
  return new Font({
    glyphs: glifos,
    familyName: "Inter",
    ascender: r(f.ascender * k),
    descender: r(f.descender * k),
    underlinePosition: f.tables.post.underlinePosition,
    underlineThickness: f.tables.post.underlineThickness,
    boundingBox: { xMin: f.tables.head.xMin, xMax: f.tables.head.xMax, yMin: f.tables.head.yMin, yMax: f.tables.head.yMax },
    resolution: 1000,
    original_font_information: {},
  });
};

const cache: Partial<Record<PesoTexto3D, Font>> = {};

/** La Inter de ese peso como fuente de three.js (se lee una vez). */
export const fuente3d = (peso: PesoTexto3D = 800): Font => {
  const ya = cache[peso];
  if (ya) return ya;
  const b64 = INTER_OTF[peso];
  if (!b64) throw new Error(`[escena3d] no hay Inter ${peso} empaquetada`);
  const f = aFuenteThree(parse(bytesDe(b64)));
  cache[peso] = f;
  return f;
};

interface GlifoThree {
  ha: number;
}
const glifo = (f: Font, ch: string): GlifoThree | undefined => (f.data as { glyphs: Record<string, GlifoThree> }).glyphs[ch];
const resolucion = (f: Font): number => (f.data as { resolution: number }).resolution;

export interface OpcionesTexto3D {
  /** alto aproximado de las mayúsculas, en metros */
  tam?: number;
  /** grosor (profundidad) */
  fondo?: number;
  bisel?: number;
  curvas?: number;
  peso?: PesoTexto3D;
  mat?: THREE.Material;
  centrar?: boolean;
}

/** Texto con volumen y bisel, centrado en su caja salvo `centrar: false`. */
export const texto3d = (texto: string, op: OpcionesTexto3D = {}) => {
  const bisel = op.bisel ?? 0.03;
  const geo = new TextGeometry(texto, {
    font: fuente3d(op.peso ?? 800),
    size: op.tam ?? 1,
    depth: op.fondo ?? 0.35,
    curveSegments: op.curvas ?? 8,
    bevelEnabled: bisel > 0,
    bevelThickness: bisel,
    bevelSize: bisel * 0.8,
    bevelSegments: 3,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox as THREE.Box3;
  if (op.centrar !== false) geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
  return malla(geo, op.mat ?? mat.plastico("#ffffff"));
};

/**
 * Una palabra con cada letra como objeto propio (para que entren escalonadas).
 * `grupo.userData.letras` = las letras en orden; `.ancho` = el ancho total.
 */
export const letras3d = (texto: string, op: OpcionesTexto3D & { mats?: THREE.Material[]; espacio?: number } = {}) => {
  const tam = op.tam ?? 1;
  const fuente = fuente3d(op.peso ?? 800);
  const escala = tam / resolucion(fuente);
  const espacio = (op.espacio ?? 0.04) * tam;
  const fondo = op.fondo ?? 0.35;
  const g = new THREE.Group();
  const letras: THREE.Mesh[] = [];
  let x = 0;
  Array.from(texto).forEach((ch, i) => {
    const gl = glifo(fuente, ch) ?? glifo(fuente, "?");
    const avance = (gl ? gl.ha : resolucion(fuente) * 0.5) * escala + espacio;
    if (ch.trim()) {
      const m = op.mats ? op.mats[i % op.mats.length] : op.mat ?? mat.plastico("#ffffff");
      const l = texto3d(ch, { ...op, mat: m, centrar: false });
      l.geometry.computeBoundingBox();
      const bb = l.geometry.boundingBox as THREE.Box3;
      const cx = (bb.max.x + bb.min.x) / 2;
      const cy = (bb.max.y + bb.min.y) / 2;
      // Cada letra gira y escala sobre su propio centro, no sobre la esquina del glifo.
      l.geometry.translate(-cx, -cy, -fondo / 2);
      l.position.set(x + cx, cy, 0);
      l.userData.letra = ch;
      letras.push(l);
      g.add(l);
    }
    x += avance;
  });
  const ancho = x - espacio;
  letras.forEach((l) => {
    l.position.x -= ancho / 2;
    l.position.y -= tam * 0.36;
    base(l);
  });
  g.userData.letras = letras;
  g.userData.ancho = ancho;
  return g;
};

/** Tubo de neón que pasa por los puntos (brilla con el resplandor). */
export const neon = (puntos: Vec3[], op: { color?: ColorEntrada; grosor?: number; intensidad?: number; seg?: number; cerrado?: boolean } = {}) => {
  const c = op.color ?? "#ff2f72";
  const o = tubo(puntos, op.grosor ?? 0.025, mat.luz(mezclaBlanco(c, 0.35), op.intensidad ?? 6), op.seg ?? Math.max(32, puntos.length * 8), !!op.cerrado);
  o.castShadow = false;
  o.receiveShadow = false;
  o.userData.neon = true;
  return o;
};

/**
 * Letras hechas con tubo de neón (el contorno de cada glifo).
 * `grupo.userData.material` = el material, para encenderlo o hacerlo parpadear.
 */
export const neonTexto = (texto: string, op: { tam?: number; color?: ColorEntrada; grosor?: number; intensidad?: number; detalle?: number; peso?: PesoTexto3D } = {}) => {
  const tam = op.tam ?? 1;
  const g = new THREE.Group();
  const formas = fuente3d(op.peso ?? 500).generateShapes(texto, tam);
  const m = mat.luz(mezclaBlanco(op.color ?? "#ff2f72", 0.3), op.intensidad ?? 6);
  const grosor = op.grosor ?? tam * 0.035;
  const caja = new THREE.Box2();
  formas.forEach((f) => f.getPoints(4).forEach((p) => caja.expandByPoint(p)));
  const cx = (caja.max.x + caja.min.x) / 2;
  const cy = (caja.max.y + caja.min.y) / 2;
  const contorno = (pts: THREE.Vector2[]) => {
    if (pts.length < 3) return;
    const v = pts.map((p) => new THREE.Vector3(p.x - cx, p.y - cy, 0));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, true, "catmullrom", 0.1), Math.max(24, v.length * 3), grosor, 8, true);
    const o = new THREE.Mesh(geo, m);
    o.userData.neon = true;
    g.add(o);
  };
  formas.forEach((f) => {
    contorno(f.getPoints(op.detalle ?? 6));
    f.holes.forEach((h) => contorno(h.getPoints(op.detalle ?? 6)));
  });
  g.userData.material = m;
  g.userData.ancho = caja.max.x - caja.min.x;
  return g;
};
