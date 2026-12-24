import { GrammarConcept } from "../types";
import { GRAMMAR_CHAPTERS } from "./grammarChapters";

const BASE_GRAMMAR: Array<Omit<GrammarConcept, "languageCode" | "encounteredCount" | "understoodScore" | "errorCount">> = [
  { id: "nominative", title: "Nominative Case", germanTitle: "Nominativ", cefr: "A1", category: "Cases", summary: "Marks the subject performing the action or following sein/werden/bleiben.", quickPattern: "der / die / das · ein / eine", examples: [{ sentence: "Der Kaffee schmeckt sehr gut.", explanation: "Der Kaffee is the subject of schmeckt.", sourceTitle: "Ein Morgen im Café am Markt" }] },
  { id: "accusative", title: "Accusative Case", germanTitle: "Akkusativ", cefr: "A1", category: "Cases", summary: "Marks the direct object receiving the action. Only masculine changes (der → den, ein → einen).", quickPattern: "den / die / das · einen / eine", examples: [{ sentence: "Ich nehme einen Cappuccino und ein Croissant.", explanation: "Cappuccino is masculine direct object → einen.", sourceTitle: "Ein Morgen im Café am Markt" }] },
  { id: "dative", title: "Dative Case", germanTitle: "Dativ", cefr: "A2", category: "Cases", summary: "Marks the indirect recipient or static location after dative & two-way prepositions.", quickPattern: "dem / der / dem / den (+n)", examples: [{ sentence: "Ich fahre mit dem Zug nach Heidelberg.", explanation: "mit always requires dative → dem Zug.", sourceTitle: "Am Bahnhof nach Heidelberg" }] },
  { id: "genitive", title: "Genitive Case", germanTitle: "Genitiv", cefr: "B2", category: "Cases", summary: "Expresses possession or formal association (wegen, trotz, während, innerhalb).", quickPattern: "des (+s/es) / der", examples: [{ sentence: "Die Ergebnisse des Experiments sind vielversprechend.", explanation: "des Experiments marks origin/possession.", sourceTitle: "Forschung im Robotik-Labor" }] },
  { id: "articles", title: "Definite & Indefinite Articles", germanTitle: "Bestimmte & unbestimmte Artikel", cefr: "A1", category: "Nouns & Pronouns", summary: "Noun gender rules, reliable suffix shortcuts, and negating nouns with kein.", quickPattern: "der Tisch · die Lampe · das Buch", examples: [{ sentence: "Die Bäckerei liegt direkt um die Ecke.", explanation: "Bäckerei ends in -ei → always feminine (die).", sourceTitle: "Meine erste Woche in München" }] },
  { id: "personal-pronouns", title: "Personal Pronouns", germanTitle: "Personalpronomen", cefr: "A1", category: "Nouns & Pronouns", summary: "Full ich/du/er/sie/es/wir/ihr/sie/Sie matrix across Nominativ, Akkusativ, and Dativ.", quickPattern: "ich · du · Sie (formal)", examples: [{ sentence: "Können Sie mir bitte helfen?", explanation: "Formal Sie + dative mir.", sourceTitle: "Sprechstunde an der Universität" }] },
  { id: "possessive-pronouns", title: "Possessive Pronouns", germanTitle: "Possessivartikel", cefr: "A1", category: "Nouns & Pronouns", summary: "mein, dein, sein, ihr, unser, Ihr matching the possessed noun's gender and case.", quickPattern: "mein Zimmer · meine Wohnung", examples: [{ sentence: "Meine erste Woche in München war aufregend.", explanation: "Woche is feminine → meine.", sourceTitle: "Meine erste Woche in München" }] },
  { id: "verb-conjugation", title: "Verb Conjugation", germanTitle: "Verbkonjugation", cefr: "A1", category: "Verbs", summary: "Regular -e/-st/-t/-en/-t/-en endings plus common vowel-changing verbs.", quickPattern: "ich gehe · du gehst · er fährt", examples: [{ sentence: "Der Zug fährt pünktlich von Gleis vier ab.", explanation: "fahren shifts a → ä.", sourceTitle: "Am Bahnhof nach Heidelberg" }] },
  { id: "modal-verbs", title: "Modal Verbs", germanTitle: "Modalverben", cefr: "A1", category: "Modals & Mood", summary: "All 6 modals (können, müssen, wollen, möchten, dürfen, sollen) and sentence brackets.", quickPattern: "Modal (pos 2) ... Infinitiv (end)", examples: [{ sentence: "Ich möchte mich für das Seminar anmelden.", explanation: "möchte stays in position 2; anmelden goes to the end.", sourceTitle: "Sprechstunde an der Universität" }] },
  { id: "separable-verbs", title: "Separable Verbs", germanTitle: "Trennbare Verben", cefr: "A2", category: "Verbs", summary: "Prefixes that detach to the end of main clauses vs. inseparable prefixes.", quickPattern: "Ich steige am Hauptbahnhof um.", examples: [{ sentence: "Der Zug kommt in fünf Minuten an.", explanation: "ankommen splits into kommt ... an.", sourceTitle: "Am Bahnhof nach Heidelberg" }] },
  { id: "word-order", title: "V2 Word Order & TeKaMoLo", germanTitle: "Satzbau & Verbklammer", cefr: "A2", category: "Sentence Structure", summary: "Keeping the conjugated verb strictly in Position 2 and natural middle-field ordering.", quickPattern: "Heute gehe ich gern zur Uni.", examples: [{ sentence: "Morgens laufe ich oft durch den kleinen Park.", explanation: "Time-first pushes ich behind laufe.", sourceTitle: "Meine erste Woche in München" }] },
  { id: "subordinate-clauses", title: "Main & Subordinate Clauses", germanTitle: "Haupt- und Nebensätze", cefr: "B1", category: "Sentence Structure", summary: "weil, dass, obwohl, wenn, ob, damit kick the conjugated verb to the very end.", quickPattern: "... weil ich Deutsch lerne.", examples: [{ sentence: "Ich frage nach, weil ich die Frist nicht verpassen möchte.", explanation: "weil sends möchte to the end.", sourceTitle: "Sprechstunde an der Universität" }] },
  { id: "present-tense", title: "Present Tense", germanTitle: "Präsens", cefr: "A1", category: "Verbs", summary: "One tense covers ongoing actions, habits, durations with seit, and near-future plans.", quickPattern: "Morgen besuche ich meine Freundin.", examples: [{ sentence: "Ich zahle bar, bitte.", explanation: "Simple present handles immediate requests.", sourceTitle: "Ein Morgen im Café am Markt" }] },
  { id: "perfect-tense", title: "Perfect Tense (Spoken Past)", germanTitle: "Perfekt", cefr: "A2", category: "Verbs", summary: "Standard everyday spoken past using haben/sein + Partizip II.", quickPattern: "Ich habe gelesen · Ich bin gefahren", examples: [{ sentence: "Gestern habe ich eine helle Wohnung besichtigt.", explanation: "haben + besichtigt frames the sentence.", sourceTitle: "Die neue Wohnung in der Altstadt" }] },
  { id: "simple-past", title: "Simple Past (Narrative)", germanTitle: "Präteritum", cefr: "B1", category: "Verbs", summary: "Storytelling past tense plus spoken staples war, hatte, konnte, musste.", quickPattern: "war · hatte · konnte · ging", examples: [{ sentence: "Anfangs war alles noch ungewohnt.", explanation: "war is always preferred over ist gewesen.", sourceTitle: "Heimat zwischen zwei Städten" }] },
  { id: "adjective-endings", title: "Adjective Endings", germanTitle: "Adjektivdeklination", cefr: "B1", category: "Nouns & Pronouns", summary: "Clear signal principle and complete definite-article adjective ending matrix.", quickPattern: "ein kleiner Park · der kleine Park", examples: [{ sentence: "Die Wohnung hat einen großen Balkon.", explanation: "Masculine accusative after einen takes -en.", sourceTitle: "Die neue Wohnung in der Altstadt" }] },
  { id: "prepositions", title: "Prepositions & Cases", germanTitle: "Präpositionen", cefr: "A2", category: "Cases", summary: "Accusative DOGFU, Classic 8 Dative, and 9 Two-Way prepositions (Wo? vs. Wohin?).", quickPattern: "in die Uni (motion) · in der Uni (location)", examples: [{ sentence: "Wir treffen uns in der Bibliothek.", explanation: "Static location takes dative → der Bibliothek.", sourceTitle: "Sprechstunde an der Universität" }] },
  { id: "conjunctions", title: "Coordinating Conjunctions", germanTitle: "Konjunktionen", cefr: "A2", category: "Sentence Structure", summary: "ADUSO connectors (aber, denn, und, sondern, oder) that preserve V2 word order.", quickPattern: "und · aber · oder · denn · sondern", examples: [{ sentence: "Die Miete ist fair, aber die Nebenkosten sind etwas hoch.", explanation: "aber keeps standard V2 order.", sourceTitle: "Die neue Wohnung in der Altstadt" }] },
  { id: "passive-voice", title: "Passive Voice", germanTitle: "Passiv", cefr: "B2", category: "Verbs", summary: "Shifting emphasis to the action/object using werden + Partizip II.", quickPattern: "wird getestet · wurde entwickelt", examples: [{ sentence: "Der Greifarm wird unter verschiedenen Bedingungen getestet.", explanation: "Process passive emphasizes the robotic arm.", sourceTitle: "Forschung im Robotik-Labor" }] },
  { id: "relative-clauses", title: "Relative Clauses", germanTitle: "Relativsätze", cefr: "B2", category: "Sentence Structure", summary: "Adding precision with der/die/das relative pronouns and verb-final clauses.", quickPattern: "das Buch, das ich lese", examples: [{ sentence: "Sensoren, die feine Bewegungen messen, verbessern die Präzision.", explanation: "Plural die matches Sensoren.", sourceTitle: "Forschung im Robotik-Labor" }] },
  { id: "konjunktiv-2", title: "Konjunktiv II (Polite & Hypothetical)", germanTitle: "Konjunktiv II", cefr: "B1", category: "Modals & Mood", summary: "Polite requests (hätte, könnte, wäre) and hypothetical wenn-sentences.", quickPattern: "Ich hätte gern · Wenn ich Zeit hätte", examples: [{ sentence: "Könnten Sie mir kurz erklären, wie die Anmeldung funktioniert?", explanation: "Könnten sounds warm and polite.", sourceTitle: "Sprechstunde an der Universität" }] },
];

export const INITIAL_GRAMMAR_CATALOG: GrammarConcept[] = BASE_GRAMMAR.map((g, idx) => {
  const ch = GRAMMAR_CHAPTERS[g.id];
  return {
    ...g,
    languageCode: "de",
    chapterNumber: ch?.chapterNumber ?? idx + 1,
    encounteredCount: g.cefr === "A1" ? 2 : g.cefr === "A2" ? 1 : 0,
    understoodScore: g.cefr === "A1" ? 55 : g.cefr === "A2" ? 38 : 20,
    errorCount: 0,
    chapterOverview: ch?.chapterOverview,
    sections: ch?.sections,
    tables: ch?.tables,
    triggerWords: ch?.triggerWords,
    commonMistakes: ch?.commonMistakes,
    builtInChecks: ch?.builtInChecks,
    examples: [...(g.examples || []), ...(ch?.extraExamples || [])],
  };
});

export function enrichGrammarWithChapters(existing: GrammarConcept[]): GrammarConcept[] {
  return INITIAL_GRAMMAR_CATALOG.map((fresh) => {
    const prev = existing.find((e) => e.id === fresh.id);
    if (!prev) return fresh;
    const mergedExamples = [...(prev.examples || [])];
    fresh.examples.forEach((ex) => {
      if (!mergedExamples.some((m) => m.sentence === ex.sentence)) {
        mergedExamples.push(ex);
      }
    });
    return {
      ...fresh,
      encounteredCount: prev.encounteredCount,
      understoodScore: prev.understoodScore,
      errorCount: prev.errorCount,
      exercises: prev.exercises,
      examples: mergedExamples.slice(0, 6),
    };
  });
}
