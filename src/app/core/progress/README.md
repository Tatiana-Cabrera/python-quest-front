# Progreso del jugador

Cómo funciona el desbloqueo de misiones y cómo conectarlo a un backend.

## Reglas
- Cada visita nueva entra con XP 0, **ninguna misión completada** y solo la **Misión 1** disponible. Las demás se van desbloqueando al completar la anterior.
- Mientras no haya backend, el avance dura lo que dura la pestaña (`sessionStorage`): recargar con F5 no lo pierde, pero una visita nueva empieza de cero.
- Una misión se completa **al llegar al cofre** del reto. Eso desbloquea la siguiente.
- XP = suma de las recompensas de las misiones completadas (solo la primera vez). Cada 500 XP sube un nivel.
- Estrellas (1 a 3): ★ misión completada · ★ todas las gemas · ★ máximo 1 intento fallido. Se conserva la mejor.
- Entrar por URL a un reto bloqueado (`/reto-tres`) redirige a `/menu` (`mission.guard.ts`).

## Piezas
| Archivo | Función |
|---|---|
| `missions.catalog.ts` | Catálogo fijo: títulos, XP, ruta e insignia de cada misión. |
| `progress.model.ts` | `PlayerProgress`: lo único que se guarda (misiones completadas + racha). |
| `progress.service.ts` | Estado reactivo; deriva XP, nivel, desbloqueos y logros. |
| `progress.repository.ts` | Contrato de persistencia (abstracto y asíncrono). |
| `session-progress.repository.ts` | Implementación actual: `sessionStorage` (por visita). |
| `local-progress.repository.ts` | Alternativa: conserva el avance entre visitas (`localStorage`). |
| `http-progress.repository.ts` | Implementación lista para el backend (inactiva). |
| `mission.guard.ts` | Bloquea el acceso directo a retos no desbloqueados. |

## Conectar el backend
1. En `app.config.ts` agrega `provideHttpClient(withFetch())`.
2. Cambia `SessionProgressRepository` por `HttpProgressRepository` en el provider de `ProgressRepository`.
3. Implementa en la API (el usuario sale del token de sesión):
   - `GET /api/progress` → `PlayerProgress`
   - `PUT /api/progress` → guarda el objeto completo
   - `DELETE /api/progress` → reinicia

Ningún componente cambia. Recomendación: que el servidor valide que una misión solo se
complete si la anterior ya lo está; el cliente nunca debe ser la única barrera.
