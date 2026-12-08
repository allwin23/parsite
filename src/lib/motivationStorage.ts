import { isSupabaseConfigured } from './supabase';
import { NEW_BEGIN_DREAMS_SEED, NEW_BEGIN_GOALS_SEED } from './motivationSeed';
import {
  deleteMotivationStorageImage,
  scheduleWorkspacePush,
  setLocalUpdatedAt,
  syncWorkspaceOnMount,
  uploadDataUrlToMotivationStorage,
} from './workspaceSync';

export type PosterLayout = 'editorial' | 'full' | 'plaque';

export interface WallPoster {
  id: string;
  imageUrl: string; // URL or compressed base64 data URL (optional for pure quote plaques)
  quote: string;
  lines: string[]; // Poster-specific favorite quotes / lines
  author: string;
  layout: PosterLayout;
  pinned: boolean;
  createdAt: string;
}

export interface WhyReason {
  id: string;
  title: string;
  detail: string;
  category: string;
  pinned: boolean;
  createdAt: string;
}

export interface BucketItem {
  id: string;
  title: string;
  category: string;
  note: string;
  completed: boolean;
  completedDate: string | null;
  createdAt: string;
}

export type GoalStatus = 'active' | 'completed' | 'paused';

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface DreamRecord {
  id: string;
  title: string;
  domain: string;
  vision: string;
  why: string;
  priority: 'high' | 'medium' | 'low';
  targetYear?: string;
  status: 'active' | 'achieved' | 'paused';
  notes: string[];
  createdAt: string;
}

export interface GoalRecord {
  id: string;
  dreamId?: string;
  title: string;
  category: string;
  horizon: string; // e.g. 'short-term', '90 Days', '2026', 'Long-Term'
  deadline?: string; // YYYY-MM-DD
  currentFocus?: boolean;
  status: GoalStatus;
  why: string;
  outcome: string;
  metrics: string[];
  obstaclesPlan: string;
  resources: string;
  coverImageUrl: string;
  galleryImages?: string[];
  milestones: GoalMilestone[];
  logs: GoalLogEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface MotivationData {
  posters: WallPoster[];
  whyTopics: string[];
  reasons: WhyReason[];
  bucketList: BucketItem[];
  dreams: DreamRecord[];
  goals: GoalRecord[];
  seededGoalsSystem?: boolean;
}

const STORAGE_KEY = 'motivation_corner_v1';

export function getDefaultMotivationData(): MotivationData {
  return {
    posters: [],
    whyTopics: [],
    reasons: [],
    bucketList: [],
    dreams: NEW_BEGIN_DREAMS_SEED,
    goals: NEW_BEGIN_GOALS_SEED,
    seededGoalsSystem: true,
  };
}

export function normalizeMotivationData(rawInput: unknown): MotivationData {
  const parsed =
    rawInput && typeof rawInput === 'object' ? (rawInput as Partial<MotivationData>) : {};
  const reasons = Array.isArray(parsed.reasons) ? parsed.reasons : [];
  const storedTopics = Array.isArray(parsed.whyTopics) ? parsed.whyTopics : [];
  const mergedTopics = Array.from(
    new Set([
      ...storedTopics,
      ...reasons.map((r) => r.category).filter((c) => typeof c === 'string' && c.trim() !== ''),
    ])
  );

  const rawPosters = Array.isArray(parsed.posters) ? parsed.posters : [];
  const posters: WallPoster[] = rawPosters.map((p) => ({
    ...p,
    imageUrl: typeof p.imageUrl === 'string' ? p.imageUrl : '',
    quote: typeof p.quote === 'string' ? p.quote : '',
    lines: Array.isArray((p as Partial<WallPoster>).lines)
      ? (p as Partial<WallPoster>).lines!.filter(
          (l): l is string => typeof l === 'string' && l.trim() !== ''
        )
      : [],
    author: typeof p.author === 'string' ? p.author : '',
    layout: p.layout === 'full' || p.layout === 'plaque' ? p.layout : 'editorial',
    pinned: Boolean(p.pinned),
    createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
  }));

  const rawGoals: GoalRecord[] = Array.isArray(parsed.goals)
    ? parsed.goals.map((g) => ({
        ...g,
        galleryImages: Array.isArray(g.galleryImages)
          ? g.galleryImages
          : g.coverImageUrl
          ? [g.coverImageUrl]
          : [],
        milestones: Array.isArray(g.milestones) ? g.milestones : [],
        metrics: Array.isArray(g.metrics) ? g.metrics : [],
        logs: Array.isArray(g.logs) ? g.logs : [],
      }))
    : [];

  const rawDreams: DreamRecord[] = Array.isArray(parsed.dreams) ? parsed.dreams : [];
  const needsSeed = !parsed.seededGoalsSystem && rawDreams.length === 0;

  let dreams = rawDreams;
  let goals = rawGoals;
  if (needsSeed) {
    dreams = NEW_BEGIN_DREAMS_SEED;
    const existingIds = new Set(rawGoals.map((g) => g.id));
    const missingSeedGoals = NEW_BEGIN_GOALS_SEED.filter((g) => !existingIds.has(g.id));
    goals = [...rawGoals, ...missingSeedGoals];
  }

  return {
    posters,
    whyTopics: mergedTopics,
    reasons,
    bucketList: Array.isArray(parsed.bucketList) ? parsed.bucketList : [],
    dreams,
    goals,
    seededGoalsSystem: true,
  };
}

export function hasMotivationContent(data: MotivationData): boolean {
  return (
    data.posters.length > 0 ||
    data.whyTopics.length > 0 ||
    data.reasons.length > 0 ||
    data.bucketList.length > 0 ||
    data.dreams.length > 0 ||
    data.goals.length > 0
  );
}

export function loadMotivationData(): MotivationData {
  if (typeof window === 'undefined') return getDefaultMotivationData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getDefaultMotivationData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return normalizeMotivationData(JSON.parse(raw));
  } catch {
    return getDefaultMotivationData();
  }
}

export function saveMotivationData(data: MotivationData): void {
  if (typeof window === 'undefined') return;
  const nextRaw = JSON.stringify(data);
  const prevRaw = localStorage.getItem(STORAGE_KEY);
  if (nextRaw === prevRaw) return;

  const nowIso = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, nextRaw);
  setLocalUpdatedAt('motivation', nowIso);
  scheduleWorkspacePush('motivation', data, nowIso);
}

async function migrateEmbeddedImagesToBucket(
  data: MotivationData
): Promise<{ updated: MotivationData; changed: boolean }> {
  if (!isSupabaseConfigured) return { updated: data, changed: false };

  let changed = false;

  const nextPosters = await Promise.all(
    data.posters.map(async (p) => {
      if (p.imageUrl && p.imageUrl.startsWith('data:image/')) {
        const publicUrl = await uploadDataUrlToMotivationStorage(p.imageUrl, 'posters');
        if (publicUrl) {
          changed = true;
          return { ...p, imageUrl: publicUrl };
        }
      }
      return p;
    })
  );

  const nextGoals = await Promise.all(
    data.goals.map(async (g) => {
      if (g.coverImageUrl && g.coverImageUrl.startsWith('data:image/')) {
        const publicUrl = await uploadDataUrlToMotivationStorage(g.coverImageUrl, 'goals');
        if (publicUrl) {
          changed = true;
          return { ...g, coverImageUrl: publicUrl };
        }
      }
      return g;
    })
  );

  if (!changed) return { updated: data, changed: false };
  return {
    updated: {
      ...data,
      posters: nextPosters,
      goals: nextGoals,
    },
    changed: true,
  };
}

export async function syncMotivationWorkspace(
  onHydrated: (data: MotivationData) => void
): Promise<void> {
  let latest = loadMotivationData();

  await syncWorkspaceOnMount({
    key: 'motivation',
    localData: latest,
    hasLocalContent: hasMotivationContent,
    normalizeRemote: normalizeMotivationData,
    writeLocalOnly: (remoteData, updatedAtIso) => {
      if (typeof window === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
      setLocalUpdatedAt('motivation', updatedAtIso);
    },
    onHydrated: (hydrated) => {
      latest = hydrated;
      onHydrated(hydrated);
    },
  });

  // Migrate any legacy base64 images to Supabase Storage bucket (`motivation-media`)
  const { updated, changed } = await migrateEmbeddedImagesToBucket(latest);
  if (changed) {
    saveMotivationData(updated);
    onHydrated(updated);
  }
}

export async function compressAndUploadMotivationImage(
  fileOrBlob: Blob,
  folder: 'posters' | 'goals' = 'posters',
  maxDimension: number = 960,
  quality: number = 0.82
): Promise<string> {
  const compressedDataUrl = await compressImageToDataUrl(fileOrBlob, maxDimension, quality);
  if (!isSupabaseConfigured) return compressedDataUrl;

  const publicUrl = await uploadDataUrlToMotivationStorage(compressedDataUrl, folder);
  return publicUrl || compressedDataUrl;
}

export { deleteMotivationStorageImage };

export function getGoalProgress(goal: GoalRecord): number {
  if (goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.done).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  return goal.status === 'completed' ? 100 : 0;
}

export function getDreamProgress(dreamId: string, goals: GoalRecord[]): number | null {
  const linked = goals.filter((g) => g.dreamId === dreamId);
  if (linked.length === 0) return null;
  const sum = linked.reduce((acc, g) => acc + getGoalProgress(g), 0);
  return Math.round(sum / linked.length);
}

/**
 * Compresses pasted or uploaded images into a compact JPEG data URL (max 960px)
 * so wall posters & goal covers fit cleanly in localStorage & mobile WebViews.
 */
export function compressImageToDataUrl(
  fileOrBlob: Blob,
  maxDimension: number = 960,
  quality: number = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(fileOrBlob);
  });
}
