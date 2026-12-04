import { Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useVoiceStore, voiceOutputSupported } from "../../lib/speech";
import { useAuthStore } from "../../lib/auth-store";
import { UserMenu } from "../layout/UserMenu";
import { LandingNav } from "../../pages/landing/LandingNav";
import "../../pages/landing/landing-layout.css";

export function AiPageHeader({ onMenuClick, onLogout }: { onMenuClick: () => void; onLogout: () => void }) {
  const { t } = useTranslation();
  const enabled = useVoiceStore(state => state.enabled);
  const setEnabled = useVoiceStore(state => state.setEnabled);
  const name = useAuthStore(state => state.user?.name) ?? "";
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "?";
  return <div className="vm-landing vm-ai-shared-header" lang="en">
    <LandingNav onAppMenuClick={onMenuClick} appControls={<>
      {voiceOutputSupported && <button type="button" className="vm-ai-header-voice" onClick={() => setEnabled(!enabled)} aria-pressed={enabled} aria-label={t(enabled ? "welcomeChat.voice.speakerOff" : "welcomeChat.voice.speakerOn")}>{enabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}</button>}
      <UserMenu onLogout={onLogout} menuClassName="right-0 top-full mt-2" trigger={({ open, toggle }) => <button type="button" className="vm-ai-header-account" onClick={toggle} aria-expanded={open} aria-haspopup="menu" aria-label={t("layout.account")}>{initials}</button>} />
    </>} />
  </div>;
}
