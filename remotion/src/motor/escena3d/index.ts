/**
 * ESCENAS 3D (three.js) para el motor — la puerta del módulo.
 *
 *   import { Pista3D, duracion3d } from "../../motor/escena3d";
 *   import type { Escena3D } from "../../motor/escena3d";
 *
 * Guía de dirección y referencia del `ctx`: manuales/motion-graphics/escenas-3d.md
 *
 * SOLO RUNTIME: esto arrastra three.js y las fuentes empaquetadas. No lo
 * importes desde un módulo de datos que lean los scripts de `node`.
 */
export { Pista3D } from "./Pista3D";
export type { PropsPista3D } from "./Pista3D";
export { crearMotor } from "./motor";
export type { Ajustes3D, Ctx3D, Escena3D, Momento, Motor3D, Pintor3D } from "./motor";
export type { AjustesPost, Calidad3D, ParcialPost, Vec3 } from "./nucleo";
export type { ClaveCamara } from "./camara3d";

/** Fotogramas que dura una escena a ese fps (para `durationInFrames`). */
export const duracion3d = (escena: { ajustes: { duracion: number } }, fps: number): number => Math.round(escena.ajustes.duracion * fps);
