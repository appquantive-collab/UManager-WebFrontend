import { useTranslation } from "react-i18next";

/**
 * Mobile-number-first sign-in and sign-up words. The phone app has the same file
 * (voicemunshi-app/src/features/auth/signup-copy.ts): change both together.
 */
const copy = {
  en: {
    title: "Welcome to ", titleAccent: "VoiceMunshi",
    phoneDescription: "Enter your mobile number. We'll send a code, whether you're new or already have an account.",
    newHint: "New here? The same number creates your account.",
    googleAddPhone: "Your Google account has no mobile number yet. Add it to finish signing in.",
    signupTitle: "Create your ", signupAccent: "account",
    signupSubtitle: "Your number is verified. Just a few details and you're in.",
    googleSubtitle: "Signed in with Google as {{email}}. Add your business and mobile number.",
    verified: "Verified", yourName: "Your name", emailHint: "Optional. For bills, reports and account updates.",
    codeSentTo: "Enter the 6-digit code sent to {{phone}}", sendCode: "Send code", create: "Create account", changeNumber: "Change number",
    connectTitle: "Connect Google", connectBody: "Get bills, reports and account updates on your email, and sign in with Google next time.", connectButton: "Connect Google", connected: "Google connected", connectFailed: "Couldn't connect Google. Please try again.",
  },
  "hi-Latn": {
    title: "Swagat hai ", titleAccent: "VoiceMunshi mein",
    phoneDescription: "Apna mobile number daaliye. Hum code bhejenge, chahe aap naye hon ya purane.",
    newHint: "Naye hain? Isi number se aapka account ban jayega.",
    googleAddPhone: "Aapke Google account mein mobile number nahi hai. Login poora karne ke liye number jodiye.",
    signupTitle: "Apna account ", signupAccent: "banaiye",
    signupSubtitle: "Aapka number verify ho gaya. Bas thodi si jaankari, phir shuru.",
    googleSubtitle: "Google se login: {{email}}. Apna business aur mobile number jodiye.",
    verified: "Verified", yourName: "Aapka naam", emailHint: "Zaroori nahi. Bill, report aur account ki jaankari ke liye.",
    codeSentTo: "{{phone}} par aaya 6 ank ka code daaliye", sendCode: "Code bhejein", create: "Account banaiye", changeNumber: "Number badlein",
    connectTitle: "Google jodiye", connectBody: "Bill, report aur account ki jaankari email par paaiye, aur agli baar Google se login kariye.", connectButton: "Google jodiye", connected: "Google jud gaya", connectFailed: "Google nahi jud paaya. Dobara koshish kariye.",
  },
  hi: {
    title: "स्वागत है ", titleAccent: "वॉइसमुंशी में",
    phoneDescription: "अपना मोबाइल नंबर डालिए। हम कोड भेजेंगे, चाहे आप नए हों या पुराने।",
    newHint: "नए हैं? इसी नंबर से आपका अकाउंट बन जाएगा।",
    googleAddPhone: "आपके Google अकाउंट में मोबाइल नंबर नहीं है। लॉगिन पूरा करने के लिए नंबर जोड़िए।",
    signupTitle: "अपना अकाउंट ", signupAccent: "बनाइए",
    signupSubtitle: "आपका नंबर वेरीफ़ाई हो गया। बस थोड़ी सी जानकारी, फिर शुरू।",
    googleSubtitle: "Google से लॉगिन: {{email}}। अपना कारोबार और मोबाइल नंबर जोड़िए।",
    verified: "वेरीफ़ाइड", yourName: "आपका नाम", emailHint: "ज़रूरी नहीं। बिल, रिपोर्ट और अकाउंट की जानकारी के लिए।",
    codeSentTo: "{{phone}} पर आया 6 अंकों का कोड डालिए", sendCode: "कोड भेजें", create: "अकाउंट बनाइए", changeNumber: "नंबर बदलें",
    connectTitle: "Google जोड़िए", connectBody: "बिल, रिपोर्ट और अकाउंट की जानकारी ईमेल पर पाइए, और अगली बार Google से लॉगिन कीजिए।", connectButton: "Google जोड़िए", connected: "Google जुड़ गया", connectFailed: "Google नहीं जुड़ पाया। दोबारा कोशिश कीजिए।",
  },
  pa: {
    title: "ਜੀ ਆਇਆਂ ਨੂੰ ", titleAccent: "ਵੌਇਸਮੁਨਸ਼ੀ ਵਿੱਚ",
    phoneDescription: "ਆਪਣਾ ਮੋਬਾਈਲ ਨੰਬਰ ਪਾਓ। ਅਸੀਂ ਕੋਡ ਭੇਜਾਂਗੇ, ਭਾਵੇਂ ਤੁਸੀਂ ਨਵੇਂ ਹੋ ਜਾਂ ਪੁਰਾਣੇ।",
    newHint: "ਨਵੇਂ ਹੋ? ਇਸੇ ਨੰਬਰ ਨਾਲ ਤੁਹਾਡਾ ਖਾਤਾ ਬਣ ਜਾਵੇਗਾ।",
    googleAddPhone: "ਤੁਹਾਡੇ Google ਖਾਤੇ ਵਿੱਚ ਮੋਬਾਈਲ ਨੰਬਰ ਨਹੀਂ ਹੈ। ਲੌਗਇਨ ਪੂਰਾ ਕਰਨ ਲਈ ਨੰਬਰ ਜੋੜੋ।",
    signupTitle: "ਆਪਣਾ ਖਾਤਾ ", signupAccent: "ਬਣਾਓ",
    signupSubtitle: "ਤੁਹਾਡਾ ਨੰਬਰ ਪੱਕਾ ਹੋ ਗਿਆ। ਬੱਸ ਥੋੜ੍ਹੀ ਜਿਹੀ ਜਾਣਕਾਰੀ, ਫਿਰ ਸ਼ੁਰੂ।",
    googleSubtitle: "Google ਨਾਲ ਲੌਗਇਨ: {{email}}। ਆਪਣਾ ਕਾਰੋਬਾਰ ਅਤੇ ਮੋਬਾਈਲ ਨੰਬਰ ਜੋੜੋ।",
    verified: "ਪੱਕਾ", yourName: "ਤੁਹਾਡਾ ਨਾਮ", emailHint: "ਲਾਜ਼ਮੀ ਨਹੀਂ। ਬਿੱਲ, ਰਿਪੋਰਟ ਅਤੇ ਖਾਤੇ ਦੀ ਜਾਣਕਾਰੀ ਲਈ।",
    codeSentTo: "{{phone}} ਉੱਤੇ ਆਇਆ 6 ਅੰਕਾਂ ਦਾ ਕੋਡ ਪਾਓ", sendCode: "ਕੋਡ ਭੇਜੋ", create: "ਖਾਤਾ ਬਣਾਓ", changeNumber: "ਨੰਬਰ ਬਦਲੋ",
    connectTitle: "Google ਜੋੜੋ", connectBody: "ਬਿੱਲ, ਰਿਪੋਰਟ ਅਤੇ ਖਾਤੇ ਦੀ ਜਾਣਕਾਰੀ ਈਮੇਲ ਉੱਤੇ ਪਾਓ, ਅਤੇ ਅਗਲੀ ਵਾਰ Google ਨਾਲ ਲੌਗਇਨ ਕਰੋ।", connectButton: "Google ਜੋੜੋ", connected: "Google ਜੁੜ ਗਿਆ", connectFailed: "Google ਨਹੀਂ ਜੁੜ ਸਕਿਆ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  },
  gu: {
    title: "સ્વાગત છે ", titleAccent: "વૉઇસમુનશીમાં",
    phoneDescription: "તમારો મોબાઇલ નંબર નાખો. અમે કોડ મોકલીશું, ભલે તમે નવા હો કે જૂના.",
    newHint: "નવા છો? આ જ નંબરથી તમારું ખાતું બની જશે.",
    googleAddPhone: "તમારા Google ખાતામાં મોબાઇલ નંબર નથી. લૉગિન પૂરું કરવા નંબર ઉમેરો.",
    signupTitle: "તમારું ખાતું ", signupAccent: "બનાવો",
    signupSubtitle: "તમારો નંબર ચકાસાઈ ગયો. બસ થોડી માહિતી, પછી શરૂ.",
    googleSubtitle: "Google થી લૉગિન: {{email}}. તમારો ધંધો અને મોબાઇલ નંબર ઉમેરો.",
    verified: "ચકાસેલ", yourName: "તમારું નામ", emailHint: "ફરજિયાત નથી. બિલ, રિપોર્ટ અને ખાતાની માહિતી માટે.",
    codeSentTo: "{{phone}} પર આવેલો 6 અંકનો કોડ નાખો", sendCode: "કોડ મોકલો", create: "ખાતું બનાવો", changeNumber: "નંબર બદલો",
    connectTitle: "Google જોડો", connectBody: "બિલ, રિપોર્ટ અને ખાતાની માહિતી ઈમેલ પર મેળવો, અને આવતી વખતે Google થી લૉગિન કરો.", connectButton: "Google જોડો", connected: "Google જોડાઈ ગયું", connectFailed: "Google જોડાઈ શક્યું નહીં. ફરી પ્રયાસ કરો.",
  },
  ar: {
    title: "مرحبًا بك في ", titleAccent: "VoiceMunshi",
    phoneDescription: "أدخل رقم هاتفك المحمول. سنرسل رمزًا، سواء كنت جديدًا أو لديك حساب.",
    newHint: "جديد هنا؟ الرقم نفسه ينشئ حسابك.",
    googleAddPhone: "لا يوجد رقم هاتف في حساب Google الخاص بك. أضفه لإكمال تسجيل الدخول.",
    signupTitle: "أنشئ ", signupAccent: "حسابك",
    signupSubtitle: "تم التحقق من رقمك. بعض التفاصيل فقط وتبدأ.",
    googleSubtitle: "سجّلت الدخول عبر Google باسم {{email}}. أضف نشاطك ورقم هاتفك.",
    verified: "تم التحقق", yourName: "اسمك", emailHint: "اختياري. للفواتير والتقارير وتحديثات الحساب.",
    codeSentTo: "أدخل الرمز المكوّن من 6 أرقام المرسل إلى {{phone}}", sendCode: "أرسل الرمز", create: "أنشئ الحساب", changeNumber: "تغيير الرقم",
    connectTitle: "اربط Google", connectBody: "استلم الفواتير والتقارير وتحديثات الحساب على بريدك، وسجّل الدخول عبر Google في المرة القادمة.", connectButton: "اربط Google", connected: "تم ربط Google", connectFailed: "تعذّر ربط Google. حاول مرة أخرى.",
  },
} as const;

export function useSignupCopy() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return copy[language && language in copy ? (language as keyof typeof copy) : "en"];
}
