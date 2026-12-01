/**
 * PARTÍCULAS DETERMINISTAS: motas de luz (bokeh), chispas, burbujas, gotas,
 * confeti y vapor. Cada partícula sale de una semilla y su posición es una
 * fórmula de `t`: nada se integra fotograma a fotograma, así que el fotograma
 * 200 sale igual lo dibuje quien lo dibuje.
 *
 * Son la ANIMACIÓN SECUNDARIA: lo que hace que el plano no esté nunca quieto
 * sin pedir atención. Se pintan con `.pintar(t, fuerza)` dentro de `pintar`.
 */
import * as THREE from "three";
import { azar } from "./tiempo";
import { color, vec } from "./nucleo";
import type { ColorEntrada, Vec3 } from "./nucleo";
import { mat, brilloBorde } from "./materiales";
import { textura2d } from "./piezas";

export type ConPintar<T> = T & { pintar(t: number, fuerza?: number): void };

let spriteSuave: THREE.CanvasTexture | null = null;
const sprite = () => {
  spriteSuave =
    spriteSuave ??
    textura2d(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.45, "rgba(255,255,255,0.45)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
    });
  return spriteSuave;
};

/** Vapor o humo que sube desde `origen` y se abre. */
export const vapor = (op: { cantidad?: number; semilla?: number; origen?: Vec3; tam?: number; color?: ColorEntrada; altura?: number; ancho?: number; velocidad?: number; opacidad?: number } = {}) => {
  const n = op.cantidad ?? 40;
  const rnd = azar(op.semilla ?? 7);
  const origen = vec(op.origen ?? [0, 0, 0]);
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  const fases = Array.from({ length: n }, () => ({ f: rnd(), a: rnd() * Math.PI * 2, r: rnd(), v: 0.7 + rnd() * 0.6 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
  const m = new THREE.PointsMaterial({ size: op.tam ?? 0.35, map: sprite(), transparent: true, depthWrite: false, vertexColors: true, sizeAttenuation: true });
  const pts = new THREE.Points(geo, m) as unknown as ConPintar<THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>>;
  const c = color(op.color ?? "#ffffff");
  const alto = op.altura ?? 1.4;
  const ancho = op.ancho ?? 0.25;
  const vel = op.velocidad ?? 0.5;
  const opac = op.opacidad ?? 0.55;
  pts.frustumCulled = false;
  pts.pintar = (t, fuerza = 1) => {
    fases.forEach((q, i) => {
      const u = (((t * vel * q.v + q.f) % 1) + 1) % 1;
      const abre = ancho * (0.3 + u);
      pos[i * 3] = origen.x + Math.sin(q.a + t * 1.3 * q.v + u * 3) * abre * (0.5 + q.r);
      pos[i * 3 + 1] = origen.y + u * alto;
      pos[i * 3 + 2] = origen.z + Math.cos(q.a + t * 1.1) * abre * 0.6 * q.r;
      col[i * 4] = c.r;
      col[i * 4 + 1] = c.g;
      col[i * 4 + 2] = c.b;
      col[i * 4 + 3] = Math.sin(Math.PI * u) * opac * fuerza;
    });
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  return pts;
};

export type TipoParticula = "motas" | "chispas" | "burbujas" | "gotas" | "confeti";

const TAM: Record<TipoParticula, number> = { motas: 0.03, chispas: 0.012, burbujas: 0.05, gotas: 0.03, confeti: 0.06 };

/**
 * Un enjambre de partículas en una caja `zona` centrada en `centro`.
 *   motas    — puntos de luz que flotan (con desenfoque de foco = bokeh)
 *   chispas  — salen disparadas, caen con gravedad y brillan
 *   burbujas — suben, con brillo de borde e irisación
 *   gotas    — caen y se estiran
 *   confeti  — cae dando vueltas
 */
export const particulas = (op: { tipo?: TipoParticula; cantidad?: number; semilla?: number; centro?: Vec3; zona?: Vec3; color?: ColorEntrada; colores?: ColorEntrada[]; colorBorde?: ColorEntrada; borde?: number; tam?: number; intensidad?: number; velocidad?: number } = {}) => {
  const tipo = op.tipo ?? "motas";
  const n = op.cantidad ?? 60;
  const rnd = azar(op.semilla ?? 9);
  const c0 = vec(op.centro ?? [0, 1, 0]);
  const [zx, zy, zz] = op.zona ?? [6, 3, 4];
  const cols = (op.colores ?? [op.color ?? (tipo === "chispas" ? "#ffb347" : "#ffffff")]).map((c) => color(c));
  const tam = op.tam ?? TAM[tipo];
  let geo: THREE.BufferGeometry;
  let m: THREE.Material;
  if (tipo === "motas") {
    geo = new THREE.IcosahedronGeometry(1, 2);
    m = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  } else if (tipo === "chispas") {
    geo = new THREE.BoxGeometry(1, 1, 1);
    m = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  } else if (tipo === "burbujas") {
    geo = new THREE.SphereGeometry(1, 24, 16);
    m = mat.agua("#ffffff", { thickness: 0, ior: 1.0, iridescence: 0.9, iridescenceIOR: 1.3, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, envMapIntensity: 3 });
  } else if (tipo === "gotas") {
    geo = new THREE.SphereGeometry(1, 16, 12);
    m = mat.agua("#ffffff", { thickness: 0.1 });
  } else {
    geo = new THREE.PlaneGeometry(1, 0.6);
    m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, color: "#ffffff" });
  }
  if (tipo === "burbujas" || tipo === "gotas") brilloBorde(m, { color: op.colorBorde ?? "#dff6ff", fuerza: op.borde ?? 1.4, potencia: 2.6 });
  const im = new THREE.InstancedMesh(geo, m, n) as ConPintar<THREE.InstancedMesh>;
  im.frustumCulled = false;
  im.castShadow = tipo === "confeti";
  im.receiveShadow = false;
  const datos = Array.from({ length: n }, (_, i) => ({
    x: (rnd() - 0.5) * zx,
    y: (rnd() - 0.5) * zy,
    z: (rnd() - 0.5) * zz,
    f: rnd(),
    v: 0.6 + rnd() * 0.8,
    s: 0.5 + rnd(),
    a: rnd() * 6.283,
    b: rnd() * 6.283,
    c: cols[i % cols.length],
  }));
  const brilla = tipo === "motas" || tipo === "chispas";
  const intens = op.intensidad ?? (tipo === "motas" ? 3 : tipo === "chispas" ? 8 : 1);
  datos.forEach((d, i) => im.setColorAt(i, brilla ? d.c.clone().multiplyScalar(intens) : d.c));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const arriba = new THREE.Vector3(0, 1, 0);
  const vel = op.velocidad ?? 1;
  const ciclo = (x: number) => ((x % 1) + 1) % 1;
  im.pintar = (t, fuerza = 1) => {
    datos.forEach((d, i) => {
      let sc = tam * d.s * fuerza;
      q.identity();
      if (tipo === "motas") {
        p.set(c0.x + d.x + 0.25 * Math.sin(t * 0.3 * vel + d.a), c0.y + d.y + 0.2 * Math.sin(t * 0.23 * vel + d.b), c0.z + d.z + 0.2 * Math.cos(t * 0.27 * vel + d.a));
        sc *= 0.7 + 0.3 * Math.sin(t * 1.7 + d.b);
        s.set(sc, sc, sc);
      } else if (tipo === "chispas") {
        const per = 0.9 / vel;
        const u = ciclo(t / per + d.f);
        const edad = u * per;
        dir.set(Math.cos(d.a) * 1.6, 2.2 + d.v * 1.5, Math.sin(d.a) * 1.6).multiplyScalar(vel);
        p.set(c0.x + dir.x * edad, c0.y + dir.y * edad - 4.9 * edad * edad, c0.z + dir.z * edad);
        dir.set(dir.x, dir.y - 9.8 * edad, dir.z).normalize();
        q.setFromUnitVectors(arriba, dir);
        sc *= 1 - u;
        s.set(sc, sc * 9 * (1 - u * 0.5), sc);
      } else if (tipo === "burbujas") {
        const u = ciclo(t * 0.22 * vel * d.v + d.f);
        p.set(c0.x + d.x + 0.05 * Math.sin(t * 3 + d.a), c0.y - zy / 2 + u * zy, c0.z + d.z + 0.04 * Math.cos(t * 2.4 + d.b));
        sc *= Math.sin(Math.PI * Math.min(1, u * 1.15));
        s.set(sc, sc, sc);
      } else if (tipo === "gotas") {
        const u = ciclo(t * 0.5 * vel * d.v + d.f);
        p.set(c0.x + d.x, c0.y + zy / 2 - u * u * zy, c0.z + d.z);
        s.set(sc, sc * (1.2 + u * 1.5), sc);
      } else {
        const u = ciclo(t * 0.18 * vel * d.v + d.f);
        p.set(c0.x + d.x + 0.3 * Math.sin(t * 1.3 + d.a), c0.y + zy / 2 - u * zy, c0.z + d.z + 0.3 * Math.cos(t * 1.1 + d.b));
        e.set(t * 3 * d.v + d.a, t * 2.2 + d.b, t * 1.7 * d.v);
        q.setFromEuler(e);
        s.set(sc, sc, sc);
      }
      if (sc <= 1e-5) s.set(1e-5, 1e-5, 1e-5);
      m4.compose(p, q, s);
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
};
