/**
 * TEXTURAS PROCEDURALES — color + relieve + rugosidad dibujados con código,
 * sin descargar nada y con semilla (el mismo cartón en todas las pestañas).
 *
 * Un color liso ocupando media pantalla es lo que más delata un 3D barato: la
 * luz resbala igual por todas partes. Con un poco de fibra, veta o trama la luz
 * se rompe y el objeto pesa. Todas se repiten sin costura (ruido periódico),
 * así que se pueden tilear con `repetir`.
 */
import * as THREE from "three";
import { azar, limitar } from "./tiempo";
import { color } from "./nucleo";
import type { ColorEntrada } from "./nucleo";
import { lienzoDe } from "./piezas";

/** Ruido de valor que se repite cada `L` celdas. */
const ruidoValor = (semilla: number, L: number) => {
  const rnd = azar(semilla);
  const tabla = new Float32Array(L * L);
  for (let i = 0; i < L * L; i++) tabla[i] = rnd();
  const s = (x: number) => x * x * (3 - 2 * x);
  return (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = s(x - xi);
    const fy = s(y - yi);
    const a = ((xi % L) + L) % L;
    const b = ((yi % L) + L) % L;
    const a1 = (a + 1) % L;
    const b1 = (b + 1) % L;
    const arriba = tabla[b * L + a] + (tabla[b * L + a1] - tabla[b * L + a]) * fx;
    const abajo = tabla[b1 * L + a] + (tabla[b1 * L + a1] - tabla[b1 * L + a]) * fx;
    return arriba + (abajo - arriba) * fy;
  };
};

/** Suma de octavas (fbm) en coordenadas 0-1, periódica. */
const fbm = (semilla: number, base = 4, octavas = 4) => {
  const capas = Array.from({ length: octavas }, (_, o) => ({ f: ruidoValor(semilla + o * 101, base << o), k: base << o }));
  return (u: number, v: number): number => {
    let s = 0;
    let a = 0.5;
    let n = 0;
    for (const c of capas) {
      s += c.f(u * c.k, v * c.k) * a;
      n += a;
      a *= 0.5;
    }
    return s / n;
  };
};

const texDeLienzo = (c: HTMLCanvasElement, srgb: boolean, rep?: [number, number]): THREE.CanvasTexture => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (rep) t.repeat.set(rep[0], rep[1]);
  t.needsUpdate = true;
  return t;
};

export interface OpcionesTextura {
  color?: ColorEntrada;
  repetir?: [number, number];
  semilla?: number;
  /** lado en píxeles (512 por defecto) */
  tam?: number;
  /** cuánto relieve saca el mapa de normales */
  relieve?: number;
}

export interface MapasTextura {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

interface Pixel {
  c: [number, number, number];
  h: number;
  r: number;
}

/** Recorre cada píxel (u, v ∈ [0, 1)) y monta color, normales (del relieve) y rugosidad. */
const procedural = (op: OpcionesTextura, fn: (u: number, v: number, o: Pixel, base: THREE.Color) => void): MapasTextura => {
  const n = op.tam ?? 512;
  const cC = lienzoDe(n, n);
  const cN = lienzoDe(n, n);
  const cR = lienzoDe(n, n);
  const gC = cC.getContext("2d") as CanvasRenderingContext2D;
  const gN = cN.getContext("2d") as CanvasRenderingContext2D;
  const gR = cR.getContext("2d") as CanvasRenderingContext2D;
  const dC = gC.createImageData(n, n);
  const dN = gN.createImageData(n, n);
  const dR = gR.createImageData(n, n);
  const alt = new Float32Array(n * n);
  // El lienzo es sRGB y THREE.Color guarda lineal: se pasa a sRGB para escribirlo.
  const base = color(op.color ?? "#888888").clone().convertLinearToSRGB();
  const o: Pixel = { c: [0, 0, 0], h: 0, r: 0.8 };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      fn(x / n, y / n, o, base);
      dC.data[i * 4] = limitar(o.c[0]) * 255;
      dC.data[i * 4 + 1] = limitar(o.c[1]) * 255;
      dC.data[i * 4 + 2] = limitar(o.c[2]) * 255;
      dC.data[i * 4 + 3] = 255;
      const r = limitar(o.r) * 255;
      dR.data[i * 4] = r;
      dR.data[i * 4 + 1] = r;
      dR.data[i * 4 + 2] = r;
      dR.data[i * 4 + 3] = 255;
      alt[i] = o.h;
    }
  }
  const f = op.relieve ?? 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const dx = (alt[y * n + ((x + 1) % n)] - alt[y * n + ((x - 1 + n) % n)]) * f;
      const dy = (alt[((y + 1) % n) * n + x] - alt[((y - 1 + n) % n) * n + x]) * f;
      const l = Math.hypot(dx, dy, 1);
      dN.data[i * 4] = ((-dx / l) * 0.5 + 0.5) * 255;
      dN.data[i * 4 + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      dN.data[i * 4 + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      dN.data[i * 4 + 3] = 255;
    }
  }
  gC.putImageData(dC, 0, 0);
  gN.putImageData(dN, 0, 0);
  gR.putImageData(dR, 0, 0);
  return { map: texDeLienzo(cC, true, op.repetir), normalMap: texDeLienzo(cN, false, op.repetir), roughnessMap: texDeLienzo(cR, false, op.repetir) };
};

const escala = (o: Pixel, b: THREE.Color, k: number) => {
  o.c[0] = b.r * k;
  o.c[1] = b.g * k;
  o.c[2] = b.b * k;
};

export const texturas = {
  /** cartón kraft con fibras y manchas; `ondulado` añade las líneas de la onda */
  carton(op: OpcionesTextura & { ondulado?: boolean; ondas?: number } = {}) {
    const fib = fbm(op.semilla ?? 11, 16, 3);
    const man = fbm((op.semilla ?? 11) + 7, 3, 3);
    return procedural({ color: "#c39a66", relieve: 1.6, ...op }, (u, v, o, b) => {
      const f = fib(u, v * 6);
      const onda = op.ondulado ? 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * (op.ondas ?? 60)) : 0.5;
      escala(o, b, 0.86 + 0.18 * f - 0.12 * Math.max(0, man(u, v) - 0.6) + 0.04 * onda);
      o.h = f * 0.6 + onda * 0.5;
      o.r = 0.86 + 0.1 * f;
    });
  },
  /** madera con vetas (`color` = claro, `oscuro` = la veta) */
  madera(op: OpcionesTextura & { oscuro?: ColorEntrada; vetas?: number } = {}) {
    const n1 = fbm(op.semilla ?? 21, 4, 4);
    const n2 = fbm((op.semilla ?? 21) + 3, 24, 2);
    const claro = color(op.color ?? "#b07a4a").clone().convertLinearToSRGB();
    const oscuro = color(op.oscuro ?? "#6b4226").clone().convertLinearToSRGB();
    return procedural({ relieve: 1.2, ...op }, (u, v, o) => {
      const veta = Math.abs(Math.sin((v * (op.vetas ?? 9) + n1(u * 0.6, v) * 2.6) * Math.PI));
      const k = Math.pow(veta, 0.6) * 0.8 + n2(u * 0.3, v * 3) * 0.2;
      o.c[0] = oscuro.r + (claro.r - oscuro.r) * k;
      o.c[1] = oscuro.g + (claro.g - oscuro.g) * k;
      o.c[2] = oscuro.b + (claro.b - oscuro.b) * k;
      o.h = k * 0.4;
      o.r = 0.55 + 0.25 * (1 - k);
    });
  },
  /**
   * tablas en vertical (revestimiento, tarima, valla): cada tabla con su tono,
   * veta a lo largo y una junta oscura hundida. `tablas` = cuántas caben a lo
   * ancho de la textura (multiplica con `repetir`).
   */
  listones(op: OpcionesTextura & { oscuro?: ColorEntrada; tablas?: number; junta?: number } = {}) {
    const tablas = op.tablas ?? 8;
    const junta = op.junta ?? 0.07;
    const rnd = azar(op.semilla ?? 91);
    const tonos = Array.from({ length: tablas }, () => 0.8 + rnd() * 0.32);
    const desfase = Array.from({ length: tablas }, () => Math.floor(rnd() * 8));
    const veta = fbm((op.semilla ?? 91) + 4, 8, 3);
    const hueco = color(op.oscuro ?? "#2e1c10").clone().convertLinearToSRGB();
    return procedural({ color: "#a06a3e", relieve: 2.4, ...op }, (u, v, o, b) => {
      const x = u * tablas;
      const i = Math.floor(x) % tablas;
      const f = x - Math.floor(x);
      // La junta: un poco de canto redondeado a cada lado, no un corte seco.
      const canto = Math.min(1, Math.min(f, 1 - f) / junta);
      const vv = veta(u * 2 + desfase[i] / 8, v);
      const linea = 0.07 * Math.sin((f * 6 + vv * 5) * Math.PI);
      const k = tonos[i] * (0.9 + 0.18 * vv) + linea;
      const m = canto < 1 ? Math.pow(canto, 0.7) : 1;
      o.c[0] = hueco.r + (b.r * k - hueco.r) * m;
      o.c[1] = hueco.g + (b.g * k - hueco.g) * m;
      o.c[2] = hueco.b + (b.b * k - hueco.b) * m;
      o.h = m * (0.6 + linea);
      o.r = canto < 1 ? 0.95 : 0.62 + 0.18 * (1 - vv);
    });
  },
  /** papel con fibra muy suave */
  papel(op: OpcionesTextura = {}) {
    const n1 = fbm(op.semilla ?? 31, 24, 3);
    const n2 = fbm((op.semilla ?? 31) + 5, 4, 2);
    return procedural({ color: "#f3eee4", relieve: 0.8, ...op }, (u, v, o, b) => {
      escala(o, b, 0.95 + 0.06 * n1(u, v) - 0.04 * n2(u, v));
      o.h = n1(u, v) * 0.5;
      o.r = 0.92;
    });
  },
  /** tela con trama de hilos */
  tela(op: OpcionesTextura & { hilos?: number } = {}) {
    const n1 = fbm(op.semilla ?? 41, 8, 3);
    const hilos = op.hilos ?? 90;
    return procedural({ color: "#3b5a8a", relieve: 2.5, ...op }, (u, v, o, b) => {
      const a = Math.sin(u * Math.PI * 2 * hilos);
      const c = Math.sin(v * Math.PI * 2 * hilos);
      const trama = (Math.floor(u * hilos) + Math.floor(v * hilos)) % 2 ? a * a : c * c;
      escala(o, b, 0.78 + 0.2 * trama + 0.08 * n1(u, v));
      o.h = trama;
      o.r = 0.9;
    });
  },
  /** metal cepillado: rayas finas en una dirección (con metalness 1) */
  cepillado(op: OpcionesTextura & { rugosidad?: number } = {}) {
    const n1 = fbm(op.semilla ?? 51, 2, 3);
    const n2 = ruidoValor((op.semilla ?? 51) + 9, 512);
    return procedural({ color: "#c8ccd2", relieve: 0.6, ...op }, (u, v, o, b) => {
      const raya = n2(u * 4, v * 512) * 0.7 + n1(u, v) * 0.3;
      escala(o, b, 0.9 + 0.14 * raya);
      o.h = raya * 0.3;
      o.r = (op.rugosidad ?? 0.32) + 0.16 * (raya - 0.5);
    });
  },
  /**
   * asfalto; con `mojado` > 0, charcos oscuros y lisos. Devuelve también
   * `charcos`, la máscara para el `alphaMap` del suelo espejo.
   */
  asfalto(op: OpcionesTextura & { mojado?: number } = {}) {
    const grano = ruidoValor(op.semilla ?? 61, 256);
    const n1 = fbm((op.semilla ?? 61) + 1, 3, 4);
    const n2 = fbm((op.semilla ?? 61) + 2, 12, 2);
    const moj = op.mojado ?? 0.5;
    const lado = op.tam ?? 512;
    const masc = lienzoDe(lado, lado);
    const gm = masc.getContext("2d") as CanvasRenderingContext2D;
    const dm = gm.createImageData(lado, lado);
    let idx = 0;
    const res = procedural({ color: "#2b2d33", relieve: 3, ...op }, (u, v, o, b) => {
      const gr = grano(u * 256, v * 256);
      const charco = limitar((n1(u, v) - (0.62 - moj * 0.28)) / 0.06);
      escala(o, b, (0.75 + 0.5 * gr * gr + 0.15 * n2(u, v)) * (1 - 0.35 * charco));
      o.h = gr * (1 - charco) * 0.8;
      o.r = (0.82 - 0.25 * moj) * (1 - charco) + 0.04 * charco;
      const a = 255 * (1 - charco * 0.9);
      dm.data[idx++] = a;
      dm.data[idx++] = a;
      dm.data[idx++] = a;
      dm.data[idx++] = 255;
    });
    gm.putImageData(dm, 0, 0);
    return { ...res, charcos: texDeLienzo(masc, false, op.repetir) };
  },
  /**
   * Condensación: miles de gotitas (relieve + brillo) para latas, botellas y
   * vasos fríos. Úsalos como `clearcoatNormalMap` / `clearcoatRoughnessMap`.
   */
  condensacion(op: { tam?: number; repetir?: [number, number]; semilla?: number; cantidad?: number; grande?: number; relieve?: number; empanado?: number } = {}) {
    const n = op.tam ?? 1024;
    const rnd = azar(op.semilla ?? 81);
    const c = lienzoDe(n, n);
    const g = c.getContext("2d") as CanvasRenderingContext2D;
    g.fillStyle = "#000";
    g.fillRect(0, 0, n, n);
    g.globalCompositeOperation = "lighter";
    const gota = (x: number, y: number, r: number, k: number, alarga: number) => {
      for (const dx of [-n, 0, n]) {
        for (const dy of [-n, 0, n]) {
          // Se pinta también en las copias vecinas: la textura se repite sin costura.
          if (x + dx < -r || x + dx > n + r || y + dy < -r || y + dy > n + r) continue;
          const gr = g.createRadialGradient(x + dx - r * 0.25, y + dy - r * 0.25, 0, x + dx, y + dy, r);
          gr.addColorStop(0, `rgba(255,255,255,${k})`);
          gr.addColorStop(0.7, `rgba(255,255,255,${k * 0.55})`);
          gr.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = gr;
          g.beginPath();
          g.ellipse(x + dx, y + dy, r, r * alarga, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
    };
    const total = op.cantidad ?? 5200;
    for (let i = 0; i < total; i++) {
      const s = rnd();
      gota(rnd() * n, rnd() * n, 1.2 + (Math.pow(s, 3) * (op.grande ?? 9) * n) / 1024, 0.5 + 0.5 * rnd(), 1 + rnd() * 0.25);
    }
    g.globalCompositeOperation = "source-over";
    const d = g.getImageData(0, 0, n, n).data;
    const cN = lienzoDe(n, n);
    const cR = lienzoDe(n, n);
    const gN = cN.getContext("2d") as CanvasRenderingContext2D;
    const gR = cR.getContext("2d") as CanvasRenderingContext2D;
    const dN = gN.createImageData(n, n);
    const dR = gR.createImageData(n, n);
    const h = (x: number, y: number) => d[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255;
    const f = op.relieve ?? 3;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        const dx = (h(x + 1, y) - h(x - 1, y)) * f;
        const dy = (h(x, y + 1) - h(x, y - 1)) * f;
        const l = Math.hypot(dx, dy, 1);
        dN.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
        dN.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
        dN.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
        dN.data[i + 3] = 255;
        const enGota = Math.min(1, h(x, y) * 3);
        const r = ((op.empanado ?? 0.42) * (1 - enGota) + 0.04 * enGota) * 255;
        dR.data[i] = r;
        dR.data[i + 1] = r;
        dR.data[i + 2] = r;
        dR.data[i + 3] = 255;
      }
    }
    gN.putImageData(dN, 0, 0);
    gR.putImageData(dR, 0, 0);
    return { normalMap: texDeLienzo(cN, false, op.repetir), roughnessMap: texDeLienzo(cR, false, op.repetir) };
  },
  /** ruido genérico: yeso, piedra, plástico gastado */
  ruido(op: OpcionesTextura & { escala?: number; fuerza?: number; rugosidad?: number } = {}) {
    const n1 = fbm(op.semilla ?? 71, op.escala ?? 8, 4);
    const fu = op.fuerza ?? 0.15;
    return procedural({ color: "#bbbbbb", relieve: 1.5, ...op }, (u, v, o, b) => {
      escala(o, b, 1 - fu + 2 * fu * n1(u, v));
      o.h = n1(u, v);
      o.r = op.rugosidad ?? 0.7;
    });
  },
};

export type TipoSuperficie = "carton" | "madera" | "listones" | "papel" | "tela" | "cepillado" | "asfalto" | "ruido";

/** Material listo con una textura procedural. `material` = propiedades extra de three.js. */
export const superficie = (
  tipo: TipoSuperficie,
  op: OpcionesTextura & {
    ondulado?: boolean;
    ondas?: number;
    oscuro?: ColorEntrada;
    vetas?: number;
    hilos?: number;
    tablas?: number;
    junta?: number;
    mojado?: number;
    escala?: number;
    fuerza?: number;
    rugosidad?: number;
    /** cuánto relieve del mapa de normales usa el material */
    relieveMat?: number;
    material?: THREE.MeshPhysicalMaterialParameters;
  } = {}
) => {
  const t: MapasTextura = texturas[tipo](op);
  const metal = tipo === "cepillado";
  const comun = {
    map: t.map,
    normalMap: t.normalMap,
    roughnessMap: t.roughnessMap,
    roughness: 1,
    metalness: metal ? 1 : 0,
    normalScale: new THREE.Vector2(op.relieveMat ?? 1, op.relieveMat ?? 1),
  };
  const m = metal
    ? new THREE.MeshPhysicalMaterial({ ...comun, anisotropy: 0.6, ...op.material })
    : new THREE.MeshStandardMaterial({ ...comun, ...(op.material as THREE.MeshStandardMaterialParameters | undefined) });
  m.userData.texturas = t;
  return m;
};
