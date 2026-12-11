---
id: proceso-satisfactorio
nombre: Proceso satisfactorio con reveal (limpieza, construcción, objeto imposible, ASMR)
formatos: [short-micro, short-60]
habilidad: video-ia-viral
ypp: riesgo
nota: 6
riesgos: [plantilla, ia-realista-sin-etiqueta, derechos-del-diseno, imitar-creador]
---

# Proceso satisfactorio con reveal

> Un estado inicial feo o raro, un proceso por etapas y una recompensa al final: una alfombra que se limpia y revela un dibujo, una obra en *timelapse*, un objeto icónico hecho de un material imposible. Engancha por la «ansiedad de ver el final» y por el sonido. **Alcance alto, monetización frágil**: es el tipo de pieza que más se produce en masa con plantillas.

## Formatos
| Formato | Duración | Estructura |
|---|---|---|
| Short micro | 10-20 s | estado inicial → 2-3 etapas → reveal, en un solo plano o casi |
| Short largo | 30-65 s (TikTok > 60 s) | 4-7 clips encadenados, una etapa por clip, **el reveal en su propio clip**, cierre que vuelve al estado inicial (bucle) |

Medidas de referencia: objeto imposible, montaje de 30-40 s con planos de ~0,9 s y reveal a mitad y al final; construcción, clips de 8-10 s con la forma reconocible antes de 2 s; limpieza, diseño oculto ≥ 70 % en el fotograma 0.

## Cómo se produce
- **Habilidad:** [video-ia-viral](../../video-ia-viral/SKILL.md), con la familia descrita en [proceso-con-reveal.md](../../video-ia-viral/proceso-con-reveal.md) (9:16, cámara fija o macro, sin texto ni voz, audio diegético).
- **Imagen:** un clip generado por etapa (prompt corto en inglés + negativo); continuidad con imagen de partida o el último fotograma del clip anterior.
- **Audio:** el ASMR nativo del clip **se conserva y se refuerza** con SFX medidos ([diseno-sonoro](../../diseno-sonoro/SKILL.md)); música solo si aporta y con licencia.

## Gancho y empaquetado
- **Fotograma 0:** el estado inicial más feo o raro (barro, césped salvaje, una estantería vacía).
- **Texto:** ninguno dentro del clip; como mucho un rótulo breve añadido en el montaje.

## Monetización
- Alcance alto en Shorts, TikTok y Facebook; RPM bajo de Shorts. Sirve como **escaparate para servicios** ([agencia-video](../../agencia-video/SKILL.md)) más que como canal de anuncios.

## Riesgos y defensas
| Riesgo | Defensa |
|---|---|
| Plantilla en masa con variables (lo que la política llama inauténtico) | series con criterio, cada pieza con objeto, lugar y material distintos; montaje y sonido propios; nada de tandas de permutaciones |
| IA realista sin etiqueta («que no parezca IA») | etiqueta de contenido sintético siempre ([politicas.md §3](../politicas.md)): nuestro render borra las credenciales C2PA del clip y hay que marcarlo a mano |
| Diseños con derechos (personajes, logos, coches de marca) | diseños, objetos y marcas inventados |
| Imitar el formato de un creador concreto | el arco es genérico; el lugar, la persona y el estilo, propios |

## Ideas de arranque (categorías y objetos)
- Limpieza con diseño oculto propio; construcciones en miniatura; objetos cotidianos hechos de un material raro (inventados, no de marca); restauración de objetos genéricos.

## Lo que falta en el motor
- Una **puerta de reveal** que compare el fotograma 0 con el final del clip (cuánto del resultado se ve ya al empezar).
- Control del último fotograma en la generación para encadenar etapas.
