# Guiones — moldes de Short y de vídeo largo

> **En un canal sin rostro, el guion es el vídeo.** La voz manda sobre el montaje: cada plano se ata a una frase, y la frase se escribe **para ser dicha**, no leída. El molde da la gramática (cuándo engancha, cuándo gira, cómo cierra); el contenido de cada pieza es propio y verificado.

La producción la lleva la skill de formato del nicho (casi siempre [video-narrado](../video-narrado/SKILL.md)). Aquí se decide **qué se dice y en qué orden**. La puerta del texto es:

```bash
node manuales/video-narrado/scripts/revisar-guion.mjs proyectos/NNN/guion-vo.txt --formato short-60
```

---

## 1. Reglas de escritura para voz

| Regla | Por qué |
|---|---|
| **Segunda persona y presente** («Estás en la playa y el mar se retira…») | mete al espectador dentro; funciona con hechos reales, mucho menos con ficción |
| **Directo al primer dato**: nada de «hoy vamos a ver» ni «paso a paso» | cada segundo sin información es un deslizamiento |
| Cadena **«pero… así que…»**: cada frase resuelve algo y abre otra cosa | es lo que sostiene la retención entre datos |
| **Números en letras** («trescientos mil», no «300.000») | la voz sintética lee mal cifras, unidades y siglas |
| Sin **«¿Sabías que…?»**, «increíble», «impactante» ni exclamaciones | hacen sobreactuar a la voz y suenan a plantilla |
| Frases de **8-16 palabras**; una idea por frase | una frase = una toma = un plano |
| Nada inventado ni redondeado de más; lo hipotético se dice como tal («según los modelos de…») | credibilidad y [politicas.md §6](politicas.md) |
| Lo dicho suena **dicho**: verbos y cosas concretas, sin tríadas de publicista | si no lo dirías en voz alta a un amigo, reescríbelo |

**Velocidad.** En español, una voz de narración ronda **140-160 palabras por minuto**. Un Short de 60-65 s son unas **150-160 palabras**; un largo de 10 min, unas **1.500**. Siempre se mide con la voz real: `generar-vo.mjs` devuelve la duración de cada toma.

---

## 2. Moldes de Short (9:16)

**Tres reglas para todos:**
- **El fotograma 0 es la premisa:** sujeto + la cosa + el lugar, visible sin leer. En el feed hace de miniatura.
- **Gancho en pantalla durante los primeros ~2,5 s**, con las mismas palabras que dice la voz (máximo dos líneas).
- **Bucle:** la última imagen (o la última frase) devuelve a la primera, y la repetición cuenta como vista.

| Molde | Duración | Estructura | Para qué nicho |
|---|---|---|---|
| **Micro** | 8-20 s | una imagen-premisa → un dato que la rompe → corte seco | curiosidades, proceso satisfactorio, avance de un largo |
| **Curiosidad** | ~30 s | gancho 0-5 s → 3 datos que escalan → cierre que reencuadra | curiosidades, listas, historia |
| **«¿Qué pasaría si…?»** | 60-65 s | las 5 partes de abajo | ciencia, catástrofes físicas, escala |
| **Personaje** | ~20 s | presenta a un personaje propio por su rasgo → una situación → remate | animación, canales con mascota |
| **Top N corto** | 40-60 s | del n.º N al n.º 1, un dato de escala por ítem, el mejor al final | listas, rankings |

**«¿Qué pasaría si…?» en cinco partes** (unas 155 palabras):
1. **Gancho** (1-2 frases): la situación en segunda persona, concreta y física, con el peligro o la rareza **que se ve en el fotograma 0**.
2. **Primer dato** sin preámbulo.
3. **Cadena** de 3-5 frases «pero… así que…», escalando.
4. **Giro**: un «Y ojo:…» casual o irónico que cambia la lectura (aquí puede cambiar la luz o el lugar).
5. **Cierre**: un número que impacta y una frase que **vuelve al principio** (bucle). Sin pedir *likes*.

**El ritmo de imagen:** un cambio visible cada **1,5-3 s** (corte, movimiento de cámara, gráfico o sticker). Los cortes secos van en los golpes; las disoluciones cortas (~0,35 s), en los cambios de lugar.

**El TikTok que paga** pide piezas de **más de 1 minuto** ([monetizacion.md §1](monetizacion.md)). La duración es un parámetro de plataforma, no una regla del formato: YouTube admite Shorts de hasta 3 min.

---

## 3. Storyboard atado a frases

El guion se escribe ya partido en **tomas** (`proyectos/NNN/guion-vo.txt`, una línea `id|texto` por frase), y cada toma lleva su imagen en una tabla del `03-timeline.md`:

| id | Frase (palabra que dispara el plano) | Qué se ve | Recurso | Sticker o texto |
|---|---|---|---|---|
| 00 | — (fotograma 0) | la premisa | 3D / generación / gráfico | gancho en pantalla |
| 01 | «Estás en la playa y el **mar se retira**» | el agua alejándose | archivo (Pexels) | — |
| … | … | … | … | icono + número |
| NN | la frase del bucle | vuelve la imagen de la toma 00 | — | — |

- **Recurso** = qué capa del motor lo pinta: `motion-graphics` (gráficos, stickers, mapas, escenas 3D), b-roll de archivo, generación ([video-ia-viral](../video-ia-viral/SKILL.md)) o una composición propia.
- **Lo que dice la voz con número se ve en un sticker** (icono + número, con un *pop* atado a la palabra).
- **Nada flota sobre las cabezas** y nada importante cae en la zona de la interfaz de Shorts (el tercio inferior y la franja derecha).
- La voz se genera desde el mismo archivo (`elevenlabs.py guion` → `generar-vo.mjs --motor elevenlabs --partes …`), y los frames de cada toma salen **medidos**. Por eso los planos sobreviven a un cambio de voz o de idioma.

---

## 4. Molde del vídeo largo (16:9)

**Duración:** **8-15 min** en listas, misterio y curiosidades. Desde 8 min se pueden poner anuncios a mitad (*mid-rolls*). Más largo no es mejor si la retención cae.

| Tramo | Tiempo | Qué hace |
|---|---|---|
| **Gancho** | 0:00-0:30 | inmersión en segunda persona («Son las tres de la mañana…»), una verdad incómoda o una pregunta retadora; después, **la promesa** de lo que viene y un **bucle abierto** («el último caso es el que nadie ha podido explicar»). La palabra clave, dicha. |
| **Contexto** | ~1 min | lo mínimo para entender; da credibilidad (fechas, lugares, fuentes) |
| **Cuerpo: 6-9 secciones** | 60-90 s cada una | cada sección tiene **un objetivo** (credibilidad, emoción, intriga, cercanía, escala) y abre con su propio mini-gancho. En listas: dato + comparación de escala por ítem, de menor a mayor |
| **Re-enganche** | cada 60-90 s, y uno fuerte a mitad | una pregunta, un adelanto («y esto explica lo que pasó en…») o un cambio de ritmo |
| **Cierre** | 30-60 s | cliffhanger o reflexión abierta que invite a comentar; **la pregunta para comentarios, dicha** |
| **Pantalla final** | últimos 5-20 s | hueco para el siguiente vídeo de la serie y la suscripción ([empaquetado.md §6](empaquetado.md)) |

**Las secciones son los capítulos.** Cada sección lleva un título corto (2-5 palabras, con palabras que se buscan). Con la voz medida, sus inicios dan las marcas de tiempo, y `canal.mjs paquete` comprueba que cumplan las reglas de YouTube (0:00, ≥ 3, ≥ 10 s). En el `guion-vo.txt`, una sección empieza con un comentario `# capítulo: Título` y sus tomas llevan el prefijo de la sección (`S1-01`, `S1-02`…).

**Plantillas de cuerpo** (adaptar, no calcar):
- **Misterio:** gancho → la historia → lo que dicen los registros oficiales → las teorías → los testimonios → por qué nos atrae → lo que no cuadra → el ángulo local → la hipótesis más inquietante → final abierto.
- **Mitos:** gancho polémico → por qué existen los mitos → mito 1…N (la creencia, lo que se sabe y un resumen de una línea).
- **Top N:** gancho con el n.º 1 insinuado → N…1 con dato y escala → el n.º 1 → la pregunta para comentar.
- **Historia o biografía:** el momento clave primero (*in media res*) → cómo se llegó ahí → el giro → las consecuencias → qué queda hoy.

---

## 5. Verificación de datos

1. **Los 3 números clave** de cada pieza se comprueban en una fuente oficial o de primera mano (agencias, organismos, artículos científicos, hemerotecas), con fecha.
2. Se anotan en la hoja del guion: dato · fuente (enlace) · fecha · qué se redondeó.
3. Lo **hipotético** se dice como hipótesis; lo **disputado**, como disputado. La ficción se presenta como ficción ([politicas.md §6-7](politicas.md)).
4. Temas de salud, dinero o derecho: datos generales con fuente y aviso; nunca consejo personal ni una persona IA que «es experta» ([politicas.md §1](politicas.md), familia 3).

---

## 6. La hoja del guion (una por pieza)

`proyectos/NNN/guion.md` reúne en una hoja lo que en otros sistemas va disperso. Así cada pieza queda atada a una hipótesis que la analítica puede confirmar o tumbar:

| Campo | Contenido |
|---|---|
| Hipótesis | por qué este tema: qué idea de `canal.json` es (id y puntos), qué regla del canal cumple, qué categoría y qué objeto |
| Gancho | la frase en segunda persona y el gancho en pantalla (`L1|L2`) |
| Duración objetivo | por plataforma (Short de YouTube, TikTok > 60 s, largo de 8-15 min) |
| Guion | el texto, que se copia tal cual a `guion-vo.txt` |
| Storyboard | la tabla de §3 |
| Datos y fuentes | la tabla de §5 |
| Empaquetado | 3 títulos, la idea de miniatura, el comentario fijado y el vídeo relacionado (lo termina [empaquetado.md](empaquetado.md)) |

**Puerta humana:** el guion se enseña al usuario y **no se genera voz sin su visto bueno** (la voz de pago cuesta: [AGENTS.md §5.6](../../AGENTS.md)). Con el sí, `canal.mjs pieza <canal> <id> --estado guion`.
