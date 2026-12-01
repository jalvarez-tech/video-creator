/**
 * Escena3DDemo — la escena 3D de demostración (`escena3d-demo.ts`, una maqueta
 * de arquitectura a la hora azul) montada con `<Pista3D>`. La misma escena va
 * en 16:9 y en 9:16: el motor abre el campo de visión en vertical y la escena
 * mira `ctx.vertical` para recolocar el plano de anuncio y el titular.
 *
 * Se renderiza con la tarjeta gráfica (`--gl=angle`):
 *   npx remotion still src/index.ts Escena3DDemo out/3d.png --frame=150 --gl=angle
 */
import React from "react";
import { Pista3D } from "../escena3d";
import type { Calidad3D } from "../escena3d";
import { escena3dDemo } from "./escena3d-demo";

export const Escena3DDemo: React.FC<{ calidad?: Calidad3D }> = ({ calidad = "final" }) => <Pista3D escena={escena3dDemo} calidad={calidad} />;
