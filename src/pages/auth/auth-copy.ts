import { useTranslation } from "react-i18next";

const copy = {
  en: {
    tagline: "Speak your business, simply.", welcome: "Welcome ", welcomeAccent: "Back!",
    phoneDescription: "Enter your mobile number to sign in to your business.", remember: "Remember my number", emailLink: "Sign in with email?",
    verifyTitle: "Verify your ", verifyAccent: "OTP", otpBefore: "We sent a 6-digit code to ", otpAfter: ".",
    verifyButton: "Verify & Continue", security: "Your information is always safe with us.", signupPrompt: "New to VoiceMunshi?", resendIn: "Resend ({{seconds}}s)",
  },
  "hi-Latn": {
    tagline: "Bolkar Khata Likhein", welcome: "Welcome ", welcomeAccent: "Back!",
    phoneDescription: "Sign in karne ke liye apna mobile number daalein", remember: "Number yaad rakhein", emailLink: "Email se sign in?",
    verifyTitle: "OTP ", verifyAccent: "Verify Karein?", otpBefore: "Humne ", otpAfter: " par 6-digit code bheja hai.",
    verifyButton: "Verify & Aage Badhein", security: "Aapki jaankari humare saath bilkul surakshit hai.", signupPrompt: "Abhi business nahi hai?", resendIn: "Resend ({{seconds}}s)",
  },
  hi: {
    tagline: "बोलकर खाता लिखें", welcome: "फिर से ", welcomeAccent: "नमस्ते!",
    phoneDescription: "साइन इन करने के लिए अपना मोबाइल नंबर डालें", remember: "नंबर याद रखें", emailLink: "ईमेल से साइन इन?",
    verifyTitle: "OTP ", verifyAccent: "वेरीफ़ाई करें?", otpBefore: "हमने ", otpAfter: " पर 6 अंकों का कोड भेजा है।",
    verifyButton: "वेरीफ़ाई करें और आगे बढ़ें", security: "आपकी जानकारी हमारे साथ सुरक्षित है।", signupPrompt: "वॉइसमुंशी पर नए हैं?", resendIn: "दोबारा भेजें ({{seconds}}s)",
  },
  pa: {
    tagline: "ਬੋਲ ਕੇ ਖਾਤਾ ਲਿਖੋ", welcome: "ਫਿਰ ਤੋਂ ", welcomeAccent: "ਜੀ ਆਇਆਂ ਨੂੰ!",
    phoneDescription: "ਸਾਈਨ ਇਨ ਕਰਨ ਲਈ ਆਪਣਾ ਮੋਬਾਈਲ ਨੰਬਰ ਪਾਓ", remember: "ਨੰਬਰ ਯਾਦ ਰੱਖੋ", emailLink: "ਈਮੇਲ ਨਾਲ ਸਾਈਨ ਇਨ?",
    verifyTitle: "OTP ", verifyAccent: "ਪੁਸ਼ਟੀ ਕਰੋ", otpBefore: "ਅਸੀਂ ", otpAfter: " ਉੱਤੇ 6 ਅੰਕਾਂ ਦਾ ਕੋਡ ਭੇਜਿਆ ਹੈ।",
    verifyButton: "ਪੁਸ਼ਟੀ ਕਰੋ ਅਤੇ ਅੱਗੇ ਵਧੋ", security: "ਤੁਹਾਡੀ ਜਾਣਕਾਰੀ ਸਾਡੇ ਕੋਲ ਸੁਰੱਖਿਅਤ ਹੈ।", signupPrompt: "ਵੌਇਸਮੁਨਸ਼ੀ ਉੱਤੇ ਨਵੇਂ ਹੋ?", resendIn: "ਦੁਬਾਰਾ ਭੇਜੋ ({{seconds}}s)",
  },
  gu: {
    tagline: "બોલીને ખાતું લખો", welcome: "ફરી ", welcomeAccent: "સ્વાગત છે!",
    phoneDescription: "સાઇન ઇન કરવા માટે તમારો મોબાઇલ નંબર નાખો", remember: "નંબર યાદ રાખો", emailLink: "ઇમેઇલથી સાઇન ઇન?",
    verifyTitle: "OTP ", verifyAccent: "ચકાસો", otpBefore: "અમે ", otpAfter: " પર 6 અંકનો કોડ મોકલ્યો છે.",
    verifyButton: "ચકાસો અને આગળ વધો", security: "તમારી માહિતી અમારી પાસે સુરક્ષિત છે.", signupPrompt: "વૉઇસમુનશી પર નવા છો?", resendIn: "ફરી મોકલો ({{seconds}}s)",
  },
  ar: {
    tagline: "أدِر تجارتك بصوتك، ببساطة.", welcome: "مرحبًا ", welcomeAccent: "بعودتك!",
    phoneDescription: "أدخل رقم هاتفك المحمول لتسجيل الدخول إلى نشاطك التجاري.", remember: "تذكّر رقمي", emailLink: "تسجيل الدخول بالبريد الإلكتروني؟",
    verifyTitle: "تحقق من ", verifyAccent: "رمز OTP", otpBefore: "أرسلنا رمزًا من 6 أرقام إلى ", otpAfter: ".",
    verifyButton: "تحقق وتابع", security: "معلوماتك دائمًا في أمان معنا.", signupPrompt: "جديد على VoiceMunshi؟", resendIn: "إعادة الإرسال ({{seconds}}ث)",
  },
} as const;

export function useAuthCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language && language in copy ? (language as keyof typeof copy) : "en"];
}

const PHONE_PREFERENCE_KEY = "voicemunshi.login-phone";

export function normalizeLoginPhone(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function readPhonePreference(): { remember: boolean; phone: string } {
  try {
    const value = JSON.parse(localStorage.getItem(PHONE_PREFERENCE_KEY) ?? "null");
    if (value && typeof value.remember === "boolean") return {
      remember: value.remember,
      phone: value.remember && typeof value.phone === "string" && /^\d{10}$/.test(value.phone) ? value.phone : "",
    };
  } catch { /* Storage may be unavailable in private browsing. */ }
  return { remember: true, phone: "" };
}

export function savePhonePreference(remember: boolean, phone: string) {
  try { localStorage.setItem(PHONE_PREFERENCE_KEY, JSON.stringify({ remember, phone: remember && /^\d{10}$/.test(phone) ? phone : "" })); }
  catch { /* Remembering a number is optional and never blocks sign-in. */ }
}
