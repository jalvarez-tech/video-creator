/**
 * LA CÁMARA DE CINE de una escena 3D: claves con posición, mirada, focal,
 * inclinación, foco y apertura, y tres movimientos hechos (órbita, empujón y
 * grúa). Todo devuelve `cam(t)`, que se llama dentro de `pintar(t)`.
 *
 * El foco y la apertura viajan con las claves: dos claves con `foco` distinto
 * son un CAMBIO DE FOCO sin escribir nada más. El postproceso lee lo que la
 * cámara deja en `nucleo.cam`.
 */
import * as THREE from "three";
import { curva, entre, mezcla } from "./tiempo";
import type { EaseEntrada } from "./tiempo";
import { vec } from "./nucleo";
import type { Nucleo, Vec3 } from "./nucleo";

export interface ClaveCamara {
  /** segundo de la clave */
  t: number;
  pos: Vec3;
  /** a dónde mira (por defecto, el origen) */
  mira?: Vec3;
  /** campo de visión vertical en grados (en 16:9): 24-32 ≈ 50-85 mm; macro 22-26 */
  fov?: number;
  /** inclinación del horizonte en grados */
  giro?: number;
  /** lo que sale nítido: un punto o una distancia en metros (por defecto, `mira`) */
  foco?: Vec3 | number;
  /** cuánto se desenfoca lo demás: 0 nada · 0,25-0,4 plano general · 0,8-1 macro · 1-1,3 maqueta */
  apertura?: number;
  /** curva para LLEGAR a esta clave */
  ease?: EaseEntrada;
}

export interface OpcionesCamara {
  /** pasa por todas las claves sin pararse (vuelos, grúas largas) */
  continuo?: boolean;
  /** balanceo de cámara en mano, en metros: 0,03-0,1 */
  deriva?: number;
  ease?: EaseEntrada;
}

export type Cam = (t: number) => void;

interface ClaveInterna {
  t: number;
  pos: THREE.Vector3;
  mira: THREE.Vector3;
  fov: number;
  giro: number;
  foco: THREE.Vector3 | number | undefined;
  apertura: number | undefined;
  ease?: EaseEntrada;
}

export const fabricaCamara = (n: Nucleo) => {
  const { camara } = n;

  /**
   * En vertical se abre el fov solo: una escena escrita en 16:9 se ve entera en
   * 9:16 sin tocar las claves (cabe ~72 % del ancho horizontal).
   */
  const fov = (f: number): number => {
    if (n.ancho >= n.alto) return f;
    const hfov = 2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(f) / 2) * 16) / 9);
    const quiero = hfov * 0.72;
    const v = 2 * Math.atan(Math.tan(quiero / 2) / (n.ancho / n.alto));
    return Math.min(100, THREE.MathUtils.radToDeg(v));
  };

  const aplicar = (pos: THREE.Vector3, mira: THREE.Vector3, f: number, giro: number) => {
    camara.position.copy(pos);
    camara.up.set(0, 1, 0);
    camara.lookAt(mira);
    if (giro) camara.rotateZ(THREE.MathUtils.degToRad(giro));
    camara.fov = fov(f);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
  };

  const camaraPorClaves = (lista: ClaveCamara[], op: OpcionesCamara = {}): Cam => {
    const ks: ClaveInterna[] = lista.map((k) => ({
      t: k.t,
      pos: vec(k.pos),
      mira: vec(k.mira ?? [0, 0, 0]),
      fov: k.fov ?? 35,
      giro: k.giro ?? 0,
      foco: k.foco === undefined ? undefined : typeof k.foco === "number" ? k.foco : vec(k.foco),
      apertura: k.apertura,
      ease: k.ease,
    }));
    const curvaPos = ks.length > 2 ? new THREE.CatmullRomCurve3(ks.map((k) => k.pos), false, "centripetal") : null;
    const curvaMira = ks.length > 2 ? new THREE.CatmullRomCurve3(ks.map((k) => k.mira), false, "centripetal") : null;
    const deriva = op.deriva ?? 0;
    const focoDe = (k: ClaveInterna) => k.foco ?? k.mira;

    return (t: number) => {
      let pos: THREE.Vector3;
      let mira: THREE.Vector3;
      let f: number;
      let giro: number;
      let ia = 0;
      let ib = 0;
      let pl = 0;
      const ult = ks.length - 1;
      if (t <= ks[0].t) {
        ({ pos, mira, fov: f, giro } = ks[0]);
        pos = pos.clone();
        mira = mira.clone();
      } else if (t >= ks[ult].t) {
        ia = ib = ult;
        ({ pos, mira, fov: f, giro } = ks[ult]);
        pos = pos.clone();
        mira = mira.clone();
      } else if (op.continuo && curvaPos && curvaMira) {
        // Recorrido continuo: el tiempo total se reparte por la curva que pasa
        // por todas las claves; la curva de la opción gobierna todo el viaje.
        const tot = ks[ult].t - ks[0].t;
        const tt = ks[0].t + curva(op.ease ?? "lineal")((t - ks[0].t) / tot) * tot;
        let j = 0;
        while (j < ult - 1 && tt >= ks[j + 1].t) j++;
        const lj = (tt - ks[j].t) / (ks[j + 1].t - ks[j].t);
        const uc = (j + lj) / ult;
        pos = curvaPos.getPoint(uc);
        mira = curvaMira.getPoint(uc);
        f = mezcla(ks[j].fov, ks[j + 1].fov, lj);
        giro = mezcla(ks[j].giro, ks[j + 1].giro, lj);
        ia = j;
        ib = j + 1;
        pl = lj;
      } else {
        let i = 0;
        while (i < ult - 1 && t >= ks[i + 1].t) i++;
        const a = ks[i];
        const b = ks[i + 1];
        const p = curva(b.ease ?? op.ease ?? "suave")((t - a.t) / (b.t - a.t));
        pos = a.pos.clone().lerp(b.pos, p);
        mira = a.mira.clone().lerp(b.mira, p);
        f = mezcla(a.fov, b.fov, p);
        giro = mezcla(a.giro, b.giro, p);
        ia = i;
        ib = i + 1;
        pl = p;
      }
      if (deriva) {
        // Tres senos de periodos primos entre sí: un vaivén que no se repite a la vista.
        pos.x += deriva * Math.sin(t * 0.61 + 0.3);
        pos.y += deriva * 0.6 * Math.sin(t * 0.83 + 1.1);
        pos.z += deriva * 0.5 * Math.sin(t * 0.47 + 2.0);
      }
      aplicar(pos, mira, f, giro);
      const fa = focoDe(ks[ia]);
      const fb = focoDe(ks[ib]);
      if (typeof fa === "number" && typeof fb === "number") n.cam.foco = mezcla(fa, fb, pl);
      else {
        const va = typeof fa === "number" ? mira : fa;
        const vb = typeof fb === "number" ? mira : fb;
        n.cam.foco = va.clone().lerp(vb, pl);
      }
      const aa = ks[ia].apertura;
      const ab = ks[ib].apertura;
      n.cam.apertura = aa === undefined && ab === undefined ? null : mezcla(aa ?? ab ?? 0, ab ?? aa ?? 0, pl);
      n.cam.mira = mira;
    };
  };

  /** Movimientos hechos. Todos devuelven `cam(t)` igual que `camaraPorClaves`. */
  const rig = {
    /** órbita alrededor de un punto; ángulos en grados (0 = de frente, desde +z) */
    orbita(op: {
      centro?: Vec3;
      radio?: number;
      radioFin?: number;
      angulos?: [number, number];
      alturas?: [number, number];
      t?: [number, number];
      fovs?: [number, number];
      foco?: Vec3;
      apertura?: number;
      ease?: EaseEntrada;
    }): Cam {
      const c = vec(op.centro ?? [0, 1, 0]);
      const r0 = op.radio ?? 6;
      const r1 = op.radioFin ?? r0;
      const [a0, a1] = op.angulos ?? [-25, 25];
      const [h0, h1] = op.alturas ?? [1.5, 1.5];
      const [t0, t1] = op.t ?? [0, 8];
      const [f0, f1] = op.fovs ?? [32, 32];
      return (t: number) => {
        const p = entre(t, t0, t1, op.ease ?? "suave");
        const a = THREE.MathUtils.degToRad(mezcla(a0, a1, p));
        const r = mezcla(r0, r1, p);
        const pos = new THREE.Vector3(c.x + Math.sin(a) * r, c.y + mezcla(h0, h1, p), c.z + Math.cos(a) * r);
        aplicar(pos, c, mezcla(f0, f1, p), 0);
        n.cam.mira = c.clone();
        n.cam.foco = op.foco ? vec(op.foco) : c.clone();
        n.cam.apertura = op.apertura ?? null;
      };
    },
    /** empujón (dolly in) de `desde` a `hasta` mirando a `mira`, con la focal cerrándose */
    empujon(op: { desde: Vec3; hasta: Vec3; mira: Vec3; t?: [number, number]; fovs?: [number, number]; apertura?: number; deriva?: number; ease?: EaseEntrada }): Cam {
      const [t0, t1] = op.t ?? [0, 8];
      const [f0, f1] = op.fovs ?? [34, 30];
      return camaraPorClaves(
        [
          { t: t0, pos: op.desde, mira: op.mira, fov: f0, apertura: op.apertura },
          { t: t1, pos: op.hasta, mira: op.mira, fov: f1, apertura: op.apertura, ease: op.ease ?? "suave" },
        ],
        { deriva: op.deriva ?? 0.04 }
      );
    },
    /** grúa: sube o baja mientras mira al centro (o pasa a mirar a `miraFin`) */
    grua(op: { desde: Vec3; hasta: Vec3; mira?: Vec3; miraFin?: Vec3; t?: [number, number]; fov?: number; fovFin?: number; apertura?: number; deriva?: number; ease?: EaseEntrada }): Cam {
      const c = op.mira ?? [0, 1, 0];
      const [t0, t1] = op.t ?? [0, 8];
      return camaraPorClaves(
        [
          { t: t0, pos: op.desde, mira: c, fov: op.fov ?? 32, apertura: op.apertura },
          { t: t1, pos: op.hasta, mira: op.miraFin ?? c, fov: op.fovFin ?? op.fov ?? 32, apertura: op.apertura, ease: op.ease ?? "suave" },
        ],
        { deriva: op.deriva ?? 0.05 }
      );
    },
  };

  return { fov, camaraPorClaves, rig };
};
