/**
 * <Pista3D> — una escena 3D de three.js como capa de una composición.
 *
 *   <Pista3D escena={escena3dNNN} marca={EJEMPLO} />
 *
 * Crea el motor una vez por pestaña (con `delayRender` hasta que está listo) y
 * en cada fotograma dibuja `t = frame / fps` de forma síncrona, dentro del
 * `useLayoutEffect`: cuando Remotion captura, el fotograma ya está pintado.
 * Debajo va el lienzo WebGL; encima, un lienzo 2D transparente con rótulos y
 * titulares. Dentro de una `<Sequence>` el tiempo es el local de la secuencia.
 *
 * Se renderiza con la tarjeta gráfica: `--gl=angle` en `still` y `render`.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import type { Marca } from "../marca";
import { crearMotor } from "./motor";
import type { Escena3D, Motor3D } from "./motor";
import type { Calidad3D } from "./nucleo";

export interface PropsPista3D {
  escena: Escena3D;
  marca?: Marca | null;
  /** 'final' (por defecto): con desenfoque de movimiento · 'boceto': más rápido, para mirar en el Studio */
  calidad?: Calidad3D;
  /** segundos que se suman al tiempo de la escena (empezar más adelante) */
  desde?: number;
}

export const Pista3D: React.FC<PropsPista3D> = ({ escena, marca = null, calidad = "final", desde = 0 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const caja = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLCanvasElement>(null);
  const [motor, setMotor] = useState<Motor3D | null>(null);
  // Se pide en el primer render (no en un efecto) para que Remotion espere al
  // motor ANTES de capturar el primer fotograma.
  const [espera] = useState(() => delayRender(`Escena 3D «${escena.nombre}»: preparando el motor`, { timeoutInMilliseconds: 180000 }));
  const listo = useRef(false);

  useEffect(() => {
    let vivo = true;
    let creado: Motor3D | null = null;
    crearMotor({ escena, ancho: width, alto: height, fps, calidad, marca })
      .then((m) => {
        if (!vivo) {
          m.liberar();
          return;
        }
        creado = m;
        caja.current?.appendChild(m.lienzo);
        setMotor(m);
      })
      .catch((e: unknown) => cancelRender(e instanceof Error ? e : new Error(String(e))));
    return () => {
      vivo = false;
      // Primero se suelta del estado: un fotograma que llegue ahora no puede
      // pintar con un motor ya liberado (pasa en el Studio al recargar).
      setMotor(null);
      if (creado) {
        creado.lienzo.remove();
        creado.liberar();
      }
    };
  }, [escena, width, height, fps, calidad, marca]);

  // Si el componente se desmonta antes de su primer fotograma (en el Studio, al
  // cambiar de composición), la espera no puede quedarse colgada.
  useEffect(
    () => () => {
      if (!listo.current) {
        listo.current = true;
        continueRender(espera);
      }
    },
    [espera]
  );

  useLayoutEffect(() => {
    const g = capa.current?.getContext("2d");
    if (!motor || !g) return;
    try {
      motor.fotograma(frame / fps + desde, g);
    } catch (e) {
      cancelRender(e instanceof Error ? e : new Error(String(e)));
    }
    if (!listo.current) {
      listo.current = true;
      continueRender(espera);
    }
  }, [motor, frame, fps, desde, espera]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <div ref={caja} style={{ position: "absolute", inset: 0 }} />
      <canvas ref={capa} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
