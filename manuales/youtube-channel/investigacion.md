# Investigación — nicho, referencias, ideas y palabras clave

> **Primero el nicho, después la idea, al final el vídeo.** Un buen montaje no salva un nicho que nadie busca, ni una idea que no se entiende en un segundo. Aquí se decide **dónde** competir y **qué** contar, con datos cuando los hay y con una rúbrica cuando no. Las notas que da un modelo (también las tuyas) son una **heurística**, no un dato: sin acceso a búsquedas ni a competidores reales, una «nota de 8/10» es una opinión bien redactada.

---

## 1. Elegir nicho

### 1.1 El filtro de entrada

Antes de puntuar, dos preguntas que descartan la mitad de las ideas:

1. **¿Lo vería alguien cansado al llegar a casa?** La mayoría abre YouTube para distraerse, no para estudiar. Entretenimiento y curiosidad le ganan a la formación pura. Una formación puede funcionar, pero tiene que contarse como historia o como misterio («cómo se arruinó…», «por qué nadie…»).
2. **¿Lo consumirías tú?** El nicho que se sostiene es el que el dueño vería por gusto. Si producirlo se siente como trabajo, la cadencia se cae a las pocas semanas.

### 1.2 La rúbrica (sobre 10)

| Criterio | 0 | 1 | 2 |
|---|---|---|---|
| **Demanda**: búsquedas y vistas de los vídeos del tema | casi nadie lo busca | estable | mucho volumen o tendencia al alza |
| **Competencia**: ¿hay hueco? | dominado por canales grandes con autoridad | competido, con subnichos libres | pocos canales buenos |
| **Valor publicitario**: RPM esperable ([monetizacion.md §4](monetizacion.md)) | público infantil o adolescente, temas no aptos | entretenimiento general | finanzas, tecnología, salud, educación adulta, B2B |
| **Durabilidad**: ¿se ve dentro de un año? | depende de una moda | mixto | perenne (*evergreen*) |
| **Encaje con el motor**: ¿lo producimos bien y sin rostro? | necesita cara, rodaje o material que no tenemos | parcial (con generación cara) | lo cubren voz + gráficos + archivo o 3D |

**Se entra con ≥ 8.** Con 6-7, se baja a un **subnicho** (más estrecho y con público más definido, como «fitness para mayores de 40» en vez de «fitness»). Con < 6, se descarta. Además del total hay un **veto**: si el nicho está en la lista de no monetizables de [politicas.md §1](politicas.md) (animales en apuros, *shock*, personas reales fingidas, plantilla en masa), no entra aunque saque 10.

### 1.3 Dónde se mide (sin inventar)

| Dato | Dónde | Cómo leerlo |
|---|---|---|
| Qué se busca | La barra de YouTube en incógnito (autocompletado), Google Trends (pestaña YouTube), la pestaña **Investigación** de Studio (*Analytics → Investigación*) cuando el canal existe | lo que se autocompleta es lo que se busca; Trends dice si sube o baja |
| Volumen y competencia | Extensiones como vidIQ o Keywords Everywhere **si el usuario las tiene** | la puntuación de palabra clave y la media de vistas de los 20 primeros resultados |
| Qué rinde a otros | Los canales del nicho en Social Blade y sus vídeos ordenados por «Más populares» | **vistas por suscriptor** de un vídeo (si un canal de 10 k hace 500 k, el tema rinde, no el canal) |
| Cuánto paga | El RPM real de un canal propio parecido; si no lo hay, las horquillas de [monetizacion.md §4](monetizacion.md) | nunca prometas un RPM |

Lo que no se pueda medir se marca como **supuesto** en la ficha del canal, para revisarlo con las primeras métricas.

### 1.4 Salida: la ficha del nicho

La respuesta al usuario sigue este orden. Sale de las auditorías que funcionan porque es honesta y accionable:

1. **Diagnóstico seco** en un párrafo: está saturado, hay hueco o hay tendencia.
2. **Nota /10** con la tabla de la rúbrica.
3. **Por qué no es más alta**: 2-4 motivos concretos.
4. **3-5 subnichos** con su formato concreto («→ Shorts de 60 s "¿qué pasaría si…?" con 3D») y su razón.
5. **Recomendación** con la nota del subnicho elegido y la ficha de [nichos/](nichos/README.md) que le corresponde.
6. **Siguiente paso**: `canal.mjs nuevo` y las 3 primeras ideas (§3).

---

## 2. Medir referencias (la gramática, nunca el contenido)

Antes de producir, mira **3-5 vídeos que rinden** en el nicho: varios, para que lo medido sea el patrón y no la manía de un canal.

1. **Verlos** con `/watch` sin Whisper (las transcripciones salen de los subtítulos del propio vídeo o de `transcribir.mjs` en local) y `ffprobe` para la duración, los fps y el formato.
2. **Medir**:
   - cortes por minuto y duración media de plano;
   - qué se ve en el fotograma 0 y qué se dice en los 5 primeros segundos;
   - estructura: secciones, re-enganches, cierre, bucle;
   - texto en pantalla, subtítulos y ritmo;
   - audio: voz, música, ASMR o ambiente;
   - empaquetado: título, miniatura y capítulos.
3. **Escribir la ficha de forma** (como la de 9 apartados de [video-ia-viral §2](../video-ia-viral/SKILL.md)): separar **forma** (ritmo, arco, cámara, gancho) de **contenido** (el tema y los datos).
4. **Producir con la forma, nunca con el contenido**: ni su guion, ni sus imágenes, ni sus personajes, ni su música. Copiar un canal concreto es reutilizar contenido ([politicas.md §2](politicas.md)), y además no construye un activo propio.

---

## 3. Elegir ideas: la rúbrica de 7 criterios

Cada idea se puntúa de **1 a 5** en siete criterios (máximo 35). `canal.mjs idea` la registra y la ordena.

| # | Criterio | Pregunta | 5 = |
|---|---|---|---|
| 1 | **Se entiende en 1 s** | ¿El fotograma 0 o la miniatura cuentan la premisa sin leer? | una sola imagen la explica |
| 2 | **Tensión** | ¿Hay paradoja, peligro, misterio o un número que choca? | «no puede ser» al leer el título |
| 3 | **Se puede mostrar** | ¿El motor lo enseña (gráficos, 3D, archivo, generación) sin trampas? | cada frase tiene su imagen |
| 4 | **Universal** | ¿Funciona en otros idiomas y países? | no depende de un contexto local |
| 5 | **Fuente** | ¿Los datos clave tienen fuente oficial o de primera mano? | 3 números con fuente y fecha |
| 6 | **Cambia de categoría** | ¿Es distinta de la última pieza (cuerpo, espacio, animales, historia, ingeniería…)? | categoría nueva |
| 7 | **Objeto nuevo** | ¿El **objeto** central (el Sol, un tiburón, el Titanic) no sale en las 5 últimas piezas? | **eliminatorio**: si se repite, la idea queda fuera |

**Umbral:** se proponen al usuario las **3 mejores con ≥ 25** y se elige una. Si ninguna llega, se buscan más ideas antes de producir una floja.

**Lo que más rinde** en los formatos de curiosidad y ciencia: **una catástrofe o escala física que cabe en una imagen** («¿qué pasaría si la Luna chocara con la Tierra?»). **Lo que menos**: lo abstracto, que no tiene fotograma 0 («la economía», «una IA que gobierna»).

**Partes 2 y series:** una parte 2 funciona si sale **mientras la 1 sigue subiendo** y con un **objeto nuevo** dentro del mismo tema. Tres piezas seguidas del mismo objeto se hunden: en un canal real, el tercer vídeo sobre el Sol se quedó en unas decenas de vistas mientras otro tema, el mismo día, sacaba cientos en media hora. Las series de ficción por episodios rinden menos que las piezas autónomas.

---

## 4. Palabras clave

1. **Una frase clave por pieza**: lo que la gente escribe, no cómo lo dirías tú. Sale del autocompletado y de la pestaña Investigación (§1.3).
2. Va en el **título** (primeros 60 caracteres), en la **primera línea de la descripción**, en un **capítulo** y **dicha** en los primeros 15 s del vídeo largo ([empaquetado.md §6](empaquetado.md)).
3. **Variantes** (errores frecuentes, sinónimos, inglés si el tema lo pide) a las etiquetas, que pesan poco.
4. Mira los títulos de los 20 primeros resultados: si la frase exacta casi no aparece en ellos, hay hueco.
5. No rellenes: repetir la palabra clave sin sentido es metadato engañoso ([politicas.md §7](politicas.md)).

---

## 5. Calendario

- **Cadencia de partida:** 1 vídeo largo por semana + 2-3 Shorts, o 3-5 Shorts por semana si el canal es solo de Shorts. Es lo que se sostiene con calidad; más volumen con la misma plantilla es justo lo que vigila la política de contenido inauténtico.
- **Shorts como avance del largo:** el mejor momento del largo, autónomo, con el vídeo relacionado enlazado.
- **Por lotes, sí; en masa, no.** Se pueden producir 3-4 piezas en una tanda y programarlas, si **cada una tiene su objeto, su mundo y su guion propios**. `canal.mjs revisar` avisa si la cadencia real se dispara.
- **Hora:** la que dice Studio (*Audiencia → Cuándo están conectados tus espectadores*). Hasta tener datos, la tarde-noche del país principal del público.
