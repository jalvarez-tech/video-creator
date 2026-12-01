# Audio del vídeo IA viral

> En este formato la música no acompaña: **manda**. Decide cuánto dura cada plano, dónde caen el puente y el drop, y si la pieza tiene energía desde el fotograma 0. Lo genérico (tipos, mezcla, ducking, puertas) está en [diseno-sonoro](../diseno-sonoro/SKILL.md) §11; aquí va lo propio del formato.

---

## 1. Qué suena en este formato (medido)

| Plantilla | Lo que suena | Voz |
|---|---|---|
| A · B · C · F | **Una sola canción** de principio a fin, enérgica, a menudo extranjera (la letra no tiene que entenderse: es textura, o comenta la imagen con ironía) | ninguna |
| D | Música de tráiler + 1-5 frases de **diálogo con lipsync**, subtituladas | en pantalla |
| E · H | **Voz en off** en primera persona; música debajo o nada | en off |
| G | **Solo la voz** a cámara, sin música, con las pausas cortadas | a cámara |
| I | La del vídeo curado | la del vídeo |

Rasgos medidos en las 15 piezas descargadas:
- **Muro de sonido desde el fotograma 0**: sin intro, sin silencio, sin fundido de entrada. El primer segundo ya suena a pleno.
- **Sonoridad integrada ≈ −14 LUFS** (lo que entrega la plataforma tras normalizar) y **rango dinámico mínimo** (LRA ≈ 1 LU en las de música): nada de valles.
- **Final:** fundido de 0,5-0,7 s bajo la firma, o **2-2,5 s de negro en silencio** cuando se busca el bucle (H).
- **Crecimiento** en las de voz en off: ~7 LU más fuerte en la segunda mitad que en la primera (E).

## 2. El tempo y la rejilla

Cuando manda la música (A, B, C, D, F), cada plano dura un número entero de tiempos y **el corte cae en el golpe** ([R33](../edicion-video/reglas.md): a ≤ 2 frames). Medido: 3,0 s = 8 tiempos a 160 BPM; 2,45 s = 4 tiempos (un compás) a 98 BPM; 3,6 s = 8 tiempos a 133 BPM.

1. **Mide la pista** (la ventana que vas a usar, ya recortada):
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs tempo proyectos/NNN/audio/pista.wav
   ```
   Da los BPM, el **primer golpe de compás** (`golpe`, en segundos) y una **claridad** (≥ 3: pulso claro; una voz sola da ≈ 2,5). También lista las otras lecturas posibles del pulso (la mitad, el doble, un tresillo): si alguna puntúa cerca de la elegida, decide escuchando. Es una estimación para músicas de pulso constante; un tema rubato, un swing marcado o una pista sin batería no se cortan contra esta rejilla sin oírla.
2. **Elige cuántos tiempos dura un plano:** 8 (≈ 3 s a 160 BPM, el de A, C y F), 4 (un compás, B) o lo que dé 2,5-3,6 s a tu tempo.
3. **Crea el plan con la rejilla** (`nuevo … --bpm --tiempos --golpe`) o mira los frames con `rejilla`. Las duraciones salen de redondear la posición ACUMULADA de cada golpe, no de cada plano: así no deriva.
4. **El puente y el drop:** los dos planos del puente, de 4 tiempos; la escena más fuerte, justo en el corte del drop. Un plano fuera de rejilla a propósito se declara en el plan (`"fueraDeRejilla": "por qué"`); la puerta lo deja pasar con un aviso.
5. **Comprueba sobre el render**: un pulso de la recta puede no sonar ([R33](../edicion-video/reglas.md)). La prueba a 720p se mira y se escucha corte a corte antes de la final.

Cuando manda la voz (E, G, H), un plano por frase: el corte cae donde la voz cierra una idea, nunca en mitad de una palabra. Cuando manda el texto (I), lo que tarda en leerse.

## 3. La voz

- **Voz en off (E, H):** primera persona, cercana, sin locutor de anuncio; ~140-160 palabras por minuto. Se escribe primero el gancho (que quepa en 3 s). Se genera con tu voz clonada o con la herramienta de voz del sistema y se cronometra **antes** de repartir los planos: la comp dura lo que dura la voz. El flujo de locución por tomas está en [video-noticias §8](../video-noticias/SKILL.md) (`elevenlabs.py guion` + `generar-vo.mjs`) y vale tal cual.
- **A cámara (G):** jump cuts que quitan TODAS las pausas (~190-200 palabras por minuto), sin música. Retórica en [plantillas.md](plantillas.md) (G).
- **Diálogo con lipsync (D):** 3-5 palabras por plano, generadas con el clip ([generacion.md §7](generacion.md)). Cada línea, con su subtítulo.

## 4. Cómo entra en el motor

En el montaje **el vídeo va mudo** y todo lo que suena va en `<PistaAudio>` (`TramoAudio[]` en `audio-NNN.ts`; [diseno-sonoro §11](../diseno-sonoro/SKILL.md)):

| Fuente | Tramo |
|---|---|
| La canción | uno, desde el frame 0, `desde` = el segundo de la pista donde empieza tu ventana, ganancia fija (o la envolvente de abajo) y salida en fundido bajo la firma |
| La locución | uno por archivo, en su `en` |
| El diálogo de un clip | el audio del clip, extraído a WAV (`ffmpeg -i clip.mp4 -vn -ac 1 -ar 48000 voz-p07.wav`), en el `en` de su corte y con el mismo `desde` del corte |
| La voz a cámara (G) | la de cada toma, con `vocesDeCortes` |

- **La música baja sola bajo la voz** con `envolventeBajoVoz` (≈ 10 LU por debajo de la voz, medido): no se escribe a mano.
- **Voces en WAV**, nunca AAC (el priming las desplaza contra su imagen).
- Puerta: `node manuales/diseno-sonoro/scripts/revisar-audio.mjs remotion/src/proyectos/NNN/audio-NNN.ts --fps 30 --duracion N`.
- **SFX:** casi nunca. La música ya marca cada corte; un whoosh en cada uno es ruido. Si alguno, en el golpe del remate o en el destello entre actos, y con el golpe del archivo medido ([R26](../edicion-video/reglas.md)).

## 5. La sonoridad final

- Mezcla para que la final mida **entre −14 y −12 LUFS integrados** con el pico verdadero ≤ −1 dBTP: la plataforma normaliza a ≈ −14 y una mezcla más baja suena floja al lado de las demás. Mide con `ebur128` (`ffmpeg -i final.mp4 -af ebur128=peak=true -f null -`).
- Sin compresión extra sobre una canción ya masterizada: ya llega con el rango que el formato pide.

## 6. Licencias (no es opcional)

Las piezas medidas usan canciones comerciales de tendencia. **Eso tumba una pieza propia** (silenciada, bloqueada o con reclamación). Opciones, por orden:

1. Una pista con **licencia de uso en redes** (biblioteca de producción musical con licencia comercial), anotada en `audio.licencia`.
2. Una pista **generada** con un modelo de música cuya licencia permita uso comercial, anotada igual.
3. La **biblioteca de audio de la propia plataforma**, que solo se añade al publicar: entonces monta contra esa misma pista (descargada solo como guía) y publica con la de la biblioteca, que tiene que caer en el mismo segundo.

`cautelas.musicaConLicencia: true` solo cuando una de las tres está resuelta; `revisar --final` lo exige.
