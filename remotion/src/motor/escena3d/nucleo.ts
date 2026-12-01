/**
 * EL NÚCLEO COMPARTIDO de un motor 3D: lo que todas las piezas del `ctx`
 * necesitan ver (renderer, escena, cámara, tamaño, calidad) y los ajustes de
 * postproceso por defecto.
 *
 * Cada `<Pista3D>` crea SU núcleo: no hay estado de módulo. Dos escenas 3D en
 * la misma composición (o el Studio recargando) no se pisan, y al desmontar se
 * libera todo lo que se creó.
 */
import * as THREE from "three";
import type { Marca } from "../marca";

export type Vec3 = [number, number, number];
export type ColorEntrada = THREE.ColorRepresentation;
export type Calidad3D = "boceto" | "final";

/** Lo que cambia entre boceto y final. El 3D siempre va con la tarjeta gráfica (`--gl=angle`). */
export interface NivelCalidad {
  nivel: Calidad3D;
  /** muestras de antialiasing del render de la escena */
  msaa: number;
  /** oclusión ambiental (GTAO) */
  ao: boolean;
  /** subfotogramas para el desenfoque de movimiento */
  subfotogramas: boolean;
  /** paso de la espiral del bokeh: más alto = menos muestras, más rápido */
  pasoDof: number;
  /** resolución del suelo espejo respecto del fotograma */
  reflejo: number;
}

export const CALIDADES: Record<Calidad3D, NivelCalidad> = {
  // El boceto es para mirar encuadre, luz y ritmo en el Studio sin esperar: sin
  // desenfoque de movimiento (8 renders menos por fotograma) y con menos bokeh.
  boceto: { nivel: "boceto", msaa: 4, ao: true, subfotogramas: false, pasoDof: 0.9, reflejo: 0.5 },
  final: { nivel: "final", msaa: 4, ao: true, subfotogramas: true, pasoDof: 0.5, reflejo: 0.6 },
};

export type Tonemap = "aces" | "agx" | "neutro" | "ninguno";

/** Lo que se ve encima de la luz: tone mapping, resplandor, foco, grano… */
export interface AjustesPost {
  exposicion: number;
  /** 'aces' cine con contraste · 'agx' suave · 'neutro' colores de marca exactos */
  tonemap: Tonemap;
  /** lo que pasa de `umbral` irradia: bombillas 2-8, neón 5-8 */
  bloom: { fuerza: number; radio: number; umbral: number };
  /** oclusión ambiental: rincones y contactos más oscuros */
  ao: { fuerza: number; radio: number; grosor: number };
  /** profundidad de campo; `foco: null` = lo que mira la cámara */
  dof: { apertura: number; foco: FocoEntrada | null; max: number };
  /** franja nítida horizontal (tilt-shift): 0,6-1 en maquetas */
  maqueta: { fuerza: number; foco: number; ancho: number };
  /** desenfoque de movimiento por acumulación (solo en calidad final) */
  movimiento: { muestras: number; obturador: number };
  grano: number;
  vineta: number;
  aberracion: number;
  grado: {
    contraste: number;
    saturacion: number;
    temperatura: number;
    /** tinte de las sombras (hex) o null */
    sombras: string | null;
    /** tinte de las luces (hex) o null */
    luces: string | null;
    mezcla: number;
  };
}

/** Dónde está el foco: un objeto (lo sigue), un punto o una distancia en metros. */
export type FocoEntrada = THREE.Object3D | Vec3 | THREE.Vector3 | number;

export type ParcialPost = {
  [K in keyof AjustesPost]?: AjustesPost[K] extends object ? Partial<AjustesPost[K]> : AjustesPost[K];
};

export const POST_BASE: AjustesPost = {
  exposicion: 1,
  tonemap: "aces",
  bloom: { fuerza: 0.35, radio: 0.55, umbral: 1.0 },
  ao: { fuerza: 1, radio: 0.35, grosor: 1.0 },
  dof: { apertura: 0.25, foco: null, max: 18 },
  maqueta: { fuerza: 0, foco: 0.5, ancho: 0.18 },
  movimiento: { muestras: 8, obturador: 0.5 },
  grano: 0.035,
  vineta: 0.28,
  aberracion: 0.8,
  grado: { contraste: 1.04, saturacion: 1.04, temperatura: 0, sombras: null, luces: null, mezcla: 0.12 },
};

/** Copia profunda de los ajustes con lo que pida la escena encima (sin tocar objetos de three). */
export const fusionarPost = (a: AjustesPost, b?: ParcialPost): AjustesPost => {
  const r = {
    ...a,
    bloom: { ...a.bloom },
    ao: { ...a.ao },
    dof: { ...a.dof },
    maqueta: { ...a.maqueta },
    movimiento: { ...a.movimiento },
    grado: { ...a.grado },
  };
  if (!b) return r;
  if (b.exposicion !== undefined) r.exposicion = b.exposicion;
  if (b.tonemap !== undefined) r.tonemap = b.tonemap;
  if (b.grano !== undefined) r.grano = b.grano;
  if (b.vineta !== undefined) r.vineta = b.vineta;
  if (b.aberracion !== undefined) r.aberracion = b.aberracion;
  Object.assign(r.bloom, b.bloom);
  Object.assign(r.ao, b.ao);
  Object.assign(r.dof, b.dof);
  Object.assign(r.maqueta, b.maqueta);
  Object.assign(r.movimiento, b.movimiento);
  Object.assign(r.grado, b.grado);
  return r;
};

/** Lo que la cámara por claves deja dicho para el foco en cada instante. */
export interface InfoCamara {
  mira: THREE.Vector3 | null;
  foco: THREE.Vector3 | number | null;
  apertura: number | null;
}

/** Una sombra de contacto que sigue a su objeto. */
export interface Contacto {
  sombra: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  obj: THREE.Object3D;
  y0: number;
  radio: number;
  alto: number;
  opacidad: number;
  base: number;
}

export interface Nucleo {
  renderer: THREE.WebGLRenderer;
  escena: THREE.Scene;
  camara: THREE.PerspectiveCamera;
  ancho: number;
  alto: number;
  fps: number;
  Q: NivelCalidad;
  /** ajustes de postproceso VIVOS: se reponen a los de la escena antes de cada `pintar` */
  P: AjustesPost;
  cam: InfoCamara;
  contactos: Contacto[];
  marca: Marca | null;
  /** lo que hay que liberar al desmontar (texturas, geometrías, render targets) */
  desechables: { dispose(): void }[];
  pmrem: THREE.PMREMGenerator | null;
}

export const vec = (v?: Vec3 | THREE.Vector3 | null): THREE.Vector3 =>
  v instanceof THREE.Vector3 ? v.clone() : new THREE.Vector3(...(v ?? [0, 0, 0]));

export const color = (c: ColorEntrada): THREE.Color => (c instanceof THREE.Color ? c : new THREE.Color(c));

/** Color en HDR: `k` > 1 pasa del blanco y el resplandor lo hace brillar. */
export const hdr = (c: ColorEntrada, k = 1): THREE.Color => color(c).clone().multiplyScalar(k);

export const mezclaBlanco = (c: ColorEntrada, k: number): THREE.Color =>
  color(c).clone().lerp(new THREE.Color("#ffffff"), k);
