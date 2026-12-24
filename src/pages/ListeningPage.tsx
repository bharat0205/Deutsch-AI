import React, { useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  Play,
  Square,
  Volume2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { ComprehensionQuestion, ContentItem, ProviderStatus } from "../types";
import {
  compareDictation,
  listGermanVoiceInfo,
  playBase64Audio,
  playSentenceSequence,
  speakSingleSentence,
  stopAllSpeech,
} from "../lib/audio";
import { synthesizeTtsApi } from "../lib/api";
import { ComprehensionQuiz } from "../components/ComprehensionQuiz";

interface ListeningPageProps {
  contents: ContentItem[];
  activeContent: ContentItem;
  playbackRate: number;
  providerStatus: ProviderStatus | null;
  onSelectContent: (id: string) => void;
  onChangePlaybackRate: (rate: number) => void;
  onMarkListened: (id: string, minutes: number) => void;
  onDictationAttempt: (payload: {
    contentId: string;
    accuracy: number;
    sentence: string;
    attempt: string;
  }) => void;
  onQuizAttempt: (payload: {
    question: ComprehensionQuestion;
    isCorrect: boolean;
    score: number;
    userAnswer: string;
    referenceSentence?: string;
    note?: string;
  }) => void;
  onTokensUsed: (tokens: number, cached: boolean) => void;
  onAudioState: (playing: boolean, title?: string) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const SPEED_OPTIONS = [0.65, 0.8, 1.0, 1.15, 1.3];

export const ListeningPage: React.FC<ListeningPageProps> = ({
  contents,
  activeContent,
  playbackRate,
  providerStatus,
  onSelectContent,
  onChangePlaybackRate,
  onMarkListened,
  onDictationAttempt,
  onQuizAttempt,
  onTokensUsed,
  onAudioState,
  onNotify,
  onError,
}) => {
  const [revealTranscript, setRevealTranscript] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [loadingNaturalAudio, setLoadingNaturalAudio] = useState(false);
  const [dictationIdx, setDictationIdx] = useState(0);
  const [dictationInput, setDictationInput] = useState("");
  const [dictationResult, setDictationResult] = useState<ReturnType<typeof compareDictation> | null>(null);

  const germanVoices = useMemo(() => listGermanVoiceInfo(), []);
  const speakerIds = useMemo(() => activeContent.speakers.map((s) => s.id), [activeContent.speakers]);
  const speakerMap = useMemo(() => {
    const map = new Map<string, string>();
    activeContent.speakers.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [activeContent.speakers]);

  const handlePlayAll = () => {
    if (playing) {
      stopAllSpeech();
      setPlaying(false);
      setActiveSentenceIdx(null);
      onAudioState(false);
      return;
    }

    setPlaying(true);
    onAudioState(true, activeContent.title);
    playSentenceSequence(activeContent.sentences, 0, speakerIds, {
      rate: playbackRate,
      preferredVoiceURI: selectedVoiceURI || undefined,
      onSentenceStart: (idx) => setActiveSentenceIdx(idx),
      onComplete: () => {
        setPlaying(false);
        setActiveSentenceIdx(null);
        onAudioState(false);
        onMarkListened(activeContent.id, activeContent.readingMinutes);
      },
    });
  };

  const handleNaturalVoice = async () => {
    setLoadingNaturalAudio(true);
    try {
      const lines = activeContent.sentences.slice(0, 12).map((s) => ({
        text: s.german,
        speaker: s.speakerId ? speakerMap.get(s.speakerId) : undefined,
      }));
      const audio = await synthesizeTtsApi(lines);
      setPlaying(true);
      onAudioState(true, `${activeContent.title} (Natural voice)`);
      playBase64Audio(audio.audioBase64, audio.mimeType, playbackRate, () => {
        setPlaying(false);
        onAudioState(false);
        onMarkListened(activeContent.id, activeContent.readingMinutes);
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Natural voice unavailable. Using browser voice.");
    } finally {
      setLoadingNaturalAudio(false);
    }
  };

  const handleReplaySentence = (idx: number) => {
    const s = activeContent.sentences[idx];
    if (!s) return;
    const speakerIdx = s.speakerId ? Math.max(0, speakerIds.indexOf(s.speakerId)) : 0;
    setActiveSentenceIdx(idx);
    setPlaying(true);
    onAudioState(true, activeContent.title);
    speakSingleSentence(s.german, {
      rate: playbackRate,
      speakerIndex: speakerIdx,
      preferredVoiceURI: selectedVoiceURI || undefined,
      onEnd: () => {
        setPlaying(false);
        onAudioState(false);
      },
      onError: () => {
        setPlaying(false);
        onAudioState(false);
      },
    });
  };

  const dictationSentence = activeContent.sentences[dictationIdx % activeContent.sentences.length];

  const handleCheckDictation = () => {
    if (!dictationInput.trim() || !dictationSentence) return;
    const diff = compareDictation(dictationSentence.german, dictationInput);
    setDictationResult(diff);
    onDictationAttempt({
      contentId: activeContent.id,
      accuracy: diff.accuracy,
      sentence: dictationSentence.german,
      attempt: dictationInput,
    });
    if (diff.accuracy >= 0.85) {
      onNotify("Strong listening accuracy recorded.");
    }
  };

  const nextDictation = () => {
    setDictationIdx((prev) => (prev + 1) % activeContent.sentences.length);
    setDictationInput("");
    setDictationResult(null);
  };

  return (
    <div className="max-w-[1040px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <p className="text-sm text-[#525B68]">Listening immersion · Audio-first training</p>
          <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Listen before reading</h1>
        </div>
        <select
          aria-label="Select audio session"
          value={activeContent.id}
          onChange={(e) => {
            stopAllSpeech();
            setPlaying(false);
            setActiveSentenceIdx(null);
            setDictationIdx(0);
            setDictationInput("");
            setDictationResult(null);
            onSelectContent(e.target.value);
          }}
          className="px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937] max-w-xs"
        >
          {contents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.level} · {c.title}
            </option>
          ))}
        </select>
      </header>

      {/* Main Audio Studio Card */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#525B68] flex items-center gap-2">
              <span className="font-mono font-medium text-[#162B49]">{activeContent.level}</span>
              <span aria-hidden="true">·</span>
              <span>{activeContent.speakers.length > 1 ? `${activeContent.speakers.length} voices` : "Narrator"}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeContent.sentences.length} sentences</span>
            </div>
            <h2 className="font-editorial text-2xl text-[#162B49] mt-1">{activeContent.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePlayAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
            >
              {playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? "Stop playback" : activeContent.audioDeferred ? "Play with browser voice" : "Play full story"}
            </button>
            {!activeContent.audioDeferred && providerStatus?.hasTts && (
              <button
                type="button"
                disabled={loadingNaturalAudio}
                onClick={handleNaturalVoice}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg whitespace-nowrap disabled:opacity-50"
              >
                {loadingNaturalAudio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5 text-[#1E7F7A]" />}
                Natural voice
              </button>
            )}
          </div>
        </div>
        {activeContent.audioDeferred && (
          <p className="text-xs text-[#525B68] bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-4 py-2.5">
            This newly generated story is saved as text without consuming server TTS tokens. Click above to use your browser's local German voice, or connect live TTS later via your API provider.
          </p>
        )}

        {/* Playback Speed & Voice Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#525B68]">Speed</span>
            <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangePlaybackRate(rate)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md ${
                    playbackRate === rate
                      ? "bg-white text-[#162B49] shadow-sm font-medium"
                      : "text-[#525B68] hover:text-[#162B49]"
                  }`}
                >
                  {rate.toFixed(rate === 1 ? 1 : 2)}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {germanVoices.length > 0 && (
              <select
                aria-label="German speaker voice"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937] max-w-[200px]"
              >
                <option value="">Auto German voice</option>
                {germanVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setRevealTranscript((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg whitespace-nowrap"
            >
              {revealTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealTranscript ? "Hide transcript" : "Reveal transcript"}
            </button>
          </div>
        </div>

        {/* Synchronized Sentence Progress Strip */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#525B68]">
            <span>Sentence progress</span>
            <span className="font-mono tabular-nums">
              {activeSentenceIdx !== null ? activeSentenceIdx + 1 : 0} / {activeContent.sentences.length}
            </span>
          </div>
          <div className="flex gap-1">
            {activeContent.sentences.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleReplaySentence(idx)}
                title={`Play sentence ${idx + 1}`}
                aria-label={`Play sentence ${idx + 1}`}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  activeSentenceIdx === idx ? "bg-[#1E7F7A]" : "bg-[#E5E7EB] hover:bg-[#9CA3AF]"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Listen-only vs Transcript View */}
        {!revealTranscript ? (
          <div className="py-10 text-center border border-dashed border-[#D1D5DB] rounded-xl bg-[#FAF9F6]">
            <p className="font-editorial text-lg text-[#162B49]">Listen-only mode active</p>
            <p className="text-sm text-[#525B68] mt-1 max-w-md mx-auto">
              Focus on catching the main idea and speaker tone before revealing the German transcript.
            </p>
            <button
              type="button"
              onClick={() => setRevealTranscript(true)}
              className="mt-4 text-sm font-medium text-[#1E7F7A] hover:text-[#162B49]"
            >
              Reveal transcript now
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F0EFEA] border-t border-[#E5E7EB]">
            {activeContent.sentences.map((s, idx) => {
              const isCurrent = activeSentenceIdx === idx;
              const speakerName = s.speakerId ? speakerMap.get(s.speakerId) : undefined;
              return (
                <div
                  key={s.id}
                  className={`py-3.5 px-3 -mx-3 rounded-lg flex items-start justify-between gap-4 transition-colors ${
                    isCurrent ? "bg-[#EBF5F4]" : ""
                  }`}
                >
                  <div>
                    {speakerName && activeContent.speakers.length > 1 && (
                      <div className="text-xs font-medium text-[#3B5B7E] mb-0.5">{speakerName}</div>
                    )}
                    <p className="text-base text-[#1F2937] leading-relaxed">{s.german}</p>
                    <p className="text-xs text-[#525B68] mt-1">{s.english}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReplaySentence(idx)}
                    className="p-2 text-[#525B68] hover:text-[#162B49] rounded-md shrink-0"
                    aria-label={`Replay sentence ${idx + 1}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Dictation Exercise */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl text-[#162B49]">Dictation practice</h2>
            <p className="text-xs text-[#525B68] mt-1">
              Type exactly what you hear, including German umlauts (ä, ö, ü) and eszett (ß).
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#525B68]">
            Sentence {dictationIdx + 1} / {activeContent.sentences.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleReplaySentence(dictationIdx)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg"
          >
            <Play className="w-4 h-4" />
            Play sentence
          </button>
          <button
            type="button"
            onClick={() =>
              speakSingleSentence(dictationSentence.german, {
                rate: 0.72,
                preferredVoiceURI: selectedVoiceURI || undefined,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg"
          >
            Slow (0.7x)
          </button>
          <button
            type="button"
            onClick={nextDictation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm text-[#525B68] hover:text-[#162B49]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Next sentence
          </button>
        </div>

        {/* Umlaut helper keys */}
        <div className="flex items-center gap-1.5">
          {["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setDictationInput((prev) => prev + ch)}
              className="w-8 h-8 text-sm font-medium bg-[#F3F2EE] hover:bg-[#E5E7EB] text-[#162B49] rounded-md"
            >
              {ch}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <textarea
            rows={2}
            value={dictationInput}
            onChange={(e) => setDictationInput(e.target.value)}
            placeholder="Write the German sentence you heard..."
            className="w-full px-4 py-3 text-base border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
          />
          <button
            type="button"
            onClick={handleCheckDictation}
            disabled={!dictationInput.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E7F7A] hover:bg-[#186864] rounded-lg disabled:opacity-50"
          >
            Check dictation
          </button>
        </div>

        {dictationResult && (
          <div className="p-4 rounded-lg bg-[#FAF9F6] border border-[#E5E7EB] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#162B49]">Word-by-word feedback</span>
              <span className="font-mono tabular-nums font-medium text-[#1E7F7A]">
                {Math.round(dictationResult.accuracy * 100)}% accuracy
              </span>
            </div>
            <p className="text-base leading-relaxed flex flex-wrap gap-1.5">
              {dictationResult.tokens.map((t, i) => (
                <span
                  key={i}
                  className={
                    t.status === "correct"
                      ? "text-[#1E7F7A] font-medium"
                      : t.status === "umlaut"
                      ? "text-[#9A5B13] underline decoration-dotted underline-offset-4"
                      : "text-[#A62626] underline underline-offset-4"
                  }
                >
                  {t.word}
                </span>
              ))}
            </p>
            <p className="text-xs text-[#525B68]">
              Green = exact match · Amber dotted = check umlaut/ß · Red = missed or different word
            </p>
          </div>
        )}
      </section>

      {/* Listening Comprehension Questions */}
      <ComprehensionQuiz
        questions={activeContent.comprehensionQuestions}
        sentences={activeContent.sentences}
        level={activeContent.level}
        skillContext="listening"
        onAttempt={onQuizAttempt}
        onTokensUsed={onTokensUsed}
        onError={onError}
      />
    </div>
  );
};
