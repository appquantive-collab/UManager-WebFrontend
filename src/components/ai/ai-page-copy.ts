import { useTranslation } from "react-i18next";

const copy = {
  en: {
    knows: "Knows your business", greeting: "Hello", welcome: "Ask anything about your business", description: "Sales, stock, credit, profit, or GST — type a message or tap the mic.", loading: "Connecting…", unavailable: "Unavailable", online: "Online",
    suggestions: "Try asking", suggestionsDescription: "Suggestions for your business", more: "More", less: "Less", answer: "Munshi AI answer", subtitle: "Your business assistant", placeholder: "Message Munshi AI…", retry: "Try again", historyError: "Your conversation could not load. Try again to see earlier messages.",
    prompts: ["How much did I sell today?", "Who owes me the most?", "Which products should I restock?", "What is this month's profit?", "Show overdue customer payments", "Show today's expenses"],
    followUps: ["Compare with last month", "Show low stock", "Add a new supplier"],
  },
  "hi-Latn": {
    knows: "Aapka business jaanta hai", greeting: "Namaste", welcome: "Business ke baare mein kuch bhi poochhein", description: "Bikri, stock, udhaar, munafa ya GST — likhein ya mic dabakar bolein.", loading: "Jud rahe hain…", unavailable: "Abhi uplabdh nahi", online: "Online",
    suggestions: "Poochh Kar Dekhein", suggestionsDescription: "Aapke business ke liye sujhav", more: "More", less: "Kam", answer: "Munshi AI jawab", subtitle: "Aapka business assistant", placeholder: "Munshi AI ko message karein…", retry: "Phir koshish karein", historyError: "Purani baatein load nahi hui. Dobara koshish karein.",
    prompts: ["Aaj kitni bikri hui?", "Sabse zyada udhaar kis par hai?", "Kaun sa maal mangwana chahiye?", "Is mahine kitna munafa hua?", "Baaki udhaar dikhao", "Aaj ke kharche dikhao"],
    followUps: ["Pichhle mahine se compare", "Kam stock dikhao", "Naya supplier jodo"],
  },
  hi: {
    knows: "आपका कारोबार जानता है", greeting: "नमस्ते", welcome: "कारोबार के बारे में कुछ भी पूछें", description: "बिक्री, स्टॉक, उधार, मुनाफ़ा या GST — लिखें या माइक दबाकर बोलें।", loading: "जुड़ रहे हैं…", unavailable: "अभी उपलब्ध नहीं", online: "ऑनलाइन",
    suggestions: "पूछकर देखें", suggestionsDescription: "आपके कारोबार के लिए सुझाव", more: "और", less: "कम", answer: "मुंशी AI का जवाब", subtitle: "आपका कारोबार सहायक", placeholder: "मुंशी AI को संदेश लिखें…", retry: "फिर कोशिश करें", historyError: "पुरानी बातचीत लोड नहीं हुई। फिर कोशिश करें।",
    prompts: ["आज कितनी बिक्री हुई?", "सबसे ज़्यादा उधार किस पर है?", "कौन सा माल मँगवाना चाहिए?", "इस महीने कितना मुनाफ़ा हुआ?", "बाकी उधार दिखाओ", "आज के खर्च दिखाओ"],
    followUps: ["पिछले महीने से तुलना", "कम स्टॉक दिखाओ", "नया सप्लायर जोड़ो"],
  },
} as const;

export function useAiPageCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language === "hi" || language === "hi-Latn" ? language : "en"];
}
