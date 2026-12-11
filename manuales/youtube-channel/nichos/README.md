# Nichos — qué habilidad produce cada uno

> **Un nicho es un parámetro, como una marca.** Cada archivo de esta carpeta describe un nicho: sus formatos, la **habilidad** (la skill de formato) que lo produce, cómo engancha, cómo monetiza y qué riesgos de política tiene. Añadir un nicho es añadir un archivo copiado de [_plantilla.md](_plantilla.md); el motor no cambia.

`canal.mjs` lee el encabezado de cada archivo: `canal.mjs nuevo --nicho <id>` solo acepta ids que existan aquí, y `canal.mjs revisar` se para si el canal apunta a un nicho con `ypp: no`.

## El enrutador

| Nicho | Formatos | Habilidad | YPP | Riesgo principal |
|---|---|---|---|---|
| [que-pasaria-si](que-pasaria-si.md) | Short 60-65 s · largo recopilatorio | [video-narrado](../../video-narrado/SKILL.md) + 3D / gráficos | apto | plantilla repetida; datos inventados |
| [curiosidades](curiosidades.md) | Short 20-40 s · largo 8-12 min | video-narrado | apto | plantilla; datos sin fuente |
| [misterio](misterio.md) | largo 10-15 min · Shorts de avance | video-narrado | apto | presentar especulación como hecho; b-roll engañoso |
| [historia-mitologia](historia-mitologia.md) | largo 8-15 min · Shorts | video-narrado + imágenes generadas como ilustración | apto | ilustración realista tomada por documento |
| [top-listas](top-listas.md) | largo 8-12 min · Top N corto | video-narrado + b-roll de archivo | apto | recopilatorio de clips ajenos |
| [noticias-explicadas](noticias-explicadas.md) | Short 9:16 de 7 beats | [video-noticias](../../video-noticias/SKILL.md) | apto | actualidad sin verificar; temas no aptos para anuncios |
| [finanzas-explicadas](finanzas-explicadas.md) | largo 8-12 min · Shorts | video-narrado / video-noticias | riesgo | consejo personalizado; «experto» IA |
| [proceso-satisfactorio](proceso-satisfactorio.md) | Short 15-60 s · versión > 60 s | [video-ia-viral](../../video-ia-viral/SKILL.md) (familia proceso) | riesgo | plantilla en masa; IA realista sin etiqueta |
| [dibujo-que-cuenta](dibujo-que-cuenta.md) | Short 30-60 s · largo | [motion-graphics](../../motion-graphics/SKILL.md) + voz | apto | bajo |
| [animacion-personajes](animacion-personajes.md) | Short 20-65 s | motion-graphics (2D y 3D) + video-narrado | riesgo | «hecho para niños»; estilo de un canal ajeno |
| [satira-ia](satira-ia.md) | reel 1:1 / 9:16 con canción | video-ia-viral (plantillas A-I) | riesgo | plantilla; personas reales |
| [servicios-locales](servicios-locales.md) | piezas para negocios de terceros | [agencia-video](../../agencia-video/SKILL.md) | apto (en tu canal, de demostración) | derechos del cliente; promesas de resultados |

**YPP**: `apto` = monetizable si se cumplen las defensas de [politicas.md](../politicas.md); `riesgo` = monetizable solo con condiciones que la ficha detalla, y se avisa al usuario antes de empezar; `no` = no se produce para monetizar.

## Nichos vetados (no tienen ficha y no se producen)

| Nicho | Por qué |
|---|---|
| Animales en apuros, rescates escenificados, «muertes falsas» de animales | maltrato aunque sea fingido; fuera del YPP y contra las normas de todas las plataformas |
| «WTF» presentado como real, gore, *shock* | engaño dañino o contenido perturbador; desmonetiza el canal entero |
| Personas reales en hechos inventados (*deepfakes*), voces clonadas sin permiso | prohibido ([video-ia-viral §9](../../video-ia-viral/SKILL.md)); difamación |
| Recopilatorios de clips, películas, series, anime o partidos ajenos | contenido reutilizado; Content ID |
| Personajes y marcas con derechos (superhéroes, dibujos animados, coches de marca como protagonista) | propiedad intelectual ajena |
| Producción en masa de la misma plantilla con variables | contenido inauténtico; es la primera causa de canales de IA desmonetizados |
| Contenido infantil hecho en serie («hecho para niños» masivo) | sin anuncios personalizados y bajo vigilancia especial |

## Cómo se añade un nicho

1. Copia [_plantilla.md](_plantilla.md) a `nichos/<id>.md` (el `id` en minúsculas y con guiones).
2. Rellena el encabezado: `habilidad` tiene que ser una skill que exista en `manuales/`.
3. Puntúa el nicho con la rúbrica de [investigacion.md §1](../investigacion.md) y pon la nota en `nota`.
4. Añade su fila a la tabla de arriba.
5. Si el formato necesita algo que el motor no tiene, escríbelo en «Lo que falta en el motor»: no se inventa en la pieza.
