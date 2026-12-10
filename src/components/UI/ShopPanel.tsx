import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { rankBorder, rankLabel, rankOf, rankText } from "../../utils/itemRank";
import { offerForgeLevel } from "../../data/forgeTiers";
import { shopOffers } from "../../data/shopOffers";
import { useCityStore } from "../../store/useCityStore";
import { hasDefeated, useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

export function ShopPanel() {
  const player = usePlayerStore((state) => state.player);
  const buyShopItem = usePlayerStore((state) => state.buyShopItem);
  const game = useGameStore();
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section className="mt-3 rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-4">
      <h3 className="font-semibold text-yellow-100">Tienda de equipo</h3>
      <p className="mt-1 text-xs text-slate-400">Equipo fijo con stock ilimitado. Las compras utilizan Almas.</p>
      {message && <p className="mt-2 text-xs text-yellow-100">{message}</p>}
      <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {shopOffers.map((offer) => {
          const item = itemsById[offer.itemId];
          const levelReady = player.level >= offer.requiredLevel;
          const enemyReady = !offer.requiredEnemyId || hasDefeated(game, offer.requiredEnemyId);
          const forgeReady = forgeLevel >= offerForgeLevel(offer.id);
          const available = forgeReady && levelReady && enemyReady && player.souls.gte(offer.price);
          const reason = !forgeReady ? `Requiere Forja nivel ${offerForgeLevel(offer.id)}` : !levelReady ? `Requiere nivel ${offer.requiredLevel}` : !enemyReady ? `Derrota a ${enemiesById[offer.requiredEnemyId ?? ""]?.name ?? offer.requiredEnemyId}` : !player.souls.gte(offer.price) ? "Faltan Almas" : "Disponible";
          return <div key={offer.id} className={`rounded-lg border bg-slate-950/60 p-3 ${rankBorder[rankOf(item)]}`}>
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold text-white">{item.name}</p><p className="mt-1 text-xs text-slate-400">{item.slot} · <span className={rankText[rankOf(item)]}>{rankLabel[rankOf(item)]}</span> · Posees {player.inventory[item.id] ?? 0}</p></div>
              <button type="button" disabled={!available} onClick={() => { buyShopItem(offer.id); setMessage(`${item.name} comprado.`); }} className="rounded-lg bg-yellow-300 px-2 py-1.5 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Comprar</button>
            </div>
            <p className="mt-2 text-xs text-emerald-200">{Object.entries(item.statBonuses).map(([stat, value]) => `${stat.toUpperCase()} +${formatDecimal(value)}`).join(" · ")} · EP +{formatDecimal(item.epBonus)}</p>
            <p className="mt-1 text-xs text-violet-200">Precio: {formatDecimal(offer.price)} Almas</p>
            <p className={`mt-1 text-xs ${available ? "text-emerald-300" : "text-rose-300"}`}>{reason}</p>
          </div>;
        })}
      </div>
    </section>
  );
}
