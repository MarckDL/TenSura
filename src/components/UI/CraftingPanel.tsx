import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { recipeForgeLevel } from "../../data/forgeTiers";
import { recipes } from "../../data/recipes";
import { useCityStore } from "../../store/useCityStore";
import { hasDefeated, useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { rankBorder, rankLabel, rankOf, rankText } from "../../utils/itemRank";
import { ITEM_UPGRADE_STEP, MAX_ITEM_LEVEL, itemMultiplier, upgradeCost } from "../../utils/equipment";
import { ItemIcon } from "../icons/ItemIcons";
import { AnvilIcon } from "../icons/NavIcons";
import { Banner, Chip, ChipList, Column, Empty, fmt, goldButton, slotLabel } from "./PanelParts";
import type { EquipmentSlot, ItemDefinition, RecipeDefinition, StatKey } from "../../types/game";
import { MaterialTip } from "./MaterialTip";

type Filter = "all" | EquipmentSlot;
const filters: { id: Filter; label: string }[] = [{ id: "all", label: "Todos" }, { id: "weapon", label: "Armas" }, { id: "armor", label: "Armaduras" }, { id: "accessory", label: "Accesorios" }];
const cardTone = (item: ItemDefinition | undefined, ready: boolean) => `rounded-lg border p-3 ${item ? rankBorder[rankOf(item)] : "border-slate-700"} ${ready ? "bg-emerald-950/40" : "bg-slate-950/60"}`;


export function RecipeCard({ recipe, onCrafted }: { recipe: RecipeDefinition; onCrafted?: (name: string) => void }) {
  const player = usePlayerStore((state) => state.player);
  const craft = usePlayerStore((state) => state.craft);
  const game = useGameStore();
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const output = itemsById[recipe.outputItemId];
  const enemy = enemiesById[recipe.requiredEnemyId];
  const defeated = hasDefeated(game, recipe.requiredEnemyId);
  const enoughSouls = player.souls.gte(recipe.soulCost);
  const materials = Object.entries(recipe.materialCosts).map(([material, required]) => ({ material, required, have: fmt(player.materials[material] ?? 0), ok: player.materials[material]?.gte(required) ?? false }));
  const enoughMaterials = materials.every((entry) => entry.ok);
  const forgeNeeded = recipeForgeLevel(recipe.id);
  const forgeReady = forgeLevel >= forgeNeeded;
  const levelReady = player.level >= recipe.requiredLevel;
  const available = forgeReady && defeated && levelReady && enoughSouls && enoughMaterials;
  const reason = !forgeReady ? `Requiere Forja Nv. ${forgeNeeded}` : !defeated ? `Derrota a ${enemy?.name ?? recipe.requiredEnemyId}` : !levelReady ? `Requiere Nivel ${recipe.requiredLevel}` : !enoughMaterials ? "Faltan materiales" : !enoughSouls ? "Faltan Almas" : "Fabricar";
  return <div className={`flex flex-col ${cardTone(output, available)}`}>
    <div className="flex items-start gap-3">
      {output && <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-md border bg-slate-900 ${rankBorder[rankOf(output)]} ${rankText[rankOf(output)]}`}><ItemIcon name={output.name} slot={output.slot} size={34} /></span>}
      <div className="min-w-0">
        <p className={`font-semibold ${output ? rankText[rankOf(output)] : "text-white"}`}>{recipe.name}</p>
        <p className="text-xs text-slate-300">{output ? `${slotLabel[output.slot]} · ${rankLabel[rankOf(output)]}` : "Resultado desconocido"}{output && output.name !== recipe.name ? ` · ${output.name}` : ""}</p>
      </div>
    </div>
    <p className="mt-2 text-xs text-slate-300">{recipe.description}</p>
    <div className="mb-3 mt-2 space-y-1">
      <ChipList label={`Materiales de ${recipe.name}`}>
        {materials.map((entry) => <Chip key={entry.material} ok={entry.ok} material={entry.material}>{`${entry.material} ${entry.have}/${fmt(entry.required)}`}</Chip>)}
        <Chip ok={enoughSouls}>{`Almas ${fmt(player.souls)}/${fmt(recipe.soulCost)}`}</Chip>
      </ChipList>
      <ChipList label={`Requisitos de ${recipe.name}`}>
        <Chip ok={levelReady}>{`Requiere Nivel ${recipe.requiredLevel}`}</Chip>
        <Chip ok={forgeReady}>{`Forja Nv. ${forgeNeeded}`}</Chip>
      </ChipList>
    </div>
    <button type="button" disabled={!available} aria-label={`Fabricar ${recipe.name}`} onClick={() => { craft(recipe.id); onCrafted?.(recipe.name); }} className={`mt-auto w-full ${goldButton}`}>{reason}</button>
  </div>;
}

export function UpgradeCard({ item }: { item: ItemDefinition }) {
  const player = usePlayerStore((state) => state.player);
  const upgradeItem = usePlayerStore((state) => state.upgradeItem);
  const awakenItem = usePlayerStore((state) => state.awakenItem);
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const shown = (base: number, level: number) => Math.floor(base * itemMultiplier(level, item));
  const level = player.itemLevels?.[item.id] ?? 0;
  const maxed = level >= MAX_ITEM_LEVEL;
  const cost = upgradeCost(item, level + 1);
  const enoughSouls = player.souls.gte(cost.souls);
  const materialOk = Object.entries(cost.materials).map(([material, required]) => ({ material, required, ok: player.materials[material]?.gte(required) ?? false }));
  const levelOk = player.level >= cost.playerLevel;
  const forgeOk = forgeLevel >= cost.forgeLevel;
  const available = !maxed && enoughSouls && levelOk && forgeOk && materialOk.every((entry) => entry.ok);
  const unchanged = !maxed && (Object.values(item.statBonuses) as { toNumber: () => number }[]).every((value) => shown(value.toNumber(), level) === shown(value.toNumber(), level + 1));
  const awaken = item.awakensTo ? itemsById[item.awakensTo.itemId] : undefined;
  const canAwaken = Boolean(item.awakensTo && level >= item.awakensTo.itemLevel && player.level >= item.awakensTo.playerLevel);
  const rank = rankOf(item);
  return <div className={`flex flex-col ${cardTone(item, available)}`}>
    <div className="flex items-start gap-3">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-md border bg-slate-900 ${rankBorder[rank]} ${rankText[rank]}`}><ItemIcon name={item.name} slot={item.slot} size={34} /></span>
      <div className="min-w-0">
        <p className={`font-semibold ${rankText[rank]}`}>{item.name}{level > 0 && <span className="ml-1.5 text-xs text-amber-200">+{level}</span>}</p>
        <p className="text-xs text-slate-300">{slotLabel[item.slot]} · {rankLabel[rank]} · Mejora +{level}/{MAX_ITEM_LEVEL}</p>
        <p className="mt-1 text-xs text-emerald-200">{(Object.entries(item.statBonuses) as [StatKey, { toNumber: () => number }][]).map(([stat, value]) => `${stat.toUpperCase()} ${shown(value.toNumber(), level)}${maxed ? "" : ` → ${shown(value.toNumber(), level + 1)}`}`).join(" · ")}{!maxed && <span className="ml-1 font-semibold text-emerald-300">(+{Math.round(ITEM_UPGRADE_STEP * 100)} %)</span>}{unchanged && <span className="ml-1 text-slate-300">· redondeo</span>}{item.scaling?.length ? " · + bonos que crecen con el usuario" : ""}</p>
      </div>
    </div>
    {!maxed && <div className="mb-3 mt-2 space-y-1">
      <ChipList label={`Coste de mejorar ${item.name}`}>
        <Chip ok={enoughSouls}>{`Almas ${fmt(player.souls)}/${fmt(cost.souls)}`}</Chip>
        {materialOk.map((entry) => <Chip key={entry.material} ok={entry.ok} material={entry.material}>{`${entry.material} ${fmt(player.materials[entry.material] ?? 0)}/${fmt(entry.required)}`}</Chip>)}
      </ChipList>
      <ChipList label={`Requisitos de mejora de ${item.name}`}>
        <Chip ok={levelOk}>{`Nivel ${cost.playerLevel}`}</Chip>
        <Chip ok={forgeOk}>{`Requiere Forja Nv. ${cost.forgeLevel}`}</Chip>
      </ChipList>
    </div>}
    <button type="button" disabled={!available} onClick={() => upgradeItem(item.id, forgeLevel)} className={`mt-auto w-full ${goldButton}`}>{maxed ? "Máximo" : available ? `Mejorar a +${level + 1}` : !forgeOk ? `Requiere Forja Nv. ${cost.forgeLevel}` : !levelOk ? `Requiere Nivel ${cost.playerLevel}` : !enoughSouls ? "Faltan Almas" : "Faltan materiales"}</button>
    {awaken && item.awakensTo && <div className="mt-2 flex items-center justify-between gap-2 text-xs">
      <p className={canAwaken ? "text-emerald-300" : "text-rose-300"}>Despierta a {awaken.name}: +{item.awakensTo.itemLevel} y nivel {item.awakensTo.playerLevel}</p>
      {canAwaken && <button type="button" onClick={() => awakenItem(item.id)} className="rounded-lg border border-amber-300 px-2 py-1 font-bold text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Despertar</button>}
    </div>}
  </div>;
}

// mode: «craft» (Fabricar), «upgrade» (Mejorar equipo) o «both» (ambas, en dos columnas).
export function CraftingPanel({ mode = "both" }: { mode?: "craft" | "upgrade" | "both" }) {
  const player = usePlayerStore((state) => state.player);
  const game = useGameStore();
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const [message, setMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [craftable, setCraftable] = useState(false);
  const visibleRecipes = recipes.filter((recipe) => {
    const output = itemsById[recipe.outputItemId];
    if (filter !== "all" && output?.slot !== filter) return false;
    if (!craftable) return true;
    return forgeLevel >= recipeForgeLevel(recipe.id) && hasDefeated(game, recipe.requiredEnemyId) && player.level >= recipe.requiredLevel && player.souls.gte(recipe.soulCost) && Object.entries(recipe.materialCosts).every(([material, required]) => player.materials[material]?.gte(required) ?? false);
  });
  const owned = Object.keys(player.inventory).map((id) => itemsById[id]).filter((item) => item && (filter === "all" || item.slot === filter));
  const upgradable = (item: ItemDefinition) => { const level = player.itemLevels?.[item.id] ?? 0; if (level >= MAX_ITEM_LEVEL) return false; const cost = upgradeCost(item, level + 1); return player.souls.gte(cost.souls) && player.level >= cost.playerLevel && forgeLevel >= cost.forgeLevel && Object.entries(cost.materials).every(([material, required]) => player.materials[material]?.gte(required) ?? false); };
  const visibleOwned = owned.filter((item) => !craftable || upgradable(item));

  return (
    <section className="space-y-3" aria-label="Fabricar y mejorar">
      <Banner icon={<AnvilIcon size={18} />} tone="border-orange-400/30 bg-orange-400/5 text-slate-200">{mode === "upgrade" ? `Mejorar equipo: sube un objeto de +1 a +${MAX_ITEM_LEVEL} (un ${Math.round(ITEM_UPGRADE_STEP * 100)} % más por nivel, sin pasar al siguiente rango; algunos despiertan a +5). Verás el antes → después y el coste.` : `Fabricación: convierte materiales y Almas en equipo fijo${mode === "both" ? ` y mejora el que ya tienes (+1 a +${MAX_ITEM_LEVEL}, un 8 % más por nivel; algunos objetos despiertan a +5)` : ""}. Las recetas se desbloquean con progreso.`}</Banner>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-1">
          {filters.map((entry) => <button key={entry.id} type="button" aria-pressed={filter === entry.id} onClick={() => setFilter(entry.id)} className={`min-h-10 rounded-md border px-3 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${filter === entry.id ? "border-orange-300 bg-orange-300 text-slate-950" : "border-slate-600 text-slate-200 hover:bg-slate-800"}`}>{entry.label}</button>)}
        </div>
        <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={craftable} onChange={(event) => setCraftable(event.target.checked)} />{mode === "upgrade" ? "Solo mejorables" : "Solo fabricables"}</label>
      </div>
      {message && <p role="status" className="text-xs text-orange-100">{message}</p>}
      <div className={mode === "both" ? "grid gap-4 lg:grid-cols-2" : ""}>
        {mode !== "upgrade" && <Column title="Nuevas creaciones" aside={`${visibleRecipes.length} recetas`} wide={mode === "craft"}>
          {visibleRecipes.length === 0 && <Empty>Ninguna receta coincide con el filtro.</Empty>}
          {visibleRecipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} onCrafted={(name) => setMessage(`${name} fabricado.`)} />)}
        </Column>}
        {mode !== "craft" && <Column title="Mejorar equipo" aside={`${visibleOwned.length} objetos`} wide={mode === "upgrade"}>
          {owned.length === 0 && <Empty>No posees equipo de este tipo. Fabrica o compra uno para mejorarlo aquí.</Empty>}
          {owned.length > 0 && visibleOwned.length === 0 && <Empty>Ningún objeto se puede mejorar ahora: desmarca «Solo mejorables» para ver qué les falta.</Empty>}
          {visibleOwned.map((item) => <UpgradeCard key={item.id} item={item} />)}
        </Column>}
      </div>
    </section>
  );
}
