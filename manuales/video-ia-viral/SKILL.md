---
name: video-ia-viral
description: >-
  Formato completo para piezas cortas hechas ENTERAMENTE con IA generativa
  (imagen → vídeo por el MCP de generación conectado, o grok.py), con la forma
  de los reels virales de sátira y humor: idea absurda en un mundo
  reconocible, texto dentro de la imagen, planos atados al tempo de la música
  y corte seco en el golpe. Trae la ficha de 9 apartados
  (concepto y gancho · guion plano a plano · personajes · texto · montaje ·
  audio · look · por qué funciona · plan de generación), 10 plantillas
  (catálogo de clichés, promesa literalizada, auge y caída, saga, metáfora con
  voz en off, un personaje en N situaciones, a cámara, cámara de seguridad,
  curaduría, proceso con reveal), reglas técnicas medidas, audio y tempo, el contrato con el
  generador y su manifiesto, el paso al motor (plan-NNN.json → metraje-NNN.ts)
  y las cautelas (nada de personas reales, música con licencia, etiqueta IA).
  Úsalo cuando se pida un vídeo generado con IA, un reel viral, una sátira, un
  meme en vídeo o replicar un formato de IA visto en redes.
metadata:
  type: reference
---

# 🎲 Vídeo IA viral — de una idea absurda a un reel generado

> **Regla maestra.** Una idea absurda pegada a un mundo que el público conoce de memoria, entendida en **un segundo**, sin sonido, y cortada en el golpe de la música. **Si un plano no se entiende mudo en 1 s, sobra; si un plano no cae en el golpe, se nota sin que nadie sepa por qué.**

Root: **la raíz del repo** (la carpeta que contiene `AGENTS.md`). Todas las rutas son relativas a ella y los comandos se lanzan desde ahí, uno por línea. Este skill es un **formato completo** montado sobre el formato MONTAJE del motor ([director-video §3i](../director-video/SKILL.md)): no hay rodaje ni avatar; cada plano sale de un generador de imagen y vídeo, se registra y se monta como un `Corte`.

🔗 Montaje y honestidad del material: [director-video](../director-video/SKILL.md) (§3h, §3i). Render y reglas: [edicion-video](../edicion-video/SKILL.md) · [reglas](../edicion-video/reglas.md). Texto encima: [motion-graphics](../motion-graphics/SKILL.md). Sonido: [diseno-sonoro](../diseno-sonoro/SKILL.md). Ver una referencia: la skill `/watch` (si está instalada) o descargar y extraer fotogramas con ffmpeg.

📂 **Partes:** [plantillas.md](plantillas.md) (las 9, en detalle) · [generacion.md](generacion.md) (biblia, prompts, contrato con el MCP, manifiesto) · [audio.md](audio.md) (tempo, rejilla, voz, licencias) · [motor.md](motor.md) (del plan al `metraje-NNN.ts` y la composición) · [artefactos/01-ficha.md](artefactos/01-ficha.md) (la ficha, ANTES de generar) · [ejemplos/plan-ejemplo.json](ejemplos/plan-ejemplo.json) (un plan completo y ficticio) · `scripts/plan-ia.mjs` (el plan como datos y su puerta).

**Frases que disparan este skill:** «haz un vídeo con IA de…», «reel viral», «vídeo tipo meme», «sátira con IA», «un vídeo como este» (con un link de un reel generado), «genera los planos», «arquetipo con cabeza de…», «la vida de X en N planos».

---

## 1. Qué es (y qué no)

Piezas de **20-130 s**, casi siempre **1:1**, hechas de 10-40 planos generados de 2-4 s, con una canción que manda el ritmo (o una voz en off), el texto **dentro** de la escena y una firma al final. Funcionan por **reconocimiento** (todo el mundo ha visto esa escena), **absurdo** (cabeza de animal, objeto literalizado, cuerpo imposible) y **ritmo** (un corte por golpe).

**No es este skill:**
- una noticia o un hecho real que hay que contar → [video-noticias](../video-noticias/SKILL.md) (allí una imagen generada de un hecho real está prohibida, y aquí también: §9.2);
- una pieza con avatar → [director-video](../director-video/SKILL.md) + [camara-avatar](../camara-avatar/SKILL.md);
- un montaje con material grabado → [director-video §3i](../director-video/SKILL.md). Si la pieza mezcla planos grabados con generados, el montaje es el mismo y los planos generados siguen este skill.

## 2. La ficha: los 9 apartados

Es lo primero que se escribe y sirve en las dos direcciones: **analizar una referencia** (se ve con `/watch`, plano a plano, y se rellena) y **planificar una pieza nueva**. Se copia sola con `plan-ia.mjs nuevo` a `proyectos/NNN/artefactos/01-ficha-ia.md`.

| # | Apartado | Qué decide | Dónde queda en el plan |
|---|---|---|---|
| 1 | **Concepto y gancho** | la idea en una frase, el mundo reconocible, lo absurdo, los primeros 3 s, el remate, el bucle | `idea`, `gancho`, `remate` |
| 2 | **Guion plano a plano** | cada plano: tiempo, encuadre, micro-acción, personajes, texto, audio | `planos[]` (`dur`, `encuadre`, `accion`, `reason`) |
| 3 | **Personajes** | la biblia: aspecto fijo en inglés, referencia, ficticio | `personajes[]` |
| 4 | **Texto en pantalla** | texto dentro de la imagen (≤ 4 palabras), encima (solo con voz), firma, marca de agua | `planos[].textoEnImagen`, `firma` |
| 5 | **Montaje y transiciones** | quién marca el corte (tempo · voz · texto), ráfagas, destellos, actos | `tempo`, `planos[].dur`, `entra` |
| 6 | **Narración y audio** | tipo, pista y su **licencia**, BPM, voz | `audio`, `tempo` |
| 7 | **Look y producción** | dispositivo de cada plano, paleta, grano, herramienta y coste | prompts de cada plano |
| 8 | **Por qué funciona** | la palanca, la métrica que se espera mover, el pie | `pie` |
| 9 | **Plan de generación** | prompts de imagen y vídeo, duración, aspecto, referencias, orden y coste | `planos[].promptImagen`, `promptVideo` |

**Una idea por plano.** Si un plano necesita dos acciones, son dos planos.

## 3. Las 10 plantillas

Detalle, estructura y prompts tipo en [plantillas.md](plantillas.md); la J, que es otra familia (9:16, sin texto ni voz, sonido del propio proceso), en [proceso-con-reveal.md](proceso-con-reveal.md).

| Id | Plantilla | Planos · s | Manda | Para |
|---|---|---|---|---|
| **A** | Catálogo de clichés con un arquetipo | 10-15 · 25-45 | tempo, 8 tiempos | un mundo entero visto con un personaje-animal |
| **B** | Promesa literalizada con un objeto | 8-13 · 20-35 | tempo, 1 compás | un lema hecho literal; lista abierta que se comenta |
| **C** | Auge y caída | 10-15 · 25-45 | tempo | un exceso, de la causa al funeral |
| **D** | Saga con personaje fijo | 18-40 · 55-130 | tempo + diálogo | serie con capítulos; lista de miedos, tráiler o capítulo + anuncio |
| **E** | Metáfora literal con voz en off | 15-32 · 50-105 | voz | una queja en primera persona, una metáfora por frase |
| **F** | Un personaje, N situaciones | 10-13 · 35-50 | tempo, 8 tiempos | humor universal, sin texto ni voz |
| **G** | A cámara con insertos | 10-20 · 60-200 | voz | dar la cara después de una saga |
| **H** | Cámara de seguridad + confesión | 12-30 · 40-60 | voz | suspense, «nada de esto es real» y palabra clave en comentarios |
| **I** | Curaduría de obra ajena + oferta | 1 tarjeta | texto | presentar el trabajo de otro (con permiso) y vender |
| **J** | Proceso satisfactorio con reveal | 3-20 · 10-65 | el arco del proceso | limpieza, construcción u objeto imposible: estado feo → etapas → reveal, con el ASMR del clip |

Elegir: **¿qué quieres que haga el público?** Compartir sin discutir → A, C, F; verlo entero y otra vez → J. Comentar → B (lista abierta), D, G, H (palabra clave). Volver mañana → D.

## 4. Reglas técnicas (medidas)

| Aspecto | Regla |
|---|---|
| Formato | **1:1 (1080×1080)** por defecto; 9:16 en las de voz (E, G, H); 4:5 la tarjeta (I) |
| fps de la comp | 30 (24 o 25 si la pieza lo pide). El clip llega con el suyo y el motor lo re-tiempa |
| Plano | **duración fija atada al tempo**: 8 tiempos (≈ 3 s a 160 BPM) o un compás; el corte a ≤ 2 frames del golpe ([R33](../edicion-video/reglas.md)) |
| Ráfagas | 0,2-0,5 s, solo como acento (antes de que entre la voz, en el clímax); se marcan `"rafaga": true` |
| Gancho | el plano más fuerte primero, ≤ 3 s; con suspense a propósito, `"ganchoLento": true` |
| Transiciones | cortes secos; un destello de color a pantalla completa entre actos (sagas); cortinillas DENTRO del clip (un autobús que cruza) |
| Texto | **dentro de la imagen**, ≤ 4 palabras, en mayúsculas; encima solo subtítulos de voz (1-5 palabras, 64-78 % del alto) |
| Look | un «dispositivo» por plano (fotoperiodismo, telediario de los 2000, archivo de los 80, cámara de seguridad, tráiler, vídeo casero); grano leve que une modelos distintos |
| Audio | muro de sonido desde el fotograma 0; final a −14/−12 LUFS; LRA mínimo |
| Cierre | firma «hecho por …» que entra 0,7 s antes del último corte y queda ~1,2 s sobre negro; marca de agua centrada a ~72 % del alto, al 30-40 % |
| Pie | 2-4 palabras con puntos suspensivos y emoji, o un párrafo editorial; CTA; **etiqueta de IA** |

## 5. Audio (resumen)

Detalle en [audio.md](audio.md).
- **Mide el tempo antes de escribir un solo plano:** `node manuales/video-ia-viral/scripts/plan-ia.mjs tempo <pista>` → BPM, primer golpe de compás, claridad. Con eso, `nuevo … --bpm --tiempos --golpe` reparte los planos en la rejilla.
- Puente = planos de 4 tiempos; la escena más fuerte, en el corte del drop.
- Voz en off: primera persona, ~140-160 palabras/min, un plano por frase. A cámara: sin pausas y sin música. Diálogo: 3-5 palabras con lipsync.
- En el motor el vídeo va **mudo**; todo lo que suena va en `<PistaAudio>` (`audio-NNN.ts`).
- **Licencia de la música resuelta antes de publicar** (§9.3).

## 6. Flujo: de la idea al reel

1. **Referencia (opcional).** Míralo con `/watch` y rellena los 9 apartados de la ficha con lo que ves: así se separa la forma (lo que se copia) del contenido (lo que se cambia).
2. **Proyecto y plan:**
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs tempo proyectos/NNN/audio/pista.wav
   node manuales/video-ia-viral/scripts/plan-ia.mjs nuevo NNN --plantilla A --bpm 160 --tiempos 8 --golpe 0.23
   ```
   Crea `proyectos/NNN/ia/plan-NNN.json` con los planos ya en la rejilla, las carpetas `biblia/ stills/ clips/` y la ficha.
3. **Ficha y plan rellenos** (apartados 1-9; `idea`, `gancho`, `remate`, `personajes`, `planos` con su `accion`, `reason`, `textoEnImagen` y prompts). Puerta:
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs revisar proyectos/NNN/ia/plan-NNN.json
   ```
   **Enseña la ficha y espera el sí** antes de gastar en generación.
4. **Coste confirmado** (§7): cuántas llamadas, de qué modelo, cuánto. Un plano de prueba primero (el más difícil).
5. **Generar en orden:** biblia → todos los stills → revisión (texto letra a letra, personaje, nada real colado) → vídeos desde los stills → revisión del primer y el último fotograma. Cada archivo que se queda, descargado y **registrado**:
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs registrar proyectos/NNN/ia/plan-NNN.json p01 proyectos/NNN/ia/clips/p01-v1.mp4 --herramienta <tool-del-mcp> --modelo <modelo>
   ```
6. **Puerta final del plan** (clips en disco y en el manifiesto con su sha256, metraje suficiente, texto revisado, licencia, etiqueta IA):
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs revisar proyectos/NNN/ia/plan-NNN.json --final
   ```
7. **Al motor** ([motor.md](motor.md)): `plan-ia.mjs metraje …` escribe `metraje-NNN.ts` y copia los clips a `remotion/public/ia-NNN/`; luego `revisar-metraje.mjs`, `audio-NNN.ts` + `revisar-audio.mjs`, la composición con marca de agua y firma, `npm run lint`.
8. **Fotogramas → prueba 720p → el sí del usuario → final** ([R05](../edicion-video/reglas.md), [R06](../edicion-video/reglas.md), [R22](../edicion-video/reglas.md)), cada corte comprobado contra su golpe ([R33](../edicion-video/reglas.md)).
9. **Publicar** con el pie de la ficha y la **etiqueta de contenido generado con IA** activada. Lo que funcionó, a `proyectos/NNN/aprendizajes.md`.

## 7. El generador (contrato con el MCP)

Detalle en [generacion.md](generacion.md). Lo esencial:
- **Se descubre, no se supone:** lista las herramientas del MCP conectado y apunta en la ficha cuál hace texto→imagen, imagen(+referencias)→imagen, imagen→vídeo, texto→vídeo y lipsync. Sin MCP, el sistema trae `grok.py` ([director-video §3h](../director-video/SKILL.md)).
- **Imagen → vídeo es la vía principal:** el still fija el encuadre, el personaje y el texto; el vídeo solo añade una acción y un movimiento de cámara.
- **Cada llamada fija** aspecto (el de la comp), duración (plano + 1 s), la máxima resolución, semilla si existe, y las referencias de la biblia.
- **Lo que cuesta dinero se confirma** ([AGENTS.md §5](../../AGENTS.md)); **se descarga en el momento** (las URLs caducan; nunca una URL en el plan); **se registra todo lo que se usa** (`plan-ia.mjs registrar` → `proyectos/NNN/ia/manifiesto.json` con prompt, modelo, parámetros, semilla, coste y sha256); **una versión nueva es un archivo nuevo** (`p03-v2.mp4`).
- **Excepción declarada a [director-video §3h](../director-video/SKILL.md) punto 4** («el texto va en Remotion, nunca en el prompt»): en este formato el texto **diegético** (pancartas, carteles, etiquetas de la escena) se genera en el still, porque es parte de la ficción, y se revisa letra a letra (`"textoRevisado": true`). Los rótulos y subtítulos siguen yendo en el motor.

## 8. Al motor (resumen)

Detalle en [motor.md](motor.md). El plan genera `metraje-NNN.ts` (`Corte[]` + `FPS_NNN`, `FIRMA_NNN`, `DURACION_NNN`); la composición monta `<PistaMetraje look={…}>` con un look neutro y algo de grano, la marca de agua, la firma (anticipada 0,7 s sobre el último plano) y `<PistaAudio>` en la raíz. Las puertas, en orden: `plan-ia.mjs revisar --final` → `revisar-metraje.mjs` → `revisar-audio.mjs` (y `revisar-subtitulos.mjs` si hay voz) → `npm run lint` → fotogramas → prueba.

## 9. Cautelas (no se negocian)

Las piezas que dieron origen a este formato hacían sátira política con **caras realistas de personas reales** y música comercial sin licencia. La forma se copia; eso no.

1. **Personas reales: no.** Ningún personaje es una persona real identificable ni se le parece a propósito (ni por la cara, ni por nombre, ni por un «parecido a» en el prompt, ni usando su foto como referencia). La sátira se hace con **arquetipos** (el político-cerdo sin partido ni nombre, el agente-tiburón), caretas grotescas sin parecido o personajes con nombre inventado y marca de ficción («el Alcalde Hipotético»). La puerta exige `ficticio: true` en cada personaje y `cautelas.personasReales: false`, y avisa de las pistas de parecido en los prompts. Un plano que sale con una cara reconocible por azar se regenera.
2. **Hechos: la ficción tiene que verse ficción.** Ningún plano se presenta como registro de algo real que no pasó: un lugar real + un suceso inventado + estética de documento (cámara de seguridad, telediario, «vídeo filtrado») = prueba fabricada ([director-video §3h](../director-video/SKILL.md)). Lo absurdo tiene que estar a la vista desde el primer plano (la cabeza de animal, el dinosaurio, la cabra en el ascensor) y, si el formato juega a «filtrado», lo imposible de la imagen lo desmiente en el primer segundo.
3. **Música con licencia**, o generada con derechos comerciales, o la de la biblioteca de la plataforma ([audio.md §6](audio.md)). `revisar --final` exige `audio.licencia` y `cautelas.musicaConLicencia: true`.
4. **Etiqueta de IA siempre** (`pie.etiquetaIA: true`, la etiqueta de la plataforma activada). En periodo electoral, varios países exigen además que la propaganda con IA lo declare: si la pieza toca elecciones, se comprueba la norma del país antes de publicar.
5. **Marcas y obra ajena.** Ni logos ni nombres de marcas reales (la puerta avisa; si la parodia lo exige, se declaran en `cautelas.marcasReales` con su porqué). Ni camisetas de selecciones, escudos o trofeos reconocibles: equipos y trofeos inventados. Obra de otro creador, solo con permiso y crédito (`cautelas.obraAjena`, obligatorio en la plantilla I).
6. **Lo que no se satiriza:** menores, víctimas reales, tragedias recientes, enfermedades de personas concretas, y grupos por lo que son (origen, religión, género, orientación). El body horror de la plantilla C va sobre un exceso, no sobre una condición.

Si el encargo pide cruzar una de estas líneas, se dice en una frase y se propone la versión que no la cruza; no se genera.

## 10. Checklist antes de exportar

1. ¿El primer plano se entiende **mudo en 1 s** y la música suena desde el fotograma 0?
2. ¿Cada plano tiene **una** micro-acción y su `reason`? ¿El remate cae en el último tercio?
3. ¿`plan-ia.mjs revisar --final` sale **limpio** (clips registrados, texto revisado, licencia, cautelas)?
4. ¿Cada corte cae en su golpe (rejilla en la puerta y comprobado **sobre el render**)?
5. ¿El texto de cada cartel está **bien escrito letra a letra** en el clip, no solo en el still?
6. ¿El personaje fijo es el mismo en todos sus planos (D, F)? ¿Ninguna cara ni marca real se ha colado?
7. ¿`revisar-metraje.mjs`, `revisar-audio.mjs` y `npm run lint` en verde?
8. ¿La final mide entre −14 y −12 LUFS?
9. ¿La firma y la marca de agua están en su sitio y no tapan el texto de la escena?
10. ¿El pie lleva la **etiqueta de IA** y, si toca elecciones, cumple la norma del país?

## 11. Qué NO hace este formato

- **No** pone a personas reales, ni «parecidos», ni sus voces clonadas (§9.1).
- **No** presenta como real un hecho inventado sobre un lugar o un suceso reales (§9.2).
- **No** genera rótulos ni subtítulos en el prompt: solo el texto que forma parte de la escena (§7).
- **No** guarda URLs del generador ni usa clips sin registrar en el manifiesto.
- **No** cambia el fps de la comp para encajar un clip, ni sube un clip pequeño a 1080 esperando que no se note ([motor.md §2](motor.md)).
- **No** llena cada corte de whooshes: la música ya marca el corte.
- **No** genera la tanda entera sin un plano de prueba y sin el sí al coste.

## 12. Formato de respuesta a «haz un vídeo con IA de…» (obligatorio)

1. **Cabecera:** `plantilla · formato · fps · duración · nº de planos · quién manda el corte (BPM o voz)`.
2. **La idea en una frase** y **el gancho** (qué se ve y se oye en 0-3 s).
3. **Tabla de planos** (una fila por plano):

| frames | plano | micro-acción | texto en la imagen | personajes | prompt (resumen) |
|---|---|---|---|---|---|
| 0-90 | p01 | abre los brazos bajo la pancarta | «OPORTUNIDAD ÚNICA» | tiburon | feria, contrapicado desde el público |

4. **Biblia** (una línea por personaje) y **cautelas** marcadas (§9).
5. **Generación:** herramienta del MCP para cada capacidad, número de llamadas y **coste estimado** → espera el sí.
6. **Puertas:** `revisar` → generación → `revisar --final` → `metraje` → `revisar-metraje` → fotogramas → prueba 720p → **espera OK** → final.
7. **Pie** propuesto con su CTA y la etiqueta de IA.

> **En una frase:** este formato convierte *«haz un vídeo con IA de…»* en una ficha de 9 apartados, un plan de planos atados al tempo, una tanda de generaciones registradas y un montaje que el motor revisa antes de renderizar, con personajes inventados y la ficción a la vista.
