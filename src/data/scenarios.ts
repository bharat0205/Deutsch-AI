import { CefrLevel } from "../types";

export interface ConversationScenario {
  id: string;
  title: string;
  germanTitle: string;
  category: "Everyday" | "University" | "Living in Germany" | "Topics";
  recommendedLevel: CefrLevel;
  description: string;
  starterPrompt: string;
}

export const CONVERSATION_SCENARIOS: ConversationScenario[] = [
  {
    id: "intro",
    title: "Introducing yourself",
    germanTitle: "Sich vorstellen",
    category: "Everyday",
    recommendedLevel: "A1",
    description: "Meet a new neighbor or classmate and talk about where you come from and why you are learning German.",
    starterPrompt: "Meet someone new at a welcome coffee event in Germany.",
  },
  {
    id: "cafe",
    title: "Ordering food & coffee",
    germanTitle: "Im Café bestellen",
    category: "Everyday",
    recommendedLevel: "A1",
    description: "Order drinks, ask about ingredients, request the bill, and pay naturally.",
    starterPrompt: "Ordering coffee and pastry at a small neighborhood café in Berlin.",
  },
  {
    id: "friends",
    title: "Meeting friends",
    germanTitle: "Freunde treffen",
    category: "Everyday",
    recommendedLevel: "A1",
    description: "Catch up over the weekend, suggest a plan, and agree on a meeting time.",
    starterPrompt: "Making weekend plans with a friend in Germany.",
  },
  {
    id: "shopping",
    title: "Supermarket & shopping",
    germanTitle: "Einkaufen im Supermarkt",
    category: "Everyday",
    recommendedLevel: "A1",
    description: "Find products, ask about prices or bags, and handle checkout phrases smoothly.",
    starterPrompt: "Asking a staff member where items are in a German supermarket.",
  },
  {
    id: "directions",
    title: "Asking for directions",
    germanTitle: "Nach dem Weg fragen",
    category: "Everyday",
    recommendedLevel: "A1",
    description: "Navigate city streets, landmarks, and walking times with strangers.",
    starterPrompt: "Asking a pedestrian how to walk to the library or central square.",
  },
  {
    id: "transport",
    title: "Public transport",
    germanTitle: "Bus, U-Bahn und Bahn",
    category: "Living in Germany",
    recommendedLevel: "A2",
    description: "Check platform changes, buy a regional ticket, and ask about delays.",
    starterPrompt: "Speaking with a railway clerk about a delayed train connection.",
  },
  {
    id: "housing",
    title: "Renting accommodation",
    germanTitle: "Wohnungssuche & WG",
    category: "Living in Germany",
    recommendedLevel: "A2",
    description: "Ask about warm vs. cold rent (Warmmiete), deposit, utilities, and move-in dates.",
    starterPrompt: "Visiting a shared apartment (WG) and speaking with the current tenant.",
  },
  {
    id: "doctor",
    title: "Visiting a doctor",
    germanTitle: "Beim Arzt",
    category: "Living in Germany",
    recommendedLevel: "A2",
    description: "Describe simple symptoms, book an appointment, and understand pharmacy advice.",
    starterPrompt: "Explaining a cold and sore throat at a German Hausarzt practice.",
  },
  {
    id: "uni-staff",
    title: "University staff & admissions",
    germanTitle: "Studienberatung & Immatrikulation",
    category: "University",
    recommendedLevel: "B1",
    description: "Clarify enrollment documents, semester tickets, deadlines, and course registration.",
    starterPrompt: "Speaking with the International Office about required enrollment documents.",
  },
  {
    id: "professor",
    title: "Talking to professors",
    germanTitle: "Sprechstunde beim Professor",
    category: "University",
    recommendedLevel: "B1",
    description: "Ask politely about essay topics, reading lists, or exam expectations in formal Sie register.",
    starterPrompt: "Visiting a professor's office hours to discuss a seminar paper topic.",
  },
  {
    id: "hobbies",
    title: "Discussing hobbies",
    germanTitle: "Hobbys und Freizeit",
    category: "Topics",
    recommendedLevel: "A2",
    description: "Talk about sports, music, travel, cooking, and how you balance study and rest.",
    starterPrompt: "Talking with a classmate about weekend hobbies and sports clubs (Vereine).",
  },
  {
    id: "tech",
    title: "Discussing technology",
    germanTitle: "Technologie im Alltag",
    category: "Topics",
    recommendedLevel: "B2",
    description: "Share balanced opinions on automation, study tools, privacy, and engineering projects.",
    starterPrompt: "Discussing how AI and robotics shape university research and everyday work.",
  },
  {
    id: "everyday",
    title: "Open everyday chat",
    germanTitle: "Alltagsgespräch",
    category: "Everyday",
    recommendedLevel: "B1",
    description: "An adaptable, natural German conversation about your day, week, and goals.",
    starterPrompt: "Relaxed everyday conversation over lunch at the university Mensa.",
  },
];

export interface WritingPromptItem {
  id: string;
  category: string;
  title: string;
  level: CefrLevel;
  prompt: string;
  tip: string;
}

export const WRITING_PROMPTS: WritingPromptItem[] = [
  {
    id: "w-journal",
    category: "Daily journal",
    title: "Ein normaler Tag",
    level: "A1",
    prompt: "Schreibe 4–6 Sätze über deinen heutigen Tag: Wann bist du aufgestanden, was hast du gegessen und was machst du heute Abend?",
    tip: "Keep the verb in position 2 when starting with Heute or Dann.",
  },
  {
    id: "w-desc",
    category: "Personal description",
    title: "Mein Lieblingsort",
    level: "A1",
    prompt: "Beschreibe ein Café, einen Park oder ein Zimmer, das du magst. Warum gehst du gern dorthin?",
    tip: "Use simple adjectives like ruhig, hell, gemütlich, modern.",
  },
  {
    id: "w-msg",
    category: "Short message",
    title: "Nachricht an einen Freund",
    level: "A2",
    prompt: "Du kommst 15 Minuten zu spät zum Treffen. Schreibe eine kurze Nachricht, erkläre den Grund und schlage einen neuen Treffpunkt vor.",
    tip: "Natural opener: Tut mir leid, ich verspäte mich...",
  },
  {
    id: "w-uni-email",
    category: "University communication",
    title: "E-Mail ans Sekretariat",
    level: "B1",
    prompt: "Schreibe eine höfliche E-Mail an die Studienberatung, um einen Termin für Fragen zur Kursanmeldung zu vereinbaren.",
    tip: "Use Sehr geehrte Damen und Herren, ... Mit freundlichen Grüßen.",
  },
  {
    id: "w-housing",
    category: "Email",
    title: "Bewerbung für ein WG-Zimmer",
    level: "A2",
    prompt: "Stelle dich kurz einer Wohngemeinschaft vor. Erzähle, was du studierst, wie du im Alltag lebst und wann du das Zimmer ansehen kannst.",
    tip: "Be warm and specific; mention tidiness and shared cooking/quiet time.",
  },
  {
    id: "w-summary",
    category: "Summarizing",
    title: "Zusammenfassung einer Geschichte",
    level: "B1",
    prompt: "Fasse eine Geschichte zusammen, die du hier gelesen hast: Wer kommt vor, was passiert und was ist das wichtigste Ergebnis?",
    tip: "Use connectors like zuerst, dann, außerdem, am Ende.",
  },
  {
    id: "w-continue",
    category: "Story continuation",
    title: "Wie geht es weiter?",
    level: "B1",
    prompt: "Setze die Geschichte 'Am Bahnhof nach Heidelberg' fort: Was passiert, als Anna in Heidelberg ankommt?",
    tip: "Mix spoken/narrative past naturally and include one short line of dialogue.",
  },
  {
    id: "w-opinion",
    category: "Expressing opinions",
    title: "Technik im Studium",
    level: "B2",
    prompt: "Nimm Stellung: Sollten Universitäten digitale Werkzeuge stärker in Seminaren einsetzen? Nenne je ein Argument dafür und dagegen.",
    tip: "Try connectors such as einerseits ... andererseits, dennoch, obwohl.",
  },
];

export const GERMAN_TOPIC_OPTIONS = [
  "Everyday life",
  "University & study",
  "Cafés & food",
  "Travel & trains",
  "Housing & city life",
  "Science & technology",
  "Culture & society",
  "Work & career",
  "Nature & sustainability",
  "Personal stories",
];
