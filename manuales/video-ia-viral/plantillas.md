# Las nueve plantillas del vídeo IA viral

> Salen de medir plano a plano 19 reels virales de 2026 hechos enteramente con IA (entre 183 mil y 31,5 millones de reproducciones). Cada plantilla es una **estructura repetible**: lo que cambia de una pieza a otra es el mundo, el personaje y el chiste, no la forma. Los rangos de planos y segundos son los que usa `plan-ia.mjs` para los avisos de `revisar` y los valores de partida de `nuevo`.
>
> Todos los ejemplos son **ficticios** a propósito. Las piezas medidas hacían sátira política con caras realistas de personas reales; aquí no se hace eso ([SKILL.md §9](SKILL.md)). La forma funciona igual con arquetipos inventados.

| Id | Plantilla | Planos | Segundos | Formato | Manda el corte | Mueve sobre todo |
|---|---|---|---|---|---|---|
| A | Catálogo de clichés con un arquetipo | 10-15 | 25-45 | 1:1 | el tempo (8 tiempos) | me gusta y compartidos |
| B | Promesa literalizada con un objeto | 8-13 | 20-35 | 1:1 | el tempo (1 compás) | comentarios («falta X») |
| C | Auge y caída | 10-15 | 25-45 | 1:1 | el tempo | me gusta y compartidos |
| D | Saga con personaje fijo | 18-40 | 55-130 | 1:1 | el tempo + diálogo | comentarios y fidelidad |
| E | Metáfora literal con voz en off | 15-32 | 50-105 | 9:16 | la voz (un plano por frase) | compartidos |
| F | Un personaje, N situaciones | 10-13 | 35-50 | 1:1 | el tempo (8 tiempos) | me gusta, viaja fuera de tu idioma |
| G | A cámara con insertos | 10-20 insertos | 60-200 | 9:16 | la voz | comentarios |
| H | Suspense de cámara de seguridad + confesión | 12-30 | 40-60 | 9:16 | la voz | comentarios (palabra clave) |
| I | Curaduría de obra ajena + oferta | 1 tarjeta | 15-60 | 4:5 | el texto | clics a la oferta |

---

## A · Catálogo de clichés con un arquetipo

**Qué es.** Un personaje con cabeza de animal (o un rasgo grotesco) y cuerpo humano realista, vestido de su papel, recorre las 10-14 escenas que el público conoce de memoria de un mundo: la campaña, la oficina, la boda, la inmobiliaria, el gimnasio. Es humor de «es verdad», no un chiste construido.

**Estructura** (con 160 BPM y 8 tiempos por plano = 3,0 s):
| Bloque | Planos | Qué pasa |
|---|---|---|
| Gancho | 1 | El arquetipo en su escena más reconocible, con el lema dentro de la imagen |
| Catálogo I | 4-6 | Un cliché por plano, cada uno con una micro-acción |
| Puente | 2 de 4 tiempos | Planos cortos donde la música baja (filtro, hueco) |
| Drop | 1 | La escena más fuerte justo en el corte del drop |
| Catálogo II + remate | 3-4 | El remate en el último tercio (el cliché se vuelve literal) y la «victoria» del arquetipo |

- **Lema repetido dentro de la imagen** 3-4 veces con diseños distintos (pancarta, folleto, cartel de pared, pantalla): unifica sin rótulos.
- **Sin nombre, partido, marca ni número.** El arquetipo es un tipo, no una persona: cada espectador le pone la cara que quiere en los comentarios.
- **Continuidad por vestuario, no por cara:** el modelo no repite la cabeza exacta entre planos y no hace falta; el traje, el color de la corbata y el logo con su cara en los objetos sostienen al personaje.
- Variante **gags en escalada** (sin texto ni voz, viaja a cualquier idioma): cada plano sube un grado de descaro sobre el anterior.

Prompt tipo: *"Handheld low-angle photo from inside a crowd at [event], daytime. On a small stage under a banner reading \"[LEMA]\", a man with a realistic [animal] head, [wardrobe], spreads his arms. [Props with his face as a logo], raised smartphones in the foreground. Documentary photo, natural light, light grain, square 1:1."*

## B · Promesa literalizada con un objeto

**Qué es.** Se toma un lema o una promesa («se acabó el problema X», «trabajaremos por ti») y se hace **literal** con un objeto o una situación absurda que aparece en todos los planos y lleva el texto: el remedio equivocado repartido por toda la ciudad, o los que lo prometieron haciendo de verdad el trabajo prometido.

**Estructura.** 8-13 planos de 1 compás (≈ 2,5 s a 96 BPM): **un escenario distinto por plano** con el mismo objeto (comedor, mercado, consulta, hospital, mitin, cola), y un cierre con el objeto en primerísimo plano (un detalle escondido que premia volver a verlo: una fecha de caducidad, una mosca) y la huida del personaje.

- El objeto lleva el texto (etiqueta, caja, cartel de cartón «GRATIS», folio «PLAZAS: 250»).
- Es una **lista abierta**: el público comenta «falta X». Es la que más comentarios saca por reproducción.
- La música con letra irónica sobre la imagen funciona (una canción que habla de dinero sobre gente sin dinero).

Prompt tipo: *"Extreme close-up of a [object] labelled \"[TEXTO]\", a fly lands on it, the caricature character sweating behind it, shallow depth of field, square 1:1."*

## C · Auge y caída («la vida de X en N planos»)

**Qué es.** Causa → escalada → exhibición → ridículo → caída → funeral o consecuencia, en 10-15 planos de 2-4 s, **sin texto**. Sirve para cualquier exceso reconocible (el móvil, las apuestas, la cirugía, el gimnasio, las criptomonedas).

- **Abre con el plano más chocante**, aunque cronológicamente sea del medio: gancho primero, historia después.
- Extras con móvil en casi todos los planos (grabando, transmitiendo, selfie): el fondo es la cultura de exhibirse.
- Final con un giro mudo (una vela ante la tele, un entierro visto desde la ventanilla) y la firma.
- Nadie defiende al personaje: muchos me gusta y compartidos, pocos comentarios.

Prompt tipo: *"2000s amateur flash photo, [character] [doing the excess] in a cluttered [place], [witnesses] filming with phones, grainy, slight handheld movement, square 1:1."*

## D · Saga con personaje fijo

**Qué es.** Un personaje recurrente con nombre inventado y marca de ficción («el Alcalde Hipotético», «el Capitán Promesa»), con **3-4 objetos icónicos que no cambian** (una banda, un arma absurda, una montura imposible) y **dos bandos de color**. Cada pieza es un capítulo. Tres formatos:

| Formato | Estructura | Ejemplo de cierre |
|---|---|---|
| **Lista de miedos** | gancho de suspense (una escena normal se interrumpe: una sombra, un ruido) + alguien nombra al personaje + 15-20 viñetas de 3 s (lugar icónico + acción + cartel que cuenta el chiste) | despertar de la pesadilla con el personaje en la ventana (casi loop) |
| **Tráiler** | presentación del villano, épica, viñetas de quién paga, el héroe llega | cartel «LA BATALLA FINAL / SE ACERCA», sin resolver |
| **Capítulo + anuncio** | la historia (dos ejércitos, duelo, arenga con 4-5 frases de diálogo con lipsync y subtítulos) | corte a un anuncio del producto que ya salía DENTRO de la historia, la URL como barra de navegador y la firma |

- Destellos de color a pantalla completa (blanco, rosa, verde) como «disparos» que separan bloques.
- El color dice el bando: luz dorada para el héroe, plana para el villano.
- Los diálogos, cortos (3-5 palabras por subtítulo) y solo con lipsync.

## E · Metáfora literal con voz en off

**Qué es.** Una voz en off en primera persona (alguien que pide algo a un sistema sin cara) y, por cada frase, una imagen que la convierte en metáfora literal: el saco de «IMPUESTOS» entra por la alfombra roja y la petición se queda fuera; la comida encoge a cada promesa.

- **Un plano por frase de la voz** (3-4 s); dos huecos sin voz para los gags que hay que leer.
- 9:16 con la imagen en **3:4 dentro** y algo en primer término (barrotes, marcos): un testigo escondido.
- Dos estilos de texto encima: subtítulo blanco pequeño (~66 % del alto) y **palabras clave en rojo condensado gigante** que se construyen palabra a palabra.
- El sonido **crece** (~7 LU) de la primera mitad a la segunda y acaba en 1 s de silencio.
- No ataca a un bando: lo comparten todos.

## F · Un personaje, N situaciones

**Qué es.** Un personaje muy estable (un ángel de la guarda viejo y agotado, un repartidor con superpoderes inútiles) pasa por 10-12 situaciones ordenadas por **el reloj del día** y por un **desgaste creciente**, con un plano «espejo» a mitad (otros de su especie, limpios y descansados) y un cierre en reposo (dormido, derrotado).

- Cada plano dura **exactamente 8 tiempos** y el corte cae en el primer tiempo del compás.
- Sin texto ni voz: humor universal que viaja fuera de tu idioma.
- Cortinillas **dentro del clip** (un autobús que cruza, una ola que tapa la cámara) en vez de transiciones.
- Biblia del personaje muy detallada: es lo único que tiene que ser idéntico en los 12 planos.

## G · A cámara con insertos

**Qué es.** El creador (grabado, o un avatar: [camara-avatar](../camara-avatar/SKILL.md)) habla a cámara con un **título fijo** arriba. Primero, **pantalla partida 50/50** (sus clips generados arriba, él abajo, subtítulos sobre la línea del medio); después, solo a cámara con **jump cuts que quitan todas las pausas** (~190-200 palabras por minuto), sin música.

- Retórica: nombrar al espectador en la primera frase («hoy quiero hablar contigo, que…»), conceder antes del giro, una tanda de preguntas con estribillo, y «compártelo con ese amigo que…».
- Es la plantilla de **dar la cara** después de una saga: muchos comentarios por reproducción.
- La parte generada son solo los insertos: el plan los lista como planos y la voz manda.

## H · Suspense de cámara de seguridad + confesión

**Qué es.** Una falsa cámara de seguridad («CAM 03» y la hora corriendo), una situación absurda y una pregunta en caja blanca («¿Y si te pasara a ti?»). Luego la misma escena nítida con voz en off, un **falso making-of** («nada de esto es real») y planos de 0,5-1,4 s, uno por cada «no existe» (la mujer no existe, el ascensor no existe…). Termina con la llamada a comentar.

- Subtítulos de 1-3 palabras al ~64 % del alto, blancos y en negrita, con la palabra clave en el color de acento y alguna en serif cursiva grande.
- Cada corte entra con la palabra que nombra lo que se ve.
- **CTA:** una palabra en comentarios que se responde por mensaje privado. Dispara los comentarios (casi tantos como me gusta).
- Cierra con **2-2,5 s de negro en silencio** para que el vídeo vuelva a empezar.

## I · Curaduría de obra ajena + oferta

**Qué es.** Una tarjeta 4:5 negra con titular, una frase de tesis y el vídeo **de otro creador** incrustado (16:9 con esquinas redondeadas), con «1/5» si es carrusel. El pie: frase rompedora («Esto no lo hizo [institución]») → contexto → «menos X / más Y» → **crédito al autor** → oferta con precio, fecha y hora.

- No hay generación: el plan es la tarjeta. La puerta exige `cautelas.obraAjena` (permiso y crédito).
- Si el vídeo incrustado imita a personas o marcas reales, no lo cures: el problema pasa a ser tuyo.

## J · Proceso satisfactorio con reveal

Otra familia: 9:16, sin texto ni voz, con el sonido del propio proceso y un arco de estado inicial → etapas → reveal. Todo en [proceso-con-reveal.md](proceso-con-reveal.md); las reglas comunes de abajo **no** se le aplican (ni texto dentro de la imagen ni muro de sonido).

---

## Lo que comparten las nueve (A-I)

1. **Una idea por pieza, entendida en 1 s:** lo absurdo pegado a un contexto reconocible.
2. **El plano más fuerte primero**, el remate en el último tercio y la firma al final.
3. **Texto dentro de la imagen** antes que rótulos encima ([SKILL.md §4](SKILL.md)).
4. **Cortes secos** en el golpe de la música o al final de la frase de la voz.
5. **Muro de sonido desde el fotograma 0** (salvo el silencio final que provoca el bucle en H).
6. **Personajes y marcas inventados, y la etiqueta de IA en el pie.**
