import { useState } from "react";
import { FRESH_HERB, HERB, herbOffers, potionRecipes, potionSellPrice, potions, potionsById } from "../../data/potions";
import { brewPotion, buyHerb, buyPotion, sellPotion } from "../../store/potionActions";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

export function AlchemyPanel() {
  const player = usePlayerStore((state) => state.player);
  const [message, setMessage] = useState<string | null>(null);
  const btn = "rounded-lg bg-lime-300 px-2 py-1.5 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <section className="mt-3 rounded-xl border border-lime-400/20 bg-lime-400/5 p-4" aria-label="Alquimia">
      <h3 className="font-semibold text-lime-100">Alquimia y pociones</h3>
      <p className="mt-1 text-xs text-slate-400">En combate: Q usa una poción de vida, E una de maná y R un antídoto (enfriamiento de 6 s, máximo 3 por pelea). Las hierbas se cultivan en el Huerto de Hipokute o se compran aquí.</p>
      {message && <p role="status" className="mt-2 text-xs text-lime-100">{message}</p>}
      <h4 className="mt-3 text-sm font-semibold text-white">Tienda</h4>
      <div className="mt-2 grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {potions.map((potion) => <div key={potion.id} className="rounded-lg bg-slate-950/60 p-3">
          <p className="font-semibold text-white">{potion.name}</p>
          <p className="text-xs text-slate-400">{potion.description} Posees {player.inventory[potion.id] ?? 0}.</p>
          <button type="button" disabled={player.souls.lt(potion.price)} onClick={() => setMessage(buyPotion(potion.id) ? `${potion.name} comprada.` : "Faltan Almas.")} className={`mt-2 ${btn}`}>Comprar · {potion.price} Almas</button>
          <button type="button" disabled={(player.inventory[potion.id] ?? 0) < 1} onClick={() => setMessage(sellPotion(potion.id) ? `${potion.name} vendida por ${potionSellPrice(potion)} Almas.` : "No tienes ninguna.")} className={`mt-2 ml-2 ${btn}`}>Vender · {potionSellPrice(potion)} Almas</button>
        </div>)}
        {Object.entries(herbOffers).map(([name, price]) => <div key={name} className="rounded-lg bg-slate-950/60 p-3">
          <p className="font-semibold text-white">{name}</p>
          <p className="text-xs text-slate-400">Material de alquimia. Posees {player.materials[name]?.toFixed(0) ?? 0}.</p>
          <button type="button" disabled={player.souls.lt(price)} onClick={() => setMessage(buyHerb(name) ? `${name} comprada.` : "Faltan Almas.")} className={`mt-2 ${btn}`}>Comprar · {price} Almas</button>
        </div>)}
      </div>
      <h4 className="mt-4 text-sm font-semibold text-white">Recetas</h4>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {potionRecipes.map((recipe) => {
          const enough = player.souls.gte(recipe.souls) && Object.entries(recipe.materials).every(([name, amount]) => player.materials[name]?.gte(amount));
          return <div key={recipe.id} className="rounded-lg bg-slate-950/60 p-3">
            <p className="font-semibold text-white">{potionsById[recipe.potionId].name}</p>
            <p className="text-xs text-emerald-200">{Object.entries(recipe.materials).map(([name, amount]) => `${name} ${player.materials[name]?.toFixed(0) ?? 0}/${amount}`).join(" · ")}</p>
            <p className="text-xs text-violet-200">Almas: {formatDecimal(player.souls)} / {recipe.souls}</p>
            <button type="button" disabled={!enough} onClick={() => setMessage(brewPotion(recipe.id) ? `${potionsById[recipe.potionId].name} preparada.` : "Faltan materiales o Almas.")} className={`mt-2 ${btn}`}>Preparar</button>
          </div>;
        })}
      </div>
      <p className="mt-2 text-xs text-slate-400">Las hierbas ({HERB}, {FRESH_HERB}) también sueltan en el Bosque de Jura y el pantano.</p>
    </section>
  );
}
