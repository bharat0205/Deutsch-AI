import React, { useState } from "react";
import {
  Home,
  Compass,
  BookOpen,
  Headphones,
  MessageSquare,
  Bookmark,
  Layers,
  TrendingUp,
  Settings,
  Menu,
  X,
  Pause,
  Play,
} from "lucide-react";
import { AppRoute, CefrLevel } from "../types";

interface SidebarShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  currentLevel: CefrLevel;
  todayMinutes: number;
  dailyGoalMinutes: number;
  dueReviewCount: number;
  isPlayingAudio: boolean;
  audioTitle?: string;
  onToggleAudio?: () => void;
  onStopAudio?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "home", label: "Home", icon: Home },
  { id: "explore", label: "Explore", icon: Compass },
  { id: "reading", label: "Reading", icon: BookOpen },
  { id: "listening", label: "Listening", icon: Headphones },
  { id: "speaking", label: "Speaking", icon: MessageSquare },
  { id: "vocabulary", label: "Vocabulary", icon: Bookmark },
  { id: "grammar", label: "Grammar", icon: Layers },
  { id: "progress", label: "Progress", icon: TrendingUp },
  { id: "settings", label: "Settings", icon: Settings },
];

export const SidebarShell: React.FC<SidebarShellProps> = ({
  route,
  onNavigate,
  currentLevel,
  todayMinutes,
  dailyGoalMinutes,
  dueReviewCount,
  isPlayingAudio,
  audioTitle,
  onToggleAudio,
  onStopAudio,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100));

  const handleSelect = (id: AppRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF9F6] text-[#1F2937]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[236px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#FFFFFF] border-r border-[#E5E7EB]">
        <div className="px-6 pt-7 pb-6">
          <button
            type="button"
            onClick={() => handleSelect("home")}
            className="text-left font-editorial text-2xl font-semibold tracking-tight text-[#162B49] whitespace-nowrap"
          >
            Deutsch AI
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#F3F2EE] text-[#162B49] font-semibold"
                    : "text-[#525B68] hover:text-[#162B49] hover:bg-[#FAF9F6]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#1E7F7A]" : "text-[#6B7280]"}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === "vocabulary" && dueReviewCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#9A5B13]">
                    {dueReviewCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between text-xs text-[#525B68] mb-2">
            <span>Daily goal</span>
            <span className="font-mono tabular-nums text-[#162B49]">
              {todayMinutes} / {dailyGoalMinutes} min
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#ECEBE6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1E7F7A] transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <div className="mt-3 text-xs text-[#525B68]">
            Active track · <span className="font-mono font-medium text-[#162B49]">{currentLevel}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Header (compact, stays well within 15% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-4 px-4 h-14 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="font-editorial text-xl font-semibold tracking-tight text-[#162B49] whitespace-nowrap shrink-0"
        >
          Deutsch AI
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 text-[#162B49] rounded-md"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#162B49]/35"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full bg-white border-r border-[#E5E7EB] flex flex-col">
            <div className="flex items-center justify-between px-5 h-14 border-b border-[#E5E7EB]">
              <span className="font-editorial text-xl font-semibold text-[#162B49]">Deutsch AI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-[#525B68]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-sm ${
                      active
                        ? "bg-[#F3F2EE] text-[#162B49] font-semibold"
                        : "text-[#525B68] hover:text-[#162B49]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? "text-[#1E7F7A]" : "text-[#6B7280]"}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === "vocabulary" && dueReviewCount > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#9A5B13]">
                        {dueReviewCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E5E7EB] text-xs text-[#525B68]">
              Daily goal: <span className="font-mono tabular-nums text-[#162B49]">{todayMinutes}/{dailyGoalMinutes} min</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1">{children}</div>

        {/* Persistent Compact Audio Mini-Player (only visible when audio is active) */}
        {isPlayingAudio && audioTitle && (
          <div className="sticky bottom-0 z-20 bg-[#162B49] text-white px-4 sm:px-6 h-12 flex items-center justify-between gap-4 border-t border-[#1E3A63]">
            <div className="min-w-0 flex items-center gap-3 text-xs sm:text-sm">
              <Headphones className="w-4 h-4 text-[#7CD4CF] shrink-0" />
              <span className="truncate">Playing: {audioTitle}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onToggleAudio && (
                <button
                  type="button"
                  onClick={onToggleAudio}
                  className="p-1.5 hover:bg-white/10 rounded-md"
                  aria-label="Pause or resume audio"
                >
                  {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              )}
              {onStopAudio && (
                <button
                  type="button"
                  onClick={onStopAudio}
                  className="text-xs px-2.5 py-1 hover:bg-white/10 rounded-md"
                >
                  Stop
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
