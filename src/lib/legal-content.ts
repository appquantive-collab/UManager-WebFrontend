/**
 * VoiceMunshi's Privacy Policy and Terms of Service, written for India's
 * Digital Personal Data Protection Act, 2023 (DPDP Act), the DPDP Rules, 2025
 * and the Information Technology Act, 2000. Shown at /privacy and /terms.
 *
 * Before changing a promise here, check the code still keeps it (encryption,
 * the delete-account button, which services get data).
 */

export const LEGAL_UPDATED = "10 December 2026";
export const LEGAL_CONTACT = "namastey@voicemunshi.com";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  title: string;
  intro: string;
  /** Plain-language summary in Hinglish, shown first. */
  summary: string[];
  sections: LegalSection[];
}

export const PRIVACY_POLICY: LegalDocument = {
  title: "Privacy Policy",
  intro:
    "VoiceMunshi (\"we\", \"us\") helps shops and businesses in India keep their bills, stock, khata and staff records. This policy explains what personal data we handle, why, how we protect it, and the rights you have under the Digital Personal Data Protection Act, 2023 (DPDP Act) and the DPDP Rules, 2025.",
  summary: [
    "Aapka data aapka hai. Aapke bill, khata, stock, grahak aur staff ka record sirf aapke kaam ke liye hai.",
    "Hum aapka business data na dekhte hain, na bechte hain, na AI training mein lagate hain.",
    "Marketing ke liye sirf aapka email aur mobile number use hota hai, aur aap kabhi bhi mana kar sakte hain.",
    "Saara data encrypted rehta hai: aate-jaate (HTTPS) bhi aur hamare servers par bhi.",
    "Settings mein ek click se aap apna account aur saara data hamesha ke liye delete kar sakte hain. Delete hua data wapas nahi aata.",
  ],
  sections: [
    {
      id: "who",
      title: "1. Your data belongs to you",
      paragraphs: [
        "Everything you keep in VoiceMunshi, such as bills, khata entries, stock, and your customers', suppliers' and staff's details, is your business's own data. You decide what goes in and what is deleted.",
        "For your own account details (your name, email, mobile number and login), we are the Data Fiduciary under the DPDP Act.",
        "For the personal data of other people that you enter, like your customers, suppliers and staff, your business is the Data Fiduciary and we act only as your Data Processor: we store and process it only to run VoiceMunshi for you, on your instructions. Please make sure you have the right to keep their details (for example, they gave you their number to receive bills and reminders).",
      ],
    },
    {
      id: "collect",
      title: "2. What we collect",
      bullets: [
        "Account details: owner's name, business name, email, mobile number, business type, address, GSTIN and state, and the logins of staff you add.",
        "Business records you enter: products, stock, bills, orders, purchases, payments, khata, expenses, cash book, staff attendance and pay, catalogues, and chats with other shops on VoiceMunshi.",
        "What you say to Munshi AI: your typed or spoken requests and Munshi's replies. What you speak to Munshi is turned into text to answer you and is not kept as audio. (Voice notes, photos and files you send to other shops in chat are stored as files, so they can see them.)",
        "Payment details for your VoiceMunshi plan are handled by our payment partner, Razorpay. For autopay we keep only the Razorpay subscription reference, the payment status and a masked label such as \"UPI\" or the last four card digits, never your full card number, UPI PIN or bank login.",
        "Basic technical data needed to keep the service safe and working: device and browser type, app version, sign-in times, and notification tokens for the alerts you allow.",
      ],
    },
    {
      id: "use",
      title: "3. Why we use it",
      bullets: [
        "To run the features you use: making bills, keeping stock and khata, reminders, reports, staff records, chats, and Munshi AI.",
        "To sign you in securely, send login codes and alerts you have turned on, and support you when you contact us.",
        "To bill your VoiceMunshi plan and meet our legal and tax duties.",
        "Marketing: we use only your email address and mobile number to tell you about VoiceMunshi offers and new features. We never use your business records, or your customers' or staff's details, for marketing. You can stop marketing messages at any time by writing to us or using the unsubscribe option in the message; your account keeps working as before.",
      ],
    },
    {
      id: "no-monitoring",
      title: "4. We don't look at, sell or share your business data",
      bullets: [
        "Our team does not read or monitor your bills, khata, stock, customers, staff or chats. Our internal tools show only account-level details (business name, owner's name, email, mobile, plan) and usage counts needed to run the service and bill it.",
        "We never sell your data or rent it to anyone, and we do not use your business data to train AI models.",
        "We look into specific records only if you ask us to (for support), or if the law requires it (for example, a lawful order from a government authority). If the law allows, we will tell you.",
      ],
    },
    {
      id: "partners",
      title: "5. Services that process data for us",
      paragraphs: [
        "To provide VoiceMunshi, some data is processed by trusted service providers, only for the purpose below and under their own security and privacy terms. Some of them may process data outside India, as the DPDP Act permits, except in any country the Government of India restricts.",
      ],
      bullets: [
        "Secure cloud database (MongoDB Atlas): stores your account and records, encrypted.",
        "AI language models (Groq): read your question and a short summary of the business records needed to answer it, to produce Munshi's reply.",
        "Voice services (Groq, Sarvam AI, Microsoft): turn speech into text and Munshi's replies into speech.",
        "File storage (Cloudinary): product photos, logos, and the photos, documents and voice notes you send in chats.",
        "Notifications (Google Firebase) and email and SMS providers: deliver login codes and the alerts you turn on.",
        "Payments (Razorpay): collect payments for your VoiceMunshi plan and run the card or UPI autopay you set up.",
        "Sign-in with Google or Apple, if you choose it: confirms your identity; we receive only your name and email.",
      ],
    },
    {
      id: "google",
      title: "6. Information from your Google account",
      paragraphs: [
        "If you choose \"Sign in with Google\", Google shares only your name, email address and profile picture with VoiceMunshi, after you agree on Google's consent screen. We do not ask for access to your Gmail, contacts, Drive, calendar or any other Google data.",
        "We use this information only to create your VoiceMunshi account, sign you in and show your name in the app. We do not sell it, do not use it for advertising, do not use it to train AI models, and do not share it with anyone except the service providers listed above that run VoiceMunshi for us.",
        "VoiceMunshi's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.",
        "You can remove VoiceMunshi's access at any time from your Google Account (Security → Third-party apps and services), and you can delete your VoiceMunshi account and its data as described in section 9.",
      ],
    },
    {
      id: "security",
      title: "7. How we protect it",
      bullets: [
        "Encryption in transit: all data between your phone or browser and our servers travels over HTTPS (TLS).",
        "Encryption at rest: your data is stored encrypted in our cloud database and backups.",
        "Passwords and login codes are stored only as one-way hashes; we can never see them.",
        "Each business's data is kept separate, and staff logins see only what their role allows. Customer Aadhaar numbers are hidden from normal screens; only the last four digits are shown.",
        "If a personal data breach happens, we will inform the affected users and the Data Protection Board of India as the DPDP Act and Rules require, and tell you what we are doing about it.",
      ],
    },
    {
      id: "rights",
      title: "8. Your rights under the DPDP Act",
      bullets: [
        "Access: ask for a summary of the personal data we hold about you and how it is used. Most of it you can also see and download in the app (bills, khata, reports).",
        "Correction and updating: change your details any time in Settings, or ask us to.",
        "Erasure: delete any record in the app, or delete your whole account and all its data (see section 9).",
        "Withdraw consent: you can withdraw consent at any time by deleting your account or writing to us. Withdrawing does not affect what was done before it.",
        "Nominate: you can name a person who may use these rights for you if you die or cannot act yourself; write to us to do this.",
        "Grievance redressal: contact our Grievance Officer (section 12). If you are not satisfied with our answer, you can complain to the Data Protection Board of India.",
      ],
    },
    {
      id: "delete",
      title: "9. Deleting your account (one click, permanent)",
      paragraphs: [
        "The business owner can delete the account at any time from Settings → Delete account. This permanently deletes the business and all its data: bills, khata, stock, customers, suppliers, staff, attendance, chats, Munshi AI history, pictures, and every login of the business.",
        "Deletion cannot be undone and the data cannot be recovered, by you or by us. Download any bills or reports you need (for example, GST records you must keep under tax law) before deleting.",
        "Data is removed from our live systems at once. Copies inside our encrypted backups are overwritten in the normal backup cycle and are never used to restore a deleted account. We keep only what the law requires us to keep (for example, tax records of payments you made to us for your plan), and only for as long as the law requires.",
      ],
    },
    {
      id: "retention",
      title: "10. How long we keep data",
      paragraphs: [
        "We keep your data while your account is active, because you need your records to run your business. If you delete records or your account, we delete them as described above. We may close and delete accounts that stay unused for a long time, after warning you by email or SMS first.",
      ],
    },
    {
      id: "children",
      title: "11. Children",
      paragraphs: [
        "VoiceMunshi is for businesses and is meant for people aged 18 and above. We do not knowingly collect children's personal data, and we do not track or target advertising at children.",
      ],
    },
    {
      id: "contact",
      title: "12. Grievance Officer and contact",
      paragraphs: [
        `For any question, request or complaint about your personal data, write to our Grievance Officer at ${LEGAL_CONTACT}. We will reply as soon as possible and within the time the DPDP Rules require.`,
        "We may update this policy as the law or our service changes. We will tell you in the app or by email before an important change takes effect.",
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  title: "Terms of Service",
  intro:
    "These terms are the agreement between you (the business using VoiceMunshi, and the people who use it for you) and VoiceMunshi. By creating an account or using VoiceMunshi, you agree to them and to our Privacy Policy.",
  summary: [
    "VoiceMunshi aapke business ka hisaab rakhne ka tool hai; record sahi rakhna aur tax ke niyam maanna aapki zimmedari hai.",
    "Aapka data aapka hai. Hum use sirf aapke liye service chalane mein use karte hain.",
    "Munshi AI galti kar sakta hai: har kaam confirm karne se pehle dekh lijiye.",
    "Aap kabhi bhi account band karke saara data delete kar sakte hain.",
  ],
  sections: [
    {
      id: "service",
      title: "1. The service",
      paragraphs: [
        "VoiceMunshi lets you make GST and record bills, keep stock, khata, cash book, purchases, staff attendance and pay, catalogues, and chat with other businesses, by typing or by voice with Munshi AI. Features may change as we improve the service.",
      ],
    },
    {
      id: "account",
      title: "2. Your account",
      bullets: [
        "You must be 18 or older and give true details when you sign up.",
        "Keep your password and login codes secret. You are responsible for what happens under your account and for the staff logins you create and their roles.",
        "Tell us at once if you think someone else is using your account.",
      ],
    },
    {
      id: "data",
      title: "3. Your data",
      bullets: [
        "You own all the data you put into VoiceMunshi. You give us permission to store and process it only to provide the service to you, as described in our Privacy Policy.",
        "You are responsible for having the right to keep your customers', suppliers' and staff's details, and for using their contact details lawfully (for example, sending them bills and payment reminders).",
        "You can delete records, or your whole account and all its data, at any time. Deletion is permanent.",
      ],
    },
    {
      id: "records",
      title: "4. Bills, GST and your legal records",
      bullets: [
        "VoiceMunshi is a tool. You are responsible for the correctness of your bills, GST rates, HSN codes, GSTIN and returns, and for meeting the GST Act and other laws that apply to your business.",
        "Tax law requires many records, including GST tax invoices, to be kept for a number of years. GST bills can be cancelled but not deleted in VoiceMunshi. Before deleting record bills or your account, download the records you are required to keep.",
        "Record bills (simple bills without GST) are for your own records and are not tax invoices.",
      ],
    },
    {
      id: "ai",
      title: "5. Munshi AI",
      paragraphs: [
        "Munshi AI prepares bills, entries and answers from what you say and from your records. It can misunderstand or make mistakes. Nothing is saved until you confirm it, so check every step before you confirm, and check important figures yourself. Messages Munshi prepares for WhatsApp are sent only when you send them.",
      ],
    },
    {
      id: "use",
      title: "6. Fair use",
      bullets: [
        "Don't use VoiceMunshi for anything unlawful, including fake bills, tax evasion, fraud, or sending messages people did not agree to receive.",
        "Don't try to break, overload, copy or get into parts of the service or other businesses' data that are not yours.",
        "We may suspend an account that breaks these terms or the law, after telling you where we can.",
      ],
    },
    {
      id: "plans",
      title: "7. Plans and payments",
      bullets: [
        "Some features need a paid plan. Prices, limits (such as Munshi AI usage) and what each plan includes are shown in the app before you pay.",
        "New businesses get a free first month. To keep using it after day 14, the owner sets up card or UPI autopay through Razorpay; nothing is charged until the free month ends (Razorpay may take ₹5 to check the card or UPI and refunds it). Until autopay is added, records stay available to view but new work can't be saved.",
        "With autopay on, the chosen plan's price is charged at the start of each billing period. Your bank or UPI app notifies you before each charge, and you can turn autopay off at any time in Settings → Plan; the plan then runs until the end of the period already paid for.",
        "Payments are collected by Razorpay, as autopay or as one-time payments. Taxes are added as the law requires.",
        "If you stop paying, paid features stop; your records stay available to view and download, and you can delete them at any time.",
      ],
    },
    {
      id: "liability",
      title: "8. Availability and liability",
      paragraphs: [
        "We work hard to keep VoiceMunshi available, accurate and safe, but we provide it \"as is\" and cannot promise it will never be interrupted or error-free. To the extent the law allows, we are not liable for indirect losses such as lost profits, and our total liability to you is limited to the amount you paid us in the 12 months before the claim. Nothing here limits rights you have under Indian consumer law that cannot be limited.",
      ],
    },
    {
      id: "ending",
      title: "9. Ending the agreement",
      paragraphs: [
        "You can stop using VoiceMunshi and delete your account at any time from Settings. We may end the service for an account that seriously breaks these terms. When an account is deleted, its data is deleted as described in our Privacy Policy.",
      ],
    },
    {
      id: "law",
      title: "10. Law and contact",
      paragraphs: [
        "These terms are governed by the laws of India, including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, and disputes are subject to the courts of competent jurisdiction in India.",
        `We may update these terms; we will tell you in the app or by email before an important change takes effect. Questions or complaints: ${LEGAL_CONTACT}.`,
      ],
    },
  ],
};
