/**
 * ENTRADAS Y CAÍDAS de objetos 3D, deterministas.
 *
 * `entrada()` recoloca el objeto desde su estado INICIAL cada vez que se llama,
 * así que da igual qué fotograma se dibujó antes: por eso el motor guarda la
 * base de cada objeto justo después de `crear()` y no la primera vez que se
 * usa (eso dependería del fotograma por el que empezara cada pestaña).
 */
import * as THREE from "three";
import { ease, limitar, muelle } from "./tiempo";

export interface Base3D {
  pos: THREE.Vector3;
  esc: THREE.Vector3;
  rot: THREE.Euler;
}

/** Posición, escala y giro iniciales del objeto (los de cuando se creó). */
export const base = (obj: THREE.Object3D): Base3D => {
  const ud = obj.userData as { _base?: Base3D };
  if (!ud._base) ud._base = { pos: obj.position.clone(), esc: obj.scale.clone(), rot: obj.rotation.clone() };
  return ud._base;
};

export type DesdeEntrada = "escala" | "abajo" | "arriba" | "izquierda" | "derecha" | "giro" | "muelle";

export interface OpcionesEntrada {
  dur?: number;
  desde?: DesdeEntrada;
  /** distancia del desplazamiento, en metros */
  dist?: number;
  /** segundo en que empieza a salir */
  fin?: number;
  durSalida?: number;
  frecuencia?: number;
  amortigua?: number;
}

/**
 * El objeto aparece (con rebote) a partir de `inicio` y, con `fin`, se va.
 * Devuelve el progreso 0-1. Lo recoloca desde su base: suma tus
 * desplazamientos DESPUÉS de llamarla, nunca antes.
 */
export const entrada = (obj: THREE.Object3D, t: number, inicio: number, op: OpcionesEntrada = {}): number => {
  const b = base(obj);
  const dur = op.dur ?? 0.6;
  const dist = op.dist ?? 1;
  const desde = op.desde ?? "escala";
  let p = limitar((t - inicio) / dur);
  if (op.fin !== undefined) p = Math.min(p, 1 - limitar((t - op.fin) / (op.durSalida ?? 0.4)));
  obj.position.copy(b.pos);
  obj.scale.copy(b.esc);
  obj.rotation.copy(b.rot);
  obj.visible = p > 0.001;
  if (!obj.visible) return 0;
  const minimo = 0.0001;
  if (desde === "escala") {
    obj.scale.multiplyScalar(Math.max(minimo, ease.rebote(p)));
  } else if (desde === "giro") {
    obj.scale.multiplyScalar(Math.max(minimo, ease.rebote(p)));
    obj.rotation.y += (1 - ease.salida(p)) * Math.PI * 1.5;
  } else if (desde === "muelle") {
    const m = muelle(t, inicio, { frecuencia: op.frecuencia ?? 1.6, amortigua: op.amortigua ?? 5.5 });
    obj.scale.multiplyScalar(Math.max(minimo, m));
  } else {
    // Lo que cae desde arriba BOTA; lo que llega de lado o de abajo se pasa y vuelve.
    const e = desde === "arriba" ? ease.botar(p) : ease.rebote(p);
    const eje = desde === "abajo" || desde === "arriba" ? "y" : "x";
    const signo = desde === "abajo" || desde === "izquierda" ? -1 : 1;
    obj.position[eje] += signo * dist * (1 - e);
    if (desde !== "arriba") obj.scale.multiplyScalar(Math.max(minimo, 0.4 + 0.6 * ease.salida(p)));
  }
  return p;
};

export interface Caida {
  /** altura sobre el suelo */
  y: number;
  /** 0-1 en el instante del golpe: úsalo para aplastar (squash) */
  aplastar: number;
  tocando: boolean;
}

/**
 * Caída con botes de verdad (gravedad `g`, cada bote pierde `rebote`). Devuelve
 * la altura y cuánto aplastar en cada golpe; la escena coloca el objeto.
 */
export const caida = (t: number, inicio: number, op: { altura?: number; rebote?: number; g?: number } = {}): Caida => {
  const h = op.altura ?? 3;
  const e = op.rebote ?? 0.45;
  const gr = op.g ?? 30;
  let s = t - inicio;
  if (s <= 0) return { y: h, aplastar: 0, tocando: false };
  const t1 = Math.sqrt((2 * h) / gr);
  if (s < t1) return { y: h - 0.5 * gr * s * s, aplastar: 0, tocando: false };
  s -= t1;
  let v = gr * t1 * e;
  for (let k = 0; k < 8 && v > 0.2; k++) {
    const vuelo = (2 * v) / gr;
    if (s < vuelo) {
      const y = v * s - 0.5 * gr * s * s;
      const golpe = Math.max(0, 1 - s / 0.08) * (v / (gr * t1));
      return { y, aplastar: golpe, tocando: s < 0.03 };
    }
    s -= vuelo;
    v *= e;
  }
  return { y: 0, aplastar: 0, tocando: true };
};
