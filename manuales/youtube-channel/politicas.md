# Políticas — la puerta antes de producir y antes de publicar

> **Un canal no se desmonetiza por un vídeo: se desmonetiza por lo que parece desde fuera.** El revisor de YouTube mira el tema principal, los vídeos más vistos y los más recientes, los títulos, las miniaturas y la descripción del canal, y decide sobre el **canal entero**. Por eso esta puerta se pasa dos veces: al **elegir el nicho y el formato** (que el canal no nazca condenado) y **antes de subir cada pieza** (que ninguna lo condene).

Fuentes: políticas de monetización de canales de YouTube (support.google.com/youtube/answer/1311392), la aclaración de julio de 2026 sobre contenido inauténtico (explicada por el equipo de confianza y seguridad de YouTube y recogida por la prensa del sector) y las páginas de ayuda de cada tema. Revisadas en **diciembre de 2026**: si dudas de una regla, abre la página oficial antes de decidir.

---

## 1. Contenido inauténtico (la que más canales de IA tumba)

Desde julio de 2025 se llama *contenido inauténtico* (antes «repetitivo»). En **julio de 2026** YouTube la detalló en tres familias. Un canal con **demasiado** de cualquiera de ellas sale del YPP, **lo haga con IA o sin ella**:

| Familia | Qué NO monetiza | Qué SÍ (según los ejemplos oficiales) |
|---|---|---|
| **Genérico, repetitivo o de plantilla** | vídeos hechos con IA, CGI o plantillas con poca variación entre sí; presentaciones de imágenes; plantillas narrativas; texto que se desplaza con poca narración; las mismas situaciones con el mismo desenlace; tutoriales que repiten lo que ya abunda | la misma intro y el mismo cierre si el contenido central cambia; series con personajes y tramas distintas; cada vídeo con su enfoque propio |
| **Perturbador o desagradable** | temas perturbadores repetidos sin narrativa; **series de animales en apuros o peligro exagerado** (aunque luego los rescaten); clips de IA sin relación entre sí; imágenes engañosas (la muerte falsa de un famoso, un desastre inventado) | una historia coherente que no dependa del impacto; la IA para dar forma a un personaje y una historia **inventados por ti** |
| **Personas de IA en temas sensibles** | un personaje de IA que se presenta como experto en **salud, medicina, derecho, finanzas o política** (el «doctor IA» que diagnostica, el presentador IA que recomienda inversiones) | un narrador que explica sin hacerse pasar por experto, con fuentes y aviso de que no es asesoría |

**Lo que la política dice de la IA:** que se pueda usar (guion, fondos, personajes, voz), siempre que el producto final muestre **tu visión creativa**. El problema no es la herramienta: es la **granja de contenido**.

**Cómo lo defendemos en el sistema** (es lo que `canal.mjs revisar` vigila):
1. **Un mundo, un ángulo o una historia propios por pieza.** La plantilla es la gramática (ritmo, estructura, look), nunca el contenido. Dos piezas seguidas no repiten **objeto** ni **categoría** (anti-repetición sobre las últimas 5).
2. **Valor añadido visible**: datos visualizados (motion graphics), escenas 3D, investigación con fuentes, un narrador o personaje recurrente con voz propia, humor escrito. Una voz IA sobre fotos de archivo, sin más, es el caso de manual.
3. **Cadencia sostenible**, no máxima: el sistema avisa si el canal publica más de lo que puede variar.
4. **Series con arco**, no la misma escena cambiando el decorado.
5. **El nicho se descarta** si su gracia es el impacto repetido (animales en apuros, accidentes, «gore»), aunque sea generado.

## 2. Contenido reutilizado

No monetiza: clips de otros (series, deportes, películas, otros creadores, TikTok, Instagram) con poca narración, compilaciones, reacciones mudas, leer en voz alta textos ajenos (noticias, webs), canciones con el tono o la velocidad cambiados. **Aunque tengas permiso del titular.** Si no puedes demostrar que el contenido es tuyo, la monetización puede retirarse del canal entero.

En el sistema: todo el material es **propio**, **generado por nosotros** (con su manifiesto) o **de un banco con licencia** (Pexels, con crédito en el manifiesto de `bancos.py`). Una referencia viral se **mide** para aprender su gramática ([investigacion.md §4](investigacion.md)); nunca se usa su metraje, su guion parafraseado ni su miniatura.

## 3. Etiqueta de contenido alterado o sintético

En YouTube Studio, al subir, hay que marcar **«contenido alterado o sintético»** cuando una pieza muestra algo **realista** que podría confundirse con real:
- una persona real diciendo o haciendo algo que no dijo ni hizo;
- un lugar o un suceso reales alterados (un incendio en un edificio real, una inundación inventada);
- una escena realista que no ocurrió y que el público podría creer.

**No** hace falta para: animación o ilustración evidente, fantasía obvia (dinosaurios en un ascensor, un animal hablando), retoques de color, subtítulos, voz sintética que no imita a nadie, o IA usada para el guion. TikTok y Meta tienen su propia etiqueta de IA para lo realista: se activa igual.

En el sistema: el paquete de publicación lleva `etiquetaIA` (`no-aplica` · `marcar`), y `canal.mjs paquete` falla si la pieza tiene planos generados **realistas** y la etiqueta no está en `marcar`.

## 4. Personas reales, voces y marcas

- **Nunca** la cara ni la voz de una persona real sin su consentimiento escrito: ni famosos (un futbolista «dando consejos»), ni conferenciantes, ni políticos. Ni un «parecido a» en el prompt.
- **Nada de propiedad intelectual ajena**: franquicias (dibujos animados, sagas de cine, anime con personajes reconocibles), escudos y camisetas de clubes, metraje de partidos, logos. Los personajes, equipos y trofeos se **inventan**.
- **Marcas reales** solo cuando el vídeo trata de ellas con información verificable; nunca con afirmaciones de salud o de daño sin fuente («3 bebidas que te están matando» con logos).

## 5. «Hecho para niños» (COPPA)

Se declara **con honestidad** en cada vídeo y en el canal. Es para niños si el público principal son niños o si el contenido está pensado para ellos (personajes y colores infantiles, juguetes, canciones infantiles, gags de dibujos para niños). Un vídeo «para niños» pierde los anuncios personalizados, los comentarios, la miniventana y las notificaciones: su RPM se hunde. Mentir en la casilla es una infracción con multas reales (FTC).

Un canal de **animación con mascota** está en la frontera: si el humor y el tema son para adultos o para todos los públicos (ciencia, historia, «¿qué pasaría si…?»), se declara «no es para niños» y se cuida que la miniatura y el título no apunten a niños.

## 6. Temas sensibles y anuncios

Las directrices para anunciantes limitan (icono amarillo: «anuncios limitados») la violencia, las tragedias, el contenido sexual, las drogas, los temas polémicos, el lenguaje fuerte en los primeros segundos y en el título y la miniatura, la salud mental tratada con morbo. No es una prohibición, pero baja el RPM a casi cero. Reglas prácticas:
- Ni sangre ni insultos en la **miniatura**, el **título** ni los **primeros 7 segundos**.
- **Salud y finanzas**: datos con fuente, aviso de que no es consejo médico ni financiero, nada de personaje IA experto (§1), cifras ilustrativas rotuladas como tales.
- **Misterio, terror y conspiraciones**: la ficción se cuenta como ficción y la especulación como especulación. «Datos» inventados = desinformación.
- **Religión**: curiosidad y respeto; ni burla ni afirmaciones falsas presentadas como históricas.

## 7. Metadatos engañosos

Título, miniatura y descripción **cumplen lo que prometen** dentro del vídeo. Flechas a nada, catástrofes que no salen, «te lo dejo en la descripción» y no está, palabras clave repetidas para posicionar (*keyword stuffing*), etiquetas de temas que el vídeo no toca: todo eso es spam y prácticas engañosas, y cuenta en la revisión del canal.

## 8. Licencias del material y condiciones de los proveedores

| Material | Válido si… | No |
|---|---|---|
| Música | generada con derechos comerciales (skill `music`), de la Biblioteca de audio de YouTube (con su atribución si la pide; solo vale para YouTube) o con licencia comprada | música comercial «porque es corta»; un Short de más de 1 min con una reclamación de Content ID se **bloquea** |
| B-roll | Pexels (con crédito en el manifiesto), Pixabay, Storyblocks **con suscripción** | descargas de Instagram/TikTok, bancos de pago bajados sin pagar, galerías de otros usuarios de un generador |
| Voz | plan de pago con licencia comercial (ElevenLabs de pago), tu voz, una voz clonada **tuya** | plan gratis (exige atribución y no es comercial); la voz de otra persona |
| Imagen/vídeo generado | tu plan con uso comercial, registrado en el manifiesto | recortar marcas de agua; usar la generación de otro usuario |
| Fuentes tipográficas | OFL o con licencia | fuentes del sistema que no se pueden distribuir |

Y con los proveedores: nada de varias cuentas para renovar créditos gratis, nada de grabar la pantalla para esquivar un pago, nada de automatizar mensajes o subidas masivas que sus términos prohíben. **Publicar es una acción del usuario**: el sistema prepara el paquete; el usuario (o el sistema, con su sí pieza a pieza) sube.

## 9. La puerta, como checklist

**Al elegir nicho y formato** (ficha del canal):
- [ ] ¿El nicho funciona sin depender del impacto repetido (§1, familia 2)?
- [ ] ¿Cada pieza puede tener un mundo, un ángulo o una historia propios (§1, familia 1)?
- [ ] ¿Hay un personaje IA haciendo de experto en salud, derecho, finanzas o política (§1, familia 3)? → no.
- [ ] ¿Depende de propiedad intelectual ajena o de personas reales (§4)? → no.
- [ ] ¿«Hecho para niños» está decidido y es honesto (§5)?

**Antes de subir cada pieza** (`canal.mjs paquete` + `canal.mjs revisar`):
- [ ] Material propio, generado con manifiesto o con licencia; créditos en la descripción.
- [ ] Etiqueta de contenido sintético decidida (§3).
- [ ] Datos con fuente; avisos de «no es asesoría» y «cifras ilustrativas» donde toque.
- [ ] Título, miniatura y primeros 7 s sin lenguaje, sangre ni promesas que no se cumplen.
- [ ] No repite objeto ni categoría de las 5 últimas.

Si una pieza o un nicho cruza una línea, **se dice en una frase y se propone la versión que no la cruza**. No se produce.
