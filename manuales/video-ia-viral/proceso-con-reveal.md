# J · Proceso satisfactorio con reveal

> Otra familia dentro del formato. Las plantillas A-I son de sátira: canción, texto dentro de la imagen, cortes en el tempo. Esta es **9:16, sin texto ni voz, con el sonido del propio proceso y un arco que termina en una recompensa**: una alfombra que se limpia y revela un dibujo, una obra en *timelapse*, un objeto cotidiano hecho de un material imposible. Engancha por la «ansiedad de ver el final». Lo que no vale de [SKILL.md §4](SKILL.md) aquí: el muro de sonido desde el fotograma 0, el texto dentro de la imagen y el 1:1 por defecto.

Ficha de nicho y riesgos de monetización: [youtube-channel/nichos/proceso-satisfactorio.md](../youtube-channel/nichos/proceso-satisfactorio.md).

---

## 1. El arco

| Tramo | Qué se ve | Regla |
|---|---|---|
| **Fotograma 0** | el **estado inicial más feo o raro** (barro, césped salvaje, un bloque de material en bruto) | es el gancho y la miniatura; **el resultado NO se ve** |
| **Etapas** (2-5) | el proceso por zonas: la frontera entre lo hecho y lo pendiente siempre visible | un cambio visible cada pocos segundos; física sin magia (la suciedad no desaparece sola, las herramientas no flotan, los objetos no aparecen) |
| **Reveal** | el resultado entero, en **su propio clip** | la recompensa va al final; en el montaje largo, un reveal parcial a mitad |
| **Cierre** | corte en el reveal o vuelta al estado inicial | el bucle: el último fotograma vuelve a abrir el primero |

**Medidas de referencia** (de piezas que rinden): objeto de material imposible, 30-40 s con planos de ~0,9 s y reveal a mitad y al final · construcción, clips de 8-10 s con la forma reconocible antes de 2 s · limpieza, el diseño oculto ≥ 70 % en el fotograma 0, con un reveal progresivo.

## 2. Por qué varios clips (y no uno de 10 s)

Medido en generaciones de un solo clip de 10 s con prompts muy largos: el modelo **no reserva el reveal** (el objeto ya está hecho en el fotograma 0), **no sostiene una forma compleja**, **cambia el lugar** entre planos internos e **ignora el audio** pedido. Además, el generador resume el prompt largo a unas 150 palabras en inglés, y los detalles finos se pierden. Por eso:

1. **Un clip por etapa**, con el **reveal en su propio clip**.
2. **Continuidad** fijada con una imagen de partida: el still de la etapa o el último fotograma del clip anterior, registrado como `--tipo still` con `plan-ia.mjs registrar`.
3. **El montaje hace el ritmo**: cada clip de 8-10 s da 2-4 planos (`desde` distintos) para el efecto *timelapse*; de ahí `segPlano: 3`.

## 3. El prompt

Se escribe **ya corto y en inglés, uno por clip** (lo que el generador usa de verdad), y el texto largo queda como **biblia** del nicho en `proyectos/NNN/ia/biblia/`:

```
[formato y cámara] vertical 9:16, fixed tripod camera / macro shot with shallow depth of field
[sujeto y estado] <el objeto o el lugar, con su material y su estado en ESTA etapa>
[acción] <lo que cambia en este clip, una sola cosa>
[continuidad] same <objeto/lugar/persona con ropa concreta> as the reference image
[luz] natural daylight, realistic textures
[audio] diegetic sound only: <agua, cepillo, motor, tijeras>; no music, no voice
Negative: text, logos, watermark, UI, floating tools, objects appearing from nowhere, early full reveal, shape changes, extra people
```

Variables del nicho (objeto, material, lugar, herramienta) se eligen **inventadas**: nada de personajes con derechos en el diseño oculto, coches o productos de marca, ni el formato reconocible de un creador concreto.

## 4. El sonido es el contenido

- El audio **nativo** del clip (agua, tijeras, motor) **se conserva**. Si el generador lo devuelve mudo o flojo, se **refuerza** con SFX medidos y foley ([diseno-sonoro](../diseno-sonoro/SKILL.md)), no se tapa con música.
- `PistaMetraje` monta los planos **mudos** y la normalización (R19) quita el audio de cámara: el de cada clip se extrae del **clip generado original**, antes de normalizar (`ffmpeg -i clip.mp4 -vn -ac 2 -ar 48000 clip.wav`), y entra como tramo en `audio-NNN.ts`, alineado al frame de inicio del plano y desplazado lo mismo que su `desde`.
- Música solo si aporta, con licencia, y por debajo del sonido del proceso.
- Por eso el plan dice `audio.tipo: "ambiente"` y puede ir sin `audio.pista`.

## 5. La puerta del reveal (a ojo, por ahora)

Antes de registrar un clip como bueno:
- [ ] ¿El fotograma 0 enseña el resultado? → se regenera (o se recorta el principio).
- [ ] ¿La forma se mantiene de principio a fin?
- [ ] ¿La persona, el lugar y la herramienta son los mismos que en el clip anterior?
- [ ] ¿Llega el audio (`ffprobe` dice que hay pista y no es silencio)?
- [ ] ¿Algo aparece o desaparece sin causa física?

**Prueba antes que tanda:** se genera primero **el clip más difícil** (normalmente el reveal), con su coste confirmado; si pasa, el resto.

## 6. Etiqueta y procedencia

Es IA realista por definición: `pie.etiquetaIA` en el plan y `etiquetaIA: "marcar"` en el paquete de publicación. Las credenciales de contenido (C2PA) que traen algunos generadores **se pierden al renderizar** con el motor, así que la etiqueta se pone a mano en cada plataforma.

## 7. Monetización (resumen)

Alcance alto en Shorts, TikTok y Facebook, RPM bajo y **riesgo de contenido inauténtico** si se produce en serie con variables. Se defiende con variedad real (objeto, lugar, material y proceso distintos por pieza), montaje y sonido propios y una cadencia sostenible. Para cobrar en TikTok, la pieza tiene que durar **más de 60 s**: 5-7 clips encadenados.
