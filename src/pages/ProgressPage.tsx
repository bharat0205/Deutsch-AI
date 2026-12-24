import React, { useMemo } from "react";
import {
  ConversationSession,
  GrammarConcept,
  LearningAttempt,
  UserProfile,
  VocabularyItem,
  WritingSubmission,
} from "../types";

interface ProgressPageProps {
  profile: UserProfile;
  vocabulary: VocabularyItem[];
  grammar: GrammarConcept[];
  attempts: LearningAttempt[];
  conversations: ConversationSession[];
  writings: WritingSubmission[];
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  profile,
  vocabulary,
  grammar,
  attempts,
  conversations,
  writings,
}) => {
  const vocabCounts = useMemo(() => {
    const counts = {
      new: 0,
      recognized: 0,
      remembered: 0,
      active: 0,
      needs_revision: 0,
    };
    vocabulary.forEach((v) => {
      counts[v.status] += 1;
    });
    return counts;
  }, [vocabulary]);

  const comprehensionAttempts = useMemo(
    () => attempts.filter((a) => a.kind === "reading_quiz" || a.kind === "listening_quiz"),
    [attempts]
  );

  const comprehensionAccuracy = useMemo(() => {
    if (comprehensionAttempts.length === 0) return null;
    const sum = comprehensionAttempts.reduce((acc, a) => acc + a.score, 0);
    return Math.round((sum / comprehensionAttempts.length) * 100);
  }, [comprehensionAttempts]);

  const grammarEncountered = grammar.filter((g) => g.encounteredCount > 0).length;
  const grammarUnderstood = grammar.filter((g) => g.understoodScore >= 60).length;

  // Build last 7 days activity array
  const last7Days = useMemo(() => {
    const out: Array<{ label: string; key: string; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      out.push({
        label,
        key,
        minutes: profile.dailyActivity[key]?.minutes || 0,
      });
    }
    return out;
  }, [profile.dailyActivity]);

  const maxMinutes = Math.max(profile.dailyGoalMinutes, ...last7Days.map((d) => d.minutes), 10);

  const skillRows: Array<{ label: string; value: number }> = [
    { label: "Reading comprehension", value: profile.skills.reading },
    { label: "Listening comprehension", value: profile.skills.listening },
    { label: "Vocabulary recall", value: profile.skills.vocabulary },
    { label: "Grammar intuition", value: profile.skills.grammar },
    { label: "Speaking fluency", value: profile.skills.speaking },
    { label: "Writing accuracy", value: profile.skills.writing },
  ];

  const avgSkill = Math.round(
    skillRows.reduce((sum, s) => sum + s.value, 0) / skillRows.length
  );

  const estimatedCefr =
    avgSkill >= 78 ? "B2 (emerging)" : avgSkill >= 62 ? "B1 (developing)" : avgSkill >= 45 ? "A2 (developing)" : "A1 (foundation)";

  const weeklyMinutes = last7Days.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-8">
      <header className="border-b border-[#E5E7EB] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#525B68]">Adaptive learner model · Evidence over vanity metrics</p>
          <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Progress & proficiency</h1>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-xs text-[#525B68]">Estimated CEFR (informal)</div>
          <div className="font-mono text-xl font-medium text-[#162B49]">{estimatedCefr}</div>
        </div>
      </header>

      {/* Core Metric Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total learning time", value: `${profile.totalMinutes} min` },
          { label: "Stories completed", value: `${profile.storiesCompleted}` },
          { label: "Listening sessions", value: `${profile.listeningSessions}` },
          {
            label: "Comprehension accuracy",
            value: comprehensionAccuracy !== null ? `${comprehensionAccuracy}%` : "No quizzes yet",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#E5E7EB] rounded-xl p-5">
            <div className="text-xs text-[#525B68]">{kpi.label}</div>
            <div className="font-mono text-2xl font-medium text-[#162B49] mt-2 tabular-nums">
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Charts Split */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Skill Breakdown */}
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-editorial text-xl text-[#162B49]">Skill breakdown</h2>
            <p className="text-xs text-[#525B68] mt-0.5">
              Reading and listening comprehension are tracked separately from vocabulary recall.
            </p>
          </div>

          <div className="space-y-4">
            {skillRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#1F2937]">{row.label}</span>
                  <span className="font-mono text-xs tabular-nums text-[#525B68]">{row.value} / 100</span>
                </div>
                <div className="h-2.5 w-full bg-[#ECEBE6] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(4, row.value))}%`,
                      backgroundColor: row.value >= 60 ? "#1E7F7A" : "#3B5B7E",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Last 7 Days SVG Bar Chart */}
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-editorial text-xl text-[#162B49]">Weekly activity</h2>
            <p className="text-xs text-[#525B68] mt-0.5 font-mono tabular-nums">
              {weeklyMinutes} min over the last 7 days · Goal {profile.dailyGoalMinutes} min/day
            </p>
          </div>

          <div className="mt-6">
            <svg
              viewBox="0 0 320 150"
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label="Weekly learning minutes bar chart"
            >
              {/* Goal dashed line */}
              <line
                x1={0}
                x2={320}
                y1={120 - (profile.dailyGoalMinutes / maxMinutes) * 100}
                y2={120 - (profile.dailyGoalMinutes / maxMinutes) * 100}
                stroke="#1E7F7A"
                strokeDasharray="4 4"
                strokeWidth={1}
                opacity={0.7}
              />
              {last7Days.map((d, i) => {
                const barH = Math.max(4, (d.minutes / maxMinutes) * 100);
                const x = i * 46 + 10;
                const y = 120 - barH;
                return (
                  <g key={d.key}>
                    <rect
                      x={x}
                      y={y}
                      width={26}
                      height={barH}
                      rx={4}
                      fill={d.minutes >= profile.dailyGoalMinutes ? "#1E7F7A" : "#162B49"}
                      opacity={d.minutes === 0 ? 0.16 : 0.9}
                    />
                    <text
                      x={x + 13}
                      y={140}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#525B68"
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </section>

      {/* Vocabulary, Grammar & Production Detail */}
      <section className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3 text-sm">
          <h3 className="font-editorial text-lg text-[#162B49]">Vocabulary stages</h3>
          <div className="space-y-2 pt-1">
            <div className="flex justify-between">
              <span className="text-[#525B68]">Encountered total</span>
              <span className="font-mono tabular-nums font-medium">{vocabulary.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Remembered / active</span>
              <span className="font-mono tabular-nums text-[#1E7F7A]">{vocabCounts.remembered + vocabCounts.active}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Needs revision</span>
              <span className="font-mono tabular-nums text-[#9A5B13]">{vocabCounts.needs_revision}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3 text-sm">
          <h3 className="font-editorial text-lg text-[#162B49]">Grammar milestones</h3>
          <div className="space-y-2 pt-1">
            <div className="flex justify-between">
              <span className="text-[#525B68]">Concepts encountered</span>
              <span className="font-mono tabular-nums font-medium">{grammarEncountered} / {grammar.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Understood (≥60%)</span>
              <span className="font-mono tabular-nums text-[#1E7F7A]">{grammarUnderstood}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Streak</span>
              <span className="font-mono tabular-nums">{profile.streakDays} {profile.streakDays === 1 ? "day" : "days"}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3 text-sm">
          <h3 className="font-editorial text-lg text-[#162B49]">Active production</h3>
          <div className="space-y-2 pt-1">
            <div className="flex justify-between">
              <span className="text-[#525B68]">Speaking conversations</span>
              <span className="font-mono tabular-nums font-medium">{conversations.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Writing submissions</span>
              <span className="font-mono tabular-nums font-medium">{writings.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#525B68]">Logged attempts</span>
              <span className="font-mono tabular-nums">{attempts.length}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Non-Certification Note */}
      <section className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-xl p-5 text-xs text-[#525B68] leading-relaxed">
        <strong className="text-[#162B49] font-semibold">About your informal CEFR estimate ({estimatedCefr}):</strong>{" "}
        Based on {attempts.length} logged comprehension/grammar attempts, {profile.storiesCompleted} completed texts, and {vocabulary.length} tracked vocabulary entries. Uncertainty is higher until you complete at least 10 mixed reading, listening, speaking, and writing tasks. This readout guides adaptive content selection only and is never an official CEFR certification.
      </section>
    </div>
  );
};
