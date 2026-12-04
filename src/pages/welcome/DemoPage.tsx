import { useNavigate } from "react-router-dom";
import { TutorialScreen } from "../../components/TutorialScreen";
import { completeTutorial } from "../../lib/tutorial";

// A replayable demo also lets returning visitors watch the introduction again.
export function DemoPage() {
  const navigate = useNavigate();
  const finish = () => { completeTutorial(); void navigate("/welcome"); };
  const signIn = () => { completeTutorial(); void navigate("/login"); };
  return <TutorialScreen onComplete={finish} onSkip={signIn} onSignIn={signIn} />;
}
