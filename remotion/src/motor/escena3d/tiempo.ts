/**
 * EL TIEMPO DE UNA ESCENA 3D — curvas, claves, muelles y azar con semilla.
 *
 * Todo lo que mueve una escena 3D sale de aquí y depende SOLO del segundo `t`
 * que recibe `pintar(t)`. Esa es la regla que hace que el 3D quepa en Remotion:
 * cada fotograma se dibuja en la pestaña que toque y en el orden que toque, y
 * el desenfoque de movimiento llama a `pintar` varias veces por fotograma con
 * instantes vecinos. Un `Math.random()` o un estado que se arrastre de un
 * fotograma al siguiente daría otro vídeo en cada render.
 *
 * Datos puros, sin `three` en tiempo de ejecución: `mezcla` reconoce colores y
 * vectores por su forma (`clone` + `lerp`), no por su clase.
 */

export type Curva = (x: number) => number;

const C1 = 1.70158;
const C2 = C1 * 1.525;
const C3 = C1 + 1;

/** Las curvas con nombre. Se eligen por intención, como los `EASE` de `motion.ts`. */
export const ease = {
  lineal: (x: number) => x,
  /** entra y sale suave: cámara, reposicionamientos */
  suave: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  /** rápido al principio y frena: entradas */
  salida: (x: number) => 1 - Math.pow(1 - x, 3),
  /** lento al principio y acelera: salidas */
  entrada: (x: number) => x * x * x,
  salidaFuerte: (x: number) => 1 - Math.pow(1 - x, 5),
  suaveFuerte: (x: number) => (x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2),
  expo: (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  /** se pasa un poco y vuelve: piezas que llegan con cuerpo */
  rebote: (x: number) => 1 + C3 * Math.pow(x - 1, 3) + C1 * Math.pow(x - 1, 2),
  /** retrocede antes de salir: lo que «coge impulso» */
  anticipa: (x: number) => C3 * x * x * x - C1 * x * x,
  anticipaRebote: (x: number) =>
    x < 0.5
      ? (Math.pow(2 * x, 2) * ((C2 + 1) * 2 * x - C2)) / 2
      : (Math.pow(2 * x - 2, 2) * ((C2 + 1) * (x * 2 - 2) + C2) + 2) / 2,
  elastico: (x: number) =>
    x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin(((x * 10 - 0.75) * (2 * Math.PI)) / 3) + 1,
  /** cae y bota hasta quedarse quieto */
  botar: (x: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) {
      const y = x - 1.5 / d1;
      return n1 * y * y + 0.75;
    }
    if (x < 2.5 / d1) {
      const y = x - 2.25 / d1;
      return n1 * y * y + 0.9375;
    }
    const y = x - 2.625 / d1;
    return n1 * y * y + 0.984375;
  },
};

export type NombreEase = keyof typeof ease;
export type EaseEntrada = NombreEase | Curva;

export const curva = (e?: EaseEntrada): Curva => (typeof e === "function" ? e : e ? ease[e] : ease.lineal);

export const limitar = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));

/** 0 → 1 entre los segundos `a` y `b` (limitado), con su curva. */
export const entre = (t: number, a: number, b: number, e: EaseEntrada = "lineal"): number =>
  curva(e)(limitar((t - a) / (b - a || 1e-6)));

/** Lo que se puede interpolar: números, listas `[x, y, z]` y objetos de three con `lerp`. */
interface Interpolable<T> {
  clone(): T;
  lerp(otro: T, p: number): T;
}
export type Mezclable = number | number[] | Interpolable<unknown>;

export function mezcla(a: number, b: number, p: number): number;
export function mezcla(a: number[], b: number[], p: number): number[];
export function mezcla<T extends Interpolable<T>>(a: T, b: T, p: number): T;
export function mezcla(a: Mezclable, b: Mezclable, p: number): Mezclable {
  if (Array.isArray(a)) {
    const bb = b as number[];
    return a.map((v, i) => v + (bb[i] - v) * p);
  }
  if (typeof a === "number") return a + ((b as number) - a) * p;
  return (a.clone() as Interpolable<unknown>).lerp(b, p) as Mezclable;
}

/**
 * Un muelle de verdad: 0 → 1 con sobrepaso y una oscilación que se apaga.
 * `frecuencia` en vueltas por segundo; `amortigua`, cuánto se frena.
 */
export const muelle = (t: number, inicio: number, op: { frecuencia?: number; amortigua?: number } = {}): number => {
  const s = t - inicio;
  if (s <= 0) return 0;
  const f = op.frecuencia ?? 2.2;
  const a = op.amortigua ?? 6;
  return 1 - Math.exp(-a * s) * Math.cos(2 * Math.PI * f * s);
};

/** Una clave: `[segundo, valor]` o `[segundo, valor, curva para llegar a ella]`. */
export type Clave<V> = [number, V] | [number, V, EaseEntrada];

/** Valor por claves: número, lista o color/vector de three. */
export function claves(t: number, pares: Clave<number>[], e?: EaseEntrada): number;
export function claves(t: number, pares: Clave<number[]>[], e?: EaseEntrada): number[];
export function claves<T extends Interpolable<T>>(t: number, pares: Clave<T>[], e?: EaseEntrada): T;
export function claves(t: number, pares: Clave<Mezclable>[], e: EaseEntrada = "suave"): Mezclable {
  if (t <= pares[0][0]) return pares[0][1];
  for (let i = 0; i < pares.length - 1; i++) {
    const [t0, v0] = pares[i];
    const [t1, v1, e1] = pares[i + 1];
    if (t < t1) {
      const p = curva(e1 ?? e)((t - t0) / (t1 - t0 || 1e-6));
      return mezcla(v0 as number, v1 as number, p);
    }
  }
  return pares[pares.length - 1][1];
}

/**
 * Números al azar REPETIBLES (mulberry32). Se llama en `crear()` y se guardan
 * los valores; dentro de `pintar(t)` no se tira el dado nunca.
 */
export const azar = (semilla = 1): (() => number) => {
  let a = semilla >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

/** Número con separador de miles a la española: 12500 → «12.500». */
export const numero = (v: number, dec = 0): string => {
  const fijo = Math.abs(v).toFixed(dec);
  const [ent, fr] = fijo.split(".");
  const conPuntos = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (v < 0 ? "−" : "") + conPuntos + (fr ? "," + fr : "");
};
