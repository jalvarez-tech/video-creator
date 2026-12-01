/**
 * LA CAPA 2D de una escena 3D: rótulos que señalan piezas, titulares y cifras.
 *
 * Va ENCIMA de todos los efectos (no se desenfoca, no brilla, no lleva grano)
 * y se dibuja con canvas 2D en Inter, la letra de la capa de gráficos. Los
 * rótulos y las cifras pueden ir anclados a un objeto 3D: se proyecta su
 * posición con la cámara del instante `t` y la línea guía lo sigue.
 *
 * Estado por fotograma: cada `pintar(t)` dice qué se ve con `.mostrar(p)`; lo
 * que no se muestra en ese fotograma no se ve (el motor lo pone a 0 antes).
 */
import * as THREE from "three";
import { ease, limitar, numero } from "./tiempo";
import { vec } from "./nucleo";
import type { Nucleo, Vec3 } from "./nucleo";

const ACENTO = "#ff5a36";
const ACENTO_OSCURO = "#ffd27a";

type Ancla = THREE.Object3D | Vec3;

export interface OpcionesRotulo {
  texto: string;
  sub?: string;
  /** número del círculo (pasos de un «cómo funciona») */
  num?: number | string;
  /** a qué señala: un objeto 3D (lo sigue) o un punto */
  en: Ancla;
  desplaza?: Vec3;
  lado?: "derecha" | "izquierda" | "arriba" | "abajo";
  /** distancia del texto a la pieza, en px a 1080 */
  dist?: number;
  /** 'oscuro' = texto blanco para fondos oscuros */
  tema?: "claro" | "oscuro";
  acento?: string;
  color?: string;
  /** el texto en un sitio fijo de la pantalla (0-1) y la línea va a la pieza */
  fijo?: [number, number];
  tam?: number;
  estilo?: "fino" | "caja";
  sombra?: boolean;
}

export interface OpcionesTitulo {
  /** `\n` parte líneas */
  texto: string;
  sub?: string;
  /** versalitas de color encima */
  etiqueta?: string;
  pos?: "arriba-izquierda" | "arriba" | "abajo" | "abajo-izquierda" | "centro";
  tam?: number;
  color?: string;
  colorSub?: string;
  colorEtiqueta?: string;
  sombra?: boolean;
  /** posición a mano (0-1) */
  x?: number;
  y?: number;
  margen?: number;
  /** 'letras' (cada letra entra con desenfoque) · 'tracking' (se juntan) · 'linea' (sube por máscara) */
  efecto?: "letras" | "tracking" | "linea";
  fuente?: string;
  peso?: number;
  espaciado?: number;
  estiloEtiqueta?: "texto" | "pastilla";
  pesoSub?: number;
  espaciadoSub?: number;
}

export interface OpcionesCifra {
  en?: Ancla;
  desplaza?: Vec3;
  x?: number;
  y?: number;
  prefijo?: string;
  sufijo?: string;
  decimales?: number;
  tam?: number;
  color?: string;
  pie?: string;
  colorPie?: string;
  sombra?: boolean;
}

export interface Rotulo extends OpcionesRotulo {
  p: number;
  mostrar(p: number): Rotulo;
}
export interface Titulo extends OpcionesTitulo {
  p: number;
  mostrar(p: number): Titulo;
}
export interface Cifra extends OpcionesCifra {
  p: number;
  valor: number;
  mostrar(p: number, valor?: number): Cifra;
}

export const fabricaCapa2d = (n: Nucleo) => {
  const W = n.ancho;
  const H = n.alto;
  const k = Math.min(W, H) / 1080;
  const rotulos: Rotulo[] = [];
  const titulos: Titulo[] = [];
  const cifras: Cifra[] = [];

  /** Dónde cae en pantalla un objeto o un punto (en px), y si está detrás de la cámara. */
  const puntoPantalla = (en: Ancla, desplaza?: Vec3) => {
    const v = en instanceof THREE.Object3D ? en.getWorldPosition(new THREE.Vector3()) : vec(en);
    if (desplaza) v.add(vec(desplaza));
    const p = v.project(n.camara);
    return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H, detras: p.z > 1 };
  };

  const rotulo = (op: OpcionesRotulo): Rotulo => {
    const r: Rotulo = {
      ...op,
      p: 0,
      mostrar(p: number) {
        r.p = limitar(p);
        return r;
      },
    };
    rotulos.push(r);
    return r;
  };
  const titulo = (op: OpcionesTitulo): Titulo => {
    const T: Titulo = {
      ...op,
      p: 0,
      mostrar(p: number) {
        T.p = limitar(p);
        return T;
      },
    };
    titulos.push(T);
    return T;
  };
  const cifra = (op: OpcionesCifra): Cifra => {
    const C: Cifra = {
      ...op,
      p: 0,
      valor: 0,
      mostrar(p: number, valor?: number) {
        C.p = limitar(p);
        if (valor !== undefined) C.valor = valor;
        return C;
      },
    };
    cifras.push(C);
    return C;
  };

  /** Lo que no se muestre en este fotograma, no se ve. */
  const reiniciar = () => {
    rotulos.forEach((r) => (r.p = 0));
    titulos.forEach((T) => (T.p = 0));
    cifras.forEach((C) => (C.p = 0));
  };

  const espacio = (g: CanvasRenderingContext2D, px: number) => {
    g.letterSpacing = `${px}px`;
  };

  /**
   * Rótulo FINO: punto de anclaje con anillo → línea guía con codo → círculo
   * numerado de trazo → versalitas espaciadas que se escriben letra a letra →
   * subtítulo fino. Cada parte empieza cuando la anterior va por la mitad.
   */
  const pintarRotuloFino = (g: CanvasRenderingContext2D, r: Rotulo, a: { x: number; y: number }) => {
    const oscuro = r.tema === "oscuro";
    const acento = r.acento ?? (oscuro ? ACENTO_OSCURO : ACENTO);
    const tinta = r.color ?? (oscuro ? "rgba(255,255,255,0.96)" : "rgba(18,18,22,0.92)");
    const pPunto = ease.rebote(limitar(r.p / 0.25));
    const pLinea = ease.suave(limitar((r.p - 0.08) / 0.42));
    const pCirc = ease.salida(limitar((r.p - 0.32) / 0.3));
    const pTexto = limitar((r.p - 0.42) / 0.5);
    const dist = (r.dist ?? 150) * k;
    const lado = r.lado ?? "derecha";
    const tam = (r.tam ?? 28) * k;
    const tamS = tam * 0.72;
    const txt = String(r.texto).toUpperCase();
    g.save();
    g.font = `500 ${tam}px Inter`;
    espacio(g, tam * 0.16);
    const wT = g.measureText(txt).width;
    g.font = `400 ${tamS}px Inter`;
    espacio(g, tamS * 0.02);
    const wS = r.sub ? g.measureText(r.sub).width : 0;
    const circ = r.num !== undefined ? tam * 0.74 : 0;
    const hueco = circ ? circ * 2 + 12 * k : 0;
    const ancho = hueco + Math.max(wT, wS);
    let bx: number;
    let by: number;
    let dir: number;
    if (r.fijo) {
      bx = r.fijo[0] * W;
      by = r.fijo[1] * H;
      dir = bx >= a.x ? 1 : -1;
    } else {
      dir = lado === "izquierda" ? -1 : 1;
      const sube = lado === "arriba" ? -1 : lado === "abajo" ? 1 : -0.45;
      bx = a.x + dir * dist * (lado === "arriba" || lado === "abajo" ? 0.55 : 1);
      by = a.y + sube * dist * 0.62;
    }
    const codoX = bx - dir * Math.min(46 * k, Math.abs(bx - a.x) * 0.4);
    const codoY = by;
    const l1 = Math.hypot(codoX - a.x, codoY - a.y);
    const l2 = Math.abs(bx - codoX);
    const hecho = pLinea * (l1 + l2);
    g.strokeStyle = tinta;
    g.lineWidth = 1.6 * k;
    g.lineCap = "round";
    if (r.sombra !== false) {
      g.shadowColor = oscuro ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.35)";
      g.shadowBlur = 6 * k;
    }
    if (pLinea > 0) {
      g.beginPath();
      g.moveTo(a.x, a.y);
      if (hecho <= l1) g.lineTo(a.x + ((codoX - a.x) * hecho) / Math.max(1, l1), a.y + ((codoY - a.y) * hecho) / Math.max(1, l1));
      else {
        g.lineTo(codoX, codoY);
        g.lineTo(codoX + ((bx - codoX) * (hecho - l1)) / Math.max(1, l2), codoY);
      }
      g.stroke();
    }
    g.fillStyle = acento;
    g.beginPath();
    g.arc(a.x, a.y, 4.5 * k * pPunto, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = acento;
    g.lineWidth = 1.4 * k;
    g.globalAlpha = 0.55 * pPunto;
    g.beginPath();
    g.arc(a.x, a.y, 10 * k * pPunto, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
    const x0 = dir > 0 ? bx + 10 * k : bx - 10 * k - ancho;
    let tx = x0;
    if (circ && pCirc > 0) {
      const cx = x0 + circ + 1 * k;
      g.strokeStyle = acento;
      g.lineWidth = 1.5 * k;
      g.beginPath();
      g.arc(cx, by, circ, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pCirc);
      g.stroke();
      g.globalAlpha = pCirc;
      g.fillStyle = acento;
      g.font = `500 ${tam * 0.82}px Inter`;
      espacio(g, 0);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(r.num), cx, by + 1 * k);
      g.globalAlpha = 1;
      tx = x0 + hueco;
    }
    g.textAlign = "left";
    g.textBaseline = "middle";
    if (pTexto > 0) {
      const letras = Array.from(txt);
      const nL = Math.ceil(letras.length * Math.min(1, pTexto * 1.35));
      g.font = `500 ${tam}px Inter`;
      espacio(g, tam * 0.16);
      g.fillStyle = tinta;
      g.fillText(letras.slice(0, nL).join(""), tx, by - (r.sub ? tamS * 0.62 : 0));
      if (r.sub) {
        const ps = limitar((pTexto - 0.35) / 0.65);
        g.globalAlpha = ps * 0.78;
        g.font = `400 ${tamS}px Inter`;
        espacio(g, tamS * 0.02);
        g.fillText(r.sub, tx, by + tam * 0.62 + (1 - ps) * 6 * k);
        g.globalAlpha = 1;
      }
    }
    espacio(g, 0);
    g.restore();
  };

  /** Rótulo CAJA: tarjeta con sombra, más presente que el fino (para fondos con mucho ruido). */
  const pintarRotuloCaja = (g: CanvasRenderingContext2D, r: Rotulo, a: { x: number; y: number }) => {
    const oscuro = r.tema === "oscuro";
    const acento = r.acento ?? ACENTO;
    const pPunto = ease.rebote(limitar(r.p / 0.3));
    const pLinea = ease.salida(limitar((r.p - 0.12) / 0.4));
    const pCaja = ease.salida(limitar((r.p - 0.35) / 0.65));
    const dist = (r.dist ?? 170) * k;
    let bx: number;
    let by: number;
    if (r.fijo) {
      bx = r.fijo[0] * W;
      by = r.fijo[1] * H;
    } else {
      const lado = r.lado ?? "derecha";
      bx = a.x + (lado === "derecha" ? dist : lado === "izquierda" ? -dist : 0);
      by = a.y + (lado === "arriba" ? -dist * 0.8 : lado === "abajo" ? dist * 0.8 : -dist * 0.42);
    }
    const tamT = (r.tam ?? 30) * k;
    const tamS = tamT * 0.72;
    g.save();
    g.font = `700 ${tamT}px Inter`;
    const wT = g.measureText(r.texto).width;
    g.font = `500 ${tamS}px Inter`;
    const wS = r.sub ? g.measureText(r.sub).width : 0;
    const pad = 16 * k;
    const circ = r.num !== undefined ? tamT * 1.25 : 0;
    const ancho = pad * 2 + (circ ? circ + 12 * k : 0) + Math.max(wT, wS);
    const alto = pad * 2 + tamT * 1.1 + (r.sub ? tamS * 1.3 : 0);
    const centrado = Math.abs(bx - a.x) <= 1;
    const izq = centrado ? bx - ancho / 2 : bx < a.x ? bx - ancho : bx;
    const arriba = by - alto / 2;
    const fx = centrado ? bx : bx < a.x ? izq + ancho : izq;
    const fy = centrado ? (by < a.y ? arriba + alto : arriba) : by;
    g.strokeStyle = oscuro ? "rgba(255,255,255,0.9)" : "rgba(20,20,24,0.85)";
    g.lineWidth = 2.5 * k;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(a.x + (fx - a.x) * pLinea, a.y + (fy - a.y) * pLinea);
    g.stroke();
    g.fillStyle = acento;
    g.beginPath();
    g.arc(a.x, a.y, 8 * k * pPunto, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 3 * k * pPunto;
    g.stroke();
    if (pCaja > 0) {
      g.globalAlpha = pCaja;
      const dy = (1 - pCaja) * 14 * k;
      g.shadowColor = "rgba(0,0,0,0.22)";
      g.shadowBlur = 22 * k;
      g.shadowOffsetY = 8 * k;
      g.fillStyle = oscuro ? "rgba(18,18,22,0.92)" : "rgba(255,255,255,0.96)";
      g.beginPath();
      g.roundRect(izq, arriba + dy, ancho, alto, 14 * k);
      g.fill();
      g.shadowColor = "transparent";
      let tx = izq + pad;
      if (circ) {
        g.fillStyle = acento;
        g.beginPath();
        g.arc(tx + circ / 2, arriba + dy + alto / 2, circ / 2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#ffffff";
        g.font = `800 ${tamT * 0.78}px Inter`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(String(r.num), tx + circ / 2, arriba + dy + alto / 2 + 1 * k);
        tx += circ + 12 * k;
      }
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillStyle = oscuro ? "#ffffff" : "#141418";
      g.font = `700 ${tamT}px Inter`;
      const linea1 = arriba + dy + pad + tamT * 0.88;
      g.fillText(r.texto, tx, linea1);
      if (r.sub) {
        g.fillStyle = oscuro ? "rgba(255,255,255,0.7)" : "#5d5f66";
        g.font = `500 ${tamS}px Inter`;
        g.fillText(r.sub, tx, linea1 + tamS * 1.3);
      }
    }
    g.restore();
  };

  const pintarRotulo = (g: CanvasRenderingContext2D, r: Rotulo) => {
    if (r.p <= 0) return;
    const a = puntoPantalla(r.en, r.desplaza);
    if (a.detras) return;
    if ((r.estilo ?? "fino") === "fino") pintarRotuloFino(g, r, a);
    else pintarRotuloCaja(g, r, a);
  };

  /**
   * Titular: etiqueta en versalitas de color (con raya o en pastilla), líneas
   * que entran letra a letra con desenfoque (o por tracking, o por máscara) y
   * un subtítulo fino debajo.
   */
  const pintarTitulo = (g: CanvasRenderingContext2D, T: Titulo) => {
    if (T.p <= 0) return;
    const lineas = String(T.texto).split("\n");
    const tam = (T.tam ?? 76) * k;
    const alto = tam * 1.06;
    const pos = T.pos ?? "arriba-izquierda";
    const centrado = pos === "arriba" || pos === "abajo" || pos === "centro";
    const margen = (T.margen ?? 96) * k;
    const bloque = lineas.length * alto + (T.sub ? tam * 0.62 : 0) + (T.etiqueta ? tam * 0.62 : 0);
    let x = centrado ? W / 2 : margen;
    let y = pos.indexOf("arriba") === 0 ? margen * 0.9 : pos === "centro" ? (H - bloque) / 2 : H - margen * 0.9 - bloque;
    if (T.y !== undefined) y = T.y * H;
    if (T.x !== undefined) x = T.x * W;
    const efecto = T.efecto ?? "letras";
    const sombra = () => {
      if (T.sombra) {
        g.shadowColor = "rgba(0,0,0,0.35)";
        g.shadowBlur = 18 * k;
        g.shadowOffsetY = 4 * k;
      }
    };
    g.save();
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    if (T.etiqueta) {
      const pe = ease.salida(limitar(T.p / 0.4));
      const te = tam * 0.24;
      const et = T.etiqueta.toUpperCase();
      g.globalAlpha = pe;
      if ((T.estiloEtiqueta ?? "texto") === "pastilla") {
        g.font = `800 ${tam * 0.3}px Inter`;
        espacio(g, tam * 0.04);
        const wp = g.measureText(et).width + tam * 0.36;
        const px = centrado ? x - wp / 2 : x;
        g.fillStyle = T.colorEtiqueta ?? ACENTO;
        g.beginPath();
        g.roundRect(px, y, wp, tam * 0.5, tam * 0.25);
        g.fill();
        g.fillStyle = "#ffffff";
        g.fillText(et, px + tam * 0.18, y + tam * 0.36);
      } else {
        g.font = `600 ${te}px Inter`;
        espacio(g, te * 0.28);
        const we = g.measureText(et).width;
        g.fillStyle = T.colorEtiqueta ?? ACENTO;
        if (centrado) g.fillText(et, x - we / 2, y + te * 0.9);
        else {
          g.fillRect(x, y + te * 0.55, tam * 0.36 * pe, Math.max(1.5, 2 * k));
          g.fillText(et, x + tam * 0.5, y + te * 0.9);
        }
      }
      espacio(g, 0);
      y += tam * 0.62;
      g.globalAlpha = 1;
    }
    g.font = `${T.peso ?? 800} ${tam}px ${T.fuente ?? "Inter"}`;
    const esp = T.espaciado ?? -0.025;
    lineas.forEach((ln, i) => {
      const base = y + (i + 1) * alto - tam * 0.2;
      if (efecto === "linea") {
        const pl = ease.salidaFuerte(limitar((T.p - i * 0.12) / 0.55));
        if (pl <= 0) return;
        g.save();
        espacio(g, tam * esp);
        g.beginPath();
        g.rect(0, y + i * alto - tam * 0.1, W, alto + tam * 0.12);
        g.clip();
        g.globalAlpha = Math.min(1, pl * 1.5);
        sombra();
        g.fillStyle = T.color ?? "#111114";
        g.textAlign = centrado ? "center" : "left";
        g.fillText(ln, x, base + (1 - pl) * alto);
        g.restore();
        return;
      }
      // Letra a letra: se mide cada una con el espaciado final para que la
      // palabra acabe exactamente donde acabaría escrita de golpe.
      const letras = Array.from(ln);
      const anchos = letras.map((ch) => g.measureText(ch).width + tam * esp);
      const total = anchos.reduce((s, v) => s + v, 0) - tam * esp;
      let cx = centrado ? x - total / 2 : x;
      const nL = letras.length;
      letras.forEach((ch, j) => {
        const orden = i * 0.15 + (j / Math.max(1, nL)) * 0.35;
        const pl = limitar((T.p - orden) / 0.5);
        const e = ease.salidaFuerte(pl);
        if (pl > 0 && ch.trim()) {
          g.save();
          g.globalAlpha = Math.min(1, pl * 1.8);
          const borroso = (1 - e) * 14 * k;
          if (borroso > 0.3) g.filter = `blur(${borroso.toFixed(1)}px)`;
          sombra();
          g.fillStyle = T.color ?? "#111114";
          const dx = efecto === "tracking" ? (j - nL / 2) * tam * 0.35 * (1 - e) : 0;
          g.fillText(ch, cx + dx, base + (efecto === "tracking" ? 0 : (1 - e) * tam * 0.45));
          g.restore();
        }
        cx += anchos[j];
      });
    });
    if (T.sub) {
      const ps = ease.salida(limitar((T.p - 0.4) / 0.5));
      g.globalAlpha = ps;
      g.font = `${T.pesoSub ?? 400} ${tam * 0.3}px Inter`;
      espacio(g, tam * 0.3 * (T.espaciadoSub ?? 0.01));
      g.textAlign = centrado ? "center" : "left";
      sombra();
      g.fillStyle = T.colorSub ?? "rgba(20,20,24,0.68)";
      g.fillText(T.sub, x, y + lineas.length * alto + tam * 0.42 + (1 - ps) * 10 * k);
      espacio(g, 0);
    }
    g.restore();
  };

  /** Cifra grande (con su pie en versalitas) que crece con un pequeño rebote. */
  const pintarCifra = (g: CanvasRenderingContext2D, C: Cifra) => {
    if (C.p <= 0) return;
    const a = C.en ? puntoPantalla(C.en, C.desplaza) : { x: (C.x ?? 0.5) * W, y: (C.y ?? 0.5) * H, detras: false };
    if (a.detras) return;
    const tam = (C.tam ?? 64) * k;
    const pe = ease.rebote(limitar(C.p));
    g.save();
    g.globalAlpha = limitar(C.p * 2);
    g.translate(a.x, a.y);
    g.scale(0.6 + 0.4 * pe, 0.6 + 0.4 * pe);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = `800 ${tam}px Inter`;
    espacio(g, -tam * 0.02);
    if (C.sombra !== false) {
      g.shadowColor = "rgba(0,0,0,0.28)";
      g.shadowBlur = 16 * k;
      g.shadowOffsetY = 5 * k;
    }
    g.fillStyle = C.color ?? "#111114";
    g.fillText(`${C.prefijo ?? ""}${numero(C.valor, C.decimales ?? 0)}${C.sufijo ?? ""}`, 0, 0);
    if (C.pie) {
      espacio(g, tam * 0.3 * 0.12);
      g.font = `500 ${tam * 0.3}px Inter`;
      g.fillStyle = C.colorPie ?? C.color ?? "#111114";
      g.globalAlpha = limitar(C.p * 2) * 0.8;
      g.fillText(C.pie.toUpperCase(), 0, tam * 0.55);
    }
    espacio(g, 0);
    g.restore();
  };

  /** Pinta la capa entera: rótulos, cifras y titulares (por ese orden, el titular encima). */
  const pintar = (g: CanvasRenderingContext2D) => {
    rotulos.forEach((r) => pintarRotulo(g, r));
    cifras.forEach((C) => pintarCifra(g, C));
    titulos.forEach((T) => pintarTitulo(g, T));
  };

  /** Lo que la escena dejó dicho en este fotograma (para la puerta del determinismo). */
  const estado = () => ({
    rotulos: rotulos.map((r) => r.p),
    titulos: titulos.map((T) => T.p),
    cifras: cifras.map((C) => [C.p, C.valor]),
  });

  return { api: { rotulo, titulo, cifra, puntoPantalla }, reiniciar, pintar, estado };
};
