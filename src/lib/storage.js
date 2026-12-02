import { CHAPTERS } from "../data/chapters.js";

const PROGRESS_KEY = "netcrimp:progress:v1";
const SETTINGS_KEY = "netcrimp:settings:v1";

const emptyProgress = () => ({ chapters: {} });

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { data: fallback, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { data: fallback, error: new Error("Format data tidak valid.") };
    }
    return { data: parsed, error: null };
  } catch (error) {
    return { data: fallback, error };
  }
}

export function loadProgress() {
  const { data, error } = readJson(PROGRESS_KEY, emptyProgress());
  const chapters = data.chapters && typeof data.chapters === "object" ? data.chapters : {};
  const clean = {};
  Object.entries(chapters).forEach(([id, value]) => {
    if (!value || typeof value !== "object") return;
    const stars = Number(value.stars);
    if (!Number.isFinite(stars)) return;
    clean[id] = {
      stars: Math.max(0, Math.min(3, Math.round(stars))),
      completedAt: typeof value.completedAt === "string" ? value.completedAt : null,
    };
  });
  return { progress: { chapters: clean }, error };
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error };
  }
}

export function resetProgress() {
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error };
  }
}

export function loadSettings() {
  const { data } = readJson(SETTINGS_KEY, { muted: false });
  return { muted: Boolean(data.muted) };
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error };
  }
}

export function bestStars(progress, chapterId) {
  return progress.chapters[chapterId]?.stars ?? 0;
}

export function isChapterUnlocked(progress, chapter) {
  if (chapter.order === 0) return true;
  const previous = CHAPTERS.find((item) => item.order === chapter.order - 1);
  if (!previous) return true;
  return Boolean(progress.chapters[previous.id]);
}

export function completedCount(progress) {
  return CHAPTERS.filter((chapter) => Boolean(progress.chapters[chapter.id])).length;
}

export function totalStars(progress) {
  return CHAPTERS.reduce((total, chapter) => total + bestStars(progress, chapter.id), 0);
}

export function recordCompletion(progress, chapterId, stars) {
  const current = bestStars(progress, chapterId);
  if (stars < current) return progress;
  return {
    ...progress,
    chapters: {
      ...progress.chapters,
      [chapterId]: {
        stars,
        completedAt: new Date().toISOString(),
      },
    },
  };
}
