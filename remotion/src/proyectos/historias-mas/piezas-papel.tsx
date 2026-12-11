/**
 * EL PAPEL DE MAS PARA LAS HISTORIAS (101-105) — copia de lo que la serie usa de `proyectos/097/piezas-097.tsx`
 * (2026-12-10): identidad, letra, `rampa`, `useMuelle`, borde rasgado, texto con acento y estrella. El resto del 097
 * (tiras 16:9, pegatinas, QR, camino…) no se copia: la serie no lo pinta.
 *
 * Es una COPIA y no un import, como las de 098, 099 y 100: un proyecto no importa de otro (el linter lo para) y el 097
 * puede seguir cambiando sin mover las historias, que ya están exportadas. El código es el del 097 carácter a carácter;
 * si se toca aquí, cambian las cinco historias a la vez.
 *
 * TODO depende solo del frame (`useCurrentFrame`) y de semillas fijas (`random`): ni tiempo real ni aleatorio sin
 * semilla. Sin sombras ni degradados (el cartel no los tiene); el relieve lo pone el papel arrugado
 * (`mas-097/papel.png`) y el borde rasgado.
 */
import React from "react";
import { Easing, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE } from "../../motor/motion";

// ── Identidad (proyectos/097/identidad-mas.md §2) ──────────────────────────────

export const C = {
  papel: "#FFE400",
  tinta: "#382A74",
  azul: "#419AFF",
  verde: "#0CD175",
  lavanda: "#A5A6E7",
  rojo: "#FB0A3F",
  crema: "#FFFEC0",
  blanco: "#FFFFFF",
} as const;

/** Dosis con la g de un solo ojo (ss03), la decisión del 2026-11-22. Montserrat de respaldo y para las cifras. */
export const DOSIS: React.CSSProperties = { fontFamily: "'Dosis', 'Montserrat', sans-serif", fontFeatureSettings: '"ss03"' };
/** Las cifras van en Montserrat: el cero de Dosis lleva un punto dentro y en 220 px se ve (02-layout §4.1). */
export const MONTSERRAT: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };

export const PAPEL_URL = staticFile("mas-097/papel.png");

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const rampa = (f: number, a: number, b: number, de = 0, hasta = 1, easing = EASE.outCubic) =>
  interpolate(f, [a, b], [de, hasta], { ...CLAMP, easing });

/** Muelle suave de entrada (sin rebote visible en texto que se lee). */
export const useMuelle = (en: number, cfg: { damping?: number; mass?: number; stiffness?: number } = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - en, fps, config: { damping: 16, mass: 0.7, stiffness: 140, ...cfg } });
};

// ── Bordes rasgados ────────────────────────────────────────────────────────────

/**
 * Un `clip-path` con los cuatro bordes rasgados, en coordenadas de la CAJA (porcentajes con un
 * diente en px): así vale para una caja de cualquier tamaño sin medir el texto.
 */
export const bordeRasgado = (semilla: string, dientes = 22, amp = 5): string => {
  const j = (k: string) => (random(`${semilla}-${k}`) * amp).toFixed(1);
  const pts: string[] = [];
  for (let i = 0; i <= dientes; i++) pts.push(`${((i / dientes) * 100).toFixed(2)}% ${j(`a${i}`)}px`);
  for (let i = 0; i <= 4; i++) pts.push(`calc(100% - ${j(`d${i}`)}px) ${((i / 4) * 100).toFixed(1)}%`);
  for (let i = dientes; i >= 0; i--) pts.push(`${((i / dientes) * 100).toFixed(2)}% calc(100% - ${j(`b${i}`)}px)`);
  for (let i = 4; i >= 0; i--) pts.push(`${j(`i${i}`)}px ${((i / 4) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(", ")})`;
};

// ── Texto con acento: «*palabra*» va en 800 y puede llevar subrayado u óvalo ─────

export type Marca = { tipo: "subrayado" | "ovalo"; en: number; dur?: number; color?: string };

/**
 * Pinta un texto con acentos marcados entre asteriscos. A cada acento se le puede dar un trazo
 * (subrayado u óvalo) que se dibuja en su frame; los trazos van en el orden de los acentos.
 */
export const TextoAcento: React.FC<{
  texto: string;
  marcas?: (Marca | null)[];
  colorAcento?: string;
  pesoAcento?: number;
  escalaAcento?: { en: number; dur: number; hasta: number } | null;
}> = ({ texto, marcas = [], colorAcento, pesoAcento = 800, escalaAcento = null }) => {
  const frame = useCurrentFrame();
  const trozos = texto.split("*");
  let k = -1;
  return (
    <>
      {trozos.map((t, i) => {
        if (i % 2 === 0) return <React.Fragment key={i}>{t}</React.Fragment>;
        k++;
        const m = marcas[k] ?? null;
        const esc = escalaAcento ? rampa(frame, escalaAcento.en, escalaAcento.en + escalaAcento.dur, 1, escalaAcento.hasta, Easing.out(Easing.back(1.7))) : 1;
        // Crece con el CUERPO de letra (la línea se reajusta) y no con `scale`, que se montaba sobre la palabra de al lado.
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              fontWeight: pesoAcento,
              color: colorAcento,
              fontSize: esc !== 1 ? `${esc.toFixed(4)}em` : undefined,
            }}
          >
            {t}
            {m ? m.tipo === "subrayado" ? <Subraya en={m.en} dur={m.dur} color={m.color} semilla={`${t}-${m.en}`} /> : <Ovalo en={m.en} dur={m.dur} color={m.color} semilla={`${t}-${m.en}`} /> : null}
          </span>
        );
      })}
    </>
  );
};

/** Subrayado de rotulador bajo la caja que lo contiene (se adapta a su ancho: `pathLength`). */
export const Subraya: React.FC<{ en: number; dur?: number; color?: string; semilla?: string; grosor?: number; abajo?: number; lineal?: boolean }> = ({
  en,
  dur = 13,
  color = C.azul,
  semilla = "s",
  grosor = 7,
  abajo = -6,
  lineal = false,
}) => {
  const frame = useCurrentFrame();
  const p = lineal ? interpolate(frame, [en, en + dur], [0, 1], CLAMP) : rampa(frame, en, en + dur);
  if (p <= 0) return null;
  const j = (k: string) => (random(`${semilla}-${k}`) - 0.5) * 3;
  const d = `M 1 ${6 + j("a")} Q 30 ${4 + j("b")}, 55 ${6 + j("c")} T 99 ${5 + j("d")}`;
  // El trazo se DESCUBRE de izquierda a derecha con un recorte: con `vector-effect: non-scaling-stroke`
  // el discontinuo (`pathLength`) se calcula en pantalla y el subrayado salía a trozos.
  return (
    <div style={{ position: "absolute", left: "-3%", width: "106%", bottom: abajo, height: 16, clipPath: `inset(-12px ${((1 - p) * 100).toFixed(2)}% -12px -12px)`, pointerEvents: "none" }}>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" width="100%" height="100%" style={{ overflow: "visible", display: "block" }}>
        <path d={d} fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
};

/** Óvalo de rotulador alrededor de la palabra, con el exceso al cerrar (nadie cierra un óvalo exacto). */
export const Ovalo: React.FC<{ en: number; dur?: number; color?: string; semilla?: string; grosor?: number }> = ({
  en,
  dur = 16,
  color = C.azul,
  semilla = "o",
  grosor = 7,
}) => {
  const frame = useCurrentFrame();
  const p = rampa(frame, en, en + dur);
  if (p <= 0) return null;
  const pasos = 40;
  const total = Math.PI * 2 * 1.08;
  const inicio = -Math.PI * 0.6;
  let d = "";
  for (let i = 0; i <= pasos; i++) {
    const t = inicio + (i / pasos) * total;
    const w = (random(`${semilla}-${i}`) - 0.5) * 2.4;
    const x = 50 + (45 + w) * Math.cos(t);
    const y = 50 + (42 + w) * Math.sin(t);
    d += `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  // Se dibuja con una máscara CÓNICA que barre desde el ángulo en que arranca el trazo (−108° en SVG = −18° en CSS, que cuenta desde las 12).
  const grados = (p * 360).toFixed(1);
  const mascara = `conic-gradient(from -18deg at 50% 50%, #000 ${grados}deg, transparent ${grados}deg)`;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ position: "absolute", left: "-14%", top: "-16%", width: "128%", height: "132%", overflow: "visible", pointerEvents: "none", maskImage: mascara, WebkitMaskImage: mascara }}
    >
      <path d={d} fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

// ── La estrellita ──────────────────────────────────────────────────────────────

/** La estrella de 5 puntas del cartel (el objeto real de la campaña: el «bono» azul de cartón). */
const caminoEstrella = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 50 : 22;
    const t = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(50 + r * Math.cos(t)).toFixed(2)},${(52 + r * Math.sin(t)).toFixed(2)}`);
  }
  return pts.join(" ");
})();

export const EstrellaSvg: React.FC<{ tam: number; color?: string; numero?: number | string; giro?: number }> = ({ tam, color = C.azul, numero, giro = 0 }) => (
  <div style={{ position: "relative", width: tam, height: tam, transform: `rotate(${giro}deg)` }}>
    <svg viewBox="0 0 100 100" width={tam} height={tam} style={{ overflow: "visible" }}>
      <polygon points={caminoEstrella} fill={color} stroke={color} strokeWidth={9} strokeLinejoin="round" />
    </svg>
    {numero !== undefined ? (
      <div
        style={{
          ...DOSIS,
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: tam * 0.08,
          fontWeight: 800,
          fontSize: tam * 0.42,
          color: C.blanco,
        }}
      >
        {numero}
      </div>
    ) : null}
  </div>
);
