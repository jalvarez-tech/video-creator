---
name: video-narrado
description: Vídeo NARRADO sin rostro para YouTube, TikTok y Facebook: la voz en off manda y cada frase es un plano (gráficos, 3D, archivo o generación). Cubre el Short 9:16 (micro, curiosidad, «¿qué pasaría si…?» de 60-65 s con bucle, top N) y el vídeo largo 16:9 de 8-15 min con secciones que son capítulos. El texto pasa su puerta (revisar-guion.mjs: duración estimada, números en letras, gancho a tiempo, capítulos válidos) antes de locutar, y la voz medida (elevenlabs.py guion → generar-vo.mjs) da los frames de cada plano. Reparte el montaje entre las capas del motor. Es la habilidad que produce los nichos de curiosidades, ciencia, misterio, historia, listas y finanzas contadas como historia de youtube-channel. Úsala cuando se pida un Short o un vídeo largo narrado, un explicador con voz en off, un «¿qué pasaría si…?», un top N o un vídeo de misterio o historia. Disparadores: «vídeo narrado», «voz en off», «short explicativo», «vídeo largo para YouTube», «canal sin rostro».
---

# video-narrado — la voz manda, cada frase es un plano

> **En un vídeo sin rostro, lo que retiene es el guion dicho y una imagen nueva cada pocos segundos.** Este formato escribe para la voz, mide la voz y monta los planos sobre lo medido, nunca al revés: así un cambio de locutor o de idioma no obliga a remaquetar.

Es una **habilidad de formato**: el negocio (nicho, idea, empaquetado, políticas, métricas) lo lleva [youtube-channel](../youtube-channel/SKILL.md), y la orquestación de capas, [director-video](../director-video/SKILL.md). Aquí está lo propio de la pieza narrada.

---

## 1. Los formatos

| Formato | Aspecto | Duración | Molde ([guiones.md](../youtube-channel/guiones.md)) | `--formato` de la puerta |
|---|---|---|---|---|
| Micro | 9:16 | 8-20 s | premisa → dato que la rompe → corte | `short-micro` |
| Curiosidad | 9:16 | 25-40 s | gancho → 3 datos que escalan → cierre | `short-30` |
| «¿Qué pasaría si…?» | 9:16 | 60-65 s | gancho · primer dato · cadena · giro · cierre con bucle | `short-60` |
| Short largo / TikTok | 9:16 | 65-180 s | igual, con un re-enganche a mitad | `short-largo` |
| Largo | 16:9 | 8-15 min | gancho + promesa + bucle abierto · 6-9 secciones · cierre · pantalla final | `largo` |

TikTok solo paga piezas de **más de 1 minuto**: si la pieza va también allí, `short-60` o `short-largo`. Desde un largo salen 2-3 Shorts: el mejor momento de una sección, autónomo y con su propio gancho.

## 2. El pipeline

| # | Paso | Comando o skill | Sale |
|---|---|---|---|
| 1 | Artefactos | `node manuales/director-video/scripts/artefactos.mjs NNN` | `01-plan.md` (con «Canal: … · pieza P00N»), `02-layout.md`, `03-timeline.md` |
| 2 | Guion por tomas | [guiones.md](../youtube-channel/guiones.md) §1-§4 | `proyectos/NNN/guion.md` (hoja) y `proyectos/NNN/guion-vo.txt` (`id\|texto`, una frase por línea; `# capítulo: Título` en el largo) |
| 3 | **Puerta del texto** | `node manuales/video-narrado/scripts/revisar-guion.mjs proyectos/NNN/guion-vo.txt --formato <f>` | sale con 0; da la duración estimada y los **caracteres** (el coste de la voz de pago) |
| 4 | 🚪 Visto bueno | el usuario lee el guion | `canal.mjs pieza … --estado guion --si` |
| 5 | Pista guía (gratis) | `node manuales/video-noticias/scripts/generar-vo.mjs proyectos/NNN/guion-vo.txt --motor say` (macOS) o `--motor sapi` (Windows) | frames provisionales para montar sin gastar |
| 6 | 🚪 Voz de verdad | con el sí y el coste dicho: `uv run manuales/edicion-video/scripts/elevenlabs.py guion proyectos/NNN/guion-vo.txt --voz <id> --salida proyectos/NNN/vo/partes` y `generar-vo.mjs … --motor elevenlabs --partes proyectos/NNN/vo/partes` | `vo/NNN-vo.wav` y la **tabla de frames por toma** |
| 7 | Planos | §3 | `metraje-NNN.ts`, `graficos-NNN.ts`, `escena3d-NNN.ts`… desde la tabla de frames |
| 8 | Texto en pantalla | `transcribir.mjs --palabras` → `trozos-editoriales.mjs` → `revisar-subtitulos.mjs … --marca …` | `subtitulos-NNN.ts` |
| 9 | Sonido | [diseno-sonoro](../diseno-sonoro/SKILL.md): `audio-NNN.ts` (voz + música con tramos, ducking) y `cues-NNN.ts` (SFX en los golpes) | `revisar-audio.mjs` sale con 0 |
| 10 | Fotograma, 720p, final | AGENTS.md §5.2 | frames enseñados al usuario antes de exportar; la final pasa `revisar-final.mjs … --plataforma …` |
| 11 | Empaquetado | [empaquetado.md](../youtube-channel/empaquetado.md) | `publicar/paquete.json` → `canal.mjs paquete` |

**Un fps por composición** (30 por defecto) y todo en frames absolutos: los de la tabla de `generar-vo.mjs` ya lo están.

## 3. De la tabla de frames a los planos

La tabla de `generar-vo.mjs` da, por toma, el frame de inicio y de fin de su voz. **Cada toma es al menos un plano**; una toma larga (más de ~3 s) se parte en 2 con un movimiento o un gráfico que entra a mitad.

| Lo que dice la frase | Recurso | Capa |
|---|---|---|
| algo real que existe (un volcán, una ciudad, un animal) | b-roll de archivo con manifiesto y crédito | `metraje-NNN.ts` (`Corte`, `tipo: "video"` o `"foto"` con `zoom`/`pan`) |
| algo que no existe o no se puede filmar (la Luna cayendo, el interior del cuerpo) | escena 3D propia o generación **etiquetada si es realista** | `escena3d-NNN.ts` → `<Pista3D>` · [video-ia-viral](../video-ia-viral/SKILL.md) para generar |
| un número, una escala, una comparación | gráfico de datos, contador, barra; sticker de icono + número con *pop* | `graficos-NNN.ts` (`Datos`, `Glifos`, `Texto`) |
| un lugar o un recorrido | mapa o línea de tiempo animados | `graficos-NNN.ts` (`Trazo`) |
| un concepto abstracto | metáfora visual con un objeto concreto | JSX propio de la pieza o 3D |

**Reglas del montaje narrado:**
1. **El fotograma 0 es la premisa** (Short) o el gancho visual (largo): nunca un logo ni un título vacío.
2. **Un cambio visible cada 1,5-3 s** en Shorts y cada 3-6 s en largos (corte, movimiento, gráfico que entra).
3. **Gancho en pantalla** los primeros ~2,5 s del Short, con las palabras que dice la voz.
4. **Lo que se dice con número, se ve con número**: un sticker atado a la palabra.
5. **Cortes secos en los golpes**, disoluciones cortas (~0,35 s) al cambiar de lugar; en un largo, una cortinilla breve entre secciones.
6. **Bucle** en el Short: el último plano devuelve al primero.
7. **Zonas seguras**: nada importante en el tercio inferior ni en la franja derecha de un 9:16 (la interfaz de Shorts y TikTok); en 16:9, la esquina inferior derecha libre en el fotograma de la miniatura.
8. **Un mundo propio por pieza** (paleta, escenario, música): es la defensa contra el contenido «de plantilla» ([politicas.md §1](../youtube-channel/politicas.md)).

## 4. Sonido

- **Máster** a unos −14 / −15 LUFS integrados (lo que normalizan YouTube y TikTok), con la voz delante; la música unos 15 dB por debajo de la voz, con ducking y con **tramos** que cambian en el giro o en cada sección.
- **SFX** solo con función: el *pop* de un sticker, un *whoosh* en un cambio de lugar, un golpe en el dato fuerte. El golpe se mide (`sfx.mjs medir`).
- **Música con licencia** que permita monetizar (Biblioteca de audio de YouTube, o una pista generada con derechos claros); nunca un tema comercial.

## 5. Varios idiomas

Un idioma = un canal. El guion se **adapta** (ejemplos, unidades y referencias), no se traduce. Como los planos salen de la voz medida, otro idioma es otro `guion-vo.txt` y otra locución: los frames se recalculan solos. Las imágenes **sin texto incrustado** se reutilizan.

## 6. La puerta del texto, en detalle

`revisar-guion.mjs` falla (sale con 1) si:
- no hay tomas, hay ids repetidos o tomas sin id;
- la duración estimada se sale del formato más de un 5 %;
- en `largo`: el primer capítulo no está en 0:00, hay menos de 3 o alguno dura menos de 10 s.

Y avisa de: números en cifras, símbolos y unidades, siglas, exclamaciones, muletillas de plantilla («¿Sabías que…?», «hoy vamos a…», pedir *likes* dentro del guion), frases de más de 25 palabras, un gancho que tarda en decirse y capítulos de más de 3 min sin re-enganche.

La estimación usa 150 palabras por minuto. Si la voz elegida va más rápida o más lenta, pásale `--ppm` con lo que midió `generar-vo.mjs` en la pieza anterior.

## 7. Lo que no hace esta skill

- **Elegir el tema ni empaquetar**: [youtube-channel](../youtube-channel/SKILL.md).
- **Noticias de actualidad**: [video-noticias](../video-noticias/SKILL.md), que tiene su look y sus 7 beats.
- **Piezas enteras generadas** (sátira, proceso satisfactorio): [video-ia-viral](../video-ia-viral/SKILL.md).
- **Avatar a cámara**: [camara-avatar](../camara-avatar/SKILL.md) y HeyGen ([edicion-video](../edicion-video/SKILL.md)), solo con la cara y la voz de quien da su consentimiento.
