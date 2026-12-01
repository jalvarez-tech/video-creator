# Ficha de pieza — vídeo IA viral

> Se rellena **antes de generar nada**: cada clip cuesta dinero y tiempo, y lo que no se decide aquí se decide mal a mitad de la generación. Son los mismos 9 apartados con los que se analiza una referencia ([SKILL.md §2](../SKILL.md)): si partes de una, pega aquí su análisis y escribe al lado qué cambias.
>
> El plan como datos (`proyectos/NNN/ia/plan-NNN.json`) sale de esta ficha, no al revés: el apartado 2 es su lista de `planos`, el 3 sus `personajes`, el 6 su `audio` y su `tempo`, el 8 su `pie` y el 9 la parte de generación de cada plano.

**Proyecto:** NNN · **Plantilla:** A-I ([plantillas.md](../plantillas.md)) · **Formato:** 1:1 · 9:16 · 4:5 · **fps:** 30 · **Duración objetivo:** __ s · **Referencia (si hay):** link + qué se toma y qué se cambia

---

## 1. Concepto y gancho
- **Idea en una frase** (de qué se burla o qué emoción busca):
- **El contexto reconocible** (el mundo que el público tiene visto de memoria):
- **Lo absurdo** (qué rompe ese mundo: cabeza de animal, objeto literalizado, cuerpo imposible…):
- **Primeros 3 s:** qué se ve, qué se oye y por qué se queda el espectador. Sin pregunta, sin presentación, música a pleno desde el fotograma 0.
- **Remate / payoff** (y en qué tercio cae):
- **¿Hace loop?** (cómo empalma el último plano con el primero, o por qué no):

## 2. Guion plano a plano
| # | Tiempo (frames) | Encuadre y cámara | Micro-acción (lo que pasa en el plano) | Personajes | Texto dentro de la imagen | Audio (letra / voz / golpe) |
|---|---|---|---|---|---|---|
| p01 | 0-90 | | | | | |

Reglas: una idea por plano; una micro-acción visible en su duración; el plano más chocante primero aunque sea del medio de la historia; el remate en el último tercio.

## 3. Personajes (la biblia)
Por personaje: `id` · aspecto fijo en inglés (cabeza, piel, cuerpo, vestuario, colores, accesorios), que se pega **igual** en cada prompt · imagen de referencia (`proyectos/NNN/ia/biblia/<id>.png`) · papel en la historia · **ficticio: sí** (obligatorio, [SKILL.md §9](../SKILL.md)).

## 4. Texto en pantalla
- **Dentro de la imagen** (pancartas, carteles, etiquetas, pantallas, camisetas): literal, con su traducción si hace falta, en qué plano, ≤ 4 palabras cada uno. Se genera en la imagen fija y se revisa letra a letra.
- **Encima** (rótulos, subtítulos, título fijo): solo si hay voz o diálogo; estilo y posición ([motor.md §3](../motor.md)).
- **Firma de cierre** y marca de agua (texto, posición, opacidad).

## 5. Montaje y transiciones
- Quién marca el corte: **el tempo** (BPM, tiempos por plano), **la voz** (un plano por frase) o **el texto**.
- Tipo de corte (seco por defecto), ráfagas o destellos y dónde, si hay aceleración en el puente o el drop.
- Estructura en actos (con frames).

## 6. Narración y audio
- **Tipo:** música · música + diálogo · voz en off · a cámara.
- **Pista:** archivo, título, **licencia** (obligatoria), BPM medido, dónde caen el puente y el drop.
- **Voz:** quién habla, idioma, tono; texto completo de la locución o de cada línea de diálogo.
- **SFX** (si alguno) y sonoridad final.

## 7. Look y producción
- **Estética** («dispositivo» de cada plano: fotoperiodismo, telediario de los 2000, archivo de TV de los 80, cámara de seguridad, tráiler, vídeo casero, lookbook):
- **Paleta y luz**, grano, relación de aspecto:
- **Herramienta y modelo** previstos (el MCP conectado; [generacion.md §3](../generacion.md)) y **coste estimado** de la tanda (se confirma con el usuario antes de generar):

## 8. Por qué va a funcionar
- La palanca principal (reconocimiento, polémica sin bando, lista abierta, body horror, suspense, saga, ternura…).
- Qué métrica se espera mover: me gusta y compartidos (humor sin bandos) o comentarios (lista abierta, pregunta, palabra clave).
- **Pie:** 2-4 palabras + emoji, o párrafo editorial; CTA; **etiqueta de IA activada**.

## 9. Plan de generación
Por plano: prompt de imagen (con el texto entre comillas) → prompt de vídeo (una acción, una cámara, «minimal motion» si hay texto) → duración pedida (≥ la del plano + 1 s de margen) → aspecto → referencias. Y la tanda: orden de generación (biblia → stills → revisión de texto → vídeos), coste total, qué se regenera si falla.

---

## Cautelas (marca cada una antes de generar)
- [ ] Ningún personaje es una persona real identificable, ni se le parece a propósito.
- [ ] Ninguna marca real reconocible (o está declarada como parodia, con su porqué).
- [ ] La música tiene licencia (o es de la biblioteca de la plataforma).
- [ ] Ningún plano se lee como registro de un hecho real que no pasó (lugar real + suceso inventado presentado como verdadero).
- [ ] El pie lleva la etiqueta de contenido generado con IA.
- [ ] Si incrusta obra ajena: permiso y crédito.
