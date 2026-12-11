# Empaquetado — título, miniatura, descripción, capítulos y casillas

> **El empaquetado decide si te ven; el vídeo decide si se quedan.** Un buen vídeo con una miniatura confusa no recibe impresiones, y una miniatura que promete lo que el vídeo no da hunde la retención y cuenta como engañosa. Título y miniatura se piensan **juntos** y **antes** del guion: si no sabes cómo se vería la miniatura, la idea aún no está clara.

El paquete de cada pieza es un archivo `proyectos/NNN/publicar/paquete.json` (molde: [plantillas/paquete-ejemplo.json](plantillas/paquete-ejemplo.json)). Su puerta:

```bash
node manuales/youtube-channel/scripts/canal.mjs paquete proyectos/NNN/publicar/paquete.json
```

Comprueba los límites de YouTube, arma la descripción final (`descripcion.txt`, con los capítulos bien formados), mide las miniaturas (tamaño, peso, proporción) y deja al lado una versión a **168×94** (el tamaño de la lista de sugeridos en el móvil) para mirarla antes de darla por buena.

---

## 1. Título

| Regla | Por qué |
|---|---|
| ≤ 100 caracteres (límite duro); lo importante en los **primeros 45-60** | en el móvil y en sugeridos se corta |
| La **palabra clave** (lo que la gente escribe) dentro de los primeros 60 | búsqueda y contexto para el algoritmo |
| Promesa concreta o pregunta, no un resumen | el título abre la curiosidad; el vídeo la cierra |
| Como mucho **2-3 palabras en MAYÚSCULAS** y un emoji | todo en mayúsculas se lee como spam y cansa |
| No repite el texto de la miniatura: lo **complementa** | dos mensajes en el mismo espacio |
| Short: corto, en pregunta o en afirmación rara («¿Qué pasa si saltamos todos a la vez?») | en el feed de Shorts el título casi no se ve; manda el fotograma 0 |

Patrones que funcionan (adaptar, no calcar): «Los N [superlativo] de [tema] (el n.º 1 no lo esperas)» · «[Tema]: [promesa] y [secreto]» · «¿Qué pasaría si [premisa física]?» · «Por qué [hecho cotidiano] [consecuencia sorprendente]» · «Lo que nadie te cuenta de [tema]».

Escribe **3 títulos** y elige con el usuario; Studio permite probar variantes (*Probar y comparar*) si el canal lo tiene.

## 2. Miniatura (vídeo largo) y fotograma 0 (Short)

**Técnica:** 1280×720 (16:9), JPG o PNG, **≤ 2 MB**. La cuenta debe estar verificada por teléfono para subir miniaturas propias.

**Composición** (lo que se ve en las miniaturas que funcionan):
1. **Una imagen dominante** y extrema: emoción máxima, escala imposible, catástrofe, antes/después. Máximo 2-3 elementos.
2. **0-4 palabras** o un número/año, grandes, con contorno o sobre un velo oscuro (~55 %). Nunca el título repetido.
3. **Contraste**: cálidos saturados (amarillo, naranja, rojo) contra oscuros; el sujeto separado del fondo.
4. **Un atractor** (flecha, círculo) solo si **une** dos cosas (dibujo → realidad, antes → después) o señala lo que importa; una flecha a nada es ruido.
5. **Esquina inferior derecha libre**: ahí YouTube pinta la duración.
6. **Legible a 168×94**: si en la versión pequeña que deja `canal.mjs paquete` no se entiende qué pasa, no sirve.
7. **Coherente con el vídeo**: lo que sale en la miniatura sale en el vídeo (ver [politicas.md §7](politicas.md)).
8. **Identidad**: misma tipografía, misma paleta y misma posición del texto en todo el canal (salen de la marca del canal, `remotion/src/marcas/<canal>.ts`).

**Cómo se produce** en el sistema:
- **Fondo**: el fotograma más fuerte del propio vídeo renderizado **sin** la capa de subtítulos (en Remotion se apaga la capa; nada de borrar texto a posteriori), o una imagen generada para la miniatura (registrada en el manifiesto, como cualquier generación).
- **Texto y atractores**: con el motor, no en el prompt del generador (los modelos escriben mal). La pieza `<Miniatura>` del motor ya trae estas reglas: se escribe un plan `miniatura-NNN.ts` en `remotion/src/proyectos/NNN/` con la marca del canal, se le pasa su puerta y se renderiza con `npx remotion still` junto a su versión a 168×94. El flujo completo está en [motion-graphics §8b](../motion-graphics/SKILL.md) y la demo es la composición `MiniaturaDemo`:
  ```bash
  node manuales/motion-graphics/scripts/revisar-miniatura.mjs remotion/src/proyectos/NNN/miniatura-NNN.ts --marca remotion/src/marcas/<canal>.ts
  ```
  Lo que la puerta no ve porque no está en el plan (si la imagen domina, si el sujeto se separa del fondo, si la miniatura promete lo que el vídeo da) se juzga en el still.
- **3 variantes** que cambian **una** cosa (la imagen, el texto o el encuadre), para *Probar y comparar*: tres composiciones con el mismo plan y un solo campo distinto.

**Short:** la portada sale de un fotograma (se elige en la app de YouTube al subir) y en el feed el **fotograma 0 hace de miniatura**: por eso la regla del formato es «el fotograma 0 es la premisa» ([guiones.md §2](guiones.md)).

## 3. Descripción

`canal.mjs paquete` la arma en este orden, desde los campos del paquete (así los capítulos nunca salen mal formados):

1. **Gancho** (1 línea, con la palabra clave): es lo que se ve antes de «más».
2. **Resumen** (2-3 frases con nombres y términos concretos).
3. **Capítulos** (solo vídeo largo; §4).
4. **CTA**: la pregunta para comentar o «Comenta PALABRA y te mando…» (solo si lo que prometes existe), suscripción, lista de reproducción.
5. **Enlaces** (afiliados declarados como tales, producto, redes).
6. **Avisos**: «no es asesoría financiera/médica», «cifras ilustrativas», «contenido de ficción», «contiene escenas generadas con IA» (cuando proceda).
7. **Créditos**: b-roll (Pexels: autor), música (pista y licencia o atribución que pida la Biblioteca de audio), voz si la licencia lo exige.
8. **Hashtags**: 3-5 al final (los 3 primeros salen sobre el título). Más de 15 se ignoran, y más de 60 anulan todos.

Límite: **5.000 caracteres** en total. No hace falta llenarla: específica > larga.

## 4. Capítulos

Salen solos de las secciones del guion ([guiones.md §4](guiones.md)) cuando ya hay voz medida. YouTube solo los acepta si:
- el primero está en **0:00**;
- hay **al menos 3**;
- cada uno dura **≥ 10 s**;
- van en orden ascendente y dentro de la duración.

Títulos de capítulo cortos (2-5 palabras) y con palabras que la gente busca: también aparecen en búsqueda.

## 5. Etiquetas

5-10 términos (tema, variantes, errores frecuentes de escritura), **≤ 500 caracteres** en total. Pesan poco (lo dice la propia Studio): no pierdas tiempo aquí.

## 6. Dentro del vídeo y alrededor

| Elemento | Regla |
|---|---|
| Palabra clave dicha | en los primeros 15 s del vídeo largo, una vez, de forma natural |
| Subtítulos | sube el SRT (`node manuales/edicion-video/scripts/exportar-srt.mjs …`): accesibilidad y texto indexable |
| Comentario fijado | una pregunta fácil de contestar, o el enlace/recurso prometido |
| Pantalla final (largo) | los últimos 5-20 s: el siguiente vídeo de la serie + suscribirse; el guion deja ese hueco |
| Short → vídeo relacionado | enlaza el largo del que sale o el Short que mejor retiene |
| Listas de reproducción | una por serie; el vídeo entra en la suya al publicar |

## 7. Casillas de Studio (cada vez)

| Casilla | Valor | Campo del paquete |
|---|---|---|
| Público | «No es para niños» salvo que lo sea de verdad ([politicas.md §5](politicas.md)) | `paraNinos` |
| Contenido alterado o sintético | «Sí» si hay planos generados realistas ([politicas.md §3](politicas.md)) | `etiquetaIA` + `sinteticoRealista` |
| Promoción pagada | «Sí» si hay patrocinio o producto cedido | `contenidoPagado` |
| Idioma y subtítulos | el del canal; SRT subido | `idioma` |
| Comprobaciones | esperar a que «Comprobaciones» (derechos) salga en verde antes de publicar | — |

## 8. Publicación

- **Antes de subir, la puerta del archivo final.** El paquete mira lo que acompaña al vídeo; esta mira el vídeo exportado: duración de la plataforma, sonoridad y pico, negros, imagen congelada, fps constantes, resolución y audio. Sale con 1 si hay errores, y entonces no se sube:
  ```bash
  node manuales/edicion-video/scripts/revisar-final.mjs proyectos/NNN/finales/<final>.mp4 --plataforma youtube-short
  ```
  La plataforma es `youtube-short` (hasta 3 min, si no se publica como vídeo largo), `youtube-largo` (avisa por debajo de 8 min, sin anuncios a mitad), `tiktok-rewards` (más de 1 min para cobrar) o `reel`. Los fundidos a negro y los congelados a propósito se declaran con `--fundidos` y `--congelados-permitidos`.
- **Programar**, no publicar a lo loco: la hora pico del público (Studio → Estadísticas → Audiencia → «Cuándo están conectados tus espectadores»).
- **Una pieza cada vez, con el sí del usuario.** Si hay una herramienta de publicación conectada (un MCP de redes o la API de YouTube), se usa con su permiso pieza a pieza; nunca colas masivas. Las cuentas nuevas se «calientan» con actividad real antes de automatizar nada.
- Tras publicar: `canal.mjs pieza <canal> <id> --estado publicado --url <enlace>` y la fecha. La medición empieza a los **3 días** ([analitica.md](analitica.md)).
