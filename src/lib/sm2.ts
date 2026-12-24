import { ReviewSchedule, VocabStatus } from "../types";

export type Sm2Rating = "again" | "hard" | "good" | "easy";

const RATING_QUALITY: Record<Sm2Rating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function createInitialSchedule(vocabId: string): ReviewSchedule {
  return {
    vocabId,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: new Date().toISOString(),
    history: [],
  };
}

export function applySm2Review(
  current: ReviewSchedule,
  rating: Sm2Rating
): { schedule: ReviewSchedule; nextStatus: VocabStatus } {
  const q = RATING_QUALITY[rating];
  let { easeFactor, intervalDays, repetitions } = current;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = rating === "easy" ? 4 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === "easy" ? 8 : rating === "hard" ? 4 : 6;
    } else {
      const mult = rating === "hard" ? 1.2 : rating === "easy" ? 1.35 : 1.0;
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * mult));
    }
    repetitions += 1;
  }

  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  easeFactor = Number(easeFactor.toFixed(2));

  const dueDate = new Date();
  if (rating === "again") {
    dueDate.setMinutes(dueDate.getMinutes() + 10);
  } else {
    dueDate.setDate(dueDate.getDate() + intervalDays);
  }

  let nextStatus: VocabStatus = "recognized";
  if (rating === "again") {
    nextStatus = "needs_revision";
  } else if (intervalDays >= 21 && repetitions >= 4) {
    nextStatus = "active";
  } else if (intervalDays >= 6 || repetitions >= 2) {
    nextStatus = "remembered";
  }

  const nextSchedule: ReviewSchedule = {
    vocabId: current.vocabId,
    easeFactor,
    intervalDays,
    repetitions,
    dueAt: dueDate.toISOString(),
    lastRating: rating,
    history: [
      ...current.history.slice(-24),
      { date: new Date().toISOString().slice(0, 10), rating },
    ],
  };

  return { schedule: nextSchedule, nextStatus };
}

export function isDueNow(schedule?: ReviewSchedule): boolean {
  if (!schedule) return true;
  return new Date(schedule.dueAt).getTime() <= Date.now();
}

export function formatIntervalLabel(schedule?: ReviewSchedule): string {
  if (!schedule || schedule.repetitions === 0) return "Due now";
  const diffMs = new Date(schedule.dueAt).getTime() - Date.now();
  if (diffMs <= 0) return "Due now";
  const diffHours = diffMs / (1000 * 60 * 60);
  if (diffHours < 1) return `In ${Math.max(1, Math.round(diffMs / 60000))}m`;
  if (diffHours < 24) return `In ${Math.round(diffHours)}h`;
  const diffDays = Math.round(diffHours / 24);
  return `In ${diffDays}d`;
}

export function statusLabel(status: VocabStatus): string {
  switch (status) {
    case "new":
      return "Newly encountered";
    case "recognized":
      return "Recognized";
    case "remembered":
      return "Remembered";
    case "active":
      return "Actively usable";
    case "needs_revision":
      return "Needs revision";
  }
}
