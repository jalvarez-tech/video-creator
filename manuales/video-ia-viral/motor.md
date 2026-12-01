# Del plan al motor (Remotion)

> Una pieza de vídeo IA viral es, para el motor, un **montaje** sin avatar: una lista de planos (`Corte[]`) que pinta `<PistaMetraje>`, con la música en `<PistaAudio>` y el poco texto que va encima como overlay fijo. El formato montaje está en [director-video §3i](../director-video/SKILL.md); aquí va lo que cambia cuando los planos salen de un generador.

---

## 1. Dónde vive cada cosa

```
proyectos/NNN/
  artefactos/01-ficha-ia.md        la ficha de los 9 apartados (la crea `nuevo`)
  ia/plan-NNN.json                 el plan como datos: la fuente de verdad
  ia/manifiesto.json               qué se generó, con qué, cuándo y su sha256 (lo escribe `registrar`)
  ia/biblia/  ia/stills/  ia/clips/  lo generado, descargado en el momento
  audio/                           la pista con licencia, la locución, las voces extraídas
remotion/public/ia-NNN/            los clips que usa la comp (los copia `metraje`)
remotion/src/proyectos/NNN/
  metraje-NNN.ts                   GENERADO desde el plan (no se edita a mano)
  audio-NNN.ts                     los tramos de audio (música, locución, diálogo)
  subtitulos-NNN.ts                solo si hay voz o diálogo
  PiezaNNN.tsx · composiciones.tsx la composición y su registro
```

El orden de los comandos, uno por línea y desde la raíz:

```bash
node manuales/video-ia-viral/scripts/plan-ia.mjs revisar proyectos/NNN/ia/plan-NNN.json --final
node manuales/video-ia-viral/scripts/plan-ia.mjs metraje proyectos/NNN/ia/plan-NNN.json
node remotion/src/motor/metraje/revisar-metraje.mjs remotion/src/proyectos/NNN/metraje-NNN.ts metrajeNNN --fps 30 --ancho 1080 --alto 1080
```

`metraje` no corre si el plan no pasa la puerta normal, y exige que todos los planos tengan clip. Copia cada clip a `remotion/public/ia-NNN/<id>.mp4` (solo si cambió) y escribe `metraje-NNN.ts` con los `Corte` (`id`, `src`, `desde`, `en` acumulado, `dur`, `zoom`, `reason` y, si el plano los trae, `velocidad`, `entra` y `pan`), más `FPS_NNN`, `ANCHO_NNN`, `ALTO_NNN`, `FIRMA_NNN` y `DURACION_NNN`. **Los cambios van al plan y se regenera**: editar el `.ts` a mano hace que el plan y el render cuenten dos vídeos distintos.

## 2. Los clips generados en el montaje

- **El fps de la comp manda.** Los modelos entregan 24, 25 o 30 fps; la comp va a 30 (o la del plan) y el motor re-tiempa, porque `desde` va en segundos. Nunca se cambia el fps de la comp para encajar un clip ([director §3h](../director-video/SKILL.md)).
- **Resolución.** El motor cubre el cuadro: un clip más pequeño que la comp se escala hacia arriba y se nota. `revisar --final` lo avisa. Pide la máxima resolución al generar; si aun así no llega, pásalo por un escalador **antes** de registrarlo y regístralo como versión nueva (la herramienta del registro dice cuál).
- **`desde`:** el segundo del clip donde empieza el plano. Los clips salen con 0,3-0,5 s de arranque torpe (la imagen aún «despierta»): `desde: 0.3` suele mejorar el corte. El clip tiene que durar `desde + dur/fps`; si no, el motor congela el último fotograma ([R20](../edicion-video/reglas.md)), y lo miran la puerta del plan y la del montaje.
- **`zoom`:** `[1, 1.02]` por defecto. El clip ya se mueve; el punch-in solo evita que un plano casi quieto se lea como una foto. Nunca más de 1,04 en un plano con texto: lo saca del cuadro o lo deforma.
- **`entra`:** el corte seco es el formato. `disolver` (12 f) solo en un cambio de acto que lo pida; el **destello de color entre actos** (sagas) es una entrada propia del proyecto: `EfectoDeEntrada` con `destello: { color, opacidad }` ([corte.ts](../../remotion/src/motor/metraje/corte.ts)), que la pieza nombra en su unión de entradas y pinta con `entradas` en `<PistaMetraje>`.
- **El look.** Los clips de un mismo modelo ya comparten look; un `LookMetraje` neutro (saturación y contraste 1, grano 0,02-0,03, sin velo) los une sin repintarlos. El grano lo pide el formato: tapa la diferencia de textura entre planos de modelos distintos.
- **Color por plano** (`Corte.color`): solo si un plano sale claramente distinto del resto ([R32](../edicion-video/reglas.md)); entonces todos los planos de vídeo llevan `color` y el render va con `--gl=angle`.

## 3. El texto que va encima

El texto **de la escena** ya está en el clip ([generacion.md §6](generacion.md)). Encima solo va:

| Texto | Cuándo | Cómo en el motor |
|---|---|---|
| **Subtítulos** | hay voz en off, a cámara o diálogo (D, E, G, H) | modo editorial ([R30](../edicion-video/reglas.md)): `<SubtitulosEditoriales>` con `subtitulos-NNN.ts`, trozos de 1-5 palabras, la palabra clave en el acento; puerta `revisar-subtitulos.mjs … --marca`. Posición: 64-78 % del alto, por encima de la marca de agua |
| **Pregunta o rótulo del gancho** (H) | el texto que plantea el suspense | un gráfico del plan de gráficos ([motion-graphics](../motion-graphics/SKILL.md), molde `franja`) |
| **Palabras clave gigantes** (E) | la palabra que la voz subraya | gráfico de texto grande, construido palabra a palabra, en el acento |
| **Título fijo** (G) | todo el vídeo arriba | gráfico molde `franja`, fijo |
| **Anuncio** (D, capítulo + anuncio) | el bloque final de venta | gráfico fijo arriba + la URL como «barra de navegador» |

Las piezas de música (A, B, C, F) no llevan **nada** encima salvo la marca de agua y la firma.

## 4. La firma y la marca de agua

Son de la pieza (de su canal), no del motor: van en la composición del proyecto.

- **Marca de agua:** el nombre del canal, pequeño (~25 % del ancho), centrado a ~72-74 % del alto, al 30-40 % de opacidad, durante todo el vídeo, encima de los planos y por debajo de los subtítulos. Si el canal ya tiene sello (`marca.sello.texto`), `<SelloCampana marca={CANAL} />` lo pinta en la franja alta; las piezas medidas lo llevan abajo y discreto, y eso es un componente de la pieza.
- **Firma de cierre:** `FIRMA_NNN` dice cuándo (después del último plano) y cuánto (≈ 1,2 s). En las piezas medidas el texto entra **~0,7 s antes del último corte**, en dos golpes («hecho por» y luego el nombre, grande, en el acento), sobre el último plano, y se queda sobre negro hasta el final.

Esqueleto de composición (el de un montaje real del motor, con lo propio de este formato):

```tsx
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { PistaMetraje, type LookMetraje } from "../../motor/metraje";
import { PistaAudio } from "../../motor/sound/PistaAudio";
import { FIRMA_NNN, metrajeNNN } from "./metraje-NNN";
import { audioNNN } from "./audio-NNN";

const LOOK_NNN: LookMetraje = { saturacion: 1, contraste: 1, calido: 0, colorCalido: "#000000", grano: 0.025, vineta: 0 };
const ANTICIPO = 21; // la firma entra 0,7 s antes del último corte, sobre el último plano

// `top` en % del ALTO (un padding en % iría contra el ancho y fallaría en 9:16).
const MarcaDeAgua: React.FC<{ texto: string }> = ({ texto }) => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: "72%", width: "100%", textAlign: "center", color: "#fff", opacity: 0.35, fontSize: 30, fontFamily: "Inter" }}>{texto}</div>
  </AbsoluteFill>
);

const Firma: React.FC<{ texto: string; acento: string }> = ({ texto, acento }) => {
  const f = useCurrentFrame();
  const negro = interpolate(f, [ANTICIPO - 1, ANTICIPO], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", backgroundColor: `rgba(0,0,0,${negro})` }}>
      <div style={{ color: acento, fontSize: 96, lineHeight: 1.05, fontWeight: 900, fontFamily: "Inter", textAlign: "center", padding: "0 8%" }}>{texto}</div>
    </AbsoluteFill>
  );
};

export const PiezaNNN: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <PistaMetraje cortes={metrajeNNN} look={LOOK_NNN} />           {/* 1 · los planos, mudos */}
    <Sequence from={FIRMA_NNN.en - ANTICIPO} durationInFrames={FIRMA_NNN.dur + ANTICIPO} name="firma">
      <Firma texto={FIRMA_NNN.texto} acento="#D4FF3A" />             {/* 2 · sobre el último plano y luego en negro */}
    </Sequence>
    <MarcaDeAgua texto="@tucanal" />                                 {/* 3 · DESPUÉS de la firma: sigue visible sobre su negro */}
    <PistaAudio tramos={audioNNN} />                                 {/* 4 · todo lo que suena, en la raíz */}
  </AbsoluteFill>
);
```

Y su registro en `composiciones.tsx` (lo descubre `src/estudio.tsx` por el nombre del archivo): `<Composition id="PiezaNNN" component={PiezaNNN} durationInFrames={DURACION_NNN} fps={FPS_NNN} width={ANCHO_NNN} height={ALTO_NNN} />`. La letra y el acento salen de la marca del canal (`remotion/src/marcas/<canal>.ts`) cuando la pieza la tiene; el esqueleto los escribe a mano solo para ser corto.

## 5. Las puertas y el render

1. `plan-ia.mjs revisar … --final` en verde (clips registrados, texto revisado, licencias, cautelas).
2. `revisar-metraje.mjs` en verde (línea de tiempo, metraje disponible, encuadre).
3. `revisar-audio.mjs` (y `revisar-subtitulos.mjs` si hay voz).
4. `npm run lint` en `remotion/`.
5. **Un fotograma** del gancho, uno del remate y uno de la firma (`npx remotion still …`) → se enseñan.
6. Prueba a 720p (`--scale=0.5`; con `color` por plano, la receta de [R32](../edicion-video/reglas.md)) → se mira y se escucha corte a corte (el golpe de cada corte, [R33](../edicion-video/reglas.md)) → **el sí del usuario** → final ([R22](../edicion-video/reglas.md)).
7. Sonoridad de la final entre −14 y −12 LUFS ([audio.md §5](audio.md)), y el pie con la etiqueta de IA.
