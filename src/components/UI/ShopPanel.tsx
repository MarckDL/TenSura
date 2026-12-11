import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { rankBorder, rankLabel, rankOf, rankText } from "../../utils/itemRank";
import { offerForgeLevel } from "../../data/forgeTiers";
import { shopOffers } from "../../data/shopOffers";
import { useCityStore } from "../../store/useCityStore";
import { hasDefeated, useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { ItemIcon } from "../icons/ItemIcons";
import { CoinsIcon } from "../icons/NavIcons";
import { Banner, Chip, ChipList, fmt, goldButton, slotLabel } from "./PanelParts";

export function ShopPanel() {
  const player = usePlayerStore((state) => state.player);
  const buyShopItem = usePlayerStore((state) => state.buyShopItem);
  const game = useGameStore();
  const forgeLevel = useCityStore((state) => state.buildingLevels.forge ?? 0);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section className="space-y-3" aria-label="Tienda de equipo">
      <Banner icon={<CoinsIcon size={18} />} tone="border-yellow-400/30 bg-yellow-400/5 text-slate-200">Tienda de equipo: stock ilimitado de equipo fijo. Las compras utilizan Almas.</Banner>
      {message && <p role="status" className="text-xs text-yellow-100">{message}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {shopOffers.map((offer) => {
          const item = itemsById[offer.itemId];
          const rank = rankOf(item);
          const levelReady = player.level >= offer.requiredLevel;
          const enemyReady = !offer.requiredEnemyId || hasDefeated(game, offer.requiredEnemyId);
          const forgeReady = forgeLevel >= offerForgeLevel(offer.id);
          const soulsReady = player.souls.gte(offer.price);
          const available = forgeReady && levelReady && enemyReady && soulsReady;
          const reason = !forgeReady ? `Requiere Forja Nv. ${offerForgeLevel(offer.id)}` : !levelReady ? `Requiere Nivel ${offer.requiredLevel}` : !enemyReady ? `Derrota a ${enemiesById[offer.requiredEnemyId ?? ""]?.name ?? offer.requiredEnemyId}` : !soulsReady ? "Faltan Almas" : "";
          return <div key={offer.id} className={`flex flex-col rounded-lg border p-3 ${rankBorder[rank]} ${available ? "bg-emerald-950/40" : "bg-slate-950/60"}`}>
            <div className="flex items-start gap-3">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-md border bg-slate-900 ${rankBorder[rank]} ${rankText[rank]}`}><ItemIcon name={item.name} slot={item.slot} size={34} /></span>
              <div className="min-w-0"><p className={`font-semibold ${rankText[rank]}`}>{item.name}</p><p className="text-xs text-slate-300">{slotLabel[item.slot]} · {rankLabel[rank]} · Posees {player.inventory[item.id] ?? 0}</p></div>
            </div>
            <p className="mt-2 text-xs text-emerald-200">{Object.entries(item.statBonuses).map(([stat, value]) => `${stat.toUpperCase()} +${fmt(value)}`).join(" · ")} · EP +{fmt(item.epBonus)}</p>
            <div className="mt-3 flex items-center justify-between gap-2 pt-1">
              <ChipList label={`Precio de ${item.name}`}><Chip ok={soulsReady}>{`${fmt(offer.price)} Almas`}</Chip></ChipList>
              <button type="button" disabled={!available} aria-label={`Comprar ${item.name}`} onClick={() => { buyShopItem(offer.id); setMessage(`${item.name} comprado.`); }} className={`${goldButton} shrink-0`}>Comprar</button>
            </div>
            {reason && <p className="mt-2 text-xs text-rose-300">{reason}</p>}
          </div>;
        })}
      </div>
    </section>
  );
}
