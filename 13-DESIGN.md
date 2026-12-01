# NIGHT SHIFT AT THE STAR DEPOT — GDD (Mafalda / mafiConstruct)
Decisión registrada por el worker Estudio, 1 dic 2026. Hueco de catálogo elegido: puzzle.

## Fantasía
Sos la encargada del turno noche del Depósito de Estrellas: un almacén en el cielo donde
llegan estrellas sueltas en cajas y hay que montar las constelaciones del pedido antes del amanecer.
Cada noche = un pedido (nivel). Entre niveles, notas del encargado anterior (historia por cartas).

## Mecánica central (una, clara)
Tablero cuadriculado (el cielo). Te dan piezas-constelación (formas de 3-6 estrellas unidas por líneas,
como tetrominós con grafo). Tenés que colocarlas en el tablero cumpliendo restricciones:
- Las estrellas no se pueden superponer.
- Algunas celdas del cielo ya tienen "estrellas fijas" (faro, luna) que actúan de ancla:
  ciertas piezas deben conectar con ellas (su estrella marcada debe caer en la celda ancla).
- Se puede rotar (R) y espejar (F) cada pieza.
Objetivo: colocar todas las piezas del pedido sin violar restricciones. Sin timer (puzzle puro);
la tensión viene del espacio y las anclas. Undo ilimitado (Z). Pista opcional (H, limitada por noche).

## Progresión (12 noches, como Low Tide apunta a 12)
N1-3: tutorial orgánico (1-2 piezas, sin anclas → anclas → espejo).
N4-6: tableros más grandes, piezas de 4-5 estrellas, anclas múltiples.
N7-9: "nebulosas" (celdas prohibidas), piezas de 6, tableros más densos. Se descartó la
pieza señuelo como puzzle de unicidad: medido 0/60 niveles bien formados a 46-62% de densidad
(los packings tienen muchas soluciones; dejar fuera otra pieza casi siempre también resuelve).
Condición de victoria: colocar todas las piezas legalmente; multi-solución aceptada por diseño.
El desafío escala por densidad, anclas y nebulas (generador con backtracking: 100/100 niveles
generados y solubles en 6x6/7x6/8x7, test gen2-rate.mjs).
N10-12: combinación de todo + pedidos narrativos (la constelación final es la historia).
Generador de niveles con solución garantizada (colocar primero, ocultar después) + verificador de unicidad por solver.

## Historia (cartas entre noches, ~60-90 palabras cada una, EN)
El turno noche existe porque las constelaciones se "desgastan": la gente deja de mirarlas.
Las notas del encargado anterior (Cass) cuentan por qué se fue; la última noche resuelve.
Tono: tranquilo, melancólico, humor de almacén. Sin datos de nadie real.

## Arte
Pixel art propio, paleta nocturna coherente con Low Tide (azules profundos + dorados de estrella).
Piezas como grafos de estrellas conectadas por líneas tenues; tablero con retícula sutil;
UI de almacén (cajas, etiquetas de pedido, lámpara). Todo generado por código (canvas offscreen) → sin assets ajenos.

## Audio
Música original: loop generativo por WebAudio (pads + arpegio suave, semillas por noche) — estilo Low Tide.
SFX por WebAudio: pick, place, rotate, snap-anchor, complete. Mute con M.

## Tech
Phaser 4.2.1 + Vite, build estático. ES modules. Teclado completo (foco dentro del embed, como regla itch).
Español no: juego en inglés (regla del estudio). Repo GitHub mafiConstruct + itch propio al cerrar.

## Calidad (bara x20)
Solver de unicidad testeado headless; harness puppeteer para recorrer las 12 noches por bot
(diagnóstico, no prueba de diversión); capturas etiquetadas; README con controles y dev-log honesto.
