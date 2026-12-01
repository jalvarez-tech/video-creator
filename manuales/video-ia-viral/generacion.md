# Generación — biblia, prompts y el contrato con el generador (MCP)

> Cómo se convierte la ficha en clips: qué se le pide al modelo, en qué orden, con qué herramienta y cómo queda registrado. **Agnóstico de proveedor**: vale para cualquier MCP de generación de imagen y vídeo que esté conectado (un agregador de modelos, la API de un modelo concreto o el `grok.py` del propio sistema).

---

## 1. La biblia de personajes

Un personaje que cambia de cara entre planos rompe la pieza; uno que **no** cambia es lo que la hace parecer dirigida. La biblia es lo que lo sostiene.

1. **Descripción fija en inglés**, una línea, en el campo `descripcion` del personaje en el plan: cabeza o rasgo absurdo, piel, cuerpo, vestuario con colores exactos, accesorios. Se pega **literal** en cada prompt donde sale. No se reescribe con sinónimos: «navy suit» en un plano y «dark blue suit» en otro son dos personajes para el modelo.
2. **Hoja de referencia** antes de cualquier plano: el personaje en fondo neutro gris, de frente, en 3/4 y de perfil, cuerpo entero. Se guarda en `proyectos/NNN/ia/biblia/<id>.png` y se registra:
   ```bash
   node manuales/video-ia-viral/scripts/plan-ia.mjs registrar proyectos/NNN/ia/plan-NNN.json <id> proyectos/NNN/ia/biblia/<id>.png --tipo referencia --herramienta <tool> --modelo <modelo>
   ```
3. **Cada still del personaje se genera CON esa referencia** (imagen de referencia, «character reference», «subject reference»: cada proveedor lo llama de una forma). Sin referencia, la continuidad la sostienen solo el vestuario y los objetos con su cara como logo, que en la plantilla A basta y en la D y la F no.
4. **Arquetipos, no retratos.** Cabeza de animal genérica, careta grotesca sin parecido, cuerpo imposible. Nunca «parecido a», ni la foto de alguien real como referencia ([SKILL.md §9](SKILL.md)).

## 2. La gramática del prompt

**Still (imagen fija)**, en este orden, en inglés:

1. **Plano y cámara:** «Handheld low-angle photo from inside a crowd», «Top-down shot», «Wide shot through a glass wall», «Point of view from a car dashboard».
2. **Sujeto:** la línea de la biblia, literal.
3. **Acción congelada** en su mejor instante (la micro-acción del apartado 2).
4. **Escenario reconocible** con 2-3 detalles concretos del mundo (no adjetivos: objetos).
5. **Texto dentro de la imagen**, entre comillas y en mayúsculas: *a banner reading "OPORTUNIDAD ÚNICA"*.
6. **Look:** dispositivo + época + luz + grano (tabla de abajo).
7. **Aspecto:** «square 1:1», «vertical 9:16».

**Vídeo (imagen → vídeo)**, corto: **una acción, un movimiento de cámara**, y qué no debe cambiar. *"He spreads his arms wider and nods; handheld camera sways slightly. Minimal motion, keep the banner text sharp."* Duración pedida = la del plano + 1 s de margen (lo que sobra se recorta con `desde`).

**Looks que funcionan** (cada uno es un «dispositivo»; mezclar dispositivos entre planos hace que el montaje parezca material real):

| Look | Pide | Para |
|---|---|---|
| Fotoperiodismo | «documentary photo, natural light, light grain» | mitines, calles, mercados |
| Telediario SD de los 2000 | «2000s standard-definition TV broadcast look, soft, muted colors» | plenos, platós, ruedas de prensa |
| Archivo de TV de los 80 | «1980s TV archive footage, warm washed colors, heavy grain, telephoto» | deporte, historia falsa «filtrada» |
| Foto amateur con flash | «2000s amateur flash photo, direct flash, grainy» | casas, fiestas, auge y caída |
| Cámara de seguridad | «CCTV fisheye, high angle, timestamp overlay, low resolution» | suspense (H), escenas «espía» |
| Cámara oculta | «point of view through a half-open door, flickering fluorescent, greenish tint» | dinero escondido, secretos |
| Tráiler | «epic low-angle shot, heavy rain, raindrops on the lens, coloured smoke, blockbuster trailer look» | sagas (D) |
| Lookbook | «white studio, soft light, fashion lookbook, film grain» | el anuncio dentro de la saga |
| Móvil | «smartphone vertical video, handheld, slight motion blur» | POV, selfies, directos |

**Evita:** adjetivos apilados («epic stunning beautiful»), dos acciones en un clip, movimientos de cámara rápidos en un plano con texto, nombres de personas, marcas y obras reales («in the style of [director]» incluido), y pedir texto largo.

## 3. El contrato con el MCP de generación

El MCP conectado se **descubre**, no se supone: lista sus herramientas y apunta en la ficha (apartado 7) cuál cubre cada capacidad. Si no hay MCP, el sistema trae `grok.py` (imagen y vídeo; [edicion-video](../edicion-video/SKILL.md) y [director-video §3h](../director-video/SKILL.md)).

| Capacidad | Para qué | Imprescindible |
|---|---|---|
| texto → imagen | stills con texto legible y la hoja de la biblia | sí |
| imagen (+ referencias) → imagen | mantener al personaje, corregir un cartel mal escrito | muy recomendable |
| imagen → vídeo | animar cada still (la vía principal: el encuadre y el texto ya están decididos) | sí |
| texto → vídeo | planos sin texto ni personaje fijo (multitudes, paisajes) | no |
| audio / lipsync | diálogos de la plantilla D, voces | solo D |

Parámetros que se fijan **siempre** en cada llamada (y se registran):
- **Aspecto** = el de la comp (`1:1`, `9:16`, `4:5`). Si la herramienta no lo admite, se genera el still en ese aspecto y se anima desde él.
- **Duración** = la del plano + 1 s, redondeada a lo que admita el modelo.
- **Resolución**: la máxima que dé; el lado corto ≥ 1080 si es posible. La puerta avisa si el clip es más pequeño que la comp.
- **Semilla**, si la herramienta la expone: es lo que permite regenerar «lo mismo con un cambio».
- **Referencias** (biblia, still de partida).

Y cuatro reglas que no dependen del proveedor:
1. **Lo que cuesta dinero se confirma** ([AGENTS.md §5](../../AGENTS.md)): antes de la tanda, di cuántas llamadas, de qué modelo y cuánto cuestan, y espera el sí. Primero **un plano de prueba**, el más difícil.
2. **Se descarga en el momento.** Las URLs del generador caducan: el archivo va a `proyectos/NNN/ia/{biblia,stills,clips}/<id>-vN.<ext>` en el mismo paso, y nunca se escribe una URL en el plan ni en el código.
3. **Se registra todo lo que se usa**, con su prompt y sus parámetros (§4). Lo que no está en el manifiesto no entra en la final (`revisar --final` lo exige).
4. **Una versión nueva es un archivo nuevo** (`p03-v2.mp4`): el manifiesto guarda las dos y el plano apunta a la última registrada.

## 4. El manifiesto

`proyectos/NNN/ia/manifiesto.json` lo escribe `plan-ia.mjs registrar`, una entrada por archivo:

```bash
node manuales/video-ia-viral/scripts/plan-ia.mjs registrar proyectos/NNN/ia/plan-NNN.json p03 proyectos/NNN/ia/clips/p03-v1.mp4 --herramienta <tool-del-mcp> --modelo <modelo> --semilla 1234 --coste "0,35 USD" --parametros '{"duracion":5,"aspecto":"1:1"}' --referencias proyectos/NNN/ia/stills/p03-v1.png
```

Guarda: archivo, tipo (`clip` · `still` · `referencia`), plano o personaje, **sha256**, bytes, medida (`ffprobe`: ancho, alto, fps, duración, si trae audio), herramienta, modelo, prompt (el del plano si no se da `--prompt`), parámetros, semilla, referencias, coste y fecha. Y apunta el plano a ese archivo (`clip` / `still`) o el personaje (`referencia`). Avisa en el momento si el clip es más corto de lo que pide su plano.

Es la prueba de **de dónde sale cada plano**: qué se generó, con qué y cuándo. En git va el manifiesto; el binario, según la política de medios del proyecto.

## 5. El orden de la tanda

1. **Biblia** (hojas de referencia) → revisión: ¿es el personaje que dice la ficha?
2. **Todos los stills** → revisión barata, antes de gastar en vídeo: encuadre, personaje, **texto letra a letra** (§6), marcas o caras reales que se hayan colado.
3. **Vídeos** desde los stills aprobados → revisión del primer y el último fotograma de cada clip (la animación puede deformar las letras o la cara).
4. **Registrar** cada archivo que se queda.
5. `revisar` → `revisar --final` → `metraje` ([motor.md](motor.md)).

Lo que falla se regenera **solo** (un plano, no la tanda), como versión nueva.

## 6. El texto dentro de la imagen

Es la seña del formato (las piezas medidas no llevan casi rótulos: el texto está en pancartas, carteles de cartón, etiquetas, urnas, camisetas) y es también lo que peor hacen los modelos. Por eso es una **excepción declarada** a la regla del director de no meter texto en el prompt ([director-video §3h](../director-video/SKILL.md)), con estas condiciones:

- **Solo texto diegético**: lo que forma parte de la escena. Un rótulo, un título o un subtítulo NO: esos van en el motor ([motor.md §3](motor.md)).
- **Corto:** ≤ 4 palabras, en mayúsculas, entre comillas en el prompt. La puerta avisa por encima de 6.
- **Se genera en el still**, con el modelo que mejor escriba, y se anima con «minimal motion».
- **Se revisa letra a letra** con zoom en el still **y** en el primer y el último fotograma del clip. Una tilde que falta o una letra inventada no se perdona: se lee como descuido, no como chiste. Cuando está bien: `"textoRevisado": true` en el plano (`revisar --final` lo exige).
- **Si sale mal:** regenera el still; o corrígelo con edición de imagen (imagen + referencias → imagen) antes de animar; y como último recurso, en un plano fijo, un rótulo del motor pegado encima del cartel.

## 7. Diálogo y lipsync (plantilla D)

- Frases de **3-5 palabras por plano**, con el idioma explícito en el prompt y la línea entre comillas.
- Solo cuando hay alguien en pantalla moviendo la boca; si no, es voz en off ([audio.md §3](audio.md)).
- El audio del clip se separa y va a su propia pista ([audio.md §4](audio.md)); el vídeo entra mudo en el montaje.
- Cada línea lleva su subtítulo ([motor.md §3](motor.md)).

## 8. Artefactos de IA: qué se tolera y qué no

| Se tolera (lo tapa el ritmo o es el chiste) | No se tolera (se regenera) |
|---|---|
| cuerpos imposibles a propósito, cabezas de animal sin cuello coherente | texto mal escrito o con letras inventadas |
| multitudes que se funden en el fondo | una cara reconocible de alguien real, aunque sea por azar |
| la complexión del arquetipo que varía entre planos (A) | un logo o una marca real que no estaba en el plan |
| manos raras en planos de menos de 2 s | el personaje fijo (D, F) que cambia de cara |
| | un clip más corto que su plano (congela el último fotograma) |
