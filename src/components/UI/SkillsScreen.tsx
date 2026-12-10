import { SkillCodexPanel } from "./SkillCodexPanel";
import { SageAdvicePanel } from "./SageAdvicePanel";
import { RankPanel } from "./RankPanel";
import { BasicAttackSelector } from "./BasicAttackSelector";
import { SkillLoadoutPanel } from "./SkillLoadoutPanel";

export function SkillsScreen() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Habilidades</h2>
      <p className="max-w-prose text-sm text-slate-400">
        Equipa hasta 4 activas (teclas 1-4 en combate) y 4 pasivas. Cada habilidad dice qué hace de verdad en la pelea.
        Para fusionar o evolucionar, construye el Taller de Habilidades en Tempest.
      </p>
      <BasicAttackSelector />
      <SkillLoadoutPanel />
      <SageAdvicePanel />
      <RankPanel />
      <SkillCodexPanel />
    </div>
  );
}
