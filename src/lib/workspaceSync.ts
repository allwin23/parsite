import { supabase, isSupabaseConfigured } from './supabase';

export type WorkspaceKey = 'parsave' | 'motivation' | 'ideas';

interface WorkspaceRow<T> {
  workspace_key: WorkspaceKey;
  data: T;
  client_updated_at: string;
  updated_at: string;
}

const UPDATED_AT_PREFIX = 'parsite_sync_updated_at_v1_';
const debounceTimers: Partial<Record<WorkspaceKey, ReturnType<typeof setTimeout>>> = {};
const syncListeners = new Set<(status: 'idle' | 'syncing' | 'error') => void>();

export function subscribeSyncStatus(
  listener: (status: 'idle' | 'syncing' | 'error') => void
): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

function notifySyncStatus(status: 'idle' | 'syncing' | 'error') {
  syncListeners.forEach((fn) => fn(status));
}

export function getLocalUpdatedAt(key: WorkspaceKey): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`${UPDATED_AT_PREFIX}${key}`);
}

export function setLocalUpdatedAt(key: WorkspaceKey, isoTimestamp: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`${UPDATED_AT_PREFIX}${key}`, isoTimestamp);
}

export async function pushWorkspaceToSupabase<T>(
  key: WorkspaceKey,
  data: T,
  clientUpdatedAt?: string
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const timestamp = clientUpdatedAt || getLocalUpdatedAt(key) || new Date().toISOString();

  notifySyncStatus('syncing');
  try {
    const { error } = await supabase.from('app_workspaces').upsert(
      {
        workspace_key: key,
        data,
        client_updated_at: timestamp,
      },
      { onConflict: 'workspace_key' }
    );

    if (error) {
      console.warn(`Supabase upsert failed for ${key}:`, error.message);
      notifySyncStatus('error');
      return false;
    }

    notifySyncStatus('idle');
    return true;
  } catch (err) {
    console.warn(`Supabase network error pushing ${key}:`, err);
    notifySyncStatus('error');
    return false;
  }
}

export function scheduleWorkspacePush<T>(
  key: WorkspaceKey,
  data: T,
  clientUpdatedAt: string,
  delayMs: number = 600
): void {
  if (!isSupabaseConfigured || typeof window === 'undefined') return;
  const existingTimer = debounceTimers[key];
  if (existingTimer) clearTimeout(existingTimer);

  debounceTimers[key] = setTimeout(() => {
    delete debounceTimers[key];
    void pushWorkspaceToSupabase(key, data, clientUpdatedAt);
  }, delayMs);
}

export async function fetchWorkspaceFromSupabase<T>(
  key: WorkspaceKey
): Promise<WorkspaceRow<T> | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const { data, error } = await supabase
      .from('app_workspaces')
      .select('workspace_key, data, client_updated_at, updated_at')
      .eq('workspace_key', key)
      .maybeSingle();

    if (error) {
      console.warn(`Supabase fetch failed for ${key}:`, error.message);
      return null;
    }

    if (!data) return null;
    return data as WorkspaceRow<T>;
  } catch (err) {
    console.warn(`Supabase network error fetching ${key}:`, err);
    return null;
  }
}

export async function syncWorkspaceOnMount<T>(params: {
  key: WorkspaceKey;
  localData: T;
  hasLocalContent: (data: T) => boolean;
  normalizeRemote: (raw: unknown) => T;
  writeLocalOnly: (data: T, updatedAtIso: string) => void;
  onHydrated: (hydrated: T) => void;
}): Promise<void> {
  if (!isSupabaseConfigured) return;

  const { key, localData, hasLocalContent, normalizeRemote, writeLocalOnly, onHydrated } =
    params;

  const remoteRow = await fetchWorkspaceFromSupabase<unknown>(key);
  const localHasContent = hasLocalContent(localData);
  const localTs = getLocalUpdatedAt(key);

  if (!remoteRow) {
    // First-time migration: push existing local data to Supabase if user has data locally
    if (localHasContent) {
      const ts = localTs || new Date().toISOString();
      setLocalUpdatedAt(key, ts);
      await pushWorkspaceToSupabase(key, localData, ts);
    }
    return;
  }

  const remoteData = normalizeRemote(remoteRow.data);
  const remoteTs = remoteRow.client_updated_at || remoteRow.updated_at;
  const remoteHasContent = hasLocalContent(remoteData);

  // Decide direction safely without overwriting non-empty cloud state with empty defaults
  if (!localTs) {
    if (remoteHasContent || !localHasContent) {
      writeLocalOnly(remoteData, remoteTs);
      onHydrated(remoteData);
      return;
    }
    // Local had pre-existing content created before sync tracking existed
    const ts = new Date().toISOString();
    setLocalUpdatedAt(key, ts);
    await pushWorkspaceToSupabase(key, localData, ts);
    return;
  }

  const localTimeMs = Date.parse(localTs);
  const remoteTimeMs = Date.parse(remoteTs);

  if (!Number.isNaN(remoteTimeMs) && (Number.isNaN(localTimeMs) || remoteTimeMs > localTimeMs)) {
    writeLocalOnly(remoteData, remoteTs);
    onHydrated(remoteData);
  } else if (!Number.isNaN(localTimeMs) && localTimeMs > remoteTimeMs && localHasContent) {
    await pushWorkspaceToSupabase(key, localData, localTs);
  }
}

// ----------------------------------------------------------------------------
// Supabase Storage Helpers (`motivation-media` bucket)
// ----------------------------------------------------------------------------

const MOTIVATION_BUCKET = 'motivation-media';
const PUBLIC_STORAGE_MARKER = `/storage/v1/object/public/${MOTIVATION_BUCKET}/`;

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(',');
  const mimeMatch = meta?.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function uploadDataUrlToMotivationStorage(
  dataUrl: string,
  folder: 'posters' | 'goals' = 'posters'
): Promise<string | null> {
  if (!isSupabaseConfigured || !dataUrl.startsWith('data:image/')) return null;

  try {
    const blob = dataUrlToBlob(dataUrl);
    const ext = blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
      ? 'webp'
      : 'jpg';
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from(MOTIVATION_BUCKET)
      .upload(filePath, blob, {
        contentType: blob.type || 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      console.warn('Supabase Storage upload failed, keeping local data URL:', error.message);
      return null;
    }

    const { data } = supabase.storage.from(MOTIVATION_BUCKET).getPublicUrl(filePath);
    return data?.publicUrl || null;
  } catch (err) {
    console.warn('Supabase Storage upload error:', err);
    return null;
  }
}

export async function deleteMotivationStorageImage(url: string): Promise<void> {
  if (!isSupabaseConfigured || !url) return;
  const idx = url.indexOf(PUBLIC_STORAGE_MARKER);
  if (idx === -1) return;
  const objectPath = decodeURIComponent(
    url.slice(idx + PUBLIC_STORAGE_MARKER.length).split('?')[0]
  );
  if (!objectPath) return;

  try {
    await supabase.storage.from(MOTIVATION_BUCKET).remove([objectPath]);
  } catch (err) {
    console.warn('Failed to clean up deleted storage image:', err);
  }
}
