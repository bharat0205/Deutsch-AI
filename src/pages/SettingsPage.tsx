import React, { useRef, useState } from "react";
import { Download, Upload, Trash2 } from "lucide-react";
import {
  AppState,
  CefrLevel,
  ProviderStatus,
  TokenCategory,
  UserProfile,
} from "../types";
import { GERMAN_TOPIC_OPTIONS } from "../data/scenarios";
import {
  estimateStorageUsageKB,
  exportStateAsJson,
  validateImportedState,
} from "../lib/storage";
import { clearServerCacheApi } from "../lib/api";

interface SettingsPageProps {
  state: AppState;
  providerStatus: ProviderStatus | null;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onClearWordCache: () => void;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const TOKEN_LABELS: Record<TokenCategory, string> = {
  explanations: "AI explanations & lookup",
  exercises: "Exercises, writing & quizzes",
  conversation: "Conversation & feedback",
  content: "Reading & listening generation",
  contingency: "Development & contingency",
};

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  providerStatus,
  onUpdateProfile,
  onClearWordCache,
  onImportState,
  onResetAll,
  onNotify,
  onError,
}) => {
  const { profile, tokenLedger } = state;
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const storageKB = estimateStorageUsageKB();
  const totalUsed = (Object.values(tokenLedger.used) as number[]).reduce((a, b) => a + b, 0);

  const toggleTopic = (topic: string) => {
    const exists = profile.preferredTopics.includes(topic);
    const next = exists
      ? profile.preferredTopics.filter((t) => t !== topic)
      : [...profile.preferredTopics, topic];
    onUpdateProfile({ preferredTopics: next });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = validateImportedState(String(reader.result || ""));
        onImportState(parsed);
        onNotify("Backup imported successfully.");
      } catch (err) {
        onError(err instanceof Error ? err.message : "Invalid backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleClearCaches = async () => {
    onClearWordCache();
    try {
      await clearServerCacheApi();
    } catch {
      // ignore if offline
    }
    onNotify("Local and server explanation caches cleared.");
  };

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-8">
      <header className="border-b border-[#E5E7EB] pb-6">
        <p className="text-sm text-[#525B68]">Preferences, token planning & backup</p>
        <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Settings</h1>
      </header>

      {/* Learner Profile */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
        <h2 className="font-editorial text-xl text-[#162B49]">Learner profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="learner-name" className="block text-xs font-medium text-[#525B68] mb-1.5">
              Display name
            </label>
            <input
              id="learner-name"
              type="text"
              value={profile.name}
              onChange={(e) => onUpdateProfile({ name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="target-lang" className="block text-xs font-medium text-[#525B68] mb-1.5">
              Target language
            </label>
            <select
              id="target-lang"
              value="de"
              disabled
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-[#FAF9F6] text-[#525B68]"
            >
              <option value="de">German (Deutsch) — multi-language ready</option>
            </select>
          </div>
          <div>
            <label htmlFor="active-cefr" className="block text-xs font-medium text-[#525B68] mb-1.5">
              Active CEFR focus
            </label>
            <select
              id="active-cefr"
              value={profile.currentLevel}
              onChange={(e) => onUpdateProfile({ currentLevel: e.target.value as CefrLevel })}
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
            >
              {(["A1", "A2", "B1", "B2", "C1", "C2"] as CefrLevel[]).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="daily-goal" className="block text-xs font-medium text-[#525B68] mb-1.5">
              Daily goal (minutes)
            </label>
            <input
              id="daily-goal"
              type="number"
              min={5}
              max={180}
              value={profile.dailyGoalMinutes}
              onChange={(e) =>
                onUpdateProfile({ dailyGoalMinutes: Math.max(5, Number(e.target.value) || 20) })
              }
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg font-mono tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#525B68] mb-2">
            English translation support inside Reading
          </label>
          <div className="grid sm:grid-cols-3 gap-1 bg-[#F3F2EE] p-1 rounded-lg">
            {(
              [
                { id: "hidden", label: "Hidden by default" },
                { id: "on_demand", label: "On demand" },
                { id: "assisted", label: "Shown initially" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateProfile({ englishHintMode: opt.id })}
                className={`py-2 text-xs font-medium rounded-md whitespace-nowrap ${
                  profile.englishHintMode === opt.id
                    ? "bg-white text-[#162B49] shadow-sm"
                    : "text-[#525B68]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#525B68] mb-2">
            Preferred topics for recommendations
          </div>
          <div className="flex flex-wrap gap-2">
            {GERMAN_TOPIC_OPTIONS.map((topic) => {
              const active = profile.preferredTopics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    active
                      ? "bg-[#EBF5F4] border-[#1E7F7A] text-[#162B49] font-medium"
                      : "bg-white border-[#E5E7EB] text-[#525B68] hover:border-[#3B5B7E]"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Provider & 9M Token Budget Accounting */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-xl text-[#162B49]">Token budget ledger (9M plan)</h2>
          <span className="font-mono text-xs tabular-nums text-[#525B68]">
            {totalUsed.toLocaleString()} / {tokenLedger.budgetTotal.toLocaleString()} tokens used
          </span>
        </div>

        <div className="text-xs text-[#525B68] bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-4 py-3 space-y-1">
          <div>
            Active server AI provider:{" "}
            <strong className="text-[#162B49] font-medium">
              {providerStatus?.endpointLabel || "Checking server..."}
            </strong>
          </div>
          <div>
            Model: <span className="font-mono">{providerStatus?.model || "–"}</span> · Requests:{" "}
            <span className="font-mono tabular-nums">{tokenLedger.totalRequests}</span> · Cache hits:{" "}
            <span className="font-mono tabular-nums">{tokenLedger.cacheHits}</span>
          </div>
          <p className="pt-1">
            To route all text requests exclusively through FreeLLMAPI, configure{" "}
            <code className="font-mono">LLM_BASE_URL</code>,{" "}
            <code className="font-mono">LLM_API_KEY</code>, and{" "}
            <code className="font-mono">LLM_MODEL</code> in server environment Secrets.
          </p>
        </div>

        <div className="space-y-3">
          {(Object.keys(TOKEN_LABELS) as TokenCategory[]).map((cat) => {
            const alloc = tokenLedger.allocations[cat];
            const used = tokenLedger.used[cat];
            const pct = Math.min(100, (used / Math.max(1, alloc)) * 100);
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#1F2937]">{TOKEN_LABELS[cat]}</span>
                  <span className="font-mono tabular-nums text-[#525B68]">
                    {used.toLocaleString()} / {alloc.toLocaleString()}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#ECEBE6] rounded-full overflow-hidden">
                  <div className="h-full bg-[#3B5B7E]" style={{ width: `${Math.max(0.5, pct)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Local Storage Backup & Data Management */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-xl text-[#162B49]">Local browser data & backup</h2>
          <span className="font-mono text-xs tabular-nums text-[#525B68]">
            {storageKB} KB stored locally
          </span>
        </div>
        <p className="text-sm text-[#525B68]">
          All stories, saved vocabulary, SM-2 schedules, conversations, and progress live in this browser. Export a JSON backup anytime to safeguard or move your history.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              exportStateAsJson(state);
              onNotify("Backup downloaded as JSON.");
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg"
          >
            <Download className="w-4 h-4" />
            Export backup
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg"
          >
            <Upload className="w-4 h-4" />
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleClearCaches}
            className="px-4 py-2 text-sm text-[#525B68] hover:text-[#162B49]"
          >
            Clear explanation cache
          </button>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A62626] hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset all learning progress
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#A62626] font-medium">
                Reset all saved words, progress, and custom stories?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 bg-[#A62626] text-white rounded-md font-medium"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 text-[#525B68]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
