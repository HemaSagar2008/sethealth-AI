import React, { createContext, useContext, useState } from 'react';

export type LangCode = 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'ml';

export interface LanguageOption {
  code: LangCode;
  label: string;
  nativeLabel: string;
  speechLocale: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechLocale: 'te-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', speechLocale: 'ml-IN' },
];

export interface TranslationStrings {
  navHome: string;
  navAbout: string;
  navServices: string;
  navHealthCheck: string;
  navAssistant: string;
  navDoctors: string;
  navContact: string;
  login: string;
  signUp: string;
  emergencyLabel: string;
  emergencyText: string;
  findHospitals: string;
  heroTagline: string;
  heroTitle: string;
  heroDesc: string;
  startHealthCheck: string;
  symptomChecker: string;
  aiAssistant: string;
  chatPlaceholder: string;
  listen: string;
  stopListening: string;
  speak: string;
  stopSpeaking: string;
  autoSpeak: string;
  weatherBtn: string;
  weatherTitle: string;
}

const TRANSLATIONS: Record<LangCode, TranslationStrings> = {
  en: {
    navHome: 'Home',
    navAbout: 'About',
    navServices: 'Services',
    navHealthCheck: 'Health Check',
    navAssistant: 'AI Assistant',
    navDoctors: 'Doctors',
    navContact: 'Contact',
    login: 'Login',
    signUp: 'Sign Up',
    emergencyLabel: 'Medical Emergency?',
    emergencyText: 'Chest pain, trouble breathing, or severe symptoms? Call 112 or 108 immediately.',
    findHospitals: 'Find Nearby Hospitals',
    heroTagline: 'Your Personal AI Health Assistance Platform',
    heroTitle: 'Clear, trustworthy health guidance built around you.',
    heroDesc:
      'Understand your Type 2 diabetes risk factors, compare symptoms against our 64-condition educational reference guide, and prepare better questions for your doctor — all in one calm, private space.',
    startHealthCheck: 'Start Health Check',
    symptomChecker: 'Symptom Checker',
    aiAssistant: 'AI Assistant',
    chatPlaceholder: 'Ask or speak a health question...',
    listen: 'Voice input',
    stopListening: 'Stop listening',
    speak: 'Read aloud',
    stopSpeaking: 'Stop',
    autoSpeak: 'Auto-speak replies',
    weatherBtn: 'Live Temp',
    weatherTitle: 'Live Temperature & Health Advisory',
  },
  hi: {
    navHome: 'होम',
    navAbout: 'परिचय',
    navServices: 'सेवाएँ',
    navHealthCheck: 'स्वास्थ्य जाँच',
    navAssistant: 'एआई सहायक',
    navDoctors: 'डॉक्टर',
    navContact: 'संपर्क',
    login: 'लॉगिन',
    signUp: 'साइन अप',
    emergencyLabel: 'चिकित्सा आपातकाल?',
    emergencyText: 'सीने में दर्द, सांस लेने में तकलीफ या गंभीर लक्षण? तुरंत 112 या 108 पर कॉल करें।',
    findHospitals: 'नज़दीकी अस्पताल खोजें',
    heroTagline: 'आपका व्यक्तिगत एआई स्वास्थ्य सहायता प्लेटफ़ॉर्म',
    heroTitle: 'स्पष्ट और भरोसेमंद स्वास्थ्य मार्गदर्शन, आपके लिए।',
    heroDesc:
      'अपने टाइप 2 डायबिटीज़ जोखिम कारकों को समझें, 64 रोगों की संदर्भ गाइड से लक्षणों की तुलना करें, और डॉक्टर से सही सवाल तैयार करें।',
    startHealthCheck: 'स्वास्थ्य जाँच शुरू करें',
    symptomChecker: 'लक्षण जाँचें',
    aiAssistant: 'एआई सहायक',
    chatPlaceholder: 'स्वास्थ्य प्रश्न लिखें या बोलें...',
    listen: 'बोलकर पूछें',
    stopListening: 'सुनना बंद करें',
    speak: 'सुनें',
    stopSpeaking: 'रोकें',
    autoSpeak: 'जवाब अपने आप बोलें',
    weatherBtn: 'लाइव तापमान',
    weatherTitle: 'लाइव तापमान और स्वास्थ्य सलाह',
  },
  te: {
    navHome: 'హోమ్',
    navAbout: 'గురించి',
    navServices: 'సేవలు',
    navHealthCheck: 'ఆరోగ్య పరీక్ష',
    navAssistant: 'ఏఐ సహాయకుడు',
    navDoctors: 'డాక్టర్లు',
    navContact: 'సంప్రదించండి',
    login: 'లాగిన్',
    signUp: 'సైన్ అప్',
    emergencyLabel: 'వైద్య అత్యవసరమా?',
    emergencyText: 'ఛాతీ నొప్పి, శ్వాస తీసుకోవడంలో ఇబ్బంది లేదా తీవ్ర లక్షణాలు ఉన్నాయా? వెంటనే 112 లేదా 108 కు కాల్ చేయండి.',
    findHospitals: 'సమీప ఆసుపత్రులు',
    heroTagline: 'మీ వ్యక్తిగత ఏఐ ఆరోగ్య సహాయ వేదిక',
    heroTitle: 'మీ కోసం స్పష్టమైన, నమ్మదగిన ఆరోగ్య మార్గదర్శనం.',
    heroDesc:
      'టైప్ 2 డయాబెటిస్ ప్రమాద కారకాలను తెలుసుకోండి, 64 వ్యాధుల రిఫరెన్స్ గైడ్‌తో లక్షణాలను సరిపోల్చండి మరియు మీ డాక్టర్‌తో మాట్లాడటానికి సిద్ధంగా ఉండండి.',
    startHealthCheck: 'ఆరోగ్య పరీక్ష ప్రారంభించండి',
    symptomChecker: 'లక్షణాల పరిశీలన',
    aiAssistant: 'ఏఐ సహాయకుడు',
    chatPlaceholder: 'ఆరోగ్య ప్రశ్న టైప్ చేయండి లేదా మాట్లాడండి...',
    listen: 'మాట్లాడి అడగండి',
    stopListening: 'వినడం ఆపండి',
    speak: 'వినండి',
    stopSpeaking: 'ఆపండి',
    autoSpeak: 'సమాధానాలు చదివి వినిపించు',
    weatherBtn: 'లైవ్ ఉష్ణోగ్రత',
    weatherTitle: 'లైవ్ ఉష్ణోగ్రత & ఆరోగ్య సూచన',
  },
  ta: {
    navHome: 'முகப்பு',
    navAbout: 'பற்றி',
    navServices: 'சேவைகள்',
    navHealthCheck: 'நலப் பரிசோதனை',
    navAssistant: 'ஏஐ உதவியாளர்',
    navDoctors: 'மருத்துவர்கள்',
    navContact: 'தொடர்பு',
    login: 'உள்நுழைக',
    signUp: 'பதிவு செய்க',
    emergencyLabel: 'மருத்துவ அவசரமா?',
    emergencyText: 'நெஞ்சு வலி, மூச்சுத் திணறல் அல்லது தீவிர அறிகுறிகள்? உடனே 112 அல்லது 108 அழைக்கவும்.',
    findHospitals: 'அருகிலுள்ள மருத்துவமனைகள்',
    heroTagline: 'உங்கள் தனிப்பட்ட ஏஐ சுகாதார உதவி தளம்',
    heroTitle: 'உங்களுக்கான தெளிவான, நம்பகமான சுகாதார வழிகாட்டுதல்.',
    heroDesc:
      'வகை 2 நீரிழிவு அபாயக் காரணிகளை அறியவும், 64 நோய்களின் வழிகாட்டியுடன் அறிகுறிகளை ஒப்பிடவும், மருத்துவரிடம் கேட்க வேண்டிய கேள்விகளை தயாரிக்கவும்.',
    startHealthCheck: 'நலப் பரிசோதனையைத் தொடங்கு',
    symptomChecker: 'அறிகுறி சரிபார்ப்பு',
    aiAssistant: 'ஏஐ உதவியாளர்',
    chatPlaceholder: 'கேள்வியை தட்டச்சு செய்க அல்லது பேசவும்...',
    listen: 'பேசி கேளுங்கள்',
    stopListening: 'நிறுத்து',
    speak: 'வாசிக்கவும்',
    stopSpeaking: 'நிறுத்து',
    autoSpeak: 'பதில்களை தானாக வாசிக்கவும்',
    weatherBtn: 'நேரடி வெப்பநிலை',
    weatherTitle: 'நேரடி வெப்பநிலை & சுகாதார குறிப்பு',
  },
  kn: {
    navHome: 'ಮುಖಪುಟ',
    navAbout: 'ಕುರಿತು',
    navServices: 'ಸೇವೆಗಳು',
    navHealthCheck: 'ಆರೋಗ್ಯ ತಪಾಸಣೆ',
    navAssistant: 'ಎಐ ಸಹಾಯಕ',
    navDoctors: 'ವೈದ್ಯರು',
    navContact: 'ಸಂಪರ್ಕಿಸಿ',
    login: 'ಲಾಗಿನ್',
    signUp: 'ಸೈನ್ ಅಪ್',
    emergencyLabel: 'ವೈದ್ಯಕೀಯ ತುರ್ತು?',
    emergencyText: 'ಎದೆ ನೋವು, ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ತೀವ್ರ ಲಕ್ಷಣಗಳು? ತಕ್ಷಣ 112 ಅಥವಾ 108 ಗೆ ಕರೆ ಮಾಡಿ.',
    findHospitals: 'ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗಳು',
    heroTagline: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಎಐ ಆರೋಗ್ಯ ಸಹಾಯ ವೇದಿಕೆ',
    heroTitle: 'ನಿಮಗಾಗಿ ಸ್ಪಷ್ಟ ಮತ್ತು ವಿಶ್ವಾಸಾರ್ಹ ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶನ.',
    heroDesc:
      'ಟೈಪ್ 2 ಮಧುಮೇಹದ ಅಪಾಯಕಾರಿ ಅಂಶಗಳನ್ನು ತಿಳಿಯಿರಿ, 64 ಕಾಯಿಲೆಗಳ ಮಾರ್ಗದರ್ಶಿಯೊಂದಿಗೆ ಲಕ್ಷಣಗಳನ್ನು ಹೋಲಿಸಿ ಮತ್ತು ವೈದ್ಯರ ಭೇಟಿಗೆ ಸಿದ್ಧರಾಗಿ.',
    startHealthCheck: 'ಆರೋಗ್ಯ ತಪಾಸಣೆ ಪ್ರಾರಂಭಿಸಿ',
    symptomChecker: 'ಲಕ್ಷಣಗಳ ಪರಿಶೀಲನೆ',
    aiAssistant: 'ಎಐ ಸಹಾಯಕ',
    chatPlaceholder: 'ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ...',
    listen: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್',
    stopListening: 'ನಿಲ್ಲಿಸಿ',
    speak: 'ಕೇಳಿ',
    stopSpeaking: 'ನಿಲ್ಲಿಸಿ',
    autoSpeak: 'ಉತ್ತರಗಳನ್ನು ಓದಿ ಹೇಳು',
    weatherBtn: 'ಲೈವ್ ತಾಪಮಾನ',
    weatherTitle: 'ಲೈವ್ ತಾಪಮಾನ ಮತ್ತು ಆರೋಗ್ಯ ಸಲಹೆ',
  },
  ml: {
    navHome: 'ഹോം',
    navAbout: 'കുറിച്ച്',
    navServices: 'സേവനങ്ങൾ',
    navHealthCheck: 'ആരോഗ്യ പരിശോധന',
    navAssistant: 'എഐ സഹായി',
    navDoctors: 'ഡോക്ടർമാർ',
    navContact: 'ബന്ധപ്പെടുക',
    login: 'ലോഗിൻ',
    signUp: 'സൈൻ അപ്പ്',
    emergencyLabel: 'അടിയന്തിര വൈദ്യസഹായം?',
    emergencyText: 'നെഞ്ചുവേദന, ശ്വാസതടസ്സം അല്ലെങ്കിൽ ഗുരുതര ലക്ഷണങ്ങൾ? ഉടൻ 112 അല്ലെങ്കിൽ 108 വിളിക്കുക.',
    findHospitals: 'അടുത്തുള്ള ആശുപത്രികൾ',
    heroTagline: 'നിങ്ങളുടെ വ്യക്തിഗത എഐ ആരോഗ്യ സഹായ പ്ലാറ്റ്‌ഫോം',
    heroTitle: 'വ്യക്തവും വിശ്വസനീയവുമായ ആരോഗ്യ മാർഗ്ഗനിർദ്ദേശം.',
    heroDesc:
      'ടൈപ്പ് 2 പ്രമേഹ അപകടസാധ്യതകൾ മനസ്സിലാക്കുക, 64 രോഗങ്ങളുടെ റഫറൻസ് ഗൈഡുമായി ലക്ഷണങ്ങൾ താരതമ്യം ചെയ്യുക.',
    startHealthCheck: 'ആരോഗ്യ പരിശോധന തുടങ്ങുക',
    symptomChecker: 'ലക്ഷണ പരിശോധന',
    aiAssistant: 'എഐ സഹായി',
    chatPlaceholder: 'ചോദ്യം ടൈപ്പ് ചെയ്യുക അല്ലെങ്കിൽ സംസാരിക്കുക...',
    listen: 'ശബ്ദത്തിലൂടെ ചോദിക്കുക',
    stopListening: 'നിർത്തുക',
    speak: 'വായിക്കുക',
    stopSpeaking: 'നിർത്തുക',
    autoSpeak: 'മറുപടികൾ തനിയെ വായിക്കുക',
    weatherBtn: 'ലൈവ് താപനില',
    weatherTitle: 'ലൈവ് താപനിലയും ആരോഗ്യ നിർദ്ദേശവും',
  },
};

const STORAGE_KEY = 'sethealth_language';

interface LanguageContextValue {
  lang: LangCode;
  languageOption: LanguageOption;
  t: TranslationStrings;
  setLang: (code: LangCode) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as LangCode | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<LangCode>(readInitialLang);

  const setLang = (code: LangCode) => {
    setLangState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage errors
    }
  };

  const languageOption =
    LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        lang,
        languageOption,
        t: TRANSLATIONS[lang],
        setLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
