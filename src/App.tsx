import { lazy, Suspense, useEffect, useState } from "react";
import { ReincarnationQuiz } from "./components/Quiz/ReincarnationQuiz";
import { GameScreen } from "./components/Game/GameScreen";
import { setupAutoSave, usePersistenceStore } from "./store/usePersistenceStore";
import { useQuizStore } from "./store/useQuizStore";
import { AudioProvider } from "./audio/AudioProvider";
import { EvolutionCutscene } from "./components/UI/EvolutionCutscene";

const DemosScreen = lazy(() => import("./demos/DemosScreen").then((m) => ({ default: m.DemosScreen })));

export default function App() {
  // Ruta oculta: abrir con #demos
  const [demos, setDemos] = useState(() => location.hash === "#demos");
  useEffect(() => {
    const f = () => setDemos(location.hash === "#demos");
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  const status = useQuizStore((state) => state.status);
  const loadSave = usePersistenceStore((state) => state.loadSave);

  useEffect(() => {
    loadSave();
    return setupAutoSave();
  }, [loadSave]);

  if (demos) return <Suspense fallback={null}><DemosScreen /></Suspense>;
  return <><AudioProvider /><EvolutionCutscene />{status === "confirmed" ? <GameScreen /> : <ReincarnationQuiz />}</>;
}
