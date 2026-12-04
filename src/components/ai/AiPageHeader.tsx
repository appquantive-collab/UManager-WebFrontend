import { AudioLines, Menu, Search, Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useVoiceStore, voiceOutputSupported } from "../../lib/speech";
import { useAuthStore } from "../../lib/auth-store";
import { NotificationsMenu } from "../layout/NotificationsMenu";
import { UserMenu } from "../layout/UserMenu";

export function AiPageHeader({ onMenuClick, onLogout }: { onMenuClick: () => void; onLogout: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const enabled = useVoiceStore(state => state.enabled);
  const setEnabled = useVoiceStore(state => state.setEnabled);
  const name = useAuthStore(state => state.user?.name) ?? "";
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "?";
  return <header className="vm-ai-topbar">
    <div className="vm-ai-topbar-brand"><button type="button" className="vm-ai-icon vm-ai-menu-toggle" onClick={onMenuClick} aria-label={t("layout.openNavigation", { defaultValue: "Open features menu" })}><Menu size={18} aria-hidden="true" /></button>
      <span className="vm-ai-brand-mark"><AudioLines size={20} aria-hidden="true" /></span><span className="vm-ai-wordmark">Voice<span>Munshi</span></span>
    </div>
    <div className="vm-ai-topbar-tools">
      <button type="button" className="vm-ai-icon" onClick={() => navigate("/app/search")} aria-label={t("common.search")}><Search size={17} aria-hidden="true" /></button>
      {voiceOutputSupported && <button type="button" className="vm-ai-icon" onClick={() => setEnabled(!enabled)} aria-pressed={enabled} aria-label={t(enabled ? "welcomeChat.voice.speakerOff" : "welcomeChat.voice.speakerOn")}>{enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}</button>}
      <NotificationsMenu variant="mobile" />
      <UserMenu onLogout={onLogout} menuClassName="right-0 top-full mt-2" trigger={({ open, toggle }) => <button type="button" className="vm-ai-account" onClick={toggle} aria-expanded={open} aria-haspopup="menu" aria-label={t("layout.account")}>{initials}</button>} />
    </div>
  </header>;
}
