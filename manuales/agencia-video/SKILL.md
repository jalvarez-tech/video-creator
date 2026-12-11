---
name: agencia-video
description: Vender vídeo a negocios con el motor: los ingresos que llegan antes que la monetización de plataforma. Cubre el catálogo de servicios (explicador sin rostro, marca personal y testimonios, reels de producto, local o propiedad, motion graphics y 3D, avatar, piezas IA) con su coste unitario real y la skill que produce cada uno, más la reingeniería de un estilo de referencia a un preset propio. También la captación (lista de 20, auditoría de 4 preguntas, muestra gratuita en menos de una hora, mensaje que envía el usuario), la propuesta de una página con 3 paquetes y la marca del cliente, el cobro por adelantado, las condiciones (revisiones, derechos, consentimiento, aviso de IA) y la entrega recurrente. Úsala cuando se pida conseguir clientes, montar una agencia o un servicio de vídeo, cotizar, hacer una propuesta, una muestra para un negocio o replicar el estilo de un vídeo para un cliente. Disparadores: «agencia», «clientes», «cotiza», «propuesta», «muestra gratis», «vender vídeos», «servicio de edición».
---

# agencia-video — vender lo que el motor ya hace

> **El primer dinero casi nunca viene de AdSense: viene de un negocio que necesita vídeo cada semana y no tiene tiempo de hacerlo.** Esta skill convierte el motor en un servicio: qué se vende, cuánto cuesta producirlo, cómo se consigue el cliente, cómo se propone y cómo se entrega sin perder la calidad que lo hace vendible.

Las piezas las producen las skills de siempre; aquí está el negocio alrededor. Los canales propios ([youtube-channel](../youtube-channel/SKILL.md)) hacen de **portafolio**.

---

## 1. El catálogo (1 servicio = 1 skill que ya existe)

| Servicio | Qué recibe el cliente | Quién lo produce | Nivel del doctor |
|---|---|---|---|
| **Explicador sin rostro** | reel 9:16 de un tema de su sector, con voz, gráficos y subtítulos | [video-narrado](../video-narrado/SKILL.md) o [video-noticias](../video-noticias/SKILL.md) | 0 con su voz; 2 con voz generada |
| **Marca personal / testimonios** | su vídeo a cámara editado: sin silencios, subtítulos, zooms motivados, b-roll, SFX | [edicion-video](../edicion-video/SKILL.md) + [camara-avatar](../camara-avatar/SKILL.md) | 0 (1 con b-roll de archivo) |
| **Reels de producto, local o propiedad** | montaje con sus fotos y clips, textos, música | formato MONTAJE de [director-video](../director-video/SKILL.md) (`metraje-NNN.ts`) | 0 |
| **Motion graphics y 3D** | logo animado, teaser de producto, datos animados | [motion-graphics](../motion-graphics/SKILL.md) (escenas 3D incluidas) | 0 |
| **Avatar que presenta** | un presentador con **la cara y la voz de quien lo autoriza** | HeyGen + [camara-avatar](../camara-avatar/SKILL.md) | 2 |
| **Piezas IA virales** | reel generado (humor, campaña) | [video-ia-viral](../video-ia-viral/SKILL.md) | 2 o un generador conectado |

**No se vende** (o no todavía): clips de pódcast con reencuadre automático (falta seguir a quien habla), «UGC» con actores IA presentados como clientes reales (es un **testimonio falso**) y paquetes de cientos de piezas al mes de la misma plantilla (no lo sostiene el render con calidad y el canal del cliente arriesga la política de contenido inauténtico).

Las skills de un **vertical** del estudio (por ejemplo, un formato propio para un sector ya trabajado) se ofrecen como servicio estrella: son lo más probado.

## 2. El coste unitario (antes de poner precio)

Por servicio, una fila en la propuesta interna:

| Partida | Cómo se mide |
|---|---|
| Voz de pago | caracteres del guion (`revisar-guion.mjs` los da) × la tarifa del plan |
| Generación de imagen o vídeo | n.º de generaciones (con 2-3 intentos por plano bueno) × precio |
| Avatar | minutos × tarifa |
| B-roll | 0 con Pexels; licencia si es de pago |
| **Tiempo** | horas de dirección y revisión por pieza (lo que más cuesta) |
| Render | ~minutos de máquina por pieza y **disco** (cada render deja varios GB temporales) |

**Precio = cuota mensual por un número de piezas + precio por pieza extra**, siempre por encima de (coste directo + horas × tu tarifa) con margen. La capacidad real manda: con el pipeline de calidad (fotograma → 720p → final), un estudio de una persona sostiene **decenas** de piezas al mes, no cientos. Vende calidad y constancia, no volumen.

## 3. Reingeniería de un estilo (cuando el cliente trae una referencia)

1. **Referencias sin saltarse normas:** mejor 3 del mismo estilo que 1. Se ven con `/watch` o en el navegador; nada de APIs internas ni de descargas que prohíban los términos. **Nada de la referencia se publica**: solo se miden sus reglas.
2. **Medir:** `ffprobe` · cortes y duración de plano · un fotograma por corte · `transcribir.mjs --palabras` · SFX (`sfx.mjs medir`) · LUFS · colores HEX · letras (o la más parecida con licencia libre).
3. **Ficha del estilo** (en los artefactos del proyecto): **reglas fijas** (paleta, letras y tamaños, subtítulos, plano medio, transiciones, SFX por evento, estructura) · **variables** (textos, pasos, b-roll) · **lo que no se iguala** (voz, música, recursos con licencia) y su alternativa. Se acuerda con el usuario antes del código.
4. **Traducir al motor:** una marca (`remotion/src/marcas/<cliente>.ts`, copiada de `ejemplo.ts`), un plan como datos con su molde y, solo si sirve a todos, una pieza nueva en `motor/`.
5. **Recrear y comparar** con contenido propio: hoja lado a lado en los mismos instantes, lista de diferencias, corregir, repetir. Validadores, `still`, 720p.
6. **Guardar el estilo** como preset del estudio (zona del usuario) con su checklist de entrega. Se aplica con «edita [material] con el estilo [nombre]».

## 4. Captación

1. **Nicho de clientes** (inmobiliarias, restaurantes, clínicas, gimnasios, tiendas…): uno a la vez.
2. **Lista de 20** negocios que **publican poco o mal**, sacada con búsqueda web y sus perfiles públicos. Nada de raspar redes. Se guarda en la zona del usuario (son datos de terceros).
3. **Auditoría de 4 preguntas** por negocio: ¿con qué frecuencia publica? ¿usa subtítulos y gancho? ¿el formato es el de la plataforma (9:16)? ¿hay una llamada a la acción?
4. **Muestra gratuita en menos de 1 hora** con un estilo ya aprobado y material público del negocio. Es **privada**: se le envía a él, no se publica.
5. **Mensaje** corto y personal: su nombre y una observación concreta, el vídeo adjunto («te lo regalo; si no te encaja, quédatelo»), **una sola pregunta** («¿te interesa recibir N así al mes?»). **Lo envía el usuario**, uno a uno: nunca DM automatizados (lo prohíben los términos de las plataformas).
6. **Seguimiento:** anotar respuesta; recordatorio a los 3-4 días; cerrar a los 7.

Embudo de referencia: **20 contactos → ~3 respuestas → ~1 cliente**. Es orientativo: mide el tuyo.

## 5. La propuesta (una página, con la marca del cliente)

La plantilla está en [propuesta.md](propuesta.md). Cinco bloques:

1. **Diagnóstico**: 3 datos observados de su contenido actual.
2. **La muestra**: el vídeo que ya le hiciste, enlazado.
3. **Tres paquetes** en columnas, el del medio marcado como recomendado: piezas al mes, estilos, extras, plazo. Precio claro, **por adelantado**, y el de la pieza extra.
4. **Cómo trabajamos**: qué material aporta, cuándo se entrega, **cuántas revisiones** entran.
5. **Un solo siguiente paso**: elegir paquete o una llamada de 15 minutos.

**Condiciones que van siempre** (y que suelen faltar):
- **derechos**: música y b-roll con licencia comercial; el cliente garantiza que tiene derechos sobre lo que aporta;
- **consentimiento** de imagen y voz de quien sale (y por escrito si hay avatar o voz clonada);
- **aviso de IA** donde haya contenido generado realista;
- **propiedad de los archivos** y uso permitido;
- **nunca se prometen** vistas, seguidores ni ventas: se venden piezas, plazos y revisiones.

La propuesta se puede producir como página con la marca del cliente (HTML, o PDF desde ella). Si el cliente está en un sector regulado (salud, finanzas), cada afirmación de sus vídeos se revisa con él.

## 6. Entrega recurrente

1. **Alta**: archivo de marca del cliente, su carpeta de material, calendario del mes y una ficha de cliente en la zona del usuario.
2. **Por lotes semanales** con las puertas de siempre (artefactos, validadores, frames enseñados, 720p, final).
3. **Registro** de cada pieza entregada (fecha, formato, enlace, métricas si las comparte) para el informe mensual.
4. **Informe mensual corto**: qué se entregó, qué rindió mejor, qué se propone el mes siguiente. Es lo que renueva el contrato y lo que justifica subir de paquete.

## 7. Cómo respondes

- Cotización: primero el **coste unitario** (§2), después los 3 paquetes con margen, y la capacidad real del mes.
- Muestra: un estilo ya aprobado y el material público del negocio; se enseñan frames antes de exportar.
- Mensajes y propuestas: **borradores** para que el usuario los revise y los envíe él.
- Nunca inventes datos de resultados ni testimonios.
