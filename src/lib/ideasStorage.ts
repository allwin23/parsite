import {
  scheduleWorkspacePush,
  setLocalUpdatedAt,
  syncWorkspaceOnMount,
} from './workspaceSync';

export type IdeaStage = 'spark' | 'exploring' | 'building' | 'parked';

export interface IdeaParagraph {
  id: string;
  heading?: string;
  body: string;
  createdAt: string;
}

export interface IdeaLink {
  id: string;
  url: string;
  title: string;
  note?: string;
  createdAt: string;
}

export interface IdeaRecord {
  id: string;
  title: string;
  category: string;
  stage: IdeaStage;
  pinned: boolean;
  paragraphs: IdeaParagraph[];
  links: IdeaLink[];
  createdAt: string;
  updatedAt: string;
}

export interface IdeasData {
  categories: string[];
  ideas: IdeaRecord[];
}

const STORAGE_KEY = 'ideas_vault_v1';

export function getDefaultIdeasData(): IdeasData {
  return {
    categories: [],
    ideas: [],
  };
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function extractDomainLabel(url: string): string {
  try {
    const parsed = new URL(normalizeUrl(url));
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function normalizeIdeasData(rawInput: unknown): IdeasData {
  const parsed =
    rawInput && typeof rawInput === 'object' ? (rawInput as Partial<IdeasData>) : {};
  const ideas: IdeaRecord[] = Array.isArray(parsed.ideas)
    ? parsed.ideas.map((item) => ({
        id: String(item.id || `idea-${Date.now()}`),
        title: typeof item.title === 'string' ? item.title : 'Untitled Idea',
        category:
          typeof item.category === 'string' && item.category.trim()
            ? item.category.trim()
            : 'General',
        stage:
          item.stage === 'exploring' ||
          item.stage === 'building' ||
          item.stage === 'parked'
            ? item.stage
            : 'spark',
        pinned: Boolean(item.pinned),
        paragraphs: Array.isArray(item.paragraphs) ? item.paragraphs : [],
        links: Array.isArray(item.links) ? item.links : [],
        createdAt:
          typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt:
          typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      }))
    : [];

  const storedCategories = Array.isArray(parsed.categories)
    ? parsed.categories.filter((c): c is string => typeof c === 'string' && c.trim() !== '')
    : [];

  const mergedCategories = Array.from(
    new Set([
      ...storedCategories,
      ...ideas.map((i) => i.category).filter((c) => c.trim() !== ''),
    ])
  );

  return {
    categories: mergedCategories,
    ideas,
  };
}

export function hasIdeasContent(data: IdeasData): boolean {
  return data.categories.length > 0 || data.ideas.length > 0;
}

export function loadIdeasData(): IdeasData {
  if (typeof window === 'undefined') return getDefaultIdeasData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getDefaultIdeasData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return normalizeIdeasData(JSON.parse(raw));
  } catch {
    return getDefaultIdeasData();
  }
}

export function saveIdeasData(data: IdeasData): void {
  if (typeof window === 'undefined') return;
  const nextRaw = JSON.stringify(data);
  const prevRaw = localStorage.getItem(STORAGE_KEY);
  if (nextRaw === prevRaw) return;

  const nowIso = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, nextRaw);
  setLocalUpdatedAt('ideas', nowIso);
  scheduleWorkspacePush('ideas', data, nowIso);
}

export function syncIdeasWorkspace(onHydrated: (data: IdeasData) => void): Promise<void> {
  return syncWorkspaceOnMount({
    key: 'ideas',
    localData: loadIdeasData(),
    hasLocalContent: hasIdeasContent,
    normalizeRemote: normalizeIdeasData,
    writeLocalOnly: (remoteData, updatedAtIso) => {
      if (typeof window === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
      setLocalUpdatedAt('ideas', updatedAtIso);
    },
    onHydrated,
  });
}
