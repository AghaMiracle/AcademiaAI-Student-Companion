export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  major: string;
  language: string;
  createdAt: string;
}

export interface WebCitation {
  title: string;
  uri: string;
}

export interface LectureSummary {
  id: string;
  userId: string;
  title: string;
  major: string;
  courseName: string;
  originalText: string;
  summaryText: string;
  webReferences: WebCitation[];
  language: string;
  createdAt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  major: string;
  courseName: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProgressItem {
  id: string;
  userId: string;
  topic: string;
  major: string;
  status: 'not_started' | 'learning' | 'mastered';
  timeSpent: number; // in minutes
  quizCount: number;
  avgScore: number;
  updatedAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string; // the option text
  explanation: string;
}

export interface QuizAttempt {
  topic: string;
  score: number; // 0 to 100
  questions: QuizQuestion[];
  answers: string[]; // user selections
}

export const SUPPORTED_MAJORS = [
  "Computer Science",
  "Medicine & Pre-Med",
  "Law & Legal Studies",
  "Business & Economics",
  "Mechanical Engineering",
  "English Literature & Linguistics",
  "Psychology & Brain Sciences",
  "Chemistry & Biochemistry"
];

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Spanish (Español)" },
  { code: "fr", name: "French (Français)" },
  { code: "de", name: "German (Deutsch)" },
  { code: "zh", name: "Mandarin Chinese (中文)" },
  { code: "ar", name: "Arabic (العربية)" },
  { code: "pt", name: "Portuguese (Português)" }
];

export const MAJOR_COURSES: Record<string, string[]> = {
  "Computer Science": [
    "Introduction to Algorithms & Data Structures",
    "Operating Systems & Architecture",
    "Database Systems & Modern Datastores",
    "AI & Neural Computation Networks",
    "Software Engineering Methodologies"
  ],
  "Medicine & Pre-Med": [
    "Human Anatomy & Physiology",
    "Medical Biochemistry",
    "Pathology & Disease Mechanisms",
    "Pharmacology & Therapeutics",
    "Medical Ethics & Clinical Procedures"
  ],
  "Law & Legal Studies": [
    "Constitutional Law & Civil Rights",
    "Contracts & Commercial Transactions",
    "Criminal Law & Procedure",
    "International Law & Human Rights",
    "Torts & Civil Liability Systems"
  ],
  "Business & Economics": [
    "Microeconomic Principles",
    "Macroeconomic Analysis & Policies",
    "Corporate Finance & Valuations",
    "Strategic Global Marketing",
    "Organizational Behavior & Leadership"
  ],
  "Mechanical Engineering": [
    "Classical Thermodynamics & Energy",
    "Fluid Mechanics & Hydraulics",
    "Statics & Dynamics of Rigid Bodies",
    "Materials Sci & Solid Mechanics",
    "Control Systems & Robotics"
  ],
  "English Literature & Linguistics": [
    "Shakespeare & Renaissance Drama",
    "The Gothic Novel & Victorian Prose",
    "Modernist & Postmodernist Poetry",
    "Syntax, Semantics & Phonology",
    "Critical Theory & Narrative Analysis"
  ],
  "Psychology & Brain Sciences": [
    "Cognitive Psychology & Memory",
    "Developmental Psychology",
    "Social Influence & Group Behavior",
    "Clinical Psychology & Diagnostics",
    "Behavioral Neuroscience & Synapses"
  ],
  "Chemistry & Biochemistry": [
    "Organic Reaction Mechanisms",
    "Physical Chemistry & Quantum States",
    "Inorganic Synthesis & Structures",
    "Analytical Chemistry & Spectroscopy",
    "Molecular Enzyme Engineering"
  ]
};
