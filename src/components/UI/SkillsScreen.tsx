import { useState } from "react";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { BasicAttackSelector } from "./BasicAttackSelector";
import { RankPanel } from "./RankPanel";
import { SageAdvicePanel } from "./SageAdvicePanel";
import { SkillLabPanel } from "./SkillLabPanel";
import { learningSkillIds, SkillLearningPanel } from "./SkillLearningPanel";
import { SkillListPanel } from "./SkillListPanel";
import { SkillLoadoutPanel } from "./SkillLoadoutPanel";
import { Tabs } from "./Tabs";

type TabId = "learning" | "active" | "passive" | "spirit" | "ranks" | "lab";

export function SkillsScreen() {
  const player = usePlayerStore((state) => state.player);
  const workshop = useCityStore((state) => state.buildingLevels["skill-workshop"] ?? 0);
  const learning = learningSkillIds(player).length;
  const [tab, setTab] = useState<TabId>(learning > 0 ? "learning" : "active");

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Habilidades</h2>
      <SkillLoadoutPanel />
      <Tabs label="Secciones de habilidades" value={tab} onChange={setTab} tone="bg-violet-300 text-slate-950" tabs={[
        { id: "learning", label: "Aprendiendo", badge: learning },
        { id: "active", label: "Activas" },
        { id: "passive", label: "Pasivas" },
        { id: "spirit", label: "Espíritu" },
        { id: "ranks", label: "Rangos" },
        { id: "lab", label: "Fusión y laboratorio" },
      ]}>
        {tab === "learning" && <SkillLearningPanel />}
        {tab === "active" && <div className="space-y-4"><BasicAttackSelector /><SkillListPanel kind="active" /></div>}
        {tab === "passive" && <SkillListPanel kind="passive" />}
        {tab === "spirit" && <SkillListPanel kind="spirit" />}
        {tab === "ranks" && <div className="space-y-4"><SageAdvicePanel /><RankPanel /></div>}
        {tab === "lab" && (workshop > 0
          ? <SkillLabPanel />
          : <p className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">Para fusionar o evolucionar habilidades construye el Taller de Habilidades en Tempest.</p>)}
      </Tabs>
    </div>
  );
}
