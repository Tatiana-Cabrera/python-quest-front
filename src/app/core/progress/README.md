# Cuentas, progreso y métricas

## Reglas del juego
- Cada jugador tiene su cuenta (`/registro`) y su propio avance. Al entrar con otra cuenta se ve el avance de esa cuenta.
- Un jugador nuevo entra con XP 0, **ninguna misión completada** y solo la **Misión 1** disponible. Las demás se desbloquean al completar la anterior.
- Una misión se completa al cumplir el desafío de su juego (cruzar y abrir el cofre, sobrevivir los ataques, etc.).
- XP = suma de las recompensas de las misiones completadas (solo la primera vez). Cada 500 XP sube un nivel.
- Estrellas (1 a 3): ★ misión completada · ★ desafío extra del juego · ★ máximo 1 intento fallido de código. Se conserva la mejor.
- Entrar por URL a un reto bloqueado (`/reto-tres`) o sin sesión (`/menu`) redirige (`mission.guard.ts`, `auth.guard.ts`).

## Piezas
| Archivo | Función |
|---|---|
| `core/auth/auth.service.ts` | Cuentas locales: registro, login, logout y sesión. Clave con hash SHA-256 + sal. |
| `core/auth/auth.guard.ts` | `authGuard` (exige sesión) y `guestGuard` (quien ya entró va al mapa). |
| `missions.catalog.ts` | Catálogo fijo: títulos, XP, ruta e insignia de cada misión. |
| `progress.model.ts` | `PlayerProgress`: lo único que se guarda (misiones completadas + racha). |
| `progress.service.ts` | Estado reactivo; deriva XP, nivel, desbloqueos y logros. Recarga al cambiar de jugador. |
| `progress.repository.ts` | Contrato de persistencia (abstracto y asíncrono). |
| `user-progress.repository.ts` | **Implementación actual:** una clave por jugador en `localStorage`. |
| `session-progress.repository.ts` / `local-progress.repository.ts` | Alternativas sin cuentas (por visita / compartido). |
| `http-progress.repository.ts` | Implementación lista para el backend (inactiva). |
| `core/metrics/*` | Intentos, errores, ayudas, tiempos y encuesta; exportables a CSV desde el perfil. |

## ⚠️ Seguridad mientras no haya backend
Las cuentas viven en el navegador. La clave se guarda con hash y sal, pero **no es seguridad real**:
cualquiera con acceso al navegador puede copiar o borrar los datos. Sirve para que cada jugador
conserve su avance y para las pruebas con usuarios.

## Conectar el backend
1. En `app.config.ts` agrega `provideHttpClient(withFetch())`.
2. Cambia `UserProgressRepository` por `HttpProgressRepository` (y crea un `HttpMetricsRepository` con la misma forma).
3. En `AuthService`, reemplaza los cuerpos de `register()`, `login()` y `logout()` por llamadas HTTP.
4. API sugerida (el usuario sale del token de sesión):
   - `GET /api/progress` → `PlayerProgress` · `PUT /api/progress` · `DELETE /api/progress`
   - `GET/PUT /api/metrics`
5. Con cookies de sesión en el servidor, se puede volver a `RenderMode.Prerender` en `/login` y `/registro` (ver `app.routes.server.ts`).

Recomendación: que el servidor valide que una misión solo se complete si la anterior ya lo está;
el cliente nunca debe ser la única barrera.

## Variables del plan de evaluación (Tabla 2) y dónde se miden
| Variable | Medida | Dónde |
|---|---|---|
| Efectividad | misiones completadas, intentos | `completed`, `runs`, `failedRuns` |
| Eficiencia | tiempo por tarea, ayudas | `codeSolvedMs`, `completedMs`, `helpRequests` |
| Errores | de código y de comprensión | `failedRuns`, `constantErrors` |
| Satisfacción | cuestionario breve | modal de encuesta (3 preguntas + comentario) |
| Aprendizaje | prueba previa y posterior | **no implementado** |
