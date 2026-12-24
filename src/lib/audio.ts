import { SentenceItem } from "../types";

export interface GermanVoiceInfo {
  name: string;
  lang: string;
  voiceURI: string;
}

export function getGermanVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices();
  const german = all.filter((v) => v.lang.toLowerCase().startsWith("de"));
  return german.length > 0 ? german : all.slice(0, 3);
}

export function listGermanVoiceInfo(): GermanVoiceInfo[] {
  return getGermanVoices().map((v) => ({
    name: v.name,
    lang: v.lang,
    voiceURI: v.voiceURI,
  }));
}

let activeAudioEl: HTMLAudioElement | null = null;
let stopRequested = false;

export function stopAllSpeech(): void {
  stopRequested = true;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = "";
    activeAudioEl = null;
  }
}

export function speakSingleSentence(
  text: string,
  options: {
    rate?: number;
    speakerIndex?: number;
    preferredVoiceURI?: string;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options.onError?.();
    return false;
  }

  stopAllSpeech();
  stopRequested = false;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "de-DE";
  utterance.rate = Math.min(1.6, Math.max(0.55, options.rate ?? 0.95));

  const voices = getGermanVoices();
  if (voices.length > 0) {
    if (options.preferredVoiceURI) {
      const match = voices.find((v) => v.voiceURI === options.preferredVoiceURI);
      if (match) utterance.voice = match;
    } else {
      const idx = (options.speakerIndex ?? 0) % voices.length;
      utterance.voice = voices[idx];
    }
    // Slight subtle pitch variance when multiple speakers share one OS voice
    if (voices.length === 1 && (options.speakerIndex ?? 0) > 0) {
      utterance.pitch = (options.speakerIndex ?? 0) % 2 === 1 ? 1.12 : 0.92;
    }
  }

  utterance.onend = () => {
    if (!stopRequested) options.onEnd?.();
  };
  utterance.onerror = () => {
    if (!stopRequested) options.onError?.();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function playSentenceSequence(
  sentences: SentenceItem[],
  startIndex: number,
  speakerIds: string[],
  options: {
    rate?: number;
    preferredVoiceURI?: string;
    onSentenceStart?: (index: number, sentence: SentenceItem) => void;
    onComplete?: () => void;
  }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options.onComplete?.();
    return;
  }

  stopAllSpeech();
  stopRequested = false;

  const playAt = (idx: number) => {
    if (stopRequested || idx >= sentences.length) {
      if (!stopRequested) options.onComplete?.();
      return;
    }
    const sentence = sentences[idx];
    options.onSentenceStart?.(idx, sentence);

    const speakerIdx = sentence.speakerId
      ? Math.max(0, speakerIds.indexOf(sentence.speakerId))
      : 0;

    const utterance = new SpeechSynthesisUtterance(sentence.german);
    utterance.lang = "de-DE";
    utterance.rate = Math.min(1.6, Math.max(0.55, options.rate ?? 0.95));

    const voices = getGermanVoices();
    if (voices.length > 0) {
      if (speakerIdx === 0 && options.preferredVoiceURI) {
        const match = voices.find((v) => v.voiceURI === options.preferredVoiceURI);
        utterance.voice = match || voices[0];
      } else {
        utterance.voice = voices[speakerIdx % voices.length];
      }
      if (voices.length === 1 && speakerIdx > 0) {
        utterance.pitch = speakerIdx % 2 === 1 ? 1.12 : 0.92;
      }
    }

    utterance.onend = () => {
      if (!stopRequested) {
        setTimeout(() => playAt(idx + 1), 220);
      }
    };
    utterance.onerror = () => {
      if (!stopRequested) {
        options.onComplete?.();
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  playAt(startIndex);
}

export function playBase64Audio(
  base64: string,
  mimeType: string,
  rate = 1.0,
  onEnd?: () => void
): HTMLAudioElement {
  stopAllSpeech();
  const audio = new Audio(`data:${mimeType};base64,${base64}`);
  audio.playbackRate = rate;
  audio.onended = () => {
    activeAudioEl = null;
    onEnd?.();
  };
  activeAudioEl = audio;
  audio.play().catch(() => {
    onEnd?.();
  });
  return audio;
}

export function tokenizeGermanSentence(sentence: string): string[] {
  // Split preserving whitespace and punctuation as separate tokens
  return sentence.match(/[\p{L}\p{M}-]+|[^\p{L}\p{M}\s-]+|\s+/gu) || [sentence];
}

export function isWordToken(token: string): boolean {
  return /[\p{L}]/u.test(token);
}

export function normalizeGermanWord(word: string): string {
  return word.toLowerCase().replace(/^[^a-zäöüß]+|[^a-zäöüß]+$/gi, "");
}

export function compareDictation(
  target: string,
  attempt: string
): { accuracy: number; tokens: Array<{ word: string; status: "correct" | "umlaut" | "wrong" | "missing" }> } {
  const clean = (s: string) =>
    s
      .replace(/[.,!?;:"„“()]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const fold = (w: string) =>
    w
      .toLowerCase()
      .replace(/ä/g, "a")
      .replace(/ö/g, "o")
      .replace(/ü/g, "u")
      .replace(/ß/g, "ss");

  const expected = clean(target);
  const actual = clean(attempt);

  if (expected.length === 0) return { accuracy: 0, tokens: [] };

  let scoreSum = 0;
  const tokens = expected.map((word, idx) => {
    const typed = actual[idx];
    if (!typed) {
      return { word, status: "missing" as const };
    }
    if (typed.toLowerCase() === word.toLowerCase()) {
      scoreSum += 1;
      return { word, status: "correct" as const };
    }
    if (fold(typed) === fold(word)) {
      scoreSum += 0.7;
      return { word, status: "umlaut" as const };
    }
    return { word, status: "wrong" as const };
  });

  return {
    accuracy: Number((scoreSum / expected.length).toFixed(2)),
    tokens,
  };
}
