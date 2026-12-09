import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { recipeForgeLevel } from "../../data/forgeTiers";
import { recipes } from "../../data/recipes";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

export function CraftingPanel() {
  const player = usePlayerStore((state) => state.player);
  const craft = usePlayerStore((state) => state.craft);
  const defeatedEnemyIds = useGameStore((state) => state.defeatedEnemyIds);
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section className="mt-3 rounded-xl border border-orange-400/20 bg-orange-400/5 p-4">
      <h3 className="font-semibold text-orange-100">Crafting</h3>
      <p className="mt-1 text-xs text-slate-400">Convierte materiales y Almas en equipo fijo. Las recetas se desbloquean con progreso.</p>
      {message && <p className="mt-2 text-xs text-orange-100">{message}</p>}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {recipes.map((recipe) => {
          const output = itemsById[recipe.outputItemId];
          const enemy = enemiesById[recipe.requiredEnemyId];
          const defeated = defeatedEnemyIds.includes(recipe.requiredEnemyId);
          const enoughSouls = player.souls.gte(recipe.soulCost);
          const enoughMaterials = Object.entries(recipe.materialCosts).every(([material, required]) => (player.materials[material]?.gte(required) ?? false));
          const forgeReady = forgeLevel >= recipeForgeLevel(recipe.id);
          const available = forgeReady && defeated && player.level >= recipe.requiredLevel && enoughSouls && enoughMaterials;
          const reason = !forgeReady ? `Requiere Forja nivel ${recipeForgeLevel(recipe.id)}` : !defeated ? `Derrota a ${enemy?.name ?? recipe.requiredEnemyId}` : player.level < recipe.requiredLevel ? `Requiere nivel ${recipe.requiredLevel}` : !enoughMaterials ? "Faltan materiales" : !enoughSouls ? "Faltan Almas" : "Disponible";
          return <div key={recipe.id} className="rounded-lg bg-slate-950/60 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{recipe.name}</p>
                <p className="mt-1 text-xs text-slate-400">Resultado: {output?.name} · {output?.slot}</p>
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
  );
}
