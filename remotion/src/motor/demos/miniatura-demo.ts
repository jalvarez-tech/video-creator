/**
 * MINIATURA DE DEMOSTRACIÓN — la plantilla de la que copiar una `miniatura-NNN.ts`.
 *
 * Vídeo ficticio: «Una casa entera hecha con código». La miniatura enseña las
 * seis reglas a la vez:
 *
 *   imagen dominante  un fotograma de la propia `Escena3DDemo` (frame 276, el
 *                     plano de anuncio un instante ANTES de que entre su
 *                     titular), renderizado sin texto: es el flujo de un
 *                     proyecto real, «el fotograma más fuerte del vídeo sin
 *                     subtítulos». Se sacó con
 *                       npx remotion still src/index.ts Escena3DDemo out/f276.png --frame=276 --gl=angle
 *                     y se guardó en JPG en `remotion/public/demo/`.
 *   3 palabras        «ESTO ES CÓDIGO», con la que se queda en el amarillo de
 *                     la marca (`resalte`): cálido saturado contra la noche.
 *   velo              el 55 % del negro de la marca, solo en el lado del texto.
 *   atractor          una flecha que UNE la palabra con lo que nombra.
 *   esquina libre     ni el texto ni la flecha bajan a la esquina de la duración.
 *
 * La marca no va aquí: la pone la composición (`Root.tsx`, la de ejemplo).
 */
import type { PlanMiniatura } from "../miniatura-youtube";

export const miniaturaDemo: PlanMiniatura = {
  fondo: {
    imagen: "demo/miniatura-casa.jpg",
    // Acercar sobre la casa para que domine; el cielo de la izquierda queda para el texto.
    encuadre: { x: 0.86, y: 0.55, zoom: 1.12 },
  },
  palabras: ["Esto", "es", "código"],
  acento: 2,
  lado: "izquierda",
  altura: "centro",
  velo: 0.55,
  atractor: { tipo: "flecha", de: [712, 468], a: [935, 330], curvatura: 0.32 },
};
