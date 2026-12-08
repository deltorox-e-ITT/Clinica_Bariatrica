# Recorrido interactivo · Unidad Clínica Bariátrica

Página para la exposición final de **Instrumentación Biomédica** (ITT · 7-A).

## Cómo abrirla
Doble clic en **`index.html`**. Funciona en Chrome o Edge **sin internet**.
Para la exposición, presiona **F11** para pantalla completa.

## Cómo se usa
| Acción | Cómo |
|---|---|
| Ver una ruta | Botones de abajo (consulta, quirófano, RPBI, personal limpio, evacuación) |
| Todas las rutas seguidas | **▶ Recorrido completo** |
| Caminar por la clínica | **🎮 Caminar libre** o teclas `W A S D` / flechas (`Q`/`E` de lado) |
| Ficha de una sala (equipo y costos) | Clic en la sala en el plano |
| Teletransportarse | Clic en el plano (en modo libre) |
| Cambiar el plano | **Plano: original / limpio** |
| Resumen de costos, normas y dimensiones | **📊 Resumen** o tecla `R` |
| Pausa | `Espacio` |

## Guion sugerido (10 min)
1. **Plano y rutas (≈3 min):** Recorrido completo, o ruta por ruta: consulta → quirófano → personal limpio → RPBI → evacuación.
2. **Equipamiento (≈3 min):** clic en Quirófano, Recuperación, Hospitalización y Consultorio para mostrar las fichas.
3. **Preinstalación (≈2 min):** clic en Suministro eléctrico y Central de gases.
4. **Mantenimiento y cierre (≈2 min):** 📊 Resumen.

## Para modificarla con Claude Code
Abre esta carpeta con Claude Code; las instrucciones están en `CLAUDE.md`.
Después de cualquier cambio en `src/`, ejecuta:
```
python construir.py
```

## Contenido
- `index.html`: la página final.
- `src/`: código fuente (datos, motor y plantilla).
- `assets/plano.jpg`: plano digitalizado.
- `docs/`: documento final, lineamientos y guía de preguntas para la defensa.
