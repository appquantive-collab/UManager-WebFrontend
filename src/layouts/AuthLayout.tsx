import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Mic } from "lucide-react";
import { BrandIcon } from "../components/layout/BrandIcon";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useAuthCopy } from "../pages/auth/auth-copy";
import "./auth.css";

interface AuthLayoutProps {
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
  variant?: "default" | "login" | "verify";
  footer?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
}

export function AuthLayout({ title, subtitle, children, variant = "default", footer, onBack, backLabel }: AuthLayoutProps) {
  const { t } = useTranslation();
  const copy = useAuthCopy();

  useEffect(() => {
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const previousViewport = viewport?.content;
    document.documentElement.classList.add("vm-auth-page");
    if (viewport) viewport.content = "width=device-width, initial-scale=1.0, viewport-fit=cover";
    return () => {
      document.documentElement.classList.remove("vm-auth-page");
      if (viewport && previousViewport) viewport.content = previousViewport;
    };
  }, []);

  return (
    <div className="vm-auth">
      <div className={`vm-auth-shell vm-auth-shell--${variant}`}>
        <span className="vm-auth-corner vm-auth-corner-top" aria-hidden="true" />
        <span className="vm-auth-corner vm-auth-corner-bottom" aria-hidden="true" />
        <header className="vm-auth-header">
          {onBack ? <button type="button" className="vm-auth-back" onClick={onBack} aria-label={backLabel ?? t("auth.otp.changeNumber")}><ChevronLeft size={18} aria-hidden="true" /></button> : <Link to="/" className="vm-auth-brand" aria-label={t("auth.layout.backToHome")}><span className="vm-auth-brand-mark"><Mic size={19} strokeWidth={2.2} aria-hidden="true" /></span><span><strong>Voice<span>Munshi</span></strong><small>{copy.tagline}</small></span></Link>}
          {variant !== "verify" && <LanguageSwitcher className="vm-auth-language" />}
        </header>
        <main className="vm-auth-main">
          <div className="vm-auth-content">
            {variant === "verify" && <AuthLockIllustration />}
            <div className={`vm-auth-heading${variant === "verify" ? " vm-auth-heading--center" : ""}`}>
              <div><h1>{title}</h1><p>{subtitle}</p></div>
              {variant === "login" && <BrandIcon className="vm-auth-avatar" alt="VoiceMunshi mascot" />}
            </div>
            <div className="vm-auth-form-content">{children}</div>
          </div>
        </main>
        {footer && <footer className="vm-auth-footer">{footer}</footer>}
      </div>
    </div>
  );
}

function AuthLockIllustration() {
  return (
    <svg className="vm-auth-lock" width="100" height="100" viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="vm-auth-lock-body" x1="29" y1="44" x2="76" y2="88" gradientUnits="userSpaceOnUse"><stop stopColor="#E9A67A" /><stop offset=".5" stopColor="#C56432" /><stop offset="1" stopColor="#9B2F00" /></linearGradient>
        <linearGradient id="vm-auth-lock-shackle" x1="36" y1="18" x2="64" y2="52" gradientUnits="userSpaceOnUse"><stop stopColor="#A53D0B" /><stop offset=".5" stopColor="#E9A67A" /><stop offset="1" stopColor="#B66C43" /></linearGradient>
      </defs>
      <ellipse cx="51" cy="87" rx="27" ry="4" fill="#261814" opacity=".06" />
      <path d="M37 49V32C37 15 63 15 63 32V49" stroke="#EAD7CA" strokeWidth="8" strokeLinecap="round" transform="translate(2 2)" />
      <path d="M37 49V32C37 15 63 15 63 32V49" stroke="url(#vm-auth-lock-shackle)" strokeWidth="6" strokeLinecap="round" />
      <rect x="29" y="44" width="43" height="38" rx="8" fill="url(#vm-auth-lock-body)" />
      <path d="M35 47H61" stroke="#FFDBBC" strokeWidth="2" strokeLinecap="round" opacity=".6" />
      <path d="M68 48V75" stroke="#FFE8D8" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      <circle cx="50" cy="59" r="3" fill="#FFF8F6" /><path d="M50 62V68" stroke="#FFF8F6" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="50" cy="58" rx="37" ry="10" transform="rotate(-24 50 58)" stroke="#C8BEB5" strokeWidth="1" />
      <path d="m77 37 2-6 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#F2E9E1" />
    </svg>
  );
}
