import { useTranslation } from "react-i18next";

const copy = {
  en: {
    tagline: "Speak your business, simply.", skip: "Skip", next: "Next", finish: "Get Started",
    account: "Already have an account?", signIn: "Sign In", play: "Play demo video", pause: "Pause demo video",
    slides: [
      { title: "Create Bills ", accent: "by Voice", description: "Just speak to create a GST or simple bill in seconds, then share it directly on WhatsApp." },
      { title: "Credit & ", accent: "Collections", description: "Keep every customer's balance and payment reminders together, without the hassle." },
      { title: "Your Daily ", accent: "Profit", description: "See your sales, expenses, and profit at a glance and make better decisions for your business." },
    ],
  },
  "hi-Latn": {
    tagline: "Bolkar Khata Likhein", skip: "Skip", next: "Aage Badhein", finish: "Shuru Karein",
    account: "Pehle se account hai?", signIn: "Sign In", play: "Demo video chalayein", pause: "Demo video rokein",
    slides: [
      { title: "Bolkar Bill ", accent: "Banayein", description: "Bas bolkar 5 second mein GST ya kachcha bill banayein aur seedha WhatsApp par bhejein." },
      { title: "Udhaar & ", accent: "Vasooli", description: "Har grahak ka hisaab aur payment reminder automatic — bina kisi jhanjhat ke." },
      { title: "Roz Ka ", accent: "Munafa", description: "Din bhar ki bikri, kharch aur munafa ek nazar mein dekhein aur business badhayein." },
    ],
  },
  hi: {
    tagline: "बोलकर खाता लिखें", skip: "छोड़ें", next: "आगे बढ़ें", finish: "शुरू करें",
    account: "पहले से खाता है?", signIn: "साइन इन", play: "डेमो वीडियो चलाएँ", pause: "डेमो वीडियो रोकें",
    slides: [
      { title: "बोलकर बिल ", accent: "बनाएँ", description: "बस बोलकर कुछ सेकंड में GST या कच्चा बिल बनाएँ और सीधे WhatsApp पर भेजें।" },
      { title: "उधार और ", accent: "वसूली", description: "हर ग्राहक का हिसाब और पेमेंट रिमाइंडर एक जगह — बिना किसी झंझट के।" },
      { title: "रोज़ का ", accent: "मुनाफ़ा", description: "दिन भर की बिक्री, खर्च और मुनाफ़ा एक नज़र में देखें और व्यापार बढ़ाएँ।" },
    ],
  },
  pa: {
    tagline: "ਬੋਲ ਕੇ ਖਾਤਾ ਲਿਖੋ", skip: "ਛੱਡੋ", next: "ਅੱਗੇ ਵਧੋ", finish: "ਸ਼ੁਰੂ ਕਰੋ",
    account: "ਪਹਿਲਾਂ ਤੋਂ ਖਾਤਾ ਹੈ?", signIn: "ਸਾਈਨ ਇਨ", play: "ਡੈਮੋ ਵੀਡੀਓ ਚਲਾਓ", pause: "ਡੈਮੋ ਵੀਡੀਓ ਰੋਕੋ",
    slides: [
      { title: "ਬੋਲ ਕੇ ਬਿੱਲ ", accent: "ਬਣਾਓ", description: "ਬੱਸ ਬੋਲ ਕੇ ਕੁਝ ਸਕਿੰਟਾਂ ਵਿੱਚ GST ਜਾਂ ਕੱਚਾ ਬਿੱਲ ਬਣਾਓ ਅਤੇ ਸਿੱਧਾ WhatsApp ਉੱਤੇ ਭੇਜੋ।" },
      { title: "ਉਧਾਰ ਅਤੇ ", accent: "ਵਸੂਲੀ", description: "ਹਰ ਗਾਹਕ ਦਾ ਹਿਸਾਬ ਅਤੇ ਪੇਮੈਂਟ ਰਿਮਾਈਂਡਰ ਇੱਕ ਥਾਂ — ਬਿਨਾਂ ਕਿਸੇ ਝੰਜਟ ਦੇ।" },
      { title: "ਰੋਜ਼ ਦਾ ", accent: "ਮੁਨਾਫ਼ਾ", description: "ਦਿਨ ਭਰ ਦੀ ਵਿਕਰੀ, ਖ਼ਰਚਾ ਅਤੇ ਮੁਨਾਫ਼ਾ ਇੱਕ ਨਜ਼ਰ ਵਿੱਚ ਦੇਖੋ ਅਤੇ ਕਾਰੋਬਾਰ ਵਧਾਓ।" },
    ],
  },
  gu: {
    tagline: "બોલીને ખાતું લખો", skip: "છોડો", next: "આગળ વધો", finish: "શરૂ કરો",
    account: "પહેલેથી ખાતું છે?", signIn: "સાઇન ઇન", play: "ડેમો વીડિયો ચલાવો", pause: "ડેમો વીડિયો રોકો",
    slides: [
      { title: "બોલીને બિલ ", accent: "બનાવો", description: "બસ બોલીને થોડી સેકન્ડમાં GST કે કાચું બિલ બનાવો અને સીધું WhatsApp પર મોકલો." },
      { title: "ઉધાર અને ", accent: "વસૂલી", description: "દરેક ગ્રાહકનો હિસાબ અને પેમેન્ટ રિમાઇન્ડર એક જગ્યાએ — કોઈ ઝંઝટ વગર." },
      { title: "રોજનો ", accent: "નફો", description: "આખા દિવસનું વેચાણ, ખર્ચ અને નફો એક નજરે જુઓ અને ધંધો વધારો." },
    ],
  },
  ar: {
    tagline: "أدِر تجارتك بصوتك، ببساطة.", skip: "تخطَّ", next: "التالي", finish: "ابدأ الآن",
    account: "لديك حساب بالفعل؟", signIn: "تسجيل الدخول", play: "تشغيل الفيديو التوضيحي", pause: "إيقاف الفيديو التوضيحي",
    slides: [
      { title: "أنشئ الفواتير ", accent: "بصوتك", description: "تحدّث فقط لإنشاء فاتورة ضريبية أو بسيطة في ثوانٍ، ثم شاركها مباشرة على WhatsApp." },
      { title: "الديون ", accent: "والتحصيل", description: "رصيد كل عميل وتذكيرات الدفع في مكان واحد، دون عناء." },
      { title: "ربحك ", accent: "اليومي", description: "شاهد مبيعاتك ومصروفاتك وأرباحك بنظرة واحدة واتخذ قرارات أفضل لتجارتك." },
    ],
  },
} as const;

export function useTutorialCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language && language in copy ? (language as keyof typeof copy) : "en"];
}
