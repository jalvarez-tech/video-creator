/**
 * LA MINIATURA DE YOUTUBE (1280×720) COMO DATOS — tipos, maquetación y validador.
 *
 * Hasta ahora cada vídeo largo se empaquetaba con una `MiniaturaNNN` escrita a
 * mano en su proyecto: el mismo velo, el mismo contorno y la misma esquina libre
 * reescritos cada vez, y cada vez con una medida distinta. Las reglas son pocas
 * y están medidas en canales que funcionan, así que se escriben UNA vez aquí y
 * el proyecto solo dice qué imagen, qué palabras y qué une la flecha:
 *
 *   1. UNA imagen dominante (el fotograma más fuerte del vídeo, renderizado SIN
 *      subtítulos, o una imagen hecha para la miniatura).
 *   2. 0-4 palabras, grandes, con contorno o sobre un velo oscuro (~55 %).
 *   3. Cálidos saturados contra oscuros: la palabra que se queda, en una tinta
 *      cálida de la marca.
 *   4. Un atractor (flecha o círculo) solo si UNE dos cosas.
 *   5. La esquina inferior derecha LIBRE: ahí YouTube pinta la duración.
 *   6. Legible a 168×94, el tamaño de la lista de sugeridos en el móvil.
 *
 * Mismo reparto que `subtitulos-editoriales.ts` + `SubtitulosEditoriales.tsx`:
 * aquí los DATOS (sin React ni remotion, para que `revisar-miniatura.mjs` lo lea
 * con `node`) y en `Miniatura.tsx` el PINTOR. Los dos usan la misma
 * `maquetaMiniatura()`, así que lo que el validador mide es lo que se pinta.
 *
 * Se llama `miniatura-youtube.ts` y no `miniatura.ts` A PROPÓSITO: macOS y
 * Windows no distinguen mayúsculas en el disco, y `import … from "./Miniatura"`
 * resolvía a `miniatura.ts` antes que a `Miniatura.tsx` (la composición recibía
 * `undefined`). Dos nombres que solo difieren en la caja no pueden convivir.
 *
 * LA MARCA LLEGA POR PARÁMETRO y pone la letra, las tintas y el velo; la
 * geometría (zona del texto, esquina, cuerpos) es del formato y no cambia de un
 * canal a otro: es lo que hace que todas las miniaturas de un canal se parezcan
 * (regla 8 de `youtube-channel/empaquetado.md` §2, cuando esa skill está).
 *
 * Guía humana: manuales/motion-graphics/SKILL.md §8b.
 */
import { alfa } from "./formato";
import { letraDe } from "./letra";
import type { Marca } from "./marca";
import { anchoTramos } from "./plan/nucleo";

/* ── EL FORMATO ──────────────────────────────────────────────────────────── */

/** Lo que YouTube pide: 1280×720 (16:9), JPG o PNG de ≤ 2 MB. Se registra como
 *  `<Composition {...FORMATO_MINIATURA}>` y no como `<Still>` porque un `Still`
 *  va a 1 fps y el fotograma de un VÍDEO de fondo solo se podría elegir por
 *  segundos enteros. Con un frame de duración, `npx remotion still` lo saca igual. */
export const FORMATO_MINIATURA = { width: 1280, height: 720, fps: 30, durationInFrames: 1 } as const;

const ANCHO = FORMATO_MINIATURA.width;
const ALTO = FORMATO_MINIATURA.height;

/** Donde se JUZGA: la miniatura de la lista de sugeridos en el móvil. */
export const PEQUENA = { ancho: 168, alto: 94 } as const;
const ESCALA_PEQUENA = PEQUENA.ancho / ANCHO;

/**
 * LA ESQUINA DE LA DURACIÓN, en px de 1280×720. La píldora de YouTube mide lo
 * mismo en pantalla a cualquier tamaño de miniatura (≈ 38×18 px CSS a 4 px del
 * borde para «12:34»), así que donde MÁS ocupa en proporción es a 168×94: un
 * 25 % del ancho y un 23 % del alto. Esa es la reserva. Una duración de más de
 * una hora («1:02:34») es más ancha todavía: no pegues nada al borde de la
 * reserva. Estimada sobre la interfaz, no medida píxel a píxel.
 */
export const ESQUINA_LIBRE = { ancho: 320, alto: 170 } as const;

/** Margen al borde: a 168×94 son 7 px, lo justo para que el texto no toque el marco. */
export const MARGEN = 56;
/** Hueco entre el texto y la esquina reservada cuando el texto va a la derecha. */
const HOLGURA_ESQUINA = 20;
/** Fracción del ancho que puede ocupar el texto. El resto es de la imagen. */
const FRACCION_TEXTO = 0.5;

/**
 * EL CUERPO MÍNIMO, el número que hace cumplir la regla 6. La mayúscula de
 * Inter mide 0,727 em: a 104 px son 76 px, que a 168×94 quedan en 10 px —el
 * mínimo al que una palabra en negrita con contorno se lee sin adivinarla—.
 * Las tablas de San Francisco dan una mayúscula parecida (0,70 em).
 */
export const CUERPO_MIN = 104;
/** Por arriba: una palabra sola no pasa de aquí aunque quepa más grande, o se
 *  come la imagen, que es la que tiene que mandar. */
export const CUERPO_MAX = 220;
/** Interlínea del bloque. Apretada: son mayúsculas sin descendentes. */
export const INTERLINEA = 0.94;
/** Tracking en em: la Inter de display respira mejor un poco cerrada. */
const TRACKING_EM = -0.01;
/** El peso en que se pinta y se MIDE (tiene tabla de avances en toda marca). */
export const PESO = 800 as const;
/** Relleno lateral de la caja de la palabra acentuada, en em. */
const PAD_CAJA_EM = 0.14;
/** Grosor del contorno EXTERIOR, en em. A 104 px son 8 px: 1 px a 168×94. */
export const CONTORNO_EM = 0.075;
/** Grosor del trazo del atractor: a 168×94 queda en ~2 px. */
export const GROSOR_ATRACTOR = 16;
/** Contorno oscuro del atractor, por cada lado del trazo. */
export const CONTORNO_ATRACTOR = 5;
/** Una flecha más corta que esto no une dos cosas: señala lo que ya está al lado. */
const DISTANCIA_MIN_ATRACTOR = 200;

/* ── EL PLAN ─────────────────────────────────────────────────────────────── */

export type Punto = readonly [number, number];

/** El recorte de la imagen de fondo. */
export interface Encuadre {
  /** Punto de la imagen (0-1) que el recorte respeta y desde el que se acerca. */
  x?: number;
  y?: number;
  /** > 1 acerca sobre ese punto. Para que el sujeto DOMINE, no para rellenar. */
  zoom?: number;
}

/** La imagen dominante: un archivo de `remotion/public/` o un fotograma de un vídeo de ahí. */
export type FondoMiniatura =
  | { imagen: string; encuadre?: Encuadre }
  | {
      video: string;
      /** El segundo del vídeo que se congela. */
      segundo: number;
      encuadre?: Encuadre;
    };

/** Las tintas de la marca que valen para la palabra que se queda y el atractor. */
export type TintaMiniatura = "resalte" | "acento" | "acentoChip";

/**
 * El atractor UNE dos cosas: `de` es una, `a` es la otra (px de 1280×720).
 *   flecha   un arco de `de` a `a` (`curvatura` 0 = recta: causa directa).
 *   circulo  un óvalo de rotulador alrededor de `a`, de `radio` px, y un trazo
 *            que llega a él desde `de`.
 */
export type Atractor =
  | { tipo: "flecha"; de: Punto; a: Punto; curvatura?: number }
  | { tipo: "circulo"; de: Punto; a: Punto; radio: number };

// `type` y no `interface`: Remotion exige que las props de una composición
// sean un `Record<string, unknown>`, y una interfaz no lo es para TypeScript.
export type PlanMiniatura = {
  /** La imagen dominante. `null` = un fondo oscuro de la marca, y el validador lo avisa. */
  fondo: FondoMiniatura | null;
  /** 0-4 palabras (un número o un año cuentan como una). Nunca el título repetido. */
  palabras?: readonly string[];
  /** Índice de la palabra que se queda, en `palabras`. Una sola. */
  acento?: number;
  /** Tinta de esa palabra y del atractor. Por defecto `resalte` (el amarillo de la marca). */
  tinta?: TintaMiniatura;
  /** La palabra acentuada sobre un bloque de su tinta en vez de pintada en ella. */
  caja?: boolean;
  /** Lado del texto. Por defecto, izquierda. A la derecha se queda por encima de la esquina. */
  lado?: "izquierda" | "derecha";
  /** Altura del bloque dentro de su zona. Por defecto, centro. */
  altura?: "arriba" | "centro" | "abajo";
  /** Mayúsculas (por defecto sí): se pintan y se miden en mayúscula. */
  mayusculas?: boolean;
  /** Forzar el número de líneas (1-3). Si no, el que deja el cuerpo más grande. */
  lineas?: number;
  /** Opacidad del velo oscuro (0-1; ~0,55). `null` o ausente = sin velo. */
  velo?: number | null;
  /** `lado`: degradado desde el lado del texto (la imagen sigue viva). `completo`: todo el cuadro. */
  veloForma?: "lado" | "completo";
  /** Contorno oscuro de las letras. Por defecto sí; sin él, el texto necesita velo. */
  contorno?: boolean;
  /** Flecha o círculo que une dos cosas. Uno como mucho. */
  atractor?: Atractor | null;
};

/** Lo que recibe `<Miniatura>`: el plan y la marca del canal, que llega por props. */
export type PropsMiniatura = PlanMiniatura & { marca: Marca };

/* ── LA MAQUETA: lo que se pinta, calculado sin DOM ───────────────────────── */

export interface Rect {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export interface PalabraMaquetada {
  texto: string;
  acento: boolean;
}

export interface LineaMaquetada {
  palabras: PalabraMaquetada[];
  /** Borde izquierdo y alto de la caja de la línea. */
  x: number;
  y: number;
  /** Ancho ESTIMADO con la tabla de avances (sobra, nunca falta). */
  ancho: number;
}

export interface MaquetaMiniatura {
  px: number;
  interlinea: number;
  tracking: number;
  lineas: LineaMaquetada[];
  /** La zona donde puede ir el texto (ya descontada la esquina). */
  zona: Rect;
  /** La caja que ocupa el texto, o `null` sin palabras. */
  caja: Rect | null;
  lado: "izquierda" | "derecha";
  /** La palabra acentuada lleva caja y cuánto relleno lateral, en px. */
  padCaja: number;
  /** Grosor del contorno EXTERIOR, en px. */
  contorno: number;
}

/** La zona del texto: un lado, sin tocar el borde ni la esquina de la duración. */
const zonaTexto = (lado: "izquierda" | "derecha"): Rect => {
  const ancho = Math.round(ANCHO * FRACCION_TEXTO);
  const x = lado === "izquierda" ? MARGEN : ANCHO - MARGEN - ancho;
  // A la izquierda la zona acaba en x = 56 + 640 = 696 y la esquina empieza en
  // 960: no se tocan aunque el texto baje hasta el margen. A la derecha sí, y
  // por eso el suelo sube por encima de la reserva.
  const suelo = lado === "derecha" ? ALTO - ESQUINA_LIBRE.alto - HOLGURA_ESQUINA : ALTO - MARGEN;
  return { x, y: MARGEN, ancho, alto: suelo - MARGEN };
};

/** Las formas de partir `n` palabras seguidas en `k` líneas (n ≤ 4: son pocas). */
const particiones = (n: number, k: number): number[][] => {
  if (k === 1) return [[n]];
  const out: number[][] = [];
  for (let primera = 1; primera <= n - k + 1; primera++)
    for (const resto of particiones(n - primera, k - 1)) out.push([primera, ...resto]);
  return out;
};

/** Cuántas palabras cuenta el plan: un elemento con espacios son varias. */
export const cuentaPalabras = (palabras: readonly string[]): number =>
  palabras.reduce((n, p) => n + p.trim().split(/\s+/).filter(Boolean).length, 0);

/**
 * Dónde y a qué cuerpo va el texto. Elige el número de líneas que deja el
 * cuerpo MÁS GRANDE dentro de la zona, y entre dos casi iguales (≥ 90 %) el de
 * menos líneas: «ESTO ES / CÓDIGO» se lee mejor que «ESTO / ES / CÓDIGO» aunque
 * el segundo gane 9 px.
 */
export const maquetaMiniatura = (plan: PlanMiniatura, marca: Marca): MaquetaMiniatura => {
  const lado = plan.lado ?? "izquierda";
  const zona = zonaTexto(lado);
  const mayus = plan.mayusculas !== false;
  const palabras = (plan.palabras ?? []).map((t, i) => ({
    texto: mayus ? t.toLocaleUpperCase("es") : t,
    acento: plan.acento === i,
  }));
  const tabla = letraDe(marca, "miniatura").tablas[PESO];
  const caja = plan.caja === true;
  const vacia: MaquetaMiniatura = {
    px: 0,
    interlinea: INTERLINEA,
    tracking: 0,
    lineas: [],
    zona,
    caja: null,
    lado,
    padCaja: 0,
    contorno: 0,
  };
  if (palabras.length === 0) return vacia;

  // El ancho de una línea tal como la pinta Chrome: una palabra por <span>, el
  // espacio en el span anterior, y la caja del acento con su relleno.
  const anchoLinea = (ps: PalabraMaquetada[], px: number): number => {
    const crudo = anchoTramos(
      ps.map((p, i) => ({ texto: i < ps.length - 1 ? `${p.texto} ` : p.texto, letra: tabla })),
      px,
      TRACKING_EM * px
    );
    return crudo + (caja && ps.some((p) => p.acento) ? 2 * PAD_CAJA_EM * px : 0);
  };

  /** El cuerpo más grande al que caben estas líneas en la zona. */
  const cuerpoPara = (lineas: PalabraMaquetada[][]): number => {
    let px = Math.min(CUERPO_MAX, Math.floor(zona.alto / (lineas.length * INTERLINEA)));
    // Inter escala lineal; San Francisco no (eje óptico), y por eso se itera.
    for (let i = 0; i < 6; i++) {
      const w = Math.max(...lineas.map((l) => anchoLinea(l, px)));
      if (w <= zona.ancho) break;
      px = Math.floor((px * zona.ancho) / w);
    }
    return px;
  };

  const n = palabras.length;
  const ks = plan.lineas !== undefined ? [Math.max(1, Math.min(n, Math.round(plan.lineas)))] : [1, 2, 3].filter((k) => k <= n);
  const candidatas = ks.flatMap((k) =>
    particiones(n, k).map((reparto) => {
      const lineas: PalabraMaquetada[][] = [];
      let i = 0;
      for (const cuantas of reparto) {
        lineas.push(palabras.slice(i, i + cuantas));
        i += cuantas;
      }
      return { lineas, px: cuerpoPara(lineas) };
    })
  );
  const mejorPx = Math.max(...candidatas.map((c) => c.px));
  const elegida = candidatas
    .filter((c) => c.px >= mejorPx * 0.9)
    .sort((a, b) => a.lineas.length - b.lineas.length || b.px - a.px)[0];

  const px = elegida.px;
  const altoLinea = px * INTERLINEA;
  const altoBloque = elegida.lineas.length * altoLinea;
  const altura = plan.altura ?? "centro";
  const y0 =
    altura === "arriba" ? zona.y : altura === "abajo" ? zona.y + zona.alto - altoBloque : zona.y + (zona.alto - altoBloque) / 2;
  const lineas: LineaMaquetada[] = elegida.lineas.map((ps, i) => {
    const ancho = anchoLinea(ps, px);
    const x = lado === "izquierda" ? zona.x : zona.x + zona.ancho - ancho;
    return { palabras: ps, x, y: Math.round(y0 + i * altoLinea), ancho };
  });
  const izq = Math.min(...lineas.map((l) => l.x));
  const der = Math.max(...lineas.map((l) => l.x + l.ancho));
  return {
    px,
    interlinea: INTERLINEA,
    tracking: TRACKING_EM * px,
    lineas,
    zona,
    caja: { x: izq, y: Math.round(y0), ancho: der - izq, alto: Math.round(altoBloque) },
    lado,
    padCaja: caja ? Math.round(PAD_CAJA_EM * px) : 0,
    contorno: Math.round(CONTORNO_EM * px),
  };
};

/* ── EL ATRACTOR: geometría compartida por el pintor y el validador ────────── */

export interface GeometriaAtractor {
  /** Los paths SVG que se trazan: la flecha, o la línea y el óvalo del círculo. */
  trazos: string[];
  /** La punta de la flecha (en el extremo `a`), o `null` en el círculo. */
  punta: { x: number; y: number; angulo: number } | null;
  /** La caja que ocupa todo el atractor, con el grosor y el contorno. */
  caja: Rect;
}

/** Tamaño de la punta de la flecha, en px de 1280×720. */
export const TAM_CABEZA = 46;

/** Punto de la cuadrática P0-P1-P2 en `t`. */
const enCuadratica = (p0: Punto, p1: Punto, p2: Punto, t: number): Punto => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};

/**
 * El óvalo de rotulador: una vuelta y un poco (nadie cierra un círculo exacto),
 * con el pulso irregular de una mano. La irregularidad sale de senos con fase
 * fija y no de `random()`: este archivo no importa remotion, y así el trazo de
 * contorno y el de color son el MISMO path, píxel a píxel.
 */
const ovalo = (cx: number, cy: number, rx: number, ry: number): string => {
  const pasos = 56;
  const inicio = -Math.PI * 0.55; // arriba a la izquierda, como una mano diestra
  const total = Math.PI * 2 * 1.07;
  let d = "";
  for (let i = 0; i <= pasos; i++) {
    const t = inicio + (i / pasos) * total;
    const pulso = 1 + 0.025 * Math.sin(3 * t + 0.7) + 0.015 * Math.sin(7 * t + 2.1) + 0.03 * (i / pasos);
    const x = cx + rx * pulso * Math.cos(t);
    const y = cy + ry * pulso * Math.sin(t);
    d += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d.trim();
};

export const geometriaAtractor = (a: Atractor): GeometriaAtractor => {
  const p0 = a.de;
  const p2 = a.a;
  const m = GROSOR_ATRACTOR / 2 + CONTORNO_ATRACTOR + 4;
  if (a.tipo === "flecha") {
    // El mismo arco que `<Flecha>` (graficos/Trazo.tsx): control perpendicular
    // al segmento, desplazado `curvatura` veces su largo.
    const curv = a.curvatura ?? 0.22;
    const p1: Punto = [(p0[0] + p2[0]) / 2 - (p2[1] - p0[1]) * curv, (p0[1] + p2[1]) / 2 + (p2[0] - p0[0]) * curv];
    // El trazo acaba DENTRO de la punta y no en su vértice: con remate redondo,
    // un trazo que llega al vértice asoma por delante de la punta.
    const largo = (Math.hypot(p2[0] - p0[0], p2[1] - p0[1]) + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) / 2;
    const t0 = Math.max(0.5, Math.min(1, 1 - (TAM_CABEZA * 0.55) / Math.max(1, largo)));
    const q1: Punto = [p0[0] + t0 * (p1[0] - p0[0]), p0[1] + t0 * (p1[1] - p0[1])];
    const q2 = enCuadratica(p0, p1, p2, t0);
    // La caja de una cuadrática está dentro de la de sus tres puntos: sobra un
    // poco donde la curva no llega al control, y sobrar es el lado seguro.
    const xs = [p0[0], p1[0], p2[0]];
    const ys = [p0[1], p1[1], p2[1]];
    const mc = m + TAM_CABEZA / 2;
    return {
      trazos: [`M ${p0[0]} ${p0[1]} Q ${q1[0].toFixed(1)} ${q1[1].toFixed(1)}, ${q2[0].toFixed(1)} ${q2[1].toFixed(1)}`],
      // La tangente en el extremo de una cuadrática apunta de P1 a P2.
      punta: { x: p2[0], y: p2[1], angulo: (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI },
      caja: rectDe(Math.min(...xs) - mc, Math.min(...ys) - mc, Math.max(...xs) + mc, Math.max(...ys) + mc),
    };
  }
  // Un óvalo apaisado alrededor de `a` y un trazo que llega a su borde desde
  // `de`, un poco por fuera para que toque el rotulador y no se meta dentro.
  const rx = a.radio * 1.1;
  const ry = a.radio * 0.92;
  const ang = Math.atan2((p0[1] - p2[1]) / ry, (p0[0] - p2[0]) / rx);
  const borde: Punto = [p2[0] + rx * 1.12 * Math.cos(ang), p2[1] + ry * 1.12 * Math.sin(ang)];
  const rmax = rx * 1.12;
  return {
    trazos: [`M ${p0[0]} ${p0[1]} L ${borde[0].toFixed(1)} ${borde[1].toFixed(1)}`, ovalo(p2[0], p2[1], rx, ry)],
    punta: null,
    caja: rectDe(
      Math.min(p0[0], p2[0] - rmax) - m,
      Math.min(p0[1], p2[1] - rmax) - m,
      Math.max(p0[0], p2[0] + rmax) + m,
      Math.max(p0[1], p2[1] + rmax) + m
    ),
  };
};

const rectDe = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 });

/** La reserva de la duración como rectángulo del lienzo. */
export const RECT_ESQUINA: Rect = rectDe(ANCHO - ESQUINA_LIBRE.ancho, ALTO - ESQUINA_LIBRE.alto, ANCHO, ALTO);

const seTocan = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;

/* ── COLOR: lo justo para juzgar la regla 3 ───────────────────────────────── */

const rgbDe = (color: string): [number, number, number] | null => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Luminancia relativa WCAG. */
const luminancia = ([r, g, b]: [number, number, number]): number => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

export const contraste = (a: string, b: string): number | null => {
  const ra = rgbDe(a);
  const rb = rgbDe(b);
  if (!ra || !rb) return null;
  const [l1, l2] = [luminancia(ra), luminancia(rb)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** Tono (0-360) y saturación HSL (0-1). */
const tonoYSaturacion = ([r, g, b]: [number, number, number]): { tono: number; sat: number } => {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { tono: 0, sat: 0 };
  const sat = d / (1 - Math.abs(2 * l - 1));
  let tono = max === rr ? ((gg - bb) / d) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4;
  tono *= 60;
  if (tono < 0) tono += 360;
  return { tono, sat };
};

/** Cálido = del rojo al amarillo (incluidos los magentas rojizos). */
const esCalido = (tono: number): boolean => tono <= 65 || tono >= 340;

/** La tinta de la palabra que se queda y del atractor. */
export const tintaDe = (plan: PlanMiniatura, marca: Marca): string => marca.color[plan.tinta ?? "resalte"];

/** Qué color lleva el texto DENTRO de la caja: el que más contraste dé con ella. */
export const tintaSobreCaja = (fondo: string, marca: Marca): string => {
  const conBlanco = contraste(fondo, marca.color.blanco) ?? 0;
  const conTinta = contraste(fondo, marca.color.tinta) ?? 0;
  return conBlanco >= conTinta ? marca.color.blanco : marca.color.tinta;
};

/** El velo como `background` de CSS. Del color `negro` de la marca. */
export const veloCss = (plan: PlanMiniatura, marca: Marca): string | null => {
  const op = plan.velo;
  if (op === undefined || op === null || op <= 0) return null;
  const negro = marca.color.negro;
  if (plan.veloForma === "completo") return alfa(negro, op);
  // Pleno bajo el texto y a cero antes de la imagen: así oscurece las letras y
  // deja vivo al sujeto, que es lo que manda.
  const hacia = (plan.lado ?? "izquierda") === "izquierda" ? "90deg" : "270deg";
  return `linear-gradient(${hacia}, ${alfa(negro, op)} 0%, ${alfa(negro, op)} 34%, ${alfa(negro, op * 0.55)} 52%, ${alfa(negro, 0)} 74%)`;
};

/* ── EL VALIDADOR ─────────────────────────────────────────────────────────── */

/** Un decimal con coma, como se escribe el resto de los avisos. */
const coma = (n: number): string => n.toFixed(1).replace(".", ",");

/**
 * Las seis reglas de arriba, comprobadas sobre el plan. Devuelve AVISOS (cadena
 * por regla), nunca lanza: una miniatura a medias tiene que poder verse en el
 * Studio. La puerta, `revisar-miniatura.mjs`, sale con 1 si hay alguno.
 *
 * Lo que NO mira, porque no está en el plan: si la imagen es de verdad
 * dominante, si el sujeto se separa del fondo y si la miniatura promete lo que
 * el vídeo da. Eso se juzga en el still y en su versión a 168×94.
 */
export const revisaMiniatura = (plan: PlanMiniatura, marca: Marca): string[] => {
  const avisos: string[] = [];
  const palabras = plan.palabras ?? [];
  const cuantas = cuentaPalabras(palabras);
  const m = maquetaMiniatura(plan, marca);

  // M1 · imagen dominante
  if (!plan.fondo) avisos.push("M1 · sin `fondo`: una miniatura sin imagen dominante no se distingue en la lista. Usa el fotograma más fuerte del vídeo (renderizado sin subtítulos).");
  else {
    const z = plan.fondo.encuadre?.zoom;
    if (z !== undefined && (z < 1 || z > 2.5)) avisos.push(`M1 · \`encuadre.zoom\` ${z}: por debajo de 1 deja bordes vacíos y por encima de 2,5 la imagen se ablanda.`);
    if ("video" in plan.fondo && !(plan.fondo.segundo >= 0)) avisos.push("M1 · fondo de vídeo sin `segundo` válido: di qué fotograma se congela.");
  }

  // M2 · 0-4 palabras, una acentuada
  if (cuantas > 4) avisos.push(`M2 · ${cuantas} palabras: el máximo es 4. A 168×94 cada palabra de más encoge a todas; el resto va en el título.`);
  if (palabras.some((p) => p.trim() === "")) avisos.push("M2 · hay una palabra vacía en `palabras`.");
  if (plan.acento !== undefined && (plan.acento < 0 || plan.acento >= palabras.length || !Number.isInteger(plan.acento)))
    avisos.push(`M2 · \`acento\` ${plan.acento} no es el índice de ninguna palabra (hay ${palabras.length}).`);
  if (palabras.length >= 2 && plan.acento === undefined)
    avisos.push("M2 · varias palabras y ninguna acentuada: marca con `acento` la que se queda (el índice en `palabras`).");
  if (plan.caja && plan.acento === undefined) avisos.push("M2 · `caja` sin `acento`: la caja es de la palabra acentuada.");

  // M3 · legible a 168×94
  if (m.lineas.length > 0 && m.px < CUERPO_MIN) {
    const mayuscula = coma(m.px * 0.727 * ESCALA_PEQUENA);
    avisos.push(
      `M3 · el texto cabe a ${m.px} px y a 168×94 la mayúscula se queda en ${mayuscula} px (< 10): quita palabras o acórtalas. Mínimo ${CUERPO_MIN} px.`
    );
  }
  if (plan.lineas !== undefined && (plan.lineas < 1 || plan.lineas > 3)) avisos.push(`M3 · \`lineas\` ${plan.lineas}: entre 1 y 3.`);

  // M4 · esquina inferior derecha libre
  if (m.caja && seTocan(m.caja, RECT_ESQUINA)) avisos.push("M4 · el texto entra en la esquina inferior derecha: ahí YouTube pinta la duración.");
  if (plan.atractor) {
    const g = geometriaAtractor(plan.atractor);
    if (seTocan(g.caja, RECT_ESQUINA))
      avisos.push(
        `M4 · el atractor entra en la esquina inferior derecha (x > ${RECT_ESQUINA.x}, y > ${RECT_ESQUINA.y}): la duración lo tapará.`
      );
    // M5 · un atractor UNE dos cosas
    const [x1, y1] = plan.atractor.de;
    const [x2, y2] = plan.atractor.a;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < DISTANCIA_MIN_ATRACTOR)
      avisos.push(`M5 · el atractor va de un punto a otro a ${Math.round(dist)} px (< ${DISTANCIA_MIN_ATRACTOR}): no une dos cosas, señala lo que ya está al lado. Quítalo.`);
    const fuera = [plan.atractor.de, plan.atractor.a].some(([x, y]) => x < 0 || y < 0 || x > ANCHO || y > ALTO);
    if (fuera) avisos.push("M5 · un extremo del atractor cae fuera del lienzo (1280×720): una flecha a nada es ruido.");
    if (plan.atractor.tipo === "circulo") {
      const r = plan.atractor.radio;
      if (!(r >= 40 && r <= 260)) avisos.push(`M5 · círculo de radio ${r}: entre 40 (a 168×94 se ve) y 260 (deja de señalar una cosa).`);
      else if (dist <= r * 1.1) avisos.push("M5 · el `de` del círculo cae dentro de él: el trazo no une nada.");
    }
  }

  // M6 · cálidos saturados contra oscuros
  const tinta = tintaDe(plan, marca);
  const rgb = rgbDe(tinta);
  const nombreTinta = plan.tinta ?? "resalte";
  if (!rgb) avisos.push(`M6 · la tinta \`${nombreTinta}\` de la marca («${tinta}») no es un hex: no puedo comprobar que sea cálida y se lea.`);
  else {
    const { tono, sat } = tonoYSaturacion(rgb);
    if (!esCalido(tono) || sat < 0.55)
      avisos.push(
        `M6 · la tinta \`${nombreTinta}\` (${tinta}) no es un cálido saturado (tono ${Math.round(tono)}°, saturación ${Math.round(sat * 100)} %): lo que salta en la lista es amarillo, naranja o rojo contra oscuro. Prueba \`tinta: "resalte"\`.`
      );
    if (plan.caja) {
      const c = contraste(tinta, tintaSobreCaja(tinta, marca)) ?? 0;
      if (c < 4.5) avisos.push(`M6 · la palabra dentro de la caja \`${nombreTinta}\` se lee a ${coma(c)}:1 (< 4,5).`);
    } else {
      // Contra el NEGRO de la marca y no contra la imagen, que no se conoce: es
      // el color del contorno y del velo, o sea lo que de verdad toca la letra.
      const c = contraste(tinta, marca.color.negro) ?? 0;
      if (c < 4.5) avisos.push(`M6 · la tinta \`${nombreTinta}\` sobre el negro de la marca da ${coma(c)}:1 (< 4,5): sobre oscuro no salta. Usa una más clara o \`caja: true\`.`);
    }
  }

  // M7 · contorno o velo
  const velo = plan.velo ?? 0;
  if (m.lineas.length > 0 && plan.contorno === false && velo <= 0)
    avisos.push("M7 · texto sin contorno y sin velo: sobre una imagen que no controlas, se pierde. Pon `velo: 0.55` o deja el contorno.");
  if (velo > 0 && (velo < 0.35 || velo > 0.75))
    avisos.push(`M7 · velo al ${Math.round(velo * 100)} %: por debajo del 35 % no separa el texto y por encima del 75 % apaga la imagen. Ronda el 55 %.`);
  if (velo > 0 && m.lineas.length === 0) avisos.push("M7 · velo sin texto: oscurece la imagen dominante para nada.");

  return avisos;
};
