import { ReincarnationQuiz } from "./components/Quiz/ReincarnationQuiz";
import { GameScreen } from "./components/Game/GameScreen";
import { useQuizStore } from "./store/useQuizStore";

export default function App() {
  const status = useQuizStore((state) => state.status);

  return status === "confirmed" ? <GameScreen /> : <ReincarnationQuiz />;
}
