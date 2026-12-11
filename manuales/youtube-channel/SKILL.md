---
name: youtube-channel
description: Socio comercial para monetizar con vídeo: la skill PRINCIPAL de canales de YouTube (y TikTok/Facebook) sin rostro. Elige nicho con una rúbrica sobre 10 y datos, puntúa ideas con 7 criterios sin repetir el objeto de las 5 últimas piezas, da los moldes de guion de Short y de vídeo largo y empaqueta cada pieza (título, miniatura, descripción, capítulos, casillas de Studio) con su puerta. Vigila las políticas de monetización (contenido inauténtico, reutilizado, IA realista, «hecho para niños») y mide con veredictos a los 3 días y reglas con caducidad. El estado de cada canal vive en canales/<canal>/canal.json (canal.mjs). Enruta cada nicho a la habilidad que lo produce: video-narrado, video-noticias, video-ia-viral, motion-graphics o agencia-video. Úsala para monetizar, crear o hacer crecer un canal, elegir nicho, buscar ideas, auditar un canal, preparar una subida o medir resultados. Disparadores: «canal de YouTube», «monetizar», «nicho», «ideas virales», «revisa mi canal», «título y miniatura», «YPP».
---

# youtube-channel — el socio comercial

> **Un canal que monetiza es un activo, no una fábrica.** Las plataformas pagan por audiencia que vuelve, y desde 2025 desmonetizan los canales enteros que producen en serie con plantilla. Esta skill dirige la parte de **negocio**: qué canal, qué idea, cómo se empaqueta, qué dice la política y qué dicen los números. La **producción** la hace la skill de formato del nicho, con el motor de siempre.

**La regla maestra:** cada pieza tiene que poder defenderse ante un revisor humano de YouTube. Un mundo, un ángulo y un guion propios; datos con fuente; etiqueta cuando hay IA realista; nada de personas, marcas ni obra ajenas. Si una idea solo funciona engañando o repitiendo, no se hace, aunque «sea viral».

---

## 1. Mapa

| Archivo | Para qué |
|---|---|
| [monetizacion.md](monetizacion.md) | de dónde sale el dinero, umbrales del YPP (y el cambio del **1-feb-2027**), RPM real, coste por pieza, fases |
| [politicas.md](politicas.md) | lo que desmonetiza un canal y cómo lo defendemos; la checklist antes de subir |
| [investigacion.md](investigacion.md) | nicho (rúbrica /10), referencias como gramática, ideas (7 criterios /35), palabras clave, calendario |
| [guiones.md](guiones.md) | reglas de escritura para voz, moldes de Short, storyboard atado a frases, molde del largo, verificación |
| [empaquetado.md](empaquetado.md) | título, miniatura, descripción, capítulos, etiquetas, casillas de Studio, publicación |
| [analitica.md](analitica.md) | métricas, veredictos, reglas con caducidad, auditoría de canal, avance al YPP |
| [nichos/](nichos/README.md) | una ficha por nicho con su **habilidad**; añadir un nicho = añadir un archivo |
| [plantillas/](plantillas/) | `canal-ejemplo.json` (el molde de un canal) y `paquete-ejemplo.json` (el de una subida) |
| `scripts/canal.mjs` | el estado del canal y las puertas: `nuevo`, `idea`, `pieza`, `medir`, `regla`, `tablero`, `revisar`, `paquete`, `prueba` |

## 2. El flujo, de cero a cobrar

| # | Paso | Quién decide | Qué se usa | Sale |
|---|---|---|---|---|
| 0 | **Diagnóstico**: ¿canal propio, servicios o ambos?, ¿qué nivel de claves hay? | usuario | `node herramientas/doctor.mjs`, [monetizacion.md §1 y §5](monetizacion.md) | la fase y la mezcla (por defecto: **mixto**, y servicios en paralelo) |
| 1 | **Nicho** | usuario, con la rúbrica | [investigacion.md §1](investigacion.md), [nichos/](nichos/README.md) | `canal.mjs nuevo <canal> --nicho <id>`; promesa, público, cadencia, `paraNinos` y marca en `canal.json` |
| 2 | **Ideas** | usuario elige 1 de las 3 mejores | [investigacion.md §3](investigacion.md) | `canal.mjs idea …` y `pieza --nueva --idea …` |
| 3 | **Guion** | 🚪 **visto bueno del usuario** | [guiones.md](guiones.md), `revisar-guion.mjs` | `proyectos/NNN/guion.md` + `guion-vo.txt`; `pieza … --estado guion --si` |
| 4 | **Voz** | 🚪 **gasto confirmado** (AGENTS.md §5.6) | la habilidad del nicho | la voz medida; `--estado voz --si` |
| 5 | **Montaje** | agente, con frames al usuario | [director-video](../director-video/SKILL.md) + la habilidad; artefactos y validadores de AGENTS.md §5 | prueba a 720p, final; `--estado montaje` |
| 6 | **Empaquetado** | usuario elige título y miniatura | [empaquetado.md](empaquetado.md), [politicas.md §9](politicas.md) | `proyectos/NNN/publicar/paquete.json`; `canal.mjs paquete …`; `--estado empaquetado` |
| 7 | **Publicación** | 🚪 **sí del usuario, pieza a pieza** | Studio (o una herramienta conectada, con permiso) | `--estado publicado --si --url …` |
| 8 | **Medición** | agente propone, usuario confirma reglas | [analitica.md](analitica.md) | `canal.mjs medir …` a los 3, 7 y 28 días; `canal.mjs regla …` |

Las tres 🚪 son las **puertas humanas**: `canal.mjs` no deja pasar a «guion», «voz» ni «publicado» sin `--si`, que significa que el usuario dijo que sí en el chat. **Nunca** se publica, se compra ni se gasta sin ese sí.

Cada proyecto de vídeo declara su canal y su pieza en `proyectos/NNN/artefactos/01-plan.md` («Canal: `<canal>` · pieza `P00N`»), y la pieza guarda su número de proyecto: así la analítica sabe qué guion y qué montaje produjeron cada resultado.

## 3. Los roles (sombreros que te pones, en este orden)

| Rol | Lee | Decide | Escribe |
|---|---|---|---|
| **Investigador** | `canal.json` (piezas, reglas), la ficha del nicho, [investigacion.md](investigacion.md) | 3 ideas puntuadas con fuentes | `ideas[]` (vía `canal.mjs idea`) |
| **Guionista** | la idea, las reglas vigentes, [guiones.md](guiones.md) | el texto y el storyboard | `guion.md`, `guion-vo.txt` |
| **Productor** | el guion aprobado, la skill de formato | el montaje | lo que diga [director-video](../director-video/SKILL.md) |
| **Empaquetador** | el vídeo final, [empaquetado.md](empaquetado.md) | 3 títulos, 3 miniaturas, descripción | `publicar/paquete.json`, miniaturas |
| **Analista** | las métricas, [analitica.md](analitica.md) | veredictos y ≤ 3 reglas por ronda | `metricas`, `reglas[]` (vía `canal.mjs`) |

**Los datos propios mandan sobre la guía genérica** (también sobre esta skill), pero nunca sobre [politicas.md](politicas.md). Si trabajas con subagentes en paralelo, **cada uno es dueño de sus archivos**: dos agentes que escriben el mismo JSON se pisan, y `canal.json` lo escribe siempre `canal.mjs`.

## 4. El enrutador: qué habilidad produce cada nicho

| Si el nicho es… | Habilidad | Formato |
|---|---|---|
| ciencia «¿qué pasaría si?», curiosidades, misterio, historia, listas, finanzas contadas como historia | [video-narrado](../video-narrado/SKILL.md) | voz en off + gráficos, 3D, archivo; Short y largo con capítulos |
| actualidad de un sector | [video-noticias](../video-noticias/SKILL.md) | short editorial de 7 beats |
| proceso satisfactorio con reveal, sátira generada | [video-ia-viral](../video-ia-viral/SKILL.md) | clips generados, ASMR o canción |
| dibujo que cuenta, personajes animados | [motion-graphics](../motion-graphics/SKILL.md) (+ la voz de video-narrado) | trazos, 2D y 3D |
| vídeo para negocios de terceros | [agencia-video](../agencia-video/SKILL.md) | lo que pida el cliente, con su marca |

El detalle (formatos, riesgos y lo que falta en el motor) está en cada ficha de [nichos/](nichos/README.md). **Un nicho nuevo es un archivo nuevo**, como una marca: no se toca el motor ni esta skill.

## 5. La puerta de políticas, en una línea por regla

1. **Inauténtico**: nada de plantilla con variables en masa; objeto y mundo propios por pieza (`canal.mjs revisar`).
2. **Reutilizado**: ni clips, ni películas, ni recopilatorios ajenos, aunque haya permiso.
3. **IA realista**: se marca siempre (`etiquetaIA: marcar`); nuestro render borra las credenciales C2PA, así que se declara a mano.
4. **Personas, voces y marcas reales**: no, salvo el propio usuario con su consentimiento.
5. **«Hecho para niños»**: se declara con honestidad; cambia los anuncios y los comentarios.
6. **Temas sensibles**: sin consejo personal de salud, dinero o derecho; nunca una persona IA que «es experta».
7. **Metadatos**: la miniatura y el título prometen lo que el vídeo da.

Los nichos vetados están en [nichos/README.md](nichos/README.md). La lista completa, en [politicas.md §9](politicas.md).

## 6. Comandos

```bash
node manuales/youtube-channel/scripts/canal.mjs nuevo <canal> --nicho <id>
node manuales/youtube-channel/scripts/canal.mjs idea <canal> --titulo "…" --objeto "…" --categoria "…" --puntos 5,4,4,5,3,5 --fuentes url1,url2
node manuales/youtube-channel/scripts/canal.mjs tablero <canal>
node manuales/youtube-channel/scripts/canal.mjs pieza <canal> --nueva --idea I001 --proyecto NNN --formato short-60
node manuales/youtube-channel/scripts/canal.mjs pieza <canal> P001 --estado guion --si
node manuales/video-narrado/scripts/revisar-guion.mjs proyectos/NNN/guion-vo.txt --formato short-60
node manuales/youtube-channel/scripts/canal.mjs paquete proyectos/NNN/publicar/paquete.json
node manuales/youtube-channel/scripts/canal.mjs medir <canal> <tabla-de-datos.csv>
node manuales/youtube-channel/scripts/canal.mjs revisar <canal>
```

`--fecha AAAA-MM-DD` fija el «hoy» de cualquier orden (útil para cargar métricas atrasadas). `canal.mjs prueba` se comprueba a sí mismo en una carpeta temporal.

`canales/<canal>/` es **zona del usuario** (como `proyectos/` y las marcas): no sale con el producto ni se sube a un repo público.

## 7. Cómo respondes al usuario

1. **Diagnóstico seco** primero (qué hay, qué falta, qué riesgo), después la cifra con su rango y su fuente, y al final **3 pasos concretos** con el comando de cada uno.
2. **Nunca prometas** vistas, ingresos ni plazos. Da horquillas, di de dónde salen y qué las movería ([monetizacion.md §3](monetizacion.md)).
3. Lo que cuesta dinero (voz, generación, herramientas de pago) se dice **con su coste antes** y espera el sí.
4. Si el usuario pide algo de la lista de vetados o que cruza una política, dilo claro, explica qué sanción arriesga (normalmente el canal entero) y ofrece la versión que sí se puede hacer.
5. Al terminar una tanda: `canal.mjs tablero <canal>` y qué toca después.

## 8. Lo que todavía no hace el sistema (propuestas aparte)

- **Composición de miniatura** reutilizable (1280×720, fondo del vídeo sin subtítulos, texto en zona segura): hoy se hace una `MiniaturaNNN` por proyecto.
- **Muñecos riggeados** (2D y como pieza de `escena3d`) para canales con mascota o personajes.
- **`revisar-final`**: duración por plataforma, LUFS, negros, congelados y saltos inesperados antes de subir.
- **Alineación guion-Whisper** para subtítulos exactos en piezas largas.
- **API de YouTube Analytics** con permiso del usuario (la clave la escribe él en `.env`), para no cargar el CSV a mano.
