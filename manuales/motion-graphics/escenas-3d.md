# Escenas 3D con three.js (`motor/escena3d/`)

> Una **escena 3D** es código determinista (`crear` + `pintar(t)`) que `<Pista3D>` dibuja fotograma a fotograma con three.js: objetos con volumen, materiales, luz de estudio, una cámara de cine con foco y un postproceso que la hace parecer de anuncio (desenfoque de movimiento, oclusión ambiental, bokeh, resplandor, tone mapping, grano). Encima, una capa 2D con rótulos anclados a las piezas, titulares y cifras.
> Demo: composiciones `Escena3DDemo` (16:9) y `Escena3DDemoVertical` (9:16) — `remotion/src/motor/demos/escena3d-demo.ts`, una maqueta de arquitectura a la hora azul. **Cópiala** para empezar.

## 1. Cuándo es 3D (y cuándo no)

| Sí: 3D | No: lo que ya hay |
|---|---|
| Una **maqueta** (casa, lote, edificio, barrio) que se enciende, se despieza por plantas y se recorre | Un titular, un lower-third, una cifra sobre metraje → `motor/graficos/` (catálogo) |
| Un **producto** que no existe en vídeo (envase, gadget, llave, tarjeta) con plano de anuncio | Voltear una tarjeta o un parallax → `Tarjeta3D` (CSS 3D, catálogo) |
| **Cómo funciona** algo: vista explotada con rótulos numerados | Un dato con barras sobre papel → `video-noticias` / `Datos.tsx` |
| **Datos con volumen**: columnas, edificios o monedas que crecen | Algo real que existe y se puede grabar o traer de un banco → b-roll (R07: lo real no se fabrica) |

Una escena 3D es una **pieza entera** o un **plano** dentro de un montaje (`<Sequence>`), nunca una capa encima de un avatar: no comparte z-order con la cara. Y si el 3D cuenta un lugar REAL (una propiedad concreta), es una maqueta **ilustrativa**: dilo en el texto («maqueta», «recreación»), igual que la regla del b-roll honesto.

## 2. Dónde vive cada cosa

| Qué | Dónde |
|---|---|
| El motor (no se toca para un vídeo) | `remotion/src/motor/escena3d/` — `motor.ts` (el `ctx` y la puerta), `post.ts`, `plato.ts`, `materiales.ts`, `piezas.ts`, `texturas.ts`, `texto3d.ts`, `particulas.ts`, `camara3d.ts`, `capa2d.ts`, `tiempo.ts`, `Pista3D.tsx` |
| La escena de un vídeo | `remotion/src/proyectos/NNN/escena3d-NNN.ts` (solo `import type` del motor: es datos + código de la escena) |
| La composición | `remotion/src/proyectos/NNN/composiciones.tsx`: `<Pista3D escena={escena3dNNN} />` con `durationInFrames={duracion3d(escena3dNNN, fps)}` |
| La hoja de revisión | `node manuales/motion-graphics/scripts/hoja-3d.mjs <Comp> --escena <escena3d-NNN.ts>` → `remotion/out/hoja-3d/<Comp>/hoja.jpg` |
| three.js | `three` 0.187.0 (npm, MIT) en `remotion/package.json`; las letras 3D, con `opentype.js` 2.0.0 (MIT) sobre la Inter que ya empaqueta el motor |

```ts
// remotion/src/proyectos/NNN/escena3d-NNN.ts
import type { Escena3D } from "../../motor/escena3d";

export const escena3dNNN: Escena3D = {
  nombre: "casa de muestra",
  momentos: [{ t: 0.4, nombre: "aparece" }, { t: 4, nombre: "despiece" }, { t: 11.5, nombre: "plano final" }],
  ajustes: { duracion: 12, post: { bloom: { fuerza: 0.4, umbral: 1.3 }, grado: { sombras: "#1b3c74", luces: "#ffcf96" } } },
  crear(THREE, ctx) {
    const CALIDO = "#ffb766", FRIO = "#8fb3ff";                 // paleta cerrada, arriba
    ctx.fondo({ tipo: "radial", centro: "#2a3f66", borde: "#03050b" });
    ctx.luces.noche({ luna: 1.1 });
    const casa = ctx.caja(3, 1, 2, ctx.mat.mate("#ece7de"));
    ctx.escena.add(casa);
    ctx.sombraContacto(casa, { radio: 1.8 });
    const cam = ctx.camaraPorClaves([
      { t: 0, pos: [-4, 1, 5], mira: [0, 0.6, 0], fov: 30, apertura: 0.8 },
      { t: 12, pos: [-6, 4, 7], mira: [0, 0.6, 0], fov: 28, apertura: 1.1 },
    ], { deriva: 0.04 });
    const r1 = ctx.rotulo({ texto: "Lote", sub: "1.200 m²", num: 1, en: casa, tema: "oscuro" });
    return {
      pintar(t) {                       // SOLO depende de t
        cam(t);
        ctx.entrada(casa, t, 0, { desde: "abajo", dur: 0.5 });
        r1.mostrar(ctx.entre(t, 2, 3) - ctx.entre(t, 6, 6.4));
      },
    };
  },
};
```

```tsx
// remotion/src/proyectos/NNN/composiciones.tsx
<Composition id="Maqueta0NN" component={() => <Pista3D escena={escena3dNNN} marca={MI_MARCA} />}
  durationInFrames={duracion3d(escena3dNNN, 30)} fps={30} width={1080} height={1920} />
```

## 3. Dirección de arte — las seis reglas

Un 3D «correcto» (formas lisas, aristas vivas, luz uniforme, escena vacía) parece **de juguete**. Lo que lo hace parecer de estudio es la dirección de arte. El motor ya trae el trabajo pesado; la escena tiene que usarlo **siempre**.

1. **Luz con intención.** Nunca luz plana.
   - **Prácticas** que se ven y alumbran (bombillas, faroles, ventanas, faros, pantallas): `ctx.practica`, `ctx.neon`, `ctx.mat.luz(color, 3-8)`. Lo que pasa de 1 brilla con el resplandor.
   - **Recorte** que separa al protagonista del fondo: `ctx.luces.producto({ recortes: [cálido, frío] })` o una luz detrás.
   - **Cálido contra frío** (ámbar contra azul noche, sodio contra cian).
   - **Contacto**: `ctx.sombraContacto(obj)` bajo todo lo que toca el suelo.
   - **Reflejos** en todo lo brillante: `ctx.entornoEstudio({ paneles })`, y suelo espejo (`ctx.sueloEspejo`) cuando el plató es oscuro.
2. **Óptica de cine.**
   - **Profundidad de campo siempre**: `apertura` 0,25-0,4 en planos generales, 0,8-1 en macros, 1-1,3 en maquetas. El `foco` va donde está la historia, y se cambia entre claves.
   - **Encuadres cerrados**: fov 24-32.
   - **La cámara nunca está quieta más de 1 s** (`deriva` 0,03-0,1).
   - El **efecto maqueta** (`post.maqueta`) va en las vistas altas.
3. **Materiales y detalle.**
   - **Texturas** en todo lo que ocupe pantalla: `ctx.superficie('madera' | 'listones' | 'carton' | 'papel' | 'tela' | 'cepillado' | 'asfalto' | 'ruido')`.
   - **Bisel** en todos los cantos (`ctx.caja` lo pone solo).
   - **Materiales distintos juntos**.
   - **Densidad**: decenas de cosas pequeñas que cuentan algo (gente de maqueta, árboles, faroles, muebles).
   - **Animación secundaria** siempre: `ctx.particulas` (motas = bokeh, chispas, burbujas, gotas, confeti), `ctx.vapor`, árboles que se mecen, agua que respira.
4. **Color cerrado.**
   - 3-5 colores y un acento, como constantes arriba de la escena.
   - Fondo en degradado (`ctx.fondo`, lineal o radial).
   - Tone mapping `aces` por defecto; `neutro` si un color de marca tiene que salir exacto.
   - Gradación con sombras frías y luces cálidas (`post.grado`). Nada de RGB puros.
5. **Tipografía fina y legible.**
   - Rótulo fino por defecto: punto, línea con codo, círculo numerado y versalitas que se escriben.
   - Titular grande que entra letra a letra.
   - Máximo 2-3 rótulos a la vez, nunca encima del protagonista ni cortados por el borde. En vertical cabe menos de ancho: revisa `lado`.
6. **Coreografía.**
   - **El protagonista se ve en el primer medio segundo.**
   - Entradas escalonadas, de 0,1 a 0,25 s.
   - Anticipación y rebote (`ease.anticipaRebote`, `ctx.caida`, `ctx.muelle`).
   - **Plano final de anuncio** de 2-3 s: el protagonista entero en un tercio, el titular en el otro y la cámara empujando despacio.

### Recetas de plató

- **Maqueta / lugar** (lo más útil para inmobiliaria). `luces.noche` + muchas prácticas cálidas (interiores, faroles) + agua o neón fríos. Zócalo de madera sobre un suelo espejo oscuro. Gente y árboles de maqueta. `post.maqueta` 0,6-1 en las vistas altas. Despiece por plantas (techo y planta alta suben con `anticipaRebote` y bajan con `botar`), rótulos numerados por estancia y plano de anuncio. **Ejemplo completo: la demo.**
- **Producto / anuncio**. Fondo radial oscuro del color de la marca, `luces.producto` con recortes cálido/frío, `entornoEstudio` con tiras verticales, suelo espejo y motas de bokeh. Macro con apertura 0,8-1 y plano final con la marca.
- **Cómo funciona / despiece**. Plató claro (`luces.estudio`), piezas con material propio y bisel, vista explotada con entradas escalonadas, rótulos numerados y un macro a la pieza clave con cambio de foco.
- **Datos con volumen**. Objetos que representan el dato (edificios, columnas, monedas) con luz práctica, cifras grandes con `ctx.cifra` y la cámara recorriendo de menos a más.

## 4. El flujo

1. **Artefactos primero** (AGENTS.md §5.1). En `03-timeline.md` van los momentos (qué se ve, qué rótulo sale y en qué segundo) y la dirección de arte (receta, paleta, de dónde viene la luz, qué detalle y qué animación secundaria).
2. **La escena.** Copia `motor/demos/escena3d-demo.ts` a `remotion/src/proyectos/NNN/escena3d-NNN.ts` y cambia el contenido, conservando la luz, la óptica, el postproceso y el ritmo. Declara 4-6 `momentos`.
3. **La hoja de revisión** (segundos por fotograma):
   ```
   node manuales/motion-graphics/scripts/hoja-3d.mjs <Comp> --escena remotion/src/proyectos/NNN/escena3d-NNN.ts
   ```
   **Ábrela y puntúa** de 0 a 2 cada regla de §3 (luz, óptica, materiales y detalle, color, tipografía, coreografía). Escribe la puntuación con lo que falla. **Si no llega a 10 de 12, o alguna regla tiene un 0, corrige y repite.** Revisa también la versión vertical si la hay.
4. **Enséñale la hoja al usuario y espera su sí** (AGENTS.md §5.2).
5. **Prueba** del vídeo entero:
   ```
   cd remotion
   npx remotion render src/index.ts <Comp> out/<comp>-prueba.mp4 --gl=angle --scale=0.5 --crf=18
   ```
   Mira el movimiento (desenfoque, ritmo, que nada salte) antes de la final.
6. **Final**: igual, a `--scale=1`. Sin sonido: el sonido es una capa aparte (`diseno-sonoro`).

`--gl=angle` es **obligatorio** en `still` y `render`. Sin él no hay WebGL2 y el motor para con un mensaje que lo dice. **No va en `remotion.config.ts`**: movería las piezas ya publicadas, como con el color por plano (R32).

## 5. El `ctx` (lo que recibe `crear(THREE, ctx)`)

Unidades: 1 = un metro de maqueta. Un protagonista de 1-3 de alto queda bien con la cámara a 5-9 y fov 24-35.

**Básico** · `ctx.escena`, `ctx.camara`, `ctx.renderer` (three.js) · `ctx.ancho`, `ctx.alto`, `ctx.vertical`, `ctx.fps`, `ctx.duracion`, `ctx.calidad` · `ctx.u` (escala 2D, 1 a 1080 px de lado corto) · `ctx.marca` (la que pasa la composición, o `null`).

**Tiempo** · `ctx.entre(t, a, b, ease)` 0→1 · `ctx.claves(t, [[0, v], [2, v2, 'rebote'], …])` (números, listas, colores) · `ctx.mezcla` · `ctx.ease.*` (`lineal suave salida entrada salidaFuerte suaveFuerte expo rebote anticipa anticipaRebote elastico botar`) · `ctx.muelle(t, inicio, {frecuencia, amortigua})` · `ctx.azar(semilla)` (en `crear`, nunca en `pintar`) · `ctx.numero(12500)` → «12.500».

**Movimiento** · `ctx.entrada(obj, t, inicio, {dur, desde: 'escala'|'abajo'|'arriba'|'izquierda'|'derecha'|'giro'|'muelle', dist, fin, durSalida})` (recoloca desde la base: suma tus desplazamientos DESPUÉS) · `ctx.base(obj)` · `ctx.caida(t, inicio, {altura, rebote, g})` → `{y, aplastar, tocando}`.

**Cámara** · `ctx.camaraPorClaves([{t, pos, mira, fov, giro, foco, apertura, ease}, …], {deriva, continuo})` → `cam(t)`. `foco` y `apertura` se interpolan, así que el cambio de foco sale gratis. Movimientos hechos: `ctx.rig.orbita({…})`, `ctx.rig.empujon({…})`, `ctx.rig.grua({…})`. En vertical el fov se abre solo.

**Luz y plató**

- **Luces hechas**: `ctx.luces.producto | estudio | exterior | noche({…})`.
- **Luces sueltas**: `ctx.practica(pos, {color, intensidad, distancia, radio, brillo, bombilla, sombra})` → `{luz, bombilla}` · `ctx.luzArea(color, intensidad, ancho, alto, pos, mira)`.
- **Reflejos**: `ctx.entornoEstudio({fondo, suelo, intensidad, paneles: [{pos, tam, color, fuerza}]})` · `ctx.entorno(0.5)`.
- **Fondo y suelo**: `ctx.fondo('#c' | ['#arriba', '#abajo'] | {tipo: 'radial', centro, medio, borde, x, y, radio})` · `ctx.niebla(c, cerca, lejos)` · `ctx.suelo({…})` · `ctx.sueloEspejo({color, reflejo, rugosidad, mascara})` · `ctx.sombraContacto(obj | [x, y, z], {radio, opacidad, alargar, base})`.

**Materiales**

- **De oficio**: `ctx.mat.plastico | brillante | metal | cepillado | ceramica | vidrio | hielo | agua | arcilla | papel | mate | carton | goma | liquido | terciopelo(color, extra)`. `extra` son propiedades de three.js.
- **Que se iluminan**: `ctx.mat.emisivo(color, intensidad)` · `ctx.mat.luz(color, intensidad)` · `ctx.mat.plano`.
- **Retoques**: `ctx.brilloBorde(mat, {color, fuerza, potencia})` (agua, vidrio y burbujas sobre oscuro) · `ctx.revelar(mat, {eje, color})` → `.p(0→1)`.
- **Texturas procedurales**: `ctx.superficie(tipo, {color, repetir, …})` · `ctx.texturas.<tipo>(op)` (solo los mapas; `asfalto` trae `.charcos` y `condensacion` las gotitas) · `ctx.textura2d(w, h, (g, w, h) => …)` para carteles, etiquetas y pantallas.

**Piezas** (con sombras; el tipo del material se conserva en `.material`)

- **Formas**: `ctx.caja(w, h, d, mat, radio)` (bisel automático) · `ctx.cilindroBisel(r, alto, mat, {bisel})` · `ctx.cilindro` · `ctx.esfera` · `ctx.cono` · `ctx.toro` · `ctx.plano` · `ctx.torno([[r, y], …], mat)` · `ctx.tubo(puntos, radio, mat)` · `ctx.extruir(puntos | Shape, grosor, mat)`.
- **Utilidades**: `ctx.malla(geo, mat)` · `ctx.grupo(…)` · `ctx.sombras(obj, proyecta, recibe)` · `ctx.instancias(geo, mat, n, (i, o) => …)` (+ `colocar` / `listo`).
- **Etiquetas**: `ctx.pegatina(dibujar, {curva})` · `ctx.etiquetaCilindro(textura, {radio, alto, arco})`.

**Texto y neón** (Inter empaquetada, con tildes y eñes) · `ctx.texto3d('Texto', {tam, fondo, bisel, peso, mat})` · `ctx.letras3d('HOLA', {tam, mats})` (cada letra es un objeto) · `ctx.neon(puntos, {color, grosor, intensidad})` · `ctx.neonTexto('CINE', {tam, color})`.

**Partículas** (se pintan con `.pintar(t, fuerza)` dentro de `pintar`) · `ctx.particulas({tipo: 'motas'|'chispas'|'burbujas'|'gotas'|'confeti', cantidad, centro, zona, colores, tam, intensidad, semilla})` · `ctx.vapor({origen, …})`.

**Postproceso** · Valores por defecto en `ajustes.post`: `exposicion 1 · tonemap 'aces' · bloom {fuerza 0.35, radio 0.55, umbral 1} · ao {fuerza 1, radio 0.35} · dof {apertura 0.25, max 18} · maqueta {fuerza 0} · movimiento {muestras 8, obturador 0.5} · grano 0.035 · vineta 0.28 · aberracion 0.8 · grado {contraste, saturacion, temperatura, sombras, luces, mezcla}`. Dentro de `pintar`: `ctx.post.ajustar({…})`, `ctx.post.foco(obj | [x, y, z] | distancia)`, `ctx.post.apertura(a)`. **Los cambios de `ctx.post` valen solo para ese fotograma**: el motor repone los de `ajustes` antes de cada `pintar`, así que se escriben siempre en función de `t`.

**Capa 2D** (Inter, nítida encima de todo)

- **Rótulo**: `ctx.rotulo({texto, sub, num, en, desplaza, lado, dist, tema: 'oscuro', acento, fijo, estilo: 'fino' | 'caja'})`.
- **Titular**: `ctx.titulo({texto: 'línea\nlínea', etiqueta, sub, pos, x, y, tam, color, colorSub, colorEtiqueta, efecto: 'letras' | 'tracking' | 'linea', fuente, peso, sombra})`.
- **Cifra**: `ctx.cifra({en | x, y, prefijo, sufijo, decimales, tam, color, pie})`.
- **Uso**: en `pintar`, `r.mostrar(ctx.entre(t, 2, 3) - ctx.entre(t, 5, 5.4))` y `C.mostrar(p, valor)`. Lo que no se muestra en un fotograma no se ve.
- **Dibujo propio**: `debajo2d(g, t)` y `dibujar2d(g, t)` en el objeto que devuelve `crear`.

## 6. Determinismo: la puerta del motor

Remotion dibuja cada fotograma en la pestaña que toque y en el orden que toque, y el desenfoque de movimiento llama a `pintar` varias veces por fotograma. Por eso **`pintar(t)` depende solo de `t`**:

- Nada de `Math.random()`, `Date.now()` ni `+=` entre fotogramas.
- Nada de «solo coloco esto en este tramo»: o se coloca siempre, o se coloca con una fórmula de `t` que valga en todo el vídeo.
- El azar se tira en `crear` con `ctx.azar(semilla)` y se guarda.

**El motor lo comprueba al cargar.** Pinta el mismo instante llegando desde el principio y desde el final, compara la escena entera (objetos, materiales, cámara, ajustes de post y capa 2D) y, si algo no cuadra, para con el nombre de lo que no cuadra. Es la puerta de la escena, como `revisaPlan()` para los gráficos. Lo demás lo cubren `npm run lint` (tipos) y la hoja (§4).

## 7. Rendimiento y render

- Con la tarjeta gráfica (`--gl=angle`, Metal en el Mac), un fotograma de 1080p con todo cuesta décimas de segundo. Medido con la demo (12 s, 360 fotogramas, 8 subfotogramas cada uno): **79 s la final a 1080p** y 62 s la prueba a `--scale=0.5`. Una hoja de cinco momentos tarda menos de un minuto, bundle incluido. Tienen un coste propio los 8 subfotogramas, el AO, el bokeh, el resplandor, la transmisión del vidrio y el suelo espejo.
- `calidad="boceto"` en `<Pista3D>` quita el desenfoque de movimiento y aligera el bokeh, para mirar en el Studio sin esperar. **La hoja y los renders, siempre en `final`.**
- La resolución del 3D es la de la composición: `--scale` reduce la imagen, no el trabajo de la GPU.
- Cada pestaña del render tiene su propio WebGL con todos sus búferes. Si el Mac va justo de memoria, `--concurrency=2`.
- Cada render deja su bundle en el temporal: vigila el disco. `hoja-3d.mjs` borra el suyo.

## 8. Fallos típicos (búscalos en la hoja)

| Síntoma | Causa | Arreglo |
|---|---|---|
| `No hay WebGL2…` / la composición no arranca | render sin GPU | `--gl=angle` (o `--gl=swangle`, lento) |
| `La escena … no es determinista` | `pintar` arrastra estado | lo que dice el mensaje: calcula desde `t` |
| Zonas blancas sin detalle, niebla de brillo | emisivos o luces demasiado fuertes | baja emisivos, sube `bloom.umbral` (1,3-2,2) o baja `bloom.fuerza` |
| Punto quemado en agua o charol | reflejo de una luz práctica muy cerca | sube la rugosidad o pon la luz donde no se refleje (bajo la lámina del agua) |
| Todo lo que se ve a través de un vidrio sale desenfocado | el vidrio escribe profundidad | `ctx.mat.vidrio` ya no la escribe; si es otro material transparente: `depthWrite: false` |
| Agua, vidrio o burbujas negros sobre fondo oscuro | sin brillo de borde | `ctx.brilloBorde` y algo de emisivo frío |
| Madera que parece agua (ondas) | `madera` en una pared vertical | `ctx.superficie('listones', {tablas})` para revestimientos y tarimas |
| Objetos que flotan | sin sombra de contacto | `ctx.sombraContacto(obj, { base })` |
| Partículas dentro de un interior | zona de partículas demasiado grande | varios enjambres pequeños alrededor |
| Rótulo cortado por el borde (sobre todo en 9:16) | `lado` o `dist` | cambia `lado` según `ctx.vertical`, baja `dist` o usa `fijo` |
| Plano final con el protagonista cortado | cámara demasiado cerca | aleja `pos` o sube `mira`; el protagonista entero en un tercio |
| Todo nítido | sin `apertura` | apertura en todas las claves |

## 9. De dónde sale

La idea —escena como código con `crear` + `pintar(t)`, las seis reglas de dirección de arte, la API del `ctx` y la hoja de revisión— sale del paquete de referencia **motion-3d** que trajo el usuario (un motor three.js independiente que renderizaba con Playwright). Aquí está **reescrita para Remotion** y es código propio bajo la licencia del repo:

- **Un motor por `<Pista3D>`**, sin estado global.
- **Fotogramas a demanda** dentro del render de Remotion.
- **La puerta de determinismo**.
- **Letras 3D con la Inter empaquetada**.
- **Postproceso montado sobre los pases de three.js** (GTAO, UnrealBloom y las curvas de tone mapping de su biblioteca de shaders).

**No se copió al repo ni el código ni las escenas del paquete**: no traen licencia para redistribuirse y este repositorio es público. La profundidad de campo usa la técnica pública del «bokeh en una sola pasada» (Dennis Gustafsson, 2018).
