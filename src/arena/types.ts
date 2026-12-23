import type { CombatElement, StatKey } from "../types/game";

export type ArenaInput = {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  dodge: boolean;
  skillSlot: 0 | 1 | 2 | 3 | null;
  devour: boolean;
  moveX?: number; // solo 3D: dirección analógica en el plano (manda sobre left/right)
  moveZ?: number;
  potionHp?: boolean; // Q
  potionMp?: boolean; // E
  potionCure?: boolean; // R (antídoto)
};

export type ActorStats = { hp: number; mp: number; str: number; mag: number; def: number; spd: number };

export type ActorSide = "player" | "enemy" | "ally";

export type ActorState = "idle" | "run" | "attack" | "dodge" | "hurt" | "dead";

// Una parte de una habilidad: lo que hace de verdad al lanzarse. Las híbridas tienen varias.
// Mecánicas de habilidad (ver data/skillMechanics.ts). Todas son opcionales: sin ellas la parte se comporta como antes.
export type PartMech = {
  pierce?: number; // projectile: enemigos extra que atraviesa
  count?: number; // projectile: proyectiles por lanzamiento (ráfaga)
  blastPx?: number; // projectile: explota al impactar y daña a los enemigos en este radio
  blastMult?: number; // fracción del poder que hace la explosión
  arc?: "front"; // area: solo hiere por delante (cono o línea según rangePx)
  chain?: number; // area: saltos extra a enemigos cercanos
  chainRangePx?: number;
  drain?: number; // fracción del daño causado que te cura
  field?: { durationMs: number; tickMs: number; follow?: boolean; aheadPx?: number }; // area: campo persistente; power es por tick
  dashPx?: number; // area: embestida; hiere a lo largo del recorrido
};

export type ArenaPart = PartMech & {
  kind: "projectile" | "area" | "heal";
  power: number; // heal: fracción de la vida máxima
  element: CombatElement;
  rangePx: number; // area: radio
  debuff?: Debuff; // se aplica al objetivo golpeado
  healAllies?: boolean; // heal: cura también a los aliados vivos de tu bando en HEAL_ALLY_RANGE
  healRangePx?: number; // heal: radio propio (el rango lo amplía)
};

export type Debuff = { stat: StatKey; multiplier: number; durationMs: number; stunMs?: number }; // stunMs: el objetivo no actúa durante ese tiempo

export type ArenaSkillSpec = PartMech & {
  id: string;
  kind: "projectile" | "area" | "heal" | "buff" | "summon";
  cooldownMs: number;
  mpCost: number;
  power: number; // heal: fracción de la vida máxima
  element: CombatElement;
  rangePx: number; // area: radio
  extra?: ArenaPart[]; // partes adicionales de una habilidad híbrida
  debuff?: Debuff;
  buffs?: { stat: StatKey; multiplier: number }[]; // buff con varias estadísticas
  reflect?: number; // buff: devuelve esta fracción del daño recibido al atacante mientras dure
  burst?: ArenaBurst; // buff: al romperse (expirar) cada portador estalla en un área con este daño (Uriel)
  buffAllies?: boolean; // el buff alcanza también a los aliados de tu bando
  buffStat?: StatKey;
  buffMultiplier?: number;
  durationMs?: number; // buff y summon
  healAllies?: boolean; // heal: alcanza a los aliados cercanos
  healRangePx?: number; // heal: radio propio (el rango lo amplía)
  summonCount?: number; // summon: copias por lanzamiento (el rango las aumenta)
  summonId?: string; // summon: clave de summons.ts (por defecto "clone")
};

export type ArenaBurst = { power: number; element: CombatElement; rangePx: number }; // el poder se resuelve con skillPower al lanzar
export type Buff = { stat: StatKey; multiplier: number; remainingMs: number; reflect?: number; burst?: ArenaBurst }; // reflect: fracción del daño recibido que se devuelve mientras dure (Uriel)

export type ArenaActor = {
  id: string;
  side: ActorSide;
  defId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stats: ActorStats;
  state: ActorState;
  stateMs: number;
  comboStep: number; // 0..2: posición del golpe actual en la cadena
  comboMs: number; // ventana restante para encadenar
  invulnMs: number;
  cooldownsMs: Record<string, number>;
  resistances: Partial<Record<CombatElement, number>>;
  buffs: Buff[];
  flags: Record<string, boolean>;
  perks: Record<string, number>; // lifesteal, reflect, damage, lowHp, execute (fracciones)
  skills: ArenaSkillSpec[];
  regenPctPerSec: number;
  lifetimeMs?: number;
  z?: number; // profundidad: solo en 3D (su presencia activa apuntado y avisos en el plano)
  vz?: number;
  faceX?: number; // 3D: vector hacia donde mira (`facing` es el signo de faceX)
  faceZ?: number;
};

export type Projectile = {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  damage: number;
  element: CombatElement;
  ttlMs: number;
  debuff?: Debuff;
  multiplier?: number; // disparo básico cargado
  hitPx?: number; // semianchura del impacto (por defecto PROJECTILE_HIT_X)
  pierce?: number; // enemigos que aún puede atravesar
  hit?: string[]; // ya golpeados (un perforante no repite objetivo)
  blastPx?: number;
  blastMult?: number;
  drain?: number;
  z?: number;
  vz?: number;
};

// Campo persistente en el suelo (o aura que sigue a su dueño): daña cada tickMs a los rivales en rangePx.
export type Field = {
  id: string;
  ownerId: string;
  x: number;
  rangePx: number;
  power: number;
  element: CombatElement;
  tickMs: number;
  nextTickMs: number;
  remainingMs: number;
  follow?: boolean;
  debuff?: Debuff;
  drain?: number;
  z?: number;
};

export type Corpse = { id: string; defId: string; x: number; z?: number };

export type ArenaEvent = {
  type: "hit" | "kill" | "cast" | "corpse" | "howl" | "summon" | "devour" | "potion";
  actorId: string;
  x?: number; // devour: posición del cadáver absorbido
  targetId?: string;
  amount?: number;
  element?: CombatElement; // en "hit": elemento del golpe (colores de los números de daño)
  combo?: number; // en "hit" cuerpo a cuerpo: paso de la cadena (0..2)
  skillId?: string;
};

export type ArenaStatus = "running" | "won" | "lost";

export type ArenaState = {
  timeMs: number;
  floorY: number;
  width: number;
  actors: ArenaActor[];
  projectiles: Projectile[];
  fields?: Field[];
  corpses: Corpse[];
  events: ArenaEvent[];
  status: ArenaStatus;
  depth?: number; // 3D: semiancho del plano (z en [-depth, depth])
  maxX?: number; // 3D: barrera de oleada
};
