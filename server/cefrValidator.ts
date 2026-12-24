export interface CefrValidationReport {
  targetLevel: string;
  estimatedLevel: string;
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  lexicalDiversity: number;
  subordinateClauseRate: number;
  longWordRate: number;
  matchesTarget: boolean;
  note: string;
}

const SUBORDINATE_MARKERS = new Set([
  "weil", "dass", "obwohl", "während", "damit", "sodass", "obgleich",
  "falls", "sobald", "bevor", "nachdem", "seitdem", "indem", "wodurch",
  "weshalb", "ob", "wenn",
]);

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function validateGermanComplexity(text: string, targetLevel: string): CefrValidationReport {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const sentences = cleanText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const tokens = cleanText
    .toLowerCase()
    .replace(/[^a-zäöüß\s-]/gi, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0);

  const wordCount = tokens.length;
  const sentenceCount = Math.max(1, sentences.length);
  const avgSentenceLength = Number((wordCount / sentenceCount).toFixed(1));

  const uniqueTokens = new Set(tokens);
  const lexicalDiversity = wordCount > 0 ? Number((uniqueTokens.size / wordCount).toFixed(2)) : 0;

  const subordinateHits = tokens.filter((t) => SUBORDINATE_MARKERS.has(t)).length;
  const subordinateClauseRate = Number((subordinateHits / sentenceCount).toFixed(2));

  const longWords = tokens.filter((t) => t.length >= 11).length;
  const longWordRate = wordCount > 0 ? Number((longWords / wordCount).toFixed(2)) : 0;

  // Weighted heuristic complexity score
  const score =
    avgSentenceLength * 0.65 +
    subordinateClauseRate * 14 +
    longWordRate * 45 +
    (lexicalDiversity > 0.72 ? 4 : 0);

  let estimatedLevel = "A1";
  if (score >= 22) estimatedLevel = "C1";
  else if (score >= 16.5) estimatedLevel = "B2";
  else if (score >= 12) estimatedLevel = "B1";
  else if (score >= 8.2) estimatedLevel = "A2";

  const targetIdx = Math.max(0, LEVEL_ORDER.indexOf(targetLevel));
  const estIdx = Math.max(0, LEVEL_ORDER.indexOf(estimatedLevel));
  const matchesTarget = Math.abs(targetIdx - estIdx) <= 1;

  let note = "Sentence length and clause density align cleanly with the requested level.";
  if (estIdx > targetIdx + 1) {
    note = `Phrasing reads slightly denser than ${targetLevel} (~${estimatedLevel}). Consider simplifying once if needed.`;
  } else if (estIdx < targetIdx - 1) {
    note = `Phrasing reads lighter than ${targetLevel} (~${estimatedLevel}). Try Regenerate Harder for a stronger i+1 challenge.`;
  }

  return {
    targetLevel,
    estimatedLevel,
    wordCount,
    sentenceCount,
    avgSentenceLength,
    lexicalDiversity,
    subordinateClauseRate,
    longWordRate,
    matchesTarget,
    note,
  };
}
