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
} as const;

export function useTutorialCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language === "hi" || language === "hi-Latn" ? language : "en"];
}
