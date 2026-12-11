import { useState } from "react";
import { usePlayerStore } from "../../store/usePlayerStore";
import { KindIcon, type SkillKind } from "../icons/SkillIcons";
import { BasicAttackSelector } from "./BasicAttackSelector";
import { RankPanel } from "./RankPanel";
import { SageAdvicePanel } from "./SageAdvicePanel";
import { learningSkillIds, SkillLearningPanel } from "./SkillLearningPanel";
import { SkillListPanel } from "./SkillListPanel";
import { SkillLoadoutPanel } from "./SkillLoadoutPanel";
import { skillsById } from "../../data/skills";
import { Tabs } from "./Tabs";
import "./skills.css";

type TabId = "learning" | "active" | "passive" | "spirit" | "ranks";

const icon = (kind: SkillKind) => <KindIcon kind={kind} size={18} />;

export function SkillsScreen() {
  const player = usePlayerStore((state) => state.player);
  const learning = learningSkillIds(player).length;
  const [tab, setTab] = useState<TabId>(learning > 0 ? "learning" : "active");
  const owned = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])];
  const count = (type: "active" | "passive" | "spirit") => owned.filter((id) => skillsById[id]?.actionType === type).length;

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <header>
        <h2 className="text-2xl font-bold text-white">Habilidades</h2>
        <p className="mt-0.5 text-sm text-slate-300">Gestiona tus habilidades, pasivas y espíritu.</p>
        <div className="sk-rule mt-2 max-w-md" aria-hidden="true" />
      </header>
      <SkillLoadoutPanel />
      <Tabs label="Secciones de habilidades" value={tab} onChange={setTab} tone="bg-violet-300 text-slate-950" tabs={[
        { id: "learning", label: "Aprendiendo", badge: learning, icon: icon("mind") },
        { id: "active", label: "Activas", badge: count("active"), icon: icon("strike") },
        { id: "passive", label: "Pasivas", badge: count("passive"), icon: icon("passive") },
        { id: "spirit", label: "Espíritu", badge: count("spirit"), icon: icon("spirit") },
        { id: "ranks", label: "Rangos", icon: icon("rank") },
      ]}>
        {tab === "learning" && <SkillLearningPanel />}
        {tab === "active" && <div className="space-y-4"><BasicAttackSelector /><SkillListPanel kind="active" /></div>}
        {tab === "passive" && <SkillListPanel kind="passive" />}
        {tab === "spirit" && <SkillListPanel kind="spirit" />}
        {tab === "ranks" && <div className="space-y-4">
          <SageAdvicePanel />
          <RankPanel />
          <p className="rounded-lg border border-dashed border-slate-700 p-3 text-xs text-slate-300">Fusiones y evoluciones: en el Taller de Habilidades (Tempest).</p>
        </div>}
      </Tabs>
    </div>
  );
}
