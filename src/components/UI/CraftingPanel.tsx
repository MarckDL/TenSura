import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { recipeForgeLevel } from "../../data/forgeTiers";
import { recipes } from "../../data/recipes";
import { useCityStore } from "../../store/useCityStore";
import { hasDefeated, useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { rankBorder, rankLabel, rankOf, rankText } from "../../utils/itemRank";
import { MAX_ITEM_LEVEL, itemMultiplier, upgradeCost } from "../../utils/equipment";
import type { ItemDefinition, StatKey } from "../../types/game";

function UpgradePanel() {
  const player = usePlayerStore((state) => state.player);
  const upgradeItem = usePlayerStore((state) => state.upgradeItem);
  const awakenItem = usePlayerStore((state) => state.awakenItem);
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const owned = Object.keys(player.inventory).map((id) => itemsById[id]).filter(Boolean);
  const shown = (base: number, level: number, item: ItemDefinition) => Math.floor(base * itemMultiplier(level, item));

  return (
    <section className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
      <h3 className="font-semibold text-amber-100">Mejorar equipo</h3>
      <p className="mt-1 text-xs text-slate-400">Cada nivel (+1 a +{MAX_ITEM_LEVEL}) suma un 8 % a los bonos del objeto, también a los que crecen con tu nivel o tu MAG. Algunos objetos despiertan a +5.</p>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {owned.length === 0 && <p className="text-xs text-slate-400">No posees equipo que mejorar.</p>}
        {owned.map((item) => {
          const level = player.itemLevels?.[item.id] ?? 0;
          const maxed = level >= MAX_ITEM_LEVEL;
          const cost = upgradeCost(item, level + 1);
          const enoughSouls = player.souls.gte(cost.souls);
          const materialOk = Object.entries(cost.materials).map(([material, required]) => ({ material, required, ok: player.materials[material]?.gte(required) ?? false }));
          const levelOk = player.level >= cost.playerLevel;
          const forgeOk = forgeLevel >= cost.forgeLevel;
          const available = !maxed && enoughSouls && levelOk && forgeOk && materialOk.every((entry) => entry.ok);
          const awaken = item.awakensTo ? itemsById[item.awakensTo.itemId] : undefined;
          const canAwaken = Boolean(item.awakensTo && level >= item.awakensTo.itemLevel && player.level >= item.awakensTo.playerLevel);
          const ok = (flag: boolean) => (flag ? "text-emerald-300" : "text-rose-300");
          return <div key={item.id} className={`rounded-lg border bg-slate-950/60 p-3 ${rankBorder[rankOf(item)]}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{item.name} <span className="text-xs text-amber-200">+{level}</span> <span className={`text-xs ${rankText[rankOf(item)]}`}>[{rankLabel[rankOf(item)]}]</span></p>
                <p className="mt-1 text-xs text-emerald-200">{(Object.entries(item.statBonuses) as [StatKey, { toNumber: () => number }][]).map(([stat, value]) => `${stat.toUpperCase()} ${shown(value.toNumber(), level, item)}${maxed ? "" : ` → ${shown(value.toNumber(), level + 1, item)}`}`).join(" · ")}{item.scaling?.length ? " · + bonos que crecen con el usuario" : ""}</p>
              </div>
              <button type="button" disabled={!available} onClick={() => upgradeItem(item.id, forgeLevel)} className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">{maxed ? "Máximo" : `Mejorar a +${level + 1}`}</button>
            </div>
            {!maxed && <div className="mt-2 space-y-1 text-xs">
              <p className={ok(enoughSouls)}>Almas: {formatDecimal(player.souls)} / {cost.souls}</p>
              <p>{materialOk.map((entry, index) => <span key={entry.material} className={ok(entry.ok)}>{index > 0 ? " · " : "Materiales: "}{entry.material} {player.materials[entry.material]?.toFixed(0) ?? "0"}/{entry.required}</span>)}</p>
              <p className={ok(levelOk && forgeOk)}>Requiere nivel {cost.playerLevel} y Forja nivel {cost.forgeLevel}</p>
            </div>}
            {awaken && item.awakensTo && <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <p className={ok(canAwaken)}>Despierta a {awaken.name}: +{item.awakensTo.itemLevel} y nivel {item.awakensTo.playerLevel}</p>
              {canAwaken && <button type="button" onClick={() => awakenItem(item.id)} className="rounded-lg border border-amber-300 px-2 py-1 font-bold text-amber-100">Despertar</button>}
            </div>}
          </div>;
        })}
      </div>
    </section>
  );
}

export function CraftingPanel() {
  const player = usePlayerStore((state) => state.player);
  const craft = usePlayerStore((state) => state.craft);
  const game = useGameStore();
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const [message, setMessage] = useState<string | null>(null);

  return (<>
    <section className="mt-3 rounded-xl border border-orange-400/20 bg-orange-400/5 p-4">
      <h3 className="font-semibold text-orange-100">Crafting</h3>
      <p className="mt-1 text-xs text-slate-400">Convierte materiales y Almas en equipo fijo. Las recetas se desbloquean con progreso.</p>
      {message && <p className="mt-2 text-xs text-orange-100">{message}</p>}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {recipes.map((recipe) => {
          const output = itemsById[recipe.outputItemId];
          const enemy = enemiesById[recipe.requiredEnemyId];
          const defeated = hasDefeated(game, recipe.requiredEnemyId);
          const enoughSouls = player.souls.gte(recipe.soulCost);
          const enoughMaterials = Object.entries(recipe.materialCosts).every(([material, required]) => (player.materials[material]?.gte(required) ?? false));
          const forgeReady = forgeLevel >= recipeForgeLevel(recipe.id);
          const available = forgeReady && defeated && player.level >= recipe.requiredLevel && enoughSouls && enoughMaterials;
          const reason = !forgeReady ? `Requiere Forja nivel ${recipeForgeLevel(recipe.id)}` : !defeated ? `Derrota a ${enemy?.name ?? recipe.requiredEnemyId}` : player.level < recipe.requiredLevel ? `Requiere nivel ${recipe.requiredLevel}` : !enoughMaterials ? "Faltan materiales" : !enoughSouls ? "Faltan Almas" : "Disponible";
          return <div key={recipe.id} className={`rounded-lg border bg-slate-950/60 p-3 ${output ? rankBorder[rankOf(output)] : "border-transparent"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{recipe.name}</p>
                <p className="mt-1 text-xs text-slate-400">Resultado: {output?.name} · {output?.slot}{output ? ` · ${rankLabel[rankOf(output)]}` : ""}</p>
              </div>
              <button type="button" disabled={!available} onClick={() => { craft(recipe.id); setMessage(`${recipe.name} fabricado.`); }} className="rounded-lg bg-orange-300 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Fabricar</button>
            </div>
            <p className="mt-2 text-xs text-slate-300">{recipe.description}</p>
            <p className="mt-2 text-xs text-emerald-200">Materiales: {Object.entries(recipe.materialCosts).map(([material, required]) => `${material} ${player.materials[material]?.toFixed(0) ?? "0"}/${required}`).join(" · ")}</p>
            <p className="mt-1 text-xs text-violet-200">Almas: {formatDecimal(player.souls)} / {formatDecimal(recipe.soulCost)} · Nivel {recipe.requiredLevel}</p>
            <p className={`mt-1 text-xs ${available ? "text-emerald-300" : "text-rose-300"}`}>{reason}</p>
          </div>;
        })}
      </div>
    </section>
    <UpgradePanel />
  </>);
}
