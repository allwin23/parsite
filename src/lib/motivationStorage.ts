export type PosterLayout = 'editorial' | 'full' | 'plaque';

export interface WallPoster {
  id: string;
  imageUrl: string; // URL or compressed base64 data URL (optional for pure quote plaques)
  quote: string;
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

export interface GoalRecord {
  id: string;
  title: string;
  category: string;
  horizon: string; // e.g. '90 Days', '2026', '2027', 'Long-Term'
  status: GoalStatus;
  why: string;
  outcome: string;
  metrics: string[];
  obstaclesPlan: string;
  resources: string;
  coverImageUrl: string;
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
  goals: GoalRecord[];
}

const STORAGE_KEY = 'motivation_corner_v1';

export function getDefaultMotivationData(): MotivationData {
  return {
    posters: [],
    whyTopics: [],
    reasons: [],
    bucketList: [],
    goals: [],
  };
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
    const parsed = JSON.parse(raw) as Partial<MotivationData>;
    const reasons = Array.isArray(parsed.reasons) ? parsed.reasons : [];
    const storedTopics = Array.isArray(parsed.whyTopics) ? parsed.whyTopics : [];
    const mergedTopics = Array.from(
      new Set([
        ...storedTopics,
        ...reasons.map((r) => r.category).filter((c) => typeof c === 'string' && c.trim() !== ''),
      ])
    );

    return {
      posters: Array.isArray(parsed.posters) ? parsed.posters : [],
      whyTopics: mergedTopics,
      reasons,
      bucketList: Array.isArray(parsed.bucketList) ? parsed.bucketList : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    };
  } catch {
    return getDefaultMotivationData();
  }
}

export function saveMotivationData(data: MotivationData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getGoalProgress(goal: GoalRecord): number {
  if (goal.status === 'completed') return 100;
  if (goal.milestones.length === 0) return 0;
  const done = goal.milestones.filter((m) => m.done).length;
  return Math.round((done / goal.milestones.length) * 100);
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
