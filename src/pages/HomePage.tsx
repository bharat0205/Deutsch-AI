import React from "react";
import { ArrowRight, Plus, Headphones, MessageSquare, RotateCcw } from "lucide-react";
import { AppRoute, CefrLevel, ContentItem, UserProfile, VocabularyItem } from "../types";
import { formatContentTypeLabel, getNextRecommendedContent } from "../lib/initialState";
import { EditorialImage } from "../components/EditorialImage";
import { isDueNow } from "../lib/sm2";

interface HomePageProps {
  profile: UserProfile;
  contents: ContentItem[];
  vocabulary: VocabularyItem[];
  schedules: Record<string, { dueAt: string }>;
  todayMinutes: number;
  onChangeLevel: (level: CefrLevel) => void;
  onOpenContent: (id: string, targetRoute?: "reading" | "listening") => void;
  onNavigate: (route: AppRoute) => void;
  onOpenGenerator: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  profile,
  contents,
  vocabulary,
  schedules,
  todayMinutes,
  onChangeLevel,
  onOpenContent,
  onNavigate,
  onOpenGenerator,
}) => {
  const recommended = getNextRecommendedContent(
    contents,
    profile.currentLevel,
    profile.preferredTopics
  );

  const dueCount = vocabulary.filter((v) => isDueNow(schedules[v.id] as never)).length;
  const recent = [...contents]
    .sort((a, b) => (b.lastReadAt || b.createdAt).localeCompare(a.lastReadAt || a.createdAt))
    .slice(0, 4);

  const pathway: CefrLevel[] = ["A1", "A2", "B1", "B2"];
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100));

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-10">
      {/* Header / Welcome */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5E7EB] pb-7">
        <div>
          <p className="text-sm text-[#525B68]">
            German acquisition · Comprehensible input (i+1)
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#162B49] mt-2 leading-tight">
            Willkommen zurück, {profile.name}
          </h1>
          <p className="text-sm sm:text-base text-[#525B68] mt-2 max-w-xl">
            Read and listen to natural German slightly above your comfort zone. Translations remain optional so you begin thinking directly in German.
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg" role="group" aria-label="Active CEFR level">
            {pathway.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeLevel(lvl)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                  profile.currentLevel === lvl
                    ? "bg-white text-[#162B49] shadow-sm"
                    : "text-[#525B68] hover:text-[#162B49]"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New story or dialogue
          </button>
        </div>
      </section>

      {/* Primary Focal Anchor: Today's Recommended Content */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col sm:flex-row">
          <div className="sm:w-[46%] shrink-0">
            <EditorialImage
              src={recommended.imageUrl}
              alt={recommended.title}
              level={recommended.level}
              topic={recommended.topic}
              className="w-full h-56 sm:h-full"
            />
          </div>
          <div className="p-6 sm:p-7 flex flex-col justify-between flex-1">
            <div>
              <div className="text-xs text-[#525B68] flex flex-wrap items-center gap-2">
                <span className="font-medium text-[#1E7F7A]">Recommended next</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{recommended.level}</span>
                <span aria-hidden="true">·</span>
                <span>{formatContentTypeLabel(recommended.contentType)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{recommended.readingMinutes} min</span>
              </div>
              <h2 className="font-editorial text-2xl text-[#162B49] mt-2 leading-snug">
                {recommended.title}
              </h2>
              <p className="text-sm text-[#525B68] mt-3 leading-relaxed">
                {recommended.summaryEn}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenContent(recommended.id, "reading")}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg transition-colors whitespace-nowrap"
              >
                Start reading
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenContent(recommended.id, "listening")}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg transition-colors whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 text-[#1E7F7A]" />
                Listen first
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Daily Summary Column */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs text-[#525B68]">Today's session</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-medium text-[#162B49] tabular-nums">
                {todayMinutes}
              </span>
              <span className="text-sm text-[#525B68] font-mono tabular-nums">
                / {profile.dailyGoalMinutes} min
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full bg-[#ECEBE6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E7F7A] transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E7EB] space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#525B68]">Vocabulary due for recall</span>
                <span className="font-mono tabular-nums font-medium text-[#162B49]">
                  {dueCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#525B68]">Stories completed</span>
                <span className="font-mono tabular-nums font-medium text-[#162B49]">
                  {profile.storiesCompleted}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#525B68]">Current streak</span>
                <span className="font-mono tabular-nums font-medium text-[#162B49]">
                  {profile.streakDays} {profile.streakDays === 1 ? "day" : "days"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate("vocabulary")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E7F7A] hover:text-[#162B49]"
            >
              <RotateCcw className="w-4 h-4" />
              Review words
            </button>
            <button
              type="button"
              onClick={() => onNavigate("speaking")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3B5B7E] hover:text-[#162B49]"
            >
              <MessageSquare className="w-4 h-4" />
              Practice chat
            </button>
          </div>
        </div>
      </section>

      {/* Progressive A1 -> B2 Pathway Strip */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="font-editorial text-xl text-[#162B49]">Progression pathway</h2>
            <p className="text-xs text-[#525B68] mt-0.5">
              Start at A1 and move naturally through A2, B1, and B2 as comprehension grows.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("explore")}
            className="text-sm font-medium text-[#3B5B7E] hover:text-[#162B49] whitespace-nowrap"
          >
            Browse library
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pathway.map((lvl) => {
            const items = contents.filter((c) => c.level === lvl);
            const done = items.filter((c) => c.completed).length;
            const active = profile.currentLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  onChangeLevel(lvl);
                  const first = items.find((c) => !c.completed) || items[0];
                  if (first) onOpenContent(first.id, "reading");
                }}
                className={`text-left p-5 rounded-xl border transition-colors bg-white ${
                  active
                    ? "border-[#1E7F7A]"
                    : "border-[#E5E7EB] hover:border-[#3B5B7E]"
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-lg font-medium text-[#162B49]">{lvl}</span>
                  <span className="font-mono text-xs tabular-nums text-[#525B68]">
                    {done}/{items.length} done
                  </span>
                </div>
                <div className="text-sm font-medium text-[#1F2937] mt-2">
                  {lvl === "A1" && "Everyday foundations"}
                  {lvl === "A2" && "Travel & city routines"}
                  {lvl === "B1" && "University & daily nuance"}
                  {lvl === "B2" && "Science, essays & debate"}
                </div>
                <div className="text-xs text-[#525B68] mt-1">
                  {active ? "Current focus" : "Switch & read"}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity / Library Preview */}
      <section>
        <h2 className="font-editorial text-xl text-[#162B49] mb-4">Continue your reading</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recent.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenContent(item.id, "reading")}
              className="group text-left bg-white border border-[#E5E7EB] hover:border-[#3B5B7E] rounded-xl overflow-hidden transition-colors flex flex-col"
            >
              <EditorialImage
                src={item.imageUrl}
                alt={item.title}
                level={item.level}
                topic={item.topic}
                compact
                className="w-full h-36"
              />
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#525B68] flex items-center gap-1.5">
                    <span className="font-mono text-[#162B49]">{item.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatContentTypeLabel(item.contentType)}</span>
                  </div>
                  <h3 className="font-editorial text-base text-[#162B49] mt-1.5 group-hover:text-[#1E7F7A] transition-colors leading-snug">
                    {item.title}
                  </h3>
                </div>
                <div className="mt-3 pt-2 border-t border-[#F0EFEA] text-xs text-[#525B68] flex items-center justify-between font-mono tabular-nums">
                  <span>{item.readingMinutes} min</span>
                  <span>{item.completed ? "Completed" : "In library"}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
