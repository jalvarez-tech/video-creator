# Analítica — medir, sentenciar y aprender

> **Los datos propios mandan sobre cualquier guía, esta incluida.** Pero un dato no es una regla: un vídeo que funcionó puede deberse a la hora, al tema o a la suerte. Aquí se mide cada pieza a su tiempo, se le da un veredicto y solo se sacan reglas cuando **varias piezas** dicen lo mismo. Cada regla lleva fecha y caduca.

---

## 1. Qué mirar y dónde

En Studio: *Analytics* del canal o del vídeo, y *Avanzado → Exportar* para el CSV.

| Métrica | Short | Largo | Qué te dice |
|---|---|---|---|
| **Visto (frente a deslizado)** | **la principal** | — | si el fotograma 0 y el primer segundo convencen |
| **Porcentaje medio visto** | sí (puede pasar de 100 % con el bucle) | sí | si el guion sostiene |
| **CTR de impresiones** | poco útil | **la principal** | si título y miniatura venden |
| **Duración media de visualización** | sí | sí | con la duración, la retención real |
| **Retención a los 30 s** | — | sí | si el gancho cumple lo que prometió la miniatura |
| **Curva de retención** | sí | sí | **dónde** se van: un escalón = un problema concreto |
| **Suscriptores por pieza** | sí | sí | si la pieza construye canal o solo suma vistas |
| **Fuentes de tráfico** | feed de Shorts | búsqueda, sugeridos, exploración | de dónde viene y qué empaquetado toca |
| **RPM** | sí | sí | lo que llega de verdad por cada mil vistas ([monetizacion.md §3](monetizacion.md)) |

## 2. El veredicto

**Nunca antes de 3 días**: el porcentaje visto y las vistas suben durante la primera semana. Se mide a los **3, 7 y 28 días** (`canal.mjs medir` guarda cada medición con los días desde la publicación).

**Short** (con *visto frente a deslizado*):

| Veredicto | Umbral inicial | Qué se hace |
|---|---|---|
| **REVENTÓ** | > 85 %, o vistas ≥ 3 veces la mediana del canal | candidata a parte 2 (con objeto nuevo) o a vídeo largo |
| **NORMAL** | 70-85 % | se mira la curva: ¿qué segundo pierde gente? |
| **FALLÓ** | < 70 %, o se estancó antes de los 3 días | fotograma 0 o gancho: ¿se entendía la premisa en 1 s? |

**Largo:**

| Métrica | Malo | Normal | Alto |
|---|---|---|---|
| CTR | < 5 % | 5-10 % | > 10 % (12-15 % sostenido es excelente) |
| Porcentaje medio visto | < 35 % | 35-50 % | > 50 % |
| Retención a 30 s | < 60 % | 60-75 % | > 75 % |

Son **puntos de partida** sacados de lo que comparten creadores, no cifras oficiales. Con **10 piezas** publicadas, los umbrales se recalibran con la **mediana del propio canal**: una pieza es buena si supera la mediana, no si supera un número de blog.

**Lectura de la curva** (lo que más enseña):
- caída en los primeros 5-10 s → el gancho no cumple la miniatura o el título;
- escalón a mitad → una sección floja o un cambio de tema: ahí iba un re-enganche;
- caída al final antes de tiempo → el cierre se anunció demasiado pronto («y para terminar…»);
- **subida** en un punto → algo que la gente vuelve a ver: ese es el material de un Short.

## 3. Reglas del canal (aprendizajes)

Las reglas viven en `canal.json` (`reglas[]`) y las lee el guionista antes de escribir. Se añaden con `canal.mjs regla`.

| Norma | Por qué |
|---|---|
| **Nunca una regla de un solo vídeo**: hacen falta **n ≥ 2** piezas que la apoyen (mejor 3) | evita confundir suerte con causa |
| **Máximo 3 reglas nuevas por ronda** de medición | lo que no se puede aplicar a la vez no se aprende |
| Cada regla lleva **n**, **fecha** y **caducidad** (90 días por defecto) | el algoritmo y el público cambian; una regla vieja se revisa, no se hereda |
| Si una regla nueva **contradice** una vieja, **se corrige la vieja** en vez de añadir otra | el archivo de reglas no puede decir dos cosas |
| Una regla se escribe como **acción comprobable** («el fotograma 0 enseña el objeto entero»), no como opinión («mejores ganchos») | si no se puede comprobar en la siguiente pieza, no es una regla |
| Los datos propios **mandan** sobre la guía genérica, pero no sobre las [políticas](politicas.md) | una regla que pide repetir objeto o plantilla no se aplica |

## 4. Auditoría de canal

Cuando el usuario pide «revisa mi canal» (propio o de un cliente), primero los datos y después la opinión.

**Entradas (8):** nicho · suscriptores · vídeos largos · Shorts · antigüedad del canal · enlace · CTR por vídeo (el peor, el medio y el mejor) · retención por vídeo. Sin las dos últimas, la auditoría se marca como **estimada** y se dice en la cabecera.

**Salida:**
1. **Contenido y estrategia**: qué se publica, qué rinde y qué no (con cifras), duración media, SEO, miniaturas, pantallas finales, CTA, coherencia con la promesa del canal.
2. **Los 5 problemas** más caros (aunque haya veinte), cada uno con la cifra que lo demuestra.
3. **Recomendaciones** por área: contenido, SEO, miniaturas e identidad, interacción y estrategia.
4. **Plan de acción**: corto (1-3 meses), medio (3-6) y largo (6-12).
5. **Puntos fuertes** y un **resumen de 3 prioridades**.

Revisa también las [políticas](politicas.md): una auditoría que no avisa de propiedad intelectual ajena, de una plantilla en masa o de un «hecho para niños» mal declarado no sirve.

## 5. Avance hacia la monetización

`canal.mjs tablero` enseña el avance con los umbrales que tocan por fecha ([monetizacion.md §2](monetizacion.md)): suscriptores, horas de visualización pública en 12 meses y vistas válidas de Shorts en 90 días. Se actualiza con:

```bash
node manuales/youtube-channel/scripts/canal.mjs medir <canal> --ypp --suscriptores 812 --horas 1530 --vistas-shorts 2400000
```

## 6. Cómo se cargan las métricas

- **CSV de Studio** (*Analytics → Avanzado → Exportar → CSV*, la «Tabla de datos»): `canal.mjs medir <canal> <archivo.csv>` casa cada fila con su pieza por el **ID del vídeo** (sale de la URL guardada al publicar) o por el título exacto. Entiende las cabeceras en español y en inglés.
- **A mano** (lo que el usuario lee en la app): `canal.mjs medir <canal> <pieza> --visto 82 --vistas 5400 --ctr 6.1 --retencion 41 --suscriptores 12`.
- **API de YouTube Analytics**: solo con permiso explícito del usuario y una clave que escribe él. La métrica *visto frente a deslizado* puede no estar en la API.

Después de medir, `canal.mjs tablero` enseña los veredictos y `canal.mjs revisar` avisa de reglas sin apoyo o caducadas.
