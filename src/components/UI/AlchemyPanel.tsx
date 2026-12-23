import { useState } from "react";
import { FRESH_HERB, HERB, herbOffers, potionRecipes, potionSellPrice, potions, potionsById } from "../../data/potions";
import { brewPotion, buyHerb, buyPotion, sellPotion } from "../../store/potionActions";
import { usePlayerStore } from "../../store/usePlayerStore";
import { FlaskIcon } from "../icons/NavIcons";
import { Banner, Chip, ChipList, fmt, goldButton } from "./PanelParts";
import { MaterialTip } from "./MaterialTip";

const card = "flex flex-col rounded-lg border border-lime-400/25 bg-slate-950/60 p-3";
const sellButton = "rounded-md border border-lime-300/60 px-3 py-2 text-xs font-bold text-lime-100 hover:bg-lime-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-400";

export function AlchemyPanel() {
  const player = usePlayerStore((state) => state.player);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section className="space-y-3" aria-label="Alquimia">
      <Banner icon={<FlaskIcon size={18} />} tone="border-lime-400/30 bg-lime-400/5 text-slate-200">Alquimia y pociones: en combate, Q usa una poción de vida, E una de maná y R un antídoto (enfriamiento de 6 s, máximo 3 por pelea). Las hierbas se cultivan en el Huerto de Hipokute o se compran aquí.</Banner>
      {message && <p role="status" className="text-xs text-lime-100">{message}</p>}
      <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-100">Pociones y hierbas</h4>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {potions.map((potion) => {
          const owned = player.inventory[potion.id] ?? 0;
          const canBuy = player.souls.gte(potion.price);
          return <div key={potion.id} className={card}>
            <p className="font-semibold text-white">{potion.name} <span className="text-xs font-normal text-slate-300">· Posees {owned}</span></p>
            <p className="mt-1 text-xs text-slate-300">{potion.description}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-3">
              <button type="button" disabled={!canBuy} onClick={() => setMessage(buyPotion(potion.id) ? `${potion.name} comprada.` : "Faltan Almas.")} className={goldButton}>{canBuy ? `Comprar · ${fmt(potion.price)} Almas` : `Faltan Almas (${fmt(potion.price)})`}</button>
              <button type="button" disabled={owned < 1} onClick={() => setMessage(sellPotion(potion.id) ? `${potion.name} vendida por ${potionSellPrice(potion)} Almas.` : "No tienes ninguna.")} className={sellButton}>Vender · {fmt(potionSellPrice(potion))} Almas</button>
            </div>
          </div>;
        })}
        {Object.entries(herbOffers).map(([name, price]) => {
          const canBuy = player.souls.gte(price);
          return <div key={name} className={card}>
            <p className="font-semibold text-white"><MaterialTip name={name}>{name}</MaterialTip> <span className="text-xs font-normal text-slate-300">· Posees {fmt(player.materials[name] ?? 0)}</span></p>
            <p className="mt-1 text-xs text-slate-300">Material de alquimia.</p>
            <div className="mt-auto pt-3"><button type="button" disabled={!canBuy} onClick={() => setMessage(buyHerb(name) ? `${name} comprada.` : "Faltan Almas.")} className={goldButton}>{canBuy ? `Comprar · ${fmt(price)} Almas` : `Faltan Almas (${fmt(price)})`}</button></div>
          </div>;
        })}
      </div>
      <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-100">Recetas</h4>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {potionRecipes.map((recipe) => {
          const mats = Object.entries(recipe.materials).map(([name, amount]) => ({ name, amount, have: player.materials[name], ok: player.materials[name]?.gte(amount) ?? false }));
          const soulsOk = player.souls.gte(recipe.souls);
          const enough = soulsOk && mats.every((entry) => entry.ok);
          return <div key={recipe.id} className={`${card} ${enough ? "bg-emerald-950/40" : ""}`}>
            <p className="font-semibold text-white">{potionsById[recipe.potionId].name}</p>
            <div className="mt-2">
              <ChipList label={`Ingredientes de ${potionsById[recipe.potionId].name}`}>
                {mats.map((entry) => <Chip key={entry.name} ok={entry.ok} material={entry.name}>{`${entry.name} ${fmt(entry.have ?? 0)}/${fmt(entry.amount)}`}</Chip>)}
                <Chip ok={soulsOk}>{`Almas ${fmt(player.souls)}/${fmt(recipe.souls)}`}</Chip>
              </ChipList>
            </div>
            <div className="mt-auto pt-3"><button type="button" disabled={!enough} onClick={() => setMessage(brewPotion(recipe.id) ? `${potionsById[recipe.potionId].name} preparada.` : "Faltan materiales o Almas.")} className={`${goldButton} w-full`}>{enough ? "Preparar" : "Faltan ingredientes"}</button></div>
          </div>;
        })}
      </div>
      <p className="text-xs text-slate-300">Las hierbas ({HERB}, {FRESH_HERB}) también sueltan en el Bosque de Jura y el pantano.</p>
    </section>
  );
}
