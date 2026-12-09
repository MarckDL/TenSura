import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";

type StartedState = { clearedStageIds: string[]; buildingLevels: Record<string, number>; allyCount: number };

export const getStartedSteps = ({ clearedStageIds, buildingLevels, allyCount }: StartedState) => [
  { text: "Gana tu primera pelea en la pestaña Combate (Cueva de Jura).", done: clearedStageIds.length > 0 },
  { text: "Construye un edificio en Tempest con las almas y materiales que ganaste.", done: Object.values(buildingLevels).some((level) => level > 0) },
  { text: "Nombra a tu primer aliado en la Sala del Consejo.", done: allyCount > 0 },
];

export function GettingStarted() {
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const buildingLevels = useCityStore((state) => state.buildingLevels);
  const allyCount = useAllyStore((state) => state.allies.length);
  const steps = getStartedSteps({ clearedStageIds, buildingLevels, allyCount });
  if (steps.every((step) => step.done)) return null;

  return (
    <section aria-label="Primeros pasos" className="rounded-xl border border-amber-300/30 bg-amber-300/5 p-4">
      <h3 className="font-semibold text-amber-100">Primeros pasos</h3>
      <ul className="mt-2 space-y-1 text-sm">
        {steps.map((step) => (
          <li key={step.text} className={step.done ? "text-slate-500 line-through" : "text-slate-200"}>
            <span aria-hidden="true">{step.done ? "✓ " : "○ "}</span>{step.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
