// Valores de balance de la simulación en tiempo real. Ajustables sin tocar la lógica.
export const GRAVITY = 2200; // px/s²
export const JUMP_VELOCITY = -620; // px/s
export const DODGE_MS = 280;
export const DODGE_INVULN_MS = 220;
export const DODGE_COOLDOWN_MS = 700;
export const DODGE_SPEED = 640; // px/s (≈180 px de recorrido)
export const ATTACK_MS = 350;
export const ATTACK_HIT_AT_MS = 120;
export const COMBO_WINDOW_MS = 450; // tiempo tras un golpe para encadenar el siguiente
export const COMBO_MULTIPLIERS = [1, 1.15, 1.6]; // daño del 1.º, 2.º y 3.er golpe de la cadena
// Ataque básico mágico (J con flags.magicBasic): proyectil con daño mag×2 + BOLT_POWER − def.
export const BOLT_POWER = 8;
export const BOLT_MP_COST = 3;
export const BOLT_COOLDOWN_MS = 420;
export const BOLT_CHARGED_MULT = 1.5; // 3.er disparo seguido
export const BOLT_CHAIN_MS = 800; // ventana para encadenar disparos hacia el cargado
export const MAGIC_AUTO_RATIO = 1.2; // modo auto: mágico si mag ≥ str × 1,2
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

export const PROJECTILE_SPEED = 600; // px/s
export const PROJECTILE_TTL_MS = 1500;
export const PROJECTILE_HIT_X = 30; // px
export const MP_REGEN_PCT_PER_SEC = 0.03;
export const SUMMON_STAT_FACTOR = 0.5;
export const HEAL_ALLY_RANGE = 300; // px: radio de las curaciones que alcanzan a aliados
export const ALLY_CAST_RANGE = 450; // px: distancia a la que un aliado invocado lanza su habilidad
export const KITE_WALL_MARGIN = 80; // px: un enemigo a distancia no retrocede más cerca que esto del borde
export const KITE_MAX_MS = 4000; // retroceso continuo máximo antes de pasar a cuerpo a cuerpo
export const MAX_RESISTANCE = 0.9; // igual que el tope del combate por turnos
export const DEVOUR_RANGE = 90; // px
export const DEVOUR_HEAL_FRACTION = 0.1;


export const EXECUTE_THRESHOLD = 0.3; // vida del objetivo bajo la que actúa el bono de remate
export const ABSORB_MS = 1300; // pausa tras ganar con Depredador para ver cómo absorbe los restos

// DISEÑO PENDIENTE (no implementado): carriles de profundidad. ArenaActor.lane: 0|1|2 (por defecto 1); ↑/↓ cambian de carril (input nuevo upLane/downLane, W sigue saltando).
// Melee/proyectil solo alcanzan el mismo carril (comparar lane en canHit, resolveMelee y la colisión de proyectiles, que guardarían lane); áreas y strikeZone alcanzan todos.
// Dibujo: y += (lane - 1) * 28 y escala 1 ± 0,06; ordenar por lane para el solape. IA: pickTarget elige carril del objetivo, flankInput puede usar el carril libre.
// Riesgos: balanceBot (el bot necesitaría alinear carriles), todos los tests con y/FLOOR_Y y los datos de D1; por eso se deja para una pasada propia.
