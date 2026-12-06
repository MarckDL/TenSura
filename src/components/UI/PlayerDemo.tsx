import { allRaces } from "../../data/allRaces";
import { skillsById } from "../../data/skills";
import { useMemo, useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import type { StatKey } from "../../types/game";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useHuntStore } from "../../store/useHuntStore";
import { useCityStore } from "../../store/useCityStore";
import { usePersistenceStore } from "../../store/usePersistenceStore";
import { formatDecimal } from "../../utils/decimal";
import { experienceToNextLevel, statsForLevel } from "../../utils/progression";
import { StatCard } from "./StatCard";
import { EvolutionPanel } from "./EvolutionPanel";
import { CraftingPanel } from "./CraftingPanel";
import { ShopPanel } from "./ShopPanel";
import { MaterialExchangePanel } from "./MaterialExchangePanel";
import { SkillLoadoutPanel } from "./SkillLoadoutPanel";
import { InventoryPanel } from "./InventoryPanel";
import { SkillCodexPanel } from "./SkillCodexPanel";
import { SkillTestBenchPanel } from "./SkillTestBenchPanel";
import { SkillLabPanel } from "./SkillLabPanel";

const tierLabels = {
  common: "Común",
  uncommon: "Poco común",
  rare: "Rara",
  exceptional: "Excepcional",
  mythic: "Mítica",
} as const;

const statLabels: Record<StatKey, string> = {
  hp: "HP",
  mp: "MP",
  str: "STR",
  mag: "MAG",
  def: "DEF",
  spd: "SPD",
};

const rarityLabels = {
  common: "Comun",
  uncommon: "Poco comun",
  rare: "Raro",
  exceptional: "Excepcional",
} as const;

const slotLabels = {
  weapon: "Arma",
  armor: "Armadura",
  accessory: "Accesorio",
} as const;

function LockedHint({ text }: { text: string }) {
  return <p className="mt-6 rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-sm text-slate-400">{text}</p>;
}

export function PlayerDemo() {
  const craftingUnlocked = useCityStore((state) => state.isUnlocked("crafting"));
  const skillLabUnlocked = useCityStore((state) => state.isUnlocked("skill-lab"));
  const playerState = usePlayerStore((state) => state.player);
  const player = useMemo(() => ({
    ...playerState,
    materials: Object.fromEntries(Object.entries(playerState.materials).filter(([, amount]) => amount.gt(0))),
  }), [playerState]);
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  const allocateAttribute = usePlayerStore((state) => state.allocateAttribute);
  const equipItem = usePlayerStore((state) => state.equipItem);
  const unequipItem = usePlayerStore((state) => state.unequipItem);
  const hunt = useHuntStore((state) => state.hunt);
  const lastOfflineSummary = usePersistenceStore((state) => state.lastOfflineSummary);
  const [lastAllocatedStat, setLastAllocatedStat] = useState<StatKey | null>(null);
  const race = allRaces.find((candidate) => candidate.id === player.raceId) ?? allRaces[0];
  const playerSkills = player.skillIds
    .map((skillId) => skillsById[skillId])
    .filter(Boolean);
  const intrinsicSkills = player.intrinsicSkillIds
    .map((skillId) => skillsById[skillId])
    .filter(Boolean);
  const nextLevelExperience = experienceToNextLevel(player.level);
  const experiencePercent = Math.min(100, player.experience.div(nextLevelExperience).mul(100).toNumber());
  const racialStats = statsForLevel(race.id, player.level);
  const statEntries: Array<{ key: StatKey; value: typeof player.stats[StatKey] }> = [
    { key: "hp", value: player.stats.hp },
    { key: "mp", value: player.stats.mp },
    { key: "str", value: player.stats.str },
    { key: "mag", value: player.stats.mag },
    { key: "def", value: player.stats.def },
    { key: "spd", value: player.stats.spd },
  ];
  const ownedItems = Object.entries(player.inventory)
    .map(([itemId, quantity]) => ({ item: itemsById[itemId], quantity }))
    .filter((entry) => Boolean(entry.item));
  const equippedEntries = Object.entries(player.equippedItemIds) as Array<[keyof typeof player.equippedItemIds, string | null]>;

  const handleAllocate = (stat: StatKey) => {
    if (player.attributePoints <= 0) return;
    allocateAttribute(stat);
    setLastAllocatedStat(stat);
  };

  const handleReset = () => {
    resetPlayer();
    setLastAllocatedStat(null);
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-300">
            Sprint 6 · Inventario y equipamiento
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white">
            TenSura Incremental RPG
          </h1>
          <p className="mt-3 max-w-2xl text-slate-400">
            Catálogo de razas base, estadísticas y cálculo de Puntos de Existencia.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-sky-400 hover:text-sky-300"
        >
          Restablecer demo
        </button>
      </header>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl shadow-slate-950/40">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm text-slate-400">Raza actual</p>
              <h2 className="mt-1 text-3xl font-bold text-white">{race.name}</h2>
              <p className="mt-1 text-sm text-sky-300">
                {race.family} · Tier {tierLabels[race.tier]}
              </p>
            </div>
            <div className="rounded-xl border border-violet-400/30 bg-violet-400/10 px-5 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.18em] text-violet-200">EP total</p>
              <p className="mt-1 text-3xl font-black text-violet-100">
                {formatDecimal(player.ep)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">Puntos de atributo disponibles</p>
              <p className="mt-1 text-2xl font-black text-white">{player.attributePoints}</p>
              <p className="mt-1 text-xs text-emerald-100">Cada nivel entrega 2 puntos. Se aplican como +1 plano.</p>
            </div>
            {lastAllocatedStat && <p className="rounded-lg bg-emerald-950/50 px-3 py-2 text-sm font-semibold text-emerald-100">Punto asignado a {statLabels[lastAllocatedStat]}</p>}
          </div>

          <p className="mt-4 text-sm text-slate-400">Valor actual = crecimiento racial automático + bono manual. El crecimiento racial continúa aplicándose aunque no gastes puntos.</p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statEntries.map(({ key, value }) => (
              <StatCard
                key={key}
                label={statLabels[key]}
                value={formatDecimal(value)}
                automaticValue={formatDecimal(racialStats[key])}
                allocated={player.attributeBonuses[key]}
                canAllocate={player.attributePoints > 0}
                onAllocate={() => handleAllocate(key)}
              />
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Nivel</p>
              <p className="mt-1 text-lg font-bold text-white">{player.level}</p>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Experiencia</p>
              <p className="mt-1 text-lg font-bold text-white">{formatDecimal(player.experience)}</p>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Almas</p>
              <p className="mt-1 text-lg font-bold text-white">{formatDecimal(player.souls)}</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="font-semibold text-emerald-100">Experiencia hacia nivel {player.level + 1}</span>
              <span className="text-emerald-200">{formatDecimal(player.experience)} / {formatDecimal(nextLevelExperience)}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${experiencePercent}%` }} /></div>
            {hunt.totalRewards && <p className="mt-2 text-xs text-emerald-100">Ultima tanda: +{hunt.totalRewards.experience} XP · {hunt.levelsGained} niveles ganados.</p>}
          </div>

          {lastOfflineSummary && <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm text-cyan-100"><p className="font-semibold">Progreso offline procesado</p><p className="mt-1">{lastOfflineSummary.successfulRuns} victorias · +{lastOfflineSummary.rewards.experience} XP · +{lastOfflineSummary.rewards.souls} almas · {lastOfflineSummary.levelsGained} niveles.</p><p className="mt-1 text-xs text-cyan-200">Materiales: {lastOfflineSummary.rewards.materials.length} · Objetos: {lastOfflineSummary.rewards.itemIds?.length ?? 0}{lastOfflineSummary.stoppedReason ? ` · Detenido: ${lastOfflineSummary.stoppedReason}` : ""}</p></div>}

          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
              Rasgos
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {race.traits.map((trait) => (
                <span
                  key={trait}
                  className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm text-sky-100"
                >
                  {trait}
                </span>
              ))}
            </div>
          </div>

          <div className="hidden mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-200">Equipamiento actual</h3>
                <span className="text-xs text-cyan-100">EP equipo: {formatDecimal(player.equipmentEp)}</span>
              </div>
              <div className="mt-3 space-y-2">
                {equippedEntries.map(([slot, itemId]) => {
                  const item = itemId ? itemsById[itemId] : undefined;
                  return <div key={slot} className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/50 p-3 text-sm">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{slotLabels[slot]}</p>
                      <p className="mt-1 font-semibold text-white">{item?.name ?? "Vacio"}</p>
                    </div>
                    {item && <button type="button" onClick={() => unequipItem(slot)} className="rounded-lg border border-slate-600 px-2 py-1 text-xs text-slate-200 hover:border-cyan-300">Retirar</button>}
                  </div>;
                })}
              </div>
            </div>

            <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-200">Inventario</h3>
              <div className="mt-3 space-y-3">
                {ownedItems.length > 0 ? ownedItems.map(({ item, quantity }) => {
                  if (!item) return null;
                  const isEquipped = Object.values(player.equippedItemIds).includes(item.id);
                  const locked = player.level < item.requiredLevel;
                  const bonuses = Object.entries(item.statBonuses).map(([stat, value]) => `${statLabels[stat as StatKey]} +${formatDecimal(value)}`).join(" · ");
                  return <div key={item.id} className="rounded-lg bg-slate-950/50 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{item.name} <span className="text-xs font-normal text-cyan-200">x{quantity}</span></p>
                        <p className="mt-1 text-xs text-slate-400">{rarityLabels[item.rarity]} · {slotLabels[item.slot]} · Requiere nivel {item.requiredLevel}</p>
                      </div>
                      {isEquipped ? <button type="button" onClick={() => unequipItem(item.slot)} className="rounded-lg bg-cyan-300 px-2 py-1 text-xs font-bold text-slate-950">Equipado</button> : <button type="button" disabled={locked} onClick={() => equipItem(item.id)} className="rounded-lg border border-cyan-300 px-2 py-1 text-xs font-semibold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-30">{locked ? "Bloqueado" : "Equipar"}</button>}
                    </div>
                    <p className="mt-2 text-xs text-slate-300">{item.description}</p>
                    <p className="mt-1 text-xs text-emerald-200">{bonuses || "Sin bono de estadisticas"} · EP +{formatDecimal(item.epBonus)}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.sourceEnemyId ? `Obtenido de ${enemiesById[item.sourceEnemyId]?.name ?? item.sourceEnemyId}` : item.sourceRecipeId ? `Fabricado mediante ${item.sourceRecipeId}` : `Comprado en tienda`}</p>
                  </div>;
                }) : <p className="text-sm text-slate-400">Todavia no tienes objetos equipables.</p>}
              </div>
            </div>
          </div>

          <EvolutionPanel />
          {craftingUnlocked ? <CraftingPanel /> : <LockedHint text="Construye la Forja en Tempest para fabricar equipo." />}
          <ShopPanel />
          <MaterialExchangePanel />
          <SkillLoadoutPanel />
          <InventoryPanel />
          <SkillCodexPanel />
          <SkillTestBenchPanel />
          {skillLabUnlocked ? <SkillLabPanel /> : <LockedHint text="Construye el Taller de Habilidades en Tempest para fusionar habilidades." />}

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-violet-400/20 bg-violet-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-200">
                Habilidades obtenidas
              </h3>
              <div className="mt-3 space-y-3">
                {playerSkills.length > 0 ? playerSkills.map((skill) => (
                  <div key={skill.id}>
                    <p className="font-semibold text-slate-100">{skill.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{skill.description}</p>
                  </div>
                )) : <p className="text-sm text-slate-400">Sin habilidades elegidas.</p>}
              </div>
            </div>
            <div className="rounded-xl border border-sky-400/20 bg-sky-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-200">
                Habilidades intrínsecas
              </h3>
              <div className="mt-3 space-y-3">
                {intrinsicSkills.map((skill) => (
                  <div key={skill.id}>
                    <p className="font-semibold text-slate-100">{skill.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{skill.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-200">Materiales</h3>
              <div className="mt-3 space-y-2 text-sm text-slate-200">
                {Object.keys(player.materials).length > 0 ? Object.entries(player.materials).map(([material, amount]) => <div key={material} className="flex justify-between gap-4"><span>{material}</span><strong>{formatDecimal(amount)}</strong></div>) : <p className="text-slate-400">Todavía no hay materiales.</p>}
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="text-lg font-bold text-white">Estado de la partida</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            La raza y las habilidades iniciales fueron determinadas por el quiz de reencarnación.
          </p>
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Bonos EP</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Equipamiento</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.equipmentEp)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Pasivas</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.passiveEp)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Habilidades</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.skillEp)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>
    </main>
  );
}
