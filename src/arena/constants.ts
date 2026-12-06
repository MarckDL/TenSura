// Valores de balance de la simulación en tiempo real. Ajustables sin tocar la lógica.
export const GRAVITY = 2200; // px/s²
export const JUMP_VELOCITY = -620; // px/s
export const DODGE_MS = 280;
export const DODGE_INVULN_MS = 220;
export const DODGE_COOLDOWN_MS = 700;
export const DODGE_SPEED = 640; // px/s (≈180 px de recorrido)
export const ATTACK_MS = 350;
export const ATTACK_HIT_AT_MS = 120;
export const ATTACK_RANGE = 70; // px
export const ATTACK_REACH_Y = 60; // px: saltar por encima evita el golpe cuerpo a cuerpo
export const FLOOR_Y = 400; // y por defecto de un actor recién creado
export const MAX_DT_MS = 100; // evita atravesar enemigos tras un tirón de CPU
export const MAX_STAT = 1e9;

export const moveSpeed = (spd: number): number => 160 + Math.min(spd, 100) * 1.5;

// Aliados (compañeros): comportamiento fijo, sin definición por aliado.
export const ALLY_AGGRO_RANGE = 600;
export const ALLY_ATTACK_RANGE = 55;
export const ALLY_ATTACK_COOLDOWN_MS = 900;
export const ALLY_FOLLOW_DISTANCE = 150;
