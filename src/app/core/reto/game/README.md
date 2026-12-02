# Minijuegos de los retos

Cada reto tiene un videojuego distinto. Todos implementan `RetoGame` (`reto-game.ts`); el
editor, el evaluador, las pistas y el progreso son comunes (`reto-base.ts`).

| Reto | Archivo | Qué se juega | Controles |
|---|---|---|---|
| 1 | `platformer-game.ts` | Cruzar el puente reparado, recoger gemas y abrir el cofre | ← → caminar · Espacio saltar |
| 2 | `shield-game.ts` | Escudo triangular contra las bolas de fuego de un enemigo (8 ataques, 3 vidas) | Mantener Espacio |
| 3 | `portal-game.ts` | Portales de colores: cada uno lleva a la plataforma de su mismo color; el cofre está en la verde | ← → · Espacio frente a un portal |
| 4 | `seal-game.ts` | Pergamino de sellado: 4 sellos con preguntas sobre el prisma (volumen, caras, aristas, vértices) | ← → elegir · Espacio, o tocar la opción |
| 5 | `shooter-game.ts` | Lanzar esferas de energía a 12 bugs que avanzan por 3 carriles (3 vidas) | ↑ ↓ carril · Espacio disparar |

Estrellas: 1 por completar + 1 por el desafío extra del juego (`bonusEarned`) + 1 por máximo 1 intento fallido de código.

## Ajustar la dificultad
- Reto 2: arreglo `schedule` (cuándo y qué tan rápido sale cada bola) y constantes de sobrecalentamiento en `update()`.
- Reto 3: posiciones de plataformas y portales (`platforms`, `portals`).
- Reto 4: preguntas en `seals` (texto, opciones, respuesta y pista al fallar).
- Reto 5: arreglo `wave` (momento, carril, vida y velocidad de cada bug) y `cooldownFrames`.

## Agregar un juego nuevo
1. Crea una clase que extienda `BaseGame` e implemente `summary`, `bonusEarned`, `reset`, `update` y `render`.
2. En el `.ts` del reto, usa `createGame: () => new MiJuego()`.
3. En el `.html` del reto, agrega los botones táctiles que necesite (`press('accion', true/false)`).
