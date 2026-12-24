import React, { useMemo, useState } from "react";
import { Plus, Headphones, Search } from "lucide-react";
import { CefrLevel, ContentItem } from "../types";
import { formatContentTypeLabel } from "../lib/initialState";
import { EditorialImage } from "../components/EditorialImage";

interface ExplorePageProps {
  contents: ContentItem[];
  onOpenContent: (id: string, target?: "reading" | "listening") => void;
  onOpenGenerator: () => void;
}

export const ExplorePage: React.FC<ExplorePageProps> = ({
  contents,
  onOpenContent,
  onOpenGenerator,
}) => {
  const [levelFilter, setLevelFilter] = useState<"ALL" | CefrLevel>("ALL");
  const [formatFilter, setFormatFilter] = useState<string>("ALL");
  const [durationFilter, setDurationFilter] = useState<"ALL" | "short" | "medium" | "long">("ALL");
  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const topics = useMemo(
    () => Array.from(new Set(contents.map((c) => c.topic))).sort(),
    [contents]
  );

  const filtered = useMemo(() => {
    return contents.filter((item) => {
      if (levelFilter !== "ALL" && item.level !== levelFilter) return false;
      if (formatFilter === "dialogue" && item.contentType !== "dialogue") return false;
      if (formatFilter === "story" && !["short_story", "long_story", "fiction", "personal", "everyday", "travel"].includes(item.contentType)) return false;
      if (formatFilter === "article" && !["article", "news_style", "science_tech", "culture"].includes(item.contentType)) return false;
      if (formatFilter === "university" && item.contentType !== "university" && item.topic !== "University & study") return false;
      if (durationFilter === "short" && item.readingMinutes > 3) return false;
      if (durationFilter === "medium" && (item.readingMinutes < 4 || item.readingMinutes > 5)) return false;
      if (durationFilter === "long" && item.readingMinutes < 6) return false;
      if (topicFilter !== "ALL" && item.topic !== topicFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!item.title.toLowerCase().includes(q) && !item.summaryEn.toLowerCase().includes(q) && !item.topic.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [contents, levelFilter, formatFilter, durationFilter, topicFilter, query]);

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <p className="text-sm text-[#525B68]">Library · Stories, dialogues, news & Germany life</p>
          <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Explore comprehensible input</h1>
        </div>
        <button
          type="button"
          onClick={onOpenGenerator}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Generate custom text
        </button>
      </header>

      {/* Interactive Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div className="flex flex-wrap items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
            {(["ALL", "A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                  levelFilter === lvl ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68] hover:text-[#162B49]"
                }`}
              >
                {lvl === "ALL" ? "All levels" : lvl}
              </button>
            ))}
          </div>

          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles or topics..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
            {[
              { id: "ALL", label: "All formats" },
              { id: "story", label: "Stories" },
              { id: "dialogue", label: "Dialogues" },
              { id: "article", label: "Articles" },
              { id: "university", label: "University & DE" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormatFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  formatFilter === f.id ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68] hover:text-[#162B49]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937]"
          >
            <option value="ALL">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by duration"
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value as "ALL" | "short" | "medium" | "long")}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937]"
          >
            <option value="ALL">Any duration</option>
            <option value="short">Short (≤ 3 min)</option>
            <option value="medium">Medium (4–5 min)</option>
            <option value="long">Long (6+ min)</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center">
          <h2 className="font-editorial text-xl text-[#162B49]">No matching texts found</h2>
          <p className="text-sm text-[#525B68] mt-2">
            Broaden your filters or generate a fresh piece tailored to your exact topic and level.
          </p>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Generate custom text
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col hover:border-[#3B5B7E] transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenContent(item.id, "reading")}
                className="text-left block"
              >
                <EditorialImage
                  src={item.imageUrl}
                  alt={item.title}
                  level={item.level}
                  topic={item.topic}
                  className="w-full h-44"
                />
              </button>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#525B68] flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-medium text-[#162B49]">{item.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatContentTypeLabel(item.contentType)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.readingMinutes} min</span>
                    {item.source === "generated" && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1E7F7A]">Custom</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-editorial text-xl text-[#162B49] mt-2 leading-snug">
                    <button
                      type="button"
                      onClick={() => onOpenContent(item.id, "reading")}
                      className="text-left hover:text-[#1E7F7A] transition-colors"
                    >
                      {item.title}
                    </button>
                  </h2>
                  <p className="text-sm text-[#525B68] mt-2 leading-relaxed">
                    {item.summaryEn}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#F0EFEA] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenContent(item.id, "reading")}
                    className="text-sm font-medium text-[#162B49] hover:text-[#1E7F7A]"
                  >
                    {item.completed ? "Read again" : "Read story"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContent(item.id, "listening")}
                    className="inline-flex items-center gap-1.5 text-xs text-[#525B68] hover:text-[#162B49]"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    Listen
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
