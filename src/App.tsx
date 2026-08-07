import { useEffect } from "react";
import { ReincarnationQuiz } from "./components/Quiz/ReincarnationQuiz";
import { GameScreen } from "./components/Game/GameScreen";
import { setupAutoSave, usePersistenceStore } from "./store/usePersistenceStore";
import { useQuizStore } from "./store/useQuizStore";

export default function App() {
  const status = useQuizStore((state) => state.status);
  const loadSave = usePersistenceStore((state) => state.loadSave);

  useEffect(() => {
    loadSave();
    return setupAutoSave();
  }, [loadSave]);

  return status === "confirmed" ? <GameScreen /> : <ReincarnationQuiz />;
}
