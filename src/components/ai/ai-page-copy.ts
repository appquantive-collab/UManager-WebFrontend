import { useTranslation } from "react-i18next";

const copy = {
  en: {
    knows: "Knows your business", greeting: "Hello", welcome: "Ask anything about your business", description: "Sales, stock, credit, profit, or GST — type a message or tap the mic.", loading: "Connecting…", unavailable: "Unavailable", online: "Online",
    suggestions: "Try asking", suggestionsDescription: "Suggestions for your business", more: "More", less: "Less", answer: "Munshi AI answer", subtitle: "Your business assistant", placeholder: "Message Munshi AI…", retry: "Try again", historyError: "Your conversation could not load. Try again to see earlier messages.",
    prompts: ["How much did I sell today?", "Who owes me the most?", "Which products should I restock?", "What is this month's profit?", "Show overdue customer payments", "Show today's expenses"],
    honorific: "", newWelcome: "I'm your Munshi. Let's set up your business", newDescription: "Just speak or type: make a bill, add an item or a customer. Start with any one below.",
    newPrompts: ["Make my first bill", "Add a new item", "Add a customer", "What can Munshi do?", "Add a customer's old dues", "Add stock I already have"],
    followUps: ["Compare with last month", "Show low stock", "Add a new supplier"],
  },
  "hi-Latn": {
    knows: "Aapka business jaanta hai", greeting: "Namaste", welcome: "Business ke baare mein kuch bhi poochhein", description: "Bikri, stock, udhaar, munafa ya GST — likhein ya mic dabakar bolein.", loading: "Jud rahe hain…", unavailable: "Abhi uplabdh nahi", online: "Online",
    suggestions: "Poochh kar dekhein", suggestionsDescription: "Aapke business ke liye sujhav", more: "Aur dekhein", less: "Kam", answer: "Munshi AI ka jawab", subtitle: "Aapke business ka sahayak", placeholder: "Kuch poochhein…", retry: "Phir koshish karein", historyError: "Purani baatein load nahi hui. Dobara koshish karein.",
    prompts: ["Aaj kitni bikri hui?", "Sabse zyada udhaar kis par hai?", "Kaun sa maal mangwana chahiye?", "Is mahine kitna munafa hua?", "Baaki udhaar dikhao", "Aaj ke kharche dikhao"],
    honorific: " ji", newWelcome: "Main aapka Munshi hoon. Aaiye, shuru karte hain", newDescription: "Bas boliye ya likhiye: bill banana, maal jodna, grahak jodna. Neeche se koi ek kaam chuniye.",
    newPrompts: ["Mera pehla bill banao", "Naya maal (item) jodo", "Naya grahak jodo", "Munshi kya-kya kar sakta hai?", "Purana udhaar khate mein chadhao", "Jo stock rakha hai woh jodo"],
    followUps: ["Pichhle mahine se tulna karo", "Kam stock dikhao", "Naya supplier jodo"],
  },
  hi: {
    knows: "आपका कारोबार जानता है", greeting: "नमस्ते", welcome: "कारोबार के बारे में कुछ भी पूछें", description: "बिक्री, स्टॉक, उधार, मुनाफ़ा या GST — लिखें या माइक दबाकर बोलें।", loading: "जुड़ रहे हैं…", unavailable: "अभी उपलब्ध नहीं", online: "ऑनलाइन",
    suggestions: "पूछकर देखें", suggestionsDescription: "आपके कारोबार के लिए सुझाव", more: "और", less: "कम", answer: "मुंशी AI का जवाब", subtitle: "आपका कारोबार सहायक", placeholder: "मुंशी AI को संदेश लिखें…", retry: "फिर कोशिश करें", historyError: "पुरानी बातचीत लोड नहीं हुई। फिर कोशिश करें।",
    prompts: ["आज कितनी बिक्री हुई?", "सबसे ज़्यादा उधार किस पर है?", "कौन सा माल मँगवाना चाहिए?", "इस महीने कितना मुनाफ़ा हुआ?", "बाकी उधार दिखाओ", "आज के खर्च दिखाओ"],
    honorific: " जी", newWelcome: "मैं आपका मुंशी हूँ। आइए, शुरू करते हैं", newDescription: "बस बोलिए या लिखिए: बिल बनाना, माल जोड़ना, ग्राहक जोड़ना। नीचे से कोई एक काम चुनिए।",
    newPrompts: ["मेरा पहला बिल बनाओ", "नया माल (आइटम) जोड़ो", "नया ग्राहक जोड़ो", "मुंशी क्या-क्या कर सकता है?", "पुराना उधार खाते में चढ़ाओ", "जो स्टॉक रखा है वो जोड़ो"],
    followUps: ["पिछले महीने से तुलना", "कम स्टॉक दिखाओ", "नया सप्लायर जोड़ो"],
  },
  pa: {
    knows: "ਤੁਹਾਡਾ ਕਾਰੋਬਾਰ ਜਾਣਦਾ ਹੈ", greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", welcome: "ਕਾਰੋਬਾਰ ਬਾਰੇ ਕੁਝ ਵੀ ਪੁੱਛੋ", description: "ਵਿਕਰੀ, ਸਟਾਕ, ਉਧਾਰ, ਮੁਨਾਫ਼ਾ ਜਾਂ GST — ਲਿਖੋ ਜਾਂ ਮਾਈਕ ਦਬਾ ਕੇ ਬੋਲੋ।", loading: "ਜੁੜ ਰਹੇ ਹਾਂ…", unavailable: "ਹੁਣ ਉਪਲਬਧ ਨਹੀਂ", online: "ਔਨਲਾਈਨ",
    suggestions: "ਪੁੱਛ ਕੇ ਦੇਖੋ", suggestionsDescription: "ਤੁਹਾਡੇ ਕਾਰੋਬਾਰ ਲਈ ਸੁਝਾਅ", more: "ਹੋਰ", less: "ਘੱਟ", answer: "ਮੁਨਸ਼ੀ AI ਦਾ ਜਵਾਬ", subtitle: "ਤੁਹਾਡਾ ਕਾਰੋਬਾਰੀ ਸਹਾਇਕ", placeholder: "ਮੁਨਸ਼ੀ AI ਨੂੰ ਸੁਨੇਹਾ ਲਿਖੋ…", retry: "ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ", historyError: "ਪੁਰਾਣੀ ਗੱਲਬਾਤ ਲੋਡ ਨਹੀਂ ਹੋਈ। ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    prompts: ["ਅੱਜ ਕਿੰਨੀ ਵਿਕਰੀ ਹੋਈ?", "ਸਭ ਤੋਂ ਵੱਧ ਉਧਾਰ ਕਿਸ ਉੱਤੇ ਹੈ?", "ਕਿਹੜਾ ਮਾਲ ਮੰਗਵਾਉਣਾ ਚਾਹੀਦਾ ਹੈ?", "ਇਸ ਮਹੀਨੇ ਕਿੰਨਾ ਮੁਨਾਫ਼ਾ ਹੋਇਆ?", "ਬਕਾਇਆ ਉਧਾਰ ਦਿਖਾਓ", "ਅੱਜ ਦੇ ਖ਼ਰਚੇ ਦਿਖਾਓ"],
    honorific: " ਜੀ", newWelcome: "ਮੈਂ ਤੁਹਾਡਾ ਮੁਨਸ਼ੀ ਹਾਂ। ਆਓ, ਸ਼ੁਰੂ ਕਰੀਏ", newDescription: "ਬੱਸ ਬੋਲੋ ਜਾਂ ਲਿਖੋ: ਬਿੱਲ ਬਣਾਉਣਾ, ਮਾਲ ਜੋੜਨਾ, ਗਾਹਕ ਜੋੜਨਾ। ਹੇਠਾਂ ਤੋਂ ਕੋਈ ਇੱਕ ਕੰਮ ਚੁਣੋ।",
    newPrompts: ["ਮੇਰਾ ਪਹਿਲਾ ਬਿੱਲ ਬਣਾਓ", "ਨਵਾਂ ਮਾਲ (ਆਈਟਮ) ਜੋੜੋ", "ਨਵਾਂ ਗਾਹਕ ਜੋੜੋ", "ਮੁਨਸ਼ੀ ਕੀ-ਕੀ ਕਰ ਸਕਦਾ ਹੈ?", "ਪੁਰਾਣਾ ਉਧਾਰ ਖਾਤੇ ਵਿੱਚ ਚੜ੍ਹਾਓ", "ਜੋ ਸਟਾਕ ਪਿਆ ਹੈ ਉਹ ਜੋੜੋ"],
    followUps: ["ਪਿਛਲੇ ਮਹੀਨੇ ਨਾਲ ਤੁਲਨਾ", "ਘੱਟ ਸਟਾਕ ਦਿਖਾਓ", "ਨਵਾਂ ਸਪਲਾਇਰ ਜੋੜੋ"],
  },
  gu: {
    knows: "તમારો ધંધો જાણે છે", greeting: "નમસ્તે", welcome: "ધંધા વિશે કંઈ પણ પૂછો", description: "વેચાણ, સ્ટોક, ઉધાર, નફો કે GST — લખો અથવા માઇક દબાવીને બોલો.", loading: "જોડાઈ રહ્યા છીએ…", unavailable: "હમણાં ઉપલબ્ધ નથી", online: "ઓનલાઇન",
    suggestions: "પૂછીને જુઓ", suggestionsDescription: "તમારા ધંધા માટે સૂચનો", more: "વધુ", less: "ઓછું", answer: "મુનશી AIનો જવાબ", subtitle: "તમારો ધંધાનો સહાયક", placeholder: "મુનશી AIને સંદેશ લખો…", retry: "ફરી પ્રયાસ કરો", historyError: "જૂની વાતચીત લોડ ન થઈ. ફરી પ્રયાસ કરો.",
    prompts: ["આજે કેટલું વેચાણ થયું?", "સૌથી વધુ ઉધાર કોના પર છે?", "કયો માલ મંગાવવો જોઈએ?", "આ મહિને કેટલો નફો થયો?", "બાકી ઉધાર બતાવો", "આજના ખર્ચ બતાવો"],
    honorific: "", newWelcome: "હું તમારો મુનશી છું. ચાલો, શરૂ કરીએ", newDescription: "બસ બોલો કે લખો: બિલ બનાવવું, માલ ઉમેરવો, ગ્રાહક ઉમેરવો. નીચેથી કોઈ એક કામ પસંદ કરો.",
    newPrompts: ["મારું પહેલું બિલ બનાવો", "નવો માલ (આઇટમ) ઉમેરો", "નવો ગ્રાહક ઉમેરો", "મુનશી શું-શું કરી શકે?", "જૂનું ઉધાર ખાતામાં ચઢાવો", "જે સ્ટોક પડ્યો છે તે ઉમેરો"],
    followUps: ["ગયા મહિના સાથે સરખામણી", "ઓછો સ્ટોક બતાવો", "નવો સપ્લાયર ઉમેરો"],
  },
  ar: {
    knows: "يعرف نشاطك التجاري", greeting: "مرحبًا", welcome: "اسأل أي شيء عن نشاطك التجاري", description: "المبيعات أو المخزون أو الديون أو الأرباح أو الضريبة — اكتب رسالة أو اضغط على الميكروفون.", loading: "جارٍ الاتصال…", unavailable: "غير متاح", online: "متصل",
    suggestions: "جرّب أن تسأل", suggestionsDescription: "اقتراحات لنشاطك التجاري", more: "المزيد", less: "أقل", answer: "إجابة منشي AI", subtitle: "مساعدك التجاري", placeholder: "اكتب رسالة إلى منشي AI…", retry: "حاول مرة أخرى", historyError: "تعذّر تحميل المحادثة. حاول مرة أخرى لعرض الرسائل السابقة.",
    prompts: ["كم بعت اليوم؟", "من عليه أكبر دين لي؟", "ما المنتجات التي يجب أن أعيد طلبها؟", "ما ربح هذا الشهر؟", "اعرض مدفوعات العملاء المتأخرة", "اعرض مصروفات اليوم"],
    honorific: "", newWelcome: "أنا منشي، مساعدك. لنبدأ تجهيز نشاطك", newDescription: "تحدّث أو اكتب فقط: إنشاء فاتورة، إضافة منتج أو عميل. ابدأ بأي خيار أدناه.",
    newPrompts: ["أنشئ أول فاتورة لي", "أضف منتجًا جديدًا", "أضف عميلًا", "ماذا يستطيع منشي أن يفعل؟", "أضف دينًا قديمًا إلى الحساب", "أضف المخزون الموجود لدي"],
    followUps: ["قارن بالشهر الماضي", "اعرض المخزون المنخفض", "أضف موردًا جديدًا"],
  },
} as const;

export function useAiPageCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language && language in copy ? (language as keyof typeof copy) : "en"];
}
