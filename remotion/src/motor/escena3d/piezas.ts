/**
 * PIEZAS: geometrías listas para usar, TODAS con bisel por defecto.
 *
 * Una caja con arista viva es la primera señal de «demo técnica»: la luz no
 * tiene dónde engancharse y el objeto parece recortado. Por eso `caja` bisela
 * sola (8 % del lado menor) y el perfil de `cilindroBisel` redondea los cantos.
 * Cada malla sale proyectando y recibiendo sombra.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { color, vec } from "./nucleo";
import type { ColorEntrada, Vec3 } from "./nucleo";
import { mat } from "./materiales";

export const malla = <G extends THREE.BufferGeometry, M extends THREE.Material>(geo: G, m: M): THREE.Mesh<G, M> => {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
};

/**
 * Sin material, gris mate. El tipo del material que se pasa se conserva en la
 * malla (`caja(…, mat.luz(…)).material.color` se puede animar sin conversiones).
 */
const o = <M extends THREE.Material>(m?: M): M => (m ?? mat.mate()) as M;
type Mat = THREE.Material;
type Defecto = THREE.MeshStandardMaterial;

/** Caja con bisel automático. `radio: 0` = arista viva (casi nunca). */
export const caja = <M extends Mat = Defecto>(w: number, h: number, d: number, m?: M, radio?: number, seg = 3) => {
  const r = radio === undefined ? Math.min(w, h, d) * 0.08 : radio;
  const geo: THREE.BufferGeometry =
    r > 0 ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999) : new THREE.BoxGeometry(w, h, d);
  return malla(geo, o(m));
};

export const cilindro = <M extends Mat = Defecto>(rArriba: number, rAbajo: number, alto: number, m?: M, seg = 48, abierto = false) =>
  malla(new THREE.CylinderGeometry(rArriba, rAbajo, alto, seg, 1, abierto), o(m));

/** Pieza de revolución a partir de un perfil `[[radio, y], …]`: latas, botellas, tazas, macetas. */
export const torno = <M extends Mat = Defecto>(perfil: [number, number][], m?: M, seg = 64) =>
  malla(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), seg), o(m));

/** El perfil de un disco con los cantos redondeados (para `torno`). */
export const perfilBisel = (r: number, alto: number, bisel: number, pasos = 6): [number, number][] => {
  const b = Math.min(bisel, r * 0.5, alto * 0.5);
  const p: [number, number][] = [[0, 0]];
  for (let i = 0; i <= pasos; i++) {
    const a = -Math.PI / 2 + (i / pasos) * (Math.PI / 2);
    p.push([r - b + Math.cos(a) * b, b + Math.sin(a) * b]);
  }
  for (let i = 0; i <= pasos; i++) {
    const a = (i / pasos) * (Math.PI / 2);
    p.push([r - b + Math.cos(a) * b, alto - b + Math.sin(a) * b]);
  }
  p.push([0, alto]);
  return p;
};

/** Disco, pastilla, botón o rueda con los cantos redondeados; centrado en su altura salvo `centrar: false`. */
export const cilindroBisel = <M extends Mat = Defecto>(r: number, alto: number, m?: M, op: { bisel?: number; seg?: number; centrar?: boolean } = {}) => {
  const pieza = torno(perfilBisel(r, alto, op.bisel ?? Math.min(r, alto) * 0.12), o(m), op.seg ?? 64);
  if (op.centrar !== false) pieza.geometry.translate(0, -alto / 2, 0);
  return pieza;
};

export const esfera = <M extends Mat = Defecto>(r: number, m?: M, seg = 40) => malla(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), o(m));

export const toro = <M extends Mat = Defecto>(r: number, tubo: number, m?: M, arco = Math.PI * 2) => malla(new THREE.TorusGeometry(r, tubo, 20, 64, arco), o(m));

export const cono = <M extends Mat = Defecto>(r: number, alto: number, m?: M, seg = 40) => malla(new THREE.ConeGeometry(r, alto, seg), o(m));

export const plano = <M extends Mat = Defecto>(w: number, h: number, m?: M) => {
  const pieza = malla(new THREE.PlaneGeometry(w, h), o(m));
  pieza.castShadow = false;
  return pieza;
};

/** Tubo que pasa por los puntos: cables, asas, tuberías. */
export const tubo = <M extends Mat = Defecto>(puntos: Vec3[], radio: number, m?: M, seg = 64, cerrado = false) =>
  malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => vec(p)), cerrado), seg, radio, 12, cerrado), o(m));

/** Una silueta 2D con grosor (centrada en z) y bisel proporcionado al grosor. */
export const extruir = <M extends Mat = Defecto>(puntos: [number, number][] | THREE.Shape, fondo: number, m?: M, bisel?: number) => {
  const b = bisel ?? Math.min(0.02, fondo * 0.3);
  const forma = puntos instanceof THREE.Shape ? puntos : new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: fondo,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geo.translate(0, 0, -fondo / 2);
  return malla(geo, o(m));
};

export const grupo = (...hijos: THREE.Object3D[]): THREE.Group => {
  const g = new THREE.Group();
  hijos.forEach((h) => g.add(h));
  return g;
};

/** Cambia si un objeto (y todo lo que cuelga de él) proyecta y recibe sombra. */
export const sombras = <O extends THREE.Object3D>(obj: O, proyecta = true, recibe = true): O => {
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = proyecta;
      o.receiveShadow = recibe;
    }
  });
  return obj;
};

export interface Instancia {
  pos: Vec3;
  rot: Vec3;
  esc: number | Vec3;
  color?: ColorEntrada;
}

export type Instancias = THREE.InstancedMesh & {
  colocar(i: number, pos: Vec3, rot?: Vec3, esc?: number | Vec3): void;
  listo(): void;
};

/**
 * Muchas piezas iguales en UNA malla (árboles, ventanas, gente, tornillos).
 * Para moverlas en `pintar`: `inst.colocar(i, pos, rot, esc)` y al final `inst.listo()`.
 */
export const instancias = (geo: THREE.BufferGeometry, m: THREE.Material, n: number, cada?: (i: number, o: Instancia) => void): Instancias => {
  const im = new THREE.InstancedMesh(geo, m, n) as Instancias;
  im.castShadow = true;
  im.receiveShadow = true;
  im.frustumCulled = false;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  im.colocar = (i, pos, rot = [0, 0, 0], esc = 1) => {
    p.set(...pos);
    e.set(...rot);
    q.setFromEuler(e);
    if (Array.isArray(esc)) s.set(...esc);
    else s.set(esc, esc, esc);
    m4.compose(p, q, s);
    im.setMatrixAt(i, m4);
  };
  im.listo = () => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
  if (cada) {
    for (let i = 0; i < n; i++) {
      const ins: Instancia = { pos: [0, 0, 0], rot: [0, 0, 0], esc: 1 };
      cada(i, ins);
      im.colocar(i, ins.pos, ins.rot, ins.esc);
      if (ins.color !== undefined) im.setColorAt(i, color(ins.color));
    }
    im.listo();
  }
  return im;
};

export const lienzoDe = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  return c;
};

const ctx2d = (c: HTMLCanvasElement): CanvasRenderingContext2D => {
  const g = c.getContext("2d");
  if (!g) throw new Error("[escena3d] el navegador no da un contexto 2D para dibujar una textura");
  return g;
};

/** Dibuja con canvas 2D y lo convierte en textura: etiquetas, carteles, pantallas, fachadas. */
export const textura2d = (ancho: number, alto: number, dibujar: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture => {
  const c = lienzoDe(ancho, alto);
  dibujar(ctx2d(c), c.width, c.height);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  tx.needsUpdate = true;
  return tx;
};

/**
 * Pegatina troquelada: el dibujo con un borde blanco alrededor y algo de brillo.
 * Con `curva` (radio) se dobla sobre un cilindro: una pegatina en una lata o un tubo.
 */
export const pegatina = (
  dibujar: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  op: { ancho?: number; alto?: number; px?: number; borde?: number; colorBorde?: string; curva?: number; rugosidad?: number; brillo?: number } = {}
) => {
  const px = op.px ?? 512;
  const w = op.ancho ?? 1;
  const h = op.alto ?? 1;
  const cw = Math.round(px * Math.max(1, w / h));
  const ch = Math.round(px * Math.max(1, h / w));
  const arte = lienzoDe(cw, ch);
  dibujar(ctx2d(arte), cw, ch);
  const tx = textura2d(cw, ch, (g) => {
    const b = (op.borde ?? 0.05) * Math.min(cw, ch);
    if (b > 0) {
      // El borde troquelado es la silueta del dibujo, en blanco, repetida en corona.
      const sil = lienzoDe(cw, ch);
      const gs = ctx2d(sil);
      gs.drawImage(arte, 0, 0);
      gs.globalCompositeOperation = "source-in";
      gs.fillStyle = op.colorBorde ?? "#ffffff";
      gs.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.drawImage(sil, Math.cos(a) * b, Math.sin(a) * b);
      }
    }
    g.drawImage(arte, 0, 0);
  });
  const geo = new THREE.PlaneGeometry(w, h, op.curva ? 32 : 1, 1);
  if (op.curva) {
    const curvaR = op.curva;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / curvaR;
      p.setX(i, Math.sin(a) * curvaR);
      p.setZ(i, Math.cos(a) * curvaR - curvaR);
    }
    geo.computeVertexNormals();
  }
  const m = new THREE.MeshPhysicalMaterial({
    map: tx,
    transparent: true,
    alphaTest: 0.4,
    roughness: op.rugosidad ?? 0.35,
    clearcoat: op.brillo ?? 0.6,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const pieza = new THREE.Mesh(geo, m);
  pieza.receiveShadow = true;
  pieza.castShadow = false;
  return pieza;
};

/**
 * Un trozo de cilindro con la textura envuelta (etiquetas de latas y botes).
 * El centro de la textura mira a +z, de frente a la cámara por defecto.
 */
export const etiquetaCilindro = (
  tx: THREE.Texture,
  op: { radio?: number; alto?: number; arco?: number; desde?: number; y?: number; transparente?: boolean; rugosidad?: number; brillo?: number; metal?: number; material?: THREE.MeshPhysicalMaterialParameters } = {}
) => {
  const arco = op.arco ?? Math.PI * 2;
  const geo = new THREE.CylinderGeometry(op.radio ?? 0.5, op.radio ?? 0.5, op.alto ?? 1, 128, 1, true, op.desde ?? -arco / 2, arco);
  const m = new THREE.MeshPhysicalMaterial({
    map: tx,
    transparent: !!op.transparente,
    alphaTest: op.transparente ? 0.3 : 0,
    roughness: op.rugosidad ?? 0.3,
    clearcoat: op.brillo ?? 0.8,
    clearcoatRoughness: 0.12,
    metalness: op.metal ?? 0,
    ...op.material,
  });
  const pieza = new THREE.Mesh(geo, m);
  pieza.position.y = op.y ?? 0;
  pieza.receiveShadow = true;
  pieza.castShadow = true;
  return pieza;
};
