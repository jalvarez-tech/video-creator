/**
 * <Miniatura> — la miniatura de YouTube (1280×720) del motor.
 *
 * Pinta lo que `miniatura-youtube.ts` maqueta: imagen dominante, velo, 0-4 palabras con
 * contorno y una acentuada en tinta cálida, y como mucho un atractor. La
 * esquina inferior derecha queda libre por construcción (la zona del texto no
 * llega a ella) y el validador avisa si el atractor la pisa.
 *
 *   // remotion/src/proyectos/NNN/composiciones.tsx
 *   <Composition id="MiniaturaNNN" component={Miniatura} {...FORMATO_MINIATURA}
 *     defaultProps={{ marca: MI_CANAL, ...miniaturaNNN }} />
 *
 *   npx remotion still src/index.ts MiniaturaNNN out/miniatura-NNN.png
 *
 * Es una pieza ESTÁTICA: no lee el frame, nada se anima. La marca llega por
 * props (nunca importada) y pone la letra (`letraDe(marca, "miniatura")`, así
 * que un canal puede pedir otra con `letraPorCapa.miniatura`), las tintas y el
 * negro del velo y del contorno.
 *
 * Guía: manuales/motion-graphics/SKILL.md §8b.
 */
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import { avisaDelPlan } from "./avisos";
import { alfa } from "./formato";
import { letraDe } from "./letra";
import {
  CONTORNO_ATRACTOR,
  FORMATO_MINIATURA,
  GROSOR_ATRACTOR,
  PESO,
  TAM_CABEZA,
  geometriaAtractor,
  maquetaMiniatura,
  revisaMiniatura,
  tintaDe,
  tintaSobreCaja,
  veloCss,
} from "./miniatura-youtube";
import type { Encuadre, FondoMiniatura, LineaMaquetada, MaquetaMiniatura, PropsMiniatura } from "./miniatura-youtube";
import type { Marca } from "./marca";

/** El recorte: `object-position` en el punto pedido y el zoom anclado ahí, para
 *  que acercar no saque al sujeto del cuadro. */
const estiloEncuadre = (e: Encuadre | undefined): React.CSSProperties => {
  const x = (e?.x ?? 0.5) * 100;
  const y = (e?.y ?? 0.5) * 100;
  const zoom = e?.zoom ?? 1;
  return {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: `${x}% ${y}%`,
    transform: zoom !== 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${x}% ${y}%`,
  };
};

const Fondo: React.FC<{ fondo: FondoMiniatura | null; marca: Marca }> = ({ fondo, marca }) => {
  const { fps } = useVideoConfig();
  if (!fondo) {
    // Sin imagen: el oscuro de la marca, para que el texto se pueda revisar. El
    // validador ya dice que así no sirve (M1).
    return (
      <AbsoluteFill
        style={{ background: `radial-gradient(ellipse at 70% 40%, ${marca.color.fondoOscuro} 0%, ${marca.color.negro} 75%)` }}
      />
    );
  }
  if ("video" in fondo) {
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <OffthreadVideo src={staticFile(fondo.video)} trimBefore={Math.round(fondo.segundo * fps)} muted style={estiloEncuadre(fondo.encuadre)} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile(fondo.imagen)} style={estiloEncuadre(fondo.encuadre)} />
    </AbsoluteFill>
  );
};

/**
 * Una línea de texto. Se pinta DOS veces, una encima de otra: debajo con un
 * trazo grueso del negro de la marca y encima el relleno limpio. Así el
 * contorno queda todo POR FUERA de la letra (`-webkit-text-stroke` traza
 * centrado y se comería la mitad del grosor del relleno).
 */
const Linea: React.FC<{
  linea: LineaMaquetada;
  m: MaquetaMiniatura;
  capa: "contorno" | "relleno";
  familia: string;
  marca: Marca;
  tinta: string;
  caja: boolean;
  conContorno: boolean;
}> = ({ linea, m, capa, familia, marca, tinta, caja, conContorno }) => {
  const alto = Math.round(m.px * m.interlinea);
  const negro = marca.color.negro;
  const derecha = m.lado === "derecha";
  const base: React.CSSProperties = {
    position: "absolute",
    top: linea.y,
    // A la derecha se alinea al borde de la zona y deja que Chrome ponga el
    // ancho real: así la estimación (que sobra un 1 %) no descoloca el texto.
    left: derecha ? undefined : linea.x,
    right: derecha ? FORMATO_MINIATURA.width - (m.zona.x + m.zona.ancho) : undefined,
    height: alto,
    lineHeight: `${alto}px`,
    fontFamily: familia,
    fontWeight: PESO,
    fontSize: m.px,
    letterSpacing: m.tracking,
    whiteSpace: "pre",
    color: capa === "contorno" ? negro : marca.color.blanco,
    WebkitTextStroke: capa === "contorno" ? `${2 * m.contorno}px ${negro}` : undefined,
    // Sin contorno, una sombra corta: lo mínimo para separar la letra del velo.
    textShadow: capa === "relleno" && !conContorno ? marca.sombra.texto : undefined,
  };
  return (
    <div style={base}>
      {linea.palabras.map((p, i) => {
        const espacio = i < linea.palabras.length - 1 ? " " : "";
        if (!p.acento) return <span key={i}>{p.texto + espacio}</span>;
        if (!caja) return <span key={i} style={capa === "relleno" ? { color: tinta } : undefined}>{p.texto + espacio}</span>;
        // La caja: el bloque de la tinta con la palabra dentro. En la capa de
        // contorno ocupa su sitio sin pintar (el bloque no lleva trazo de letra);
        // en la de relleno lleva un filo del negro de la marca para no fundirse
        // con una imagen clara.
        const estiloCaja: React.CSSProperties =
          capa === "contorno"
            ? { color: "transparent", WebkitTextStroke: "0px transparent", padding: `0 ${m.padCaja}px` }
            : {
                color: tintaSobreCaja(tinta, marca),
                background: tinta,
                padding: `0 ${m.padCaja}px`,
                borderRadius: Math.round(marca.forma.radio * 0.6),
                boxShadow: `0 0 0 ${Math.round(m.contorno / 2)}px ${negro}, 0 ${Math.round(m.px * 0.05)}px ${Math.round(m.px * 0.1)}px ${alfa(negro, 0.5)}`,
              };
        return (
          <React.Fragment key={i}>
            <span style={estiloCaja}>{p.texto}</span>
            {espacio}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const AtractorSvg: React.FC<{ atractor: NonNullable<PropsMiniatura["atractor"]>; tinta: string; negro: string }> = ({
  atractor,
  tinta,
  negro,
}) => {
  const g = geometriaAtractor(atractor);
  const { width, height } = FORMATO_MINIATURA;
  const t = TAM_CABEZA;
  const cabeza = g.punta
    ? {
        puntos: `0,0 ${-t},${(t * 0.42).toFixed(1)} ${-t},${(-t * 0.42).toFixed(1)}`,
        transform: `translate(${g.punta.x} ${g.punta.y}) rotate(${g.punta.angulo.toFixed(2)})`,
      }
    : null;
  // Dos pasadas con el MISMO path: el negro, más gordo, debajo; la tinta encima.
  const pasada = (color: string, grosor: number, contorno: boolean) => (
    <g>
      {g.trazos.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {cabeza ? (
        <polygon
          points={cabeza.puntos}
          transform={cabeza.transform}
          fill={color}
          stroke={contorno ? color : "none"}
          strokeWidth={contorno ? 2 * CONTORNO_ATRACTOR : 0}
          strokeLinejoin="round"
        />
      ) : null}
    </g>
  );
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", filter: `drop-shadow(0 4px 8px ${alfa(negro, 0.45)})` }}
    >
      {pasada(negro, GROSOR_ATRACTOR + 2 * CONTORNO_ATRACTOR, true)}
      {pasada(tinta, GROSOR_ATRACTOR, false)}
    </svg>
  );
};

export const Miniatura: React.FC<PropsMiniatura> = (props) => {
  const { marca, ...plan } = props;
  avisaDelPlan("miniatura", revisaMiniatura(plan, marca));
  const m = maquetaMiniatura(plan, marca);
  const familia = letraDe(marca, "miniatura").display;
  const tinta = tintaDe(plan, marca);
  const velo = veloCss(plan, marca);
  const conContorno = plan.contorno !== false;
  const caja = plan.caja === true;
  return (
    <AbsoluteFill style={{ backgroundColor: marca.color.negro }}>
      <Fondo fondo={plan.fondo} marca={marca} />
      {velo ? <AbsoluteFill style={{ background: velo }} /> : null}
      {plan.atractor ? <AtractorSvg atractor={plan.atractor} tinta={tinta} negro={marca.color.negro} /> : null}
      {conContorno ? (
        <AbsoluteFill style={{ filter: `drop-shadow(0 ${Math.round(m.px * 0.04)}px ${Math.round(m.px * 0.07)}px ${alfa(marca.color.negro, 0.55)})` }}>
          {m.lineas.map((l, i) => (
            <Linea key={i} linea={l} m={m} capa="contorno" familia={familia} marca={marca} tinta={tinta} caja={caja} conContorno />
          ))}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill>
        {m.lineas.map((l, i) => (
          <Linea key={i} linea={l} m={m} capa="relleno" familia={familia} marca={marca} tinta={tinta} caja={caja} conContorno={conContorno} />
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
