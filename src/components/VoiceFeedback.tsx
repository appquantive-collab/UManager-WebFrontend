import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useVoiceStore } from "../lib/speech";
import { showError } from "../lib/toast";

export function VoiceFeedback() {
  const { t } = useTranslation();
  const error = useVoiceStore(state => state.error);
  useEffect(() => {
    if (!error) return;
    showError(t(`voiceOutput.${error}`));
    useVoiceStore.setState({ error: null });
  }, [error, t]);
  return null;
}
