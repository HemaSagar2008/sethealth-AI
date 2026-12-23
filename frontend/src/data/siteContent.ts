export const MEDICAL_DISCLAIMER =
  'SetHealth AI provides educational information and estimated health risks. It is not a medical diagnosis and does not replace professional medical advice. Consult a qualified healthcare professional for diagnosis and treatment.';

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'services', label: 'Services', href: '#services' },
  { id: 'health-check', label: 'Health Check', href: '#health-check' },
  { id: 'ai-assistant', label: 'AI Assistant', href: '#ai-assistant' },
  { id: 'doctors', label: 'Doctors', href: '#doctors' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export interface HealthReference {
  id: string;
  title: string;
  organization: string;
  shortOrg: string;
  url: string;
  lastVerified: string;
  summary: string;
}

/**
 * Official public health portals only — no fabricated guidelines or citations.
 */
export const OFFICIAL_HEALTH_REFERENCES: HealthReference[] = [
  {
    id: 'who',
    title: 'Global Health Guidance & Noncommunicable Diseases',
    organization: 'World Health Organization (WHO)',
    shortOrg: 'WHO',
    url: 'https://www.who.int/',
    lastVerified: 'Verified portal · 2026-12-22',
    summary:
      'Primary international reference for evidence-based public health guidance, diabetes prevention awareness, physical activity, and global nutrition recommendations.',
  },
  {
    id: 'icmr',
    title: 'Indian Biomedical Research & Dietary Guidance',
    organization: 'Indian Council of Medical Research (ICMR)',
    shortOrg: 'ICMR',
    url: 'https://www.icmr.gov.in/',
    lastVerified: 'Verified portal · 2026-12-22',
    summary:
      'India’s apex body for biomedical research, providing national health research updates and Indian-context dietary and metabolic health resources.',
  },
  {
    id: 'mohfw',
    title: 'National Public Health Programmes & Alerts',
    organization: 'Ministry of Health and Family Welfare (MoHFW)',
    shortOrg: 'MoHFW',
    url: 'https://www.mohfw.gov.in/',
    lastVerified: 'Verified portal · 2026-12-22',
    summary:
      'Official Government of India ministry portal covering national health initiatives, preventive screening programmes, and public healthcare notices.',
  },
];

export interface DemoDoctor {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  location: string;
  experienceYears: number;
  languages: string;
  clinicLabel: string;
}

/**
 * DEMO RECORDS ONLY — Explicitly labelled as sample records in the UI
 * until verified healthcare practitioner profiles are connected.
 */
export const DEMO_DOCTORS: DemoDoctor[] = [
  {
    id: 'demo-doc-1',
    name: 'Dr. Ananya Nair (Demo)',
    initials: 'AN',
    specialty: 'Diabetology & Endocrinology',
    location: 'Bengaluru',
    experienceYears: 11,
    languages: 'English, Hindi, Malayalam',
    clinicLabel: 'Sample Outpatient Clinic',
  },
  {
    id: 'demo-doc-2',
    name: 'Dr. Rajesh Kulkarni (Demo)',
    initials: 'RK',
    specialty: 'Internal Medicine',
    location: 'Pune',
    experienceYears: 14,
    languages: 'English, Hindi, Marathi',
    clinicLabel: 'Sample Health Centre',
  },
  {
    id: 'demo-doc-3',
    name: 'Dr. Meera Subramanian (Demo)',
    initials: 'MS',
    specialty: 'Preventive Cardiology',
    location: 'Chennai',
    experienceYears: 9,
    languages: 'English, Tamil',
    clinicLabel: 'Sample Heart Care Unit',
  },
  {
    id: 'demo-doc-4',
    name: 'Dr. Vikramjit Singh (Demo)',
    initials: 'VS',
    specialty: 'General Physician',
    location: 'New Delhi',
    experienceYears: 12,
    languages: 'English, Hindi, Punjabi',
    clinicLabel: 'Sample Family Clinic',
  },
  {
    id: 'demo-doc-5',
    name: 'Dr. Farhan Siddiqui (Demo)',
    initials: 'FS',
    specialty: 'Diabetology & Endocrinology',
    location: 'Hyderabad',
    experienceYears: 8,
    languages: 'English, Hindi, Urdu, Telugu',
    clinicLabel: 'Sample Metabolic Clinic',
  },
  {
    id: 'demo-doc-6',
    name: 'Dr. Kavita Deshmukh (Demo)',
    initials: 'KD',
    specialty: 'Nutrition & Lifestyle Medicine',
    location: 'Mumbai',
    experienceYears: 10,
    languages: 'English, Hindi, Marathi',
    clinicLabel: 'Sample Wellness Practice',
  },
];

export const SUGGESTED_CHAT_QUESTIONS: string[] = [
  'What does fasting blood glucose measure?',
  'How can I interpret an HbA1c test with my doctor?',
  'What balanced Indian breakfast ideas support steady energy?',
  'When should I consult a doctor about diabetes risk?',
];

export const SYMPTOM_OPTIONS: string[] = [
  'Frequent urination',
  'Excessive thirst',
  'Unusual fatigue',
  'Blurred vision',
  'Slow-healing cuts',
  'Tingling in hands or feet',
];

export const EMERGENCY_SYMPTOMS: string[] = [
  'Chest pain or pressure',
  'Difficulty breathing',
  'Confusion or fainting',
  'Severe weakness or slurred speech',
];

export const CONDITION_OPTIONS: string[] = [
  'Hypertension',
  'High cholesterol',
  'PCOS',
  'Thyroid condition',
  'Heart disease',
  'None reported',
];
