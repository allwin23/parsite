import React, { useState, useEffect, useMemo } from 'react';
import {
  Flame,
  Plus,
  Pin,
  Trash2,
  Upload,
  Check,
  X,
  Shuffle,
  Download,
  Target,
  ArrowRight,
  Compass,
  Image as ImageIcon,
} from 'lucide-react';
import {
  compressAndUploadMotivationImage,
  deleteMotivationStorageImage,
  getDreamProgress,
  getGoalProgress,
  loadMotivationData,
  saveMotivationData,
  syncMotivationWorkspace,
  type DreamRecord,
  type GoalRecord,
  type MotivationData,
  type PosterLayout,
  type WallPoster,
} from '../../lib/motivationStorage';
import { getLocalDateString } from '../../lib/parsaveStorage';
import { GoalDetailView } from './GoalDetailView';

type MotivationSectionTab = 'all' | 'wall' | 'why' | 'bucket' | 'goals';
type WallFilter = 'all' | 'posters' | 'quotes';
type BucketFilter = 'all' | 'dreaming' | 'lived';

interface DraftPoster {
  localId: string;
  imageUrl: string;
  quote: string;
  linesText: string;
  author: string;
  layout: PosterLayout;
  pinned: boolean;
}

const createEmptyDraftPoster = (): DraftPoster => ({
  localId: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  imageUrl: '',
  quote: '',
  linesText: '',
  author: '',
  layout: 'editorial',
  pinned: false,
});

function parseLinesText(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function getPosterAllLines(poster: WallPoster): string[] {
  const combined: string[] = [];
  if (poster.quote.trim()) combined.push(poster.quote.trim());
  for (const line of poster.lines || []) {
    const trimmed = line.trim();
    if (trimmed && !combined.includes(trimmed)) {
      combined.push(trimmed);
    }
  }
  return combined;
}

function getPosterPrimaryQuote(poster: WallPoster): string {
  if (poster.quote.trim()) return poster.quote.trim();
  if (poster.lines && poster.lines.length > 0) return poster.lines[0];
  return '';
}

function pickRandomIds<T>(
  items: T[],
  count: number,
  getId: (item: T) => string,
  avoidIds: string[] = []
): string[] {
  if (items.length === 0 || count <= 0) return [];
  const avoidSet = new Set(avoidIds);
  const freshPool = items.filter((item) => !avoidSet.has(getId(item)));
  const fallbackPool = items.filter((item) => avoidSet.has(getId(item)));

  const shuffle = (arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const combined = [...shuffle(freshPool), ...shuffle(fallbackPool)];
  return combined.slice(0, Math.min(count, combined.length)).map(getId);
}

interface LiftCollageSelection {
  posterIds: string[];
  quoteIds: string[];
  reasonIds: string[];
  goalIds: string[];
  bucketIds: string[];
}

const BUCKET_CATEGORIES = ['Travel', 'Experience', 'Skill', 'Ownership', 'Milestone'];
const GOAL_HORIZONS = ['short-term', '90 Days', '2026', '2027', '2028', 'Long-Term'];

export const MotivationWorkspace: React.FC = () => {
  const [data, setData] = useState<MotivationData>(() => loadMotivationData());
  const [activeTab, setActiveTab] = useState<MotivationSectionTab>('all');
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);

  // Spotlight / Lift Collage modal state
  const [liftIndex, setLiftIndex] = useState<number>(0);
  const [isLiftModalOpen, setIsLiftModalOpen] = useState<boolean>(false);
  const [liftSelection, setLiftSelection] = useState<LiftCollageSelection>({
    posterIds: [],
    quoteIds: [],
    reasonIds: [],
    goalIds: [],
    bucketIds: [],
  });

  // Quick standalone Favorite Quote form inside Fav Quotes view
  const [quickQuoteText, setQuickQuoteText] = useState<string>('');
  const [quickQuoteAuthor, setQuickQuoteAuthor] = useState<string>('');
  const [quickQuoteSplitSeparate, setQuickQuoteSplitSeparate] = useState<boolean>(true);
  const [quickQuotePinned, setQuickQuotePinned] = useState<boolean>(false);

  // Poster form (supports single & multi-poster upload together) & lightbox
  const [isPosterFormOpen, setIsPosterFormOpen] = useState<boolean>(false);
  const [wallFilter, setWallFilter] = useState<WallFilter>('all');
  const [draftPosters, setDraftPosters] = useState<DraftPoster[]>(() => [
    createEmptyDraftPoster(),
  ]);
  const [lightboxPosterId, setLightboxPosterId] = useState<string | null>(null);
  const [lightboxNewLine, setLightboxNewLine] = useState<string>('');

  // Why topics & form (100% user-defined)
  const [selectedWhyTopic, setSelectedWhyTopic] = useState<string>('all');
  const [newWhyTopicInput, setNewWhyTopicInput] = useState<string>('');
  const [whyTopicInput, setWhyTopicInput] = useState<string>(() =>
    data.whyTopics.length > 0 ? data.whyTopics[0] : ''
  );
  const [whyTitle, setWhyTitle] = useState<string>('');
  const [whyDetail, setWhyDetail] = useState<string>('');

  // Bucket List form & filter
  const [bucketTitle, setBucketTitle] = useState<string>('');
  const [bucketCategory, setBucketCategory] = useState<string>('Experience');
  const [bucketNote, setBucketNote] = useState<string>('');
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>('all');

  // Dreams & Goals state (08-Goals-System hierarchy)
  const [selectedDreamFilter, setSelectedDreamFilter] = useState<string>('all'); // 'all' | 'focus' | 'checklist' | dreamId
  const [isDreamFormOpen, setIsDreamFormOpen] = useState<boolean>(false);
  const [newDreamTitle, setNewDreamTitle] = useState<string>('');
  const [newDreamDomain, setNewDreamDomain] = useState<string>('Career');
  const [newDreamVision, setNewDreamVision] = useState<string>('');
  const [newDreamWhy, setNewDreamWhy] = useState<string>('');
  const [newDreamTargetYear, setNewDreamTargetYear] = useState<string>('2032');

  // New Goal drawer form
  const [isGoalFormOpen, setIsGoalFormOpen] = useState<boolean>(false);
  const [goalDreamId, setGoalDreamId] = useState<string>(() =>
    data.dreams.length > 0 ? data.dreams[0].id : ''
  );
  const [goalTitle, setGoalTitle] = useState<string>('');
  const [goalCategory, setGoalCategory] = useState<string>('Career');
  const [goalHorizon, setGoalHorizon] = useState<string>('short-term');
  const [goalDeadline, setGoalDeadline] = useState<string>('');
  const [goalCurrentFocus, setGoalCurrentFocus] = useState<boolean>(true);
  const [goalOutcome, setGoalOutcome] = useState<string>('');
  const [goalWhy, setGoalWhy] = useState<string>('');
  const [goalChecklistText, setGoalChecklistText] = useState<string>('');
  const [goalCoverUrl, setGoalCoverUrl] = useState<string>('');
  const [inlineChecklistDrafts, setInlineChecklistDrafts] = useState<Record<string, string>>({});

  const [exportedJson, setExportedJson] = useState<boolean>(false);

  // Save to localStorage & Supabase
  useEffect(() => {
    saveMotivationData(data);
  }, [data]);

  useEffect(() => {
    void syncMotivationWorkspace(setData);
  }, []);

  const sortedPosters = useMemo(() => {
    return [...data.posters].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [data.posters]);

  const wallQuoteItems = useMemo(() => {
    const items: {
      id: string;
      posterId: string;
      line: string;
      author: string;
      imageUrl: string;
      pinned: boolean;
    }[] = [];
    for (const poster of sortedPosters) {
      for (const line of getPosterAllLines(poster)) {
        items.push({
          id: `${poster.id}-${items.length}`,
          posterId: poster.id,
          line,
          author: poster.author,
          imageUrl: poster.imageUrl,
          pinned: poster.pinned,
        });
      }
    }
    return items;
  }, [sortedPosters]);

  const filteredWallPosters = useMemo(() => {
    if (wallFilter === 'posters') {
      return sortedPosters.filter((p) => Boolean(p.imageUrl));
    }
    if (wallFilter === 'quotes') {
      return sortedPosters.filter((p) => getPosterAllLines(p).length > 0);
    }
    return sortedPosters;
  }, [sortedPosters, wallFilter]);

  const sortedReasons = useMemo(() => {
    return [...data.reasons]
      .filter((r) => selectedWhyTopic === 'all' || r.category === selectedWhyTopic)
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.reasons, selectedWhyTopic]);

  const filteredBucketList = useMemo(() => {
    return data.bucketList.filter((b) => {
      if (bucketFilter === 'dreaming') return !b.completed;
      if (bucketFilter === 'lived') return b.completed;
      return true;
    });
  }, [data.bucketList, bucketFilter]);

  const bucketLivedCount = useMemo(
    () => data.bucketList.filter((b) => b.completed).length,
    [data.bucketList]
  );

  const activeGoal = useMemo(
    () => data.goals.find((g) => g.id === activeGoalId) || null,
    [data.goals, activeGoalId]
  );

  const activeGoalIndex = useMemo(
    () => data.goals.findIndex((g) => g.id === activeGoalId),
    [data.goals, activeGoalId]
  );

  const lightboxPoster = useMemo(
    () => data.posters.find((p) => p.id === lightboxPosterId) || null,
    [data.posters, lightboxPosterId]
  );

  // Featured Lift content (Hero Banner + Collage Modal Pools)
  const liftPoster =
    sortedPosters.length > 0 ? sortedPosters[liftIndex % sortedPosters.length] : null;
  const liftReason =
    sortedReasons.length > 0 ? sortedReasons[liftIndex % sortedReasons.length] : null;
  const activeGoals = useMemo(
    () => data.goals.filter((g) => g.status === 'active'),
    [data.goals]
  );

  const collagePosters = useMemo(() => {
    const byId = new Map(data.posters.map((p) => [p.id, p]));
    const resolved = liftSelection.posterIds
      .map((id) => byId.get(id))
      .filter((p): p is WallPoster => Boolean(p));
    return resolved.length > 0 ? resolved : sortedPosters.slice(0, 4);
  }, [data.posters, liftSelection.posterIds, sortedPosters]);

  const collageQuotes = useMemo(() => {
    const byId = new Map(wallQuoteItems.map((q) => [q.id, q]));
    const resolved = liftSelection.quoteIds
      .map((id) => byId.get(id))
      .filter((q): q is (typeof wallQuoteItems)[number] => Boolean(q));
    return resolved.length > 0 ? resolved : wallQuoteItems.slice(0, 2);
  }, [wallQuoteItems, liftSelection.quoteIds]);

  const collageReasons = useMemo(() => {
    const byId = new Map(data.reasons.map((r) => [r.id, r]));
    const resolved = liftSelection.reasonIds
      .map((id) => byId.get(id))
      .filter((r): r is (typeof data.reasons)[number] => Boolean(r));
    return resolved.length > 0 ? resolved : sortedReasons.slice(0, 2);
  }, [data.reasons, liftSelection.reasonIds, sortedReasons]);

  const collageGoals = useMemo(() => {
    const goalPool = activeGoals.length > 0 ? activeGoals : data.goals;
    const byId = new Map(goalPool.map((g) => [g.id, g]));
    const resolved = liftSelection.goalIds
      .map((id) => byId.get(id))
      .filter((g): g is GoalRecord => Boolean(g));
    return resolved.length > 0 ? resolved : goalPool.slice(0, 2);
  }, [activeGoals, data.goals, liftSelection.goalIds]);

  const collageBuckets = useMemo(() => {
    const dreaming = data.bucketList.filter((b) => !b.completed);
    const pool = dreaming.length > 0 ? dreaming : data.bucketList;
    const byId = new Map(pool.map((b) => [b.id, b]));
    const resolved = liftSelection.bucketIds
      .map((id) => byId.get(id))
      .filter((b): b is (typeof data.bucketList)[number] => Boolean(b));
    return resolved.length > 0 ? resolved : pool.slice(0, 1);
  }, [data.bucketList, liftSelection.bucketIds]);

  // If a goal is selected, render the dedicated Goal Detail Page View
  if (activeGoal) {
    return (
      <GoalDetailView
        goal={activeGoal}
        dreams={data.dreams}
        index={activeGoalIndex >= 0 ? activeGoalIndex : 0}
        onBack={() => setActiveGoalId(null)}
        onUpdate={(updated) => {
          setData((prev) => ({
            ...prev,
            goals: prev.goals.map((g) => (g.id === updated.id ? updated : g)),
          }));
        }}
        onDelete={(goalId) => {
          const targetGoal = data.goals.find((g) => g.id === goalId);
          if (targetGoal?.coverImageUrl) {
            void deleteMotivationStorageImage(targetGoal.coverImageUrl);
          }
          setData((prev) => ({
            ...prev,
            goals: prev.goals.filter((g) => g.id !== goalId),
          }));
          setActiveGoalId(null);
        }}
      />
    );
  }

  // Multi-poster draft helpers (supports single creation + uploading multiple together)
  const updateDraftPoster = (localId: string, patch: Partial<DraftPoster>) => {
    setDraftPosters((prev) =>
      prev.map((d) => (d.localId === localId ? { ...d, ...patch } : d))
    );
  };

  const handleDraftPosterPaste = async (localId: string, e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const imageUrl = await compressAndUploadMotivationImage(blob, 'posters', 960, 0.82);
          updateDraftPoster(localId, { imageUrl });
        }
        break;
      }
    }
  };

  const handleDraftSingleFileUpload = async (
    localId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const imageUrl = await compressAndUploadMotivationImage(file, 'posters', 960, 0.82);
    updateDraftPoster(localId, { imageUrl });
  };

  const handleBatchImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    const uploadedUrls = await Promise.all(
      files.map((file) => compressAndUploadMotivationImage(file, 'posters', 960, 0.82))
    );
    const newDrafts: DraftPoster[] = uploadedUrls.map((url) => ({
      ...createEmptyDraftPoster(),
      imageUrl: url,
    }));

    setDraftPosters((prev) => {
      const hasOnlySingleBlank =
        prev.length === 1 &&
        !prev[0].imageUrl.trim() &&
        !prev[0].quote.trim() &&
        !prev[0].linesText.trim() &&
        !prev[0].author.trim();
      return hasOnlySingleBlank ? newDrafts : [...prev, ...newDrafts];
    });
    e.target.value = '';
  };

  const handleAddDraftCard = () => {
    setDraftPosters((prev) => [...prev, createEmptyDraftPoster()]);
  };

  const handleRemoveDraftCard = (localId: string) => {
    setDraftPosters((prev) => {
      const remaining = prev.filter((d) => d.localId !== localId);
      return remaining.length > 0 ? remaining : [createEmptyDraftPoster()];
    });
  };

  const handleGoalCoverPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const imageUrl = await compressAndUploadMotivationImage(blob, 'goals', 1000, 0.82);
          setGoalCoverUrl(imageUrl);
        }
        break;
      }
    }
  };

  const handleGoalCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const imageUrl = await compressAndUploadMotivationImage(file, 'goals', 1000, 0.82);
    setGoalCoverUrl(imageUrl);
  };

  // Poster CRUD (hang single or multiple posters together)
  const validDraftPosters = draftPosters.filter(
    (d) =>
      Boolean(d.imageUrl.trim()) ||
      Boolean(d.quote.trim()) ||
      parseLinesText(d.linesText).length > 0
  );

  const handleCreatePosters = (e: React.FormEvent) => {
    e.preventDefault();
    if (validDraftPosters.length === 0) return;

    const nowMs = Date.now();
    const created: WallPoster[] = validDraftPosters.map((draft, idx) => {
      const parsedLines = parseLinesText(draft.linesText);
      const trimmedQuote = draft.quote.trim();
      return {
        id: `pst-${nowMs + idx}-${Math.random().toString(36).slice(2, 6)}`,
        imageUrl: draft.imageUrl.trim(),
        quote: trimmedQuote,
        lines: parsedLines,
        author: draft.author.trim(),
        layout: draft.imageUrl.trim() ? draft.layout : 'plaque',
        pinned: draft.pinned,
        createdAt: new Date(nowMs + validDraftPosters.length - idx).toISOString(),
      };
    });

    setData((prev) => ({
      ...prev,
      posters: [...created, ...prev.posters],
    }));
    setDraftPosters([createEmptyDraftPoster()]);
    setIsPosterFormOpen(false);
  };

  const handleTogglePinPoster = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setData((prev) => ({
      ...prev,
      posters: prev.posters.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p)),
    }));
  };

  const handleDeletePoster = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const targetPoster = data.posters.find((p) => p.id === id);
    if (targetPoster?.imageUrl) {
      void deleteMotivationStorageImage(targetPoster.imageUrl);
    }
    setData((prev) => ({
      ...prev,
      posters: prev.posters.filter((p) => p.id !== id),
    }));
    if (lightboxPosterId === id) {
      setLightboxPosterId(null);
      setLightboxNewLine('');
    }
  };

  const handleAddLinesToPoster = (posterId: string, e: React.FormEvent) => {
    e.preventDefault();
    const newLines = parseLinesText(lightboxNewLine);
    if (newLines.length === 0) return;

    setData((prev) => ({
      ...prev,
      posters: prev.posters.map((p) =>
        p.id === posterId
          ? { ...p, lines: [...(p.lines || []), ...newLines] }
          : p
      ),
    }));
    setLightboxNewLine('');
  };

  const handleRemoveLineFromPoster = (posterId: string, lineToRemove: string, lineIndex: number) => {
    setData((prev) => ({
      ...prev,
      posters: prev.posters.map((p) => {
        if (p.id !== posterId) return p;
        const currentLines = p.lines || [];
        if (lineIndex >= 0 && lineIndex < currentLines.length) {
          return {
            ...p,
            lines: currentLines.filter((_, idx) => idx !== lineIndex),
          };
        }
        return {
          ...p,
          lines: currentLines.filter((l) => l !== lineToRemove),
        };
      }),
    }));
  };

  // Why Topic & Reason CRUD
  const handleAddWhyTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWhyTopicInput.trim();
    if (!trimmed) return;
    setData((prev) => {
      const exists = prev.whyTopics.some(
        (t) => t.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return { ...prev, whyTopics: [...prev.whyTopics, trimmed] };
    });
    setSelectedWhyTopic(trimmed);
    setWhyTopicInput(trimmed);
    setNewWhyTopicInput('');
  };

  const handleDeleteWhyTopic = (topic: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setData((prev) => ({
      ...prev,
      whyTopics: prev.whyTopics.filter((t) => t !== topic),
      reasons: prev.reasons.filter((r) => r.category !== topic),
    }));
    if (selectedWhyTopic === topic) {
      setSelectedWhyTopic('all');
    }
    if (whyTopicInput === topic) {
      setWhyTopicInput('');
    }
  };

  const handleAddWhy = (e: React.FormEvent) => {
    e.preventDefault();
    const topicName = whyTopicInput.trim();
    if (!whyTitle.trim() || !topicName) return;

    const reason = {
      id: `why-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: whyTitle.trim(),
      detail: whyDetail.trim(),
      category: topicName,
      pinned: false,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => {
      const topicExists = prev.whyTopics.some(
        (t) => t.toLowerCase() === topicName.toLowerCase()
      );
      return {
        ...prev,
        whyTopics: topicExists ? prev.whyTopics : [...prev.whyTopics, topicName],
        reasons: [reason, ...prev.reasons],
      };
    });
    setWhyTitle('');
    setWhyDetail('');
  };

  const handleTogglePinWhy = (id: string) => {
    setData((prev) => ({
      ...prev,
      reasons: prev.reasons.map((r) => (r.id === id ? { ...r, pinned: !r.pinned } : r)),
    }));
  };

  const handleDeleteWhy = (id: string) => {
    setData((prev) => ({
      ...prev,
      reasons: prev.reasons.filter((r) => r.id !== id),
    }));
  };

  // Bucket List CRUD
  const handleAddBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;

    const item = {
      id: `bkt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: bucketTitle.trim(),
      category: bucketCategory,
      note: bucketNote.trim(),
      completed: false,
      completedDate: null,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      bucketList: [item, ...prev.bucketList],
    }));
    setBucketTitle('');
    setBucketNote('');
  };

  const handleToggleBucket = (id: string) => {
    const today = getLocalDateString();
    setData((prev) => ({
      ...prev,
      bucketList: prev.bucketList.map((b) =>
        b.id === id
          ? {
              ...b,
              completed: !b.completed,
              completedDate: !b.completed ? today : null,
            }
          : b
      ),
    }));
  };

  const handleDeleteBucket = (id: string) => {
    setData((prev) => ({
      ...prev,
      bucketList: prev.bucketList.filter((b) => b.id !== id),
    }));
  };

  // Dream CRUD
  const handleCreateDream = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDreamTitle.trim();
    if (!trimmed) return;

    const dream: DreamRecord = {
      id: `drm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      domain: newDreamDomain.trim() || trimmed,
      vision: newDreamVision.trim(),
      why: newDreamWhy.trim(),
      priority: 'medium',
      targetYear: newDreamTargetYear.trim(),
      status: 'active',
      notes: [],
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      dreams: [...prev.dreams, dream],
    }));
    setSelectedDreamFilter(dream.id);
    setGoalDreamId(dream.id);
    setNewDreamTitle('');
    setNewDreamVision('');
    setNewDreamWhy('');
    setIsDreamFormOpen(false);
  };

  // Goal Create & Inline Checklist Toggling (updates completion % live!)
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const nowIso = new Date().toISOString();
    const linkedDream = data.dreams.find((d) => d.id === goalDreamId);
    const checklistItems = parseLinesText(goalChecklistText).map((line, idx) => ({
      id: `ms-${Date.now() + idx}-${Math.random().toString(36).slice(2, 5)}`,
      title: line,
      done: false,
    }));

    const newGoal: GoalRecord = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dreamId: goalDreamId || undefined,
      title: goalTitle.trim(),
      category: linkedDream ? linkedDream.title : goalCategory.trim() || 'Personal',
      horizon: goalHorizon,
      deadline: goalDeadline || undefined,
      currentFocus: goalCurrentFocus,
      status: 'active',
      why: goalWhy.trim(),
      outcome: goalOutcome.trim(),
      metrics: [],
      obstaclesPlan: '',
      resources: '',
      coverImageUrl: goalCoverUrl.trim(),
      galleryImages: goalCoverUrl.trim() ? [goalCoverUrl.trim()] : [],
      milestones: checklistItems,
      logs: [
        {
          id: `glog-${Date.now()}`,
          date: getLocalDateString(),
          note: 'Goal created.',
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setData((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
    setGoalTitle('');
    setGoalOutcome('');
    setGoalWhy('');
    setGoalChecklistText('');
    setGoalDeadline('');
    setGoalCoverUrl('');
    setIsGoalFormOpen(false);
    setActiveGoalId(newGoal.id);
  };

  const handleToggleGoalChecklist = (
    goalId: string,
    milestoneId: string,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    const nowIso = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextMilestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, done: !m.done } : m
        );
        const allDone =
          nextMilestones.length > 0 && nextMilestones.every((m) => m.done);
        return {
          ...g,
          milestones: nextMilestones,
          status: allDone ? 'completed' : g.status === 'completed' ? 'active' : g.status,
          updatedAt: nowIso,
        };
      }),
    }));
  };

  const handleAddInlineChecklistItem = (goalId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (inlineChecklistDrafts[goalId] || '').trim();
    if (!text) return;
    const nowIso = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: [
                ...g.milestones,
                {
                  id: `ms-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  title: text,
                  done: false,
                },
              ],
              status: g.status === 'completed' ? 'active' : g.status,
              updatedAt: nowIso,
            }
          : g
      ),
    }));
    setInlineChecklistDrafts((prev) => ({ ...prev, [goalId]: '' }));
  };

  const handleAddQuickQuotes = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = parseLinesText(quickQuoteText);
    if (lines.length === 0) return;

    const nowMs = Date.now();
    const authorTrimmed = quickQuoteAuthor.trim();

    const created: WallPoster[] = quickQuoteSplitSeparate
      ? lines.map((line, idx) => ({
          id: `pst-${nowMs + idx}-${Math.random().toString(36).slice(2, 6)}`,
          imageUrl: '',
          quote: line,
          lines: [],
          author: authorTrimmed,
          layout: 'plaque',
          pinned: quickQuotePinned,
          createdAt: new Date(nowMs + lines.length - idx).toISOString(),
        }))
      : [
          {
            id: `pst-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
            imageUrl: '',
            quote: lines[0],
            lines: lines.slice(1),
            author: authorTrimmed,
            layout: 'plaque',
            pinned: quickQuotePinned,
            createdAt: new Date(nowMs).toISOString(),
          },
        ];

    setData((prev) => ({
      ...prev,
      posters: [...created, ...prev.posters],
    }));
    setQuickQuoteText('');
    setQuickQuoteAuthor('');
    setQuickQuotePinned(false);
  };

  const handleShuffleLift = () => {
    const goalPool = activeGoals.length > 0 ? activeGoals : data.goals;
    const dreamingBuckets = data.bucketList.filter((b) => !b.completed);
    const bucketPool = dreamingBuckets.length > 0 ? dreamingBuckets : data.bucketList;

    setLiftSelection((prev) => ({
      posterIds: pickRandomIds(data.posters, 4, (p) => p.id, prev.posterIds),
      quoteIds: pickRandomIds(wallQuoteItems, 2, (q) => q.id, prev.quoteIds),
      reasonIds: pickRandomIds(data.reasons, 2, (r) => r.id, prev.reasonIds),
      goalIds: pickRandomIds(goalPool, 2, (g) => g.id, prev.goalIds),
      bucketIds: pickRandomIds(bucketPool, 1, (b) => b.id, prev.bucketIds),
    }));
    setLiftIndex((i) => i + 1);
    setIsLiftModalOpen(true);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `motivation-corner-${getLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedJson(true);
    setTimeout(() => setExportedJson(false), 1500);
  };

  const showWall = activeTab === 'all' || activeTab === 'wall';
  const showWhy = activeTab === 'all' || activeTab === 'why';
  const showBucket = activeTab === 'all' || activeTab === 'bucket';
  const showGoals = activeTab === 'all' || activeTab === 'goals';

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Page Header */}
      <header className="border-b border-[#262626] bg-[#000000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[#FF5500]" />
                <span className="text-xs font-medium text-[#8C8C8C]">
                  Personal Drive &amp; Vision
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em]">
                Motivation Corner
              </h1>
              <p className="text-sm text-[#8C8C8C] max-w-[65ch]">
                Your wall of greats and quotes, your deepest why, your bucket list, and full goal blueprints.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleShuffleLift}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Need a Lift</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                {exportedJson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                    <span className="text-[#14B8A6]">Exported</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Backup</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Section Filter Tabs (Mobile & Desktop friendly) */}
          <div className="pt-4 border-t border-[#262626] flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'wall', label: `The Wall (${data.posters.length})` },
                { id: 'why', label: `My Why (${data.reasons.length})` },
                { id: 'bucket', label: `Bucket List (${data.bucketList.length})` },
                { id: 'goals', label: `Dreams & Goals (${data.goals.length})` },
              ] as { id: MotivationSectionTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] px-3 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-transparent text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF] hover:border-[#14B8A6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-0 sm:px-8 lg:px-12 py-0 sm:py-8 space-y-4 sm:space-y-10">
        {/* Hero Anchor Banner when any poster or reason exists */}
        {activeTab === 'all' && (liftPoster || liftReason) && (
          <section className="border-b sm:border border-[#262626] bg-[#0A0A0A] grid grid-cols-1 lg:grid-cols-12">
            {liftPoster && liftPoster.imageUrl && (
              <div
                onClick={() => setLightboxPosterId(liftPoster.id)}
                className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#262626] bg-[#000000] cursor-pointer overflow-hidden max-h-64 lg:max-h-none"
              >
                <img
                  src={liftPoster.imageUrl}
                  alt={liftPoster.author || 'Wall poster'}
                  className="w-full h-full object-cover min-h-[200px]"
                />
              </div>
            )}

            <div
              className={`${
                liftPoster && liftPoster.imageUrl ? 'lg:col-span-8' : 'lg:col-span-12'
              } p-6 sm:p-8 flex flex-col justify-between gap-6`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#FF5500]">
                  <Flame className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Pinned Anchor</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLiftIndex((i) => i + 1)}
                  className="text-xs text-[#8C8C8C] hover:text-[#14B8A6] flex items-center gap-1 cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" strokeWidth={1.5} />
                  <span>Next</span>
                </button>
              </div>

              {liftPoster && getPosterPrimaryQuote(liftPoster) ? (
                <blockquote className="space-y-2">
                  <p className="text-xl sm:text-2xl font-bold text-[#FFFFFF] tracking-[-0.02em] leading-[1.3]">
                    &ldquo;{getPosterPrimaryQuote(liftPoster)}&rdquo;
                  </p>
                  {liftPoster.author && (
                    <footer className="text-xs font-mono text-[#14B8A6]">
                      — {liftPoster.author}
                    </footer>
                  )}
                </blockquote>
              ) : liftReason ? (
                <div className="space-y-2">
                  <p className="text-xl sm:text-2xl font-bold text-[#FFFFFF] tracking-[-0.02em] leading-[1.3]">
                    {liftReason.title}
                  </p>
                  {liftReason.detail && (
                    <p className="text-sm text-[#E5E5E5] leading-[1.65] max-w-[65ch]">
                      {liftReason.detail}
                    </p>
                  )}
                </div>
              ) : null}

              {liftReason && liftPoster && getPosterPrimaryQuote(liftPoster) && (
                <div className="pt-4 border-t border-[#262626] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#8C8C8C]">
                    Remember why: <strong className="text-[#FFFFFF]">{liftReason.title}</strong>
                  </span>
                  <span className="font-mono text-[#14B8A6]">{liftReason.category}</span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 01: THE WALL (Posters & Favorite Quotes Together) */}
        {showWall && (
          <section className="border-b sm:border border-[#262626] bg-[#000000]">
            <div className="px-5 sm:px-8 py-5 border-b border-[#262626] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">The Wall</h2>
                  <span className="font-mono text-[11px] text-[#8C8C8C]">
                    {data.posters.length} {data.posters.length === 1 ? 'poster' : 'posters'} ·{' '}
                    {wallQuoteItems.length} {wallQuoteItems.length === 1 ? 'line' : 'lines'}
                  </span>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Upload posters together, give each poster its own favorite lines, and view every quote on the wall.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-[#262626] rounded-[2px] divide-x divide-[#262626]">
                  {(
                    [
                      { id: 'all', label: `Everything (${sortedPosters.length})` },
                      { id: 'posters', label: 'Posters' },
                      { id: 'quotes', label: `Fav Quotes (${wallQuoteItems.length})` },
                    ] as { id: WallFilter; label: string }[]
                  ).map((filterOption) => (
                    <button
                      key={filterOption.id}
                      type="button"
                      onClick={() => setWallFilter(filterOption.id)}
                      className={`min-h-[36px] px-3 text-xs font-medium transition-colors cursor-pointer ${
                        wallFilter === filterOption.id
                          ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                          : 'bg-[#000000] text-[#8C8C8C] hover:text-[#FFFFFF]'
                      }`}
                    >
                      {filterOption.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPosterFormOpen(!isPosterFormOpen)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>{isPosterFormOpen ? 'Close' : 'Add Posters'}</span>
                </button>
              </div>
            </div>

            {/* Multi-Poster Create & Batch Upload Studio */}
            {isPosterFormOpen && (
              <form
                onSubmit={handleCreatePosters}
                className="border-b border-[#FFFFFF] bg-[#0A0A0A]"
              >
                {/* Studio Batch Toolbar */}
                <div className="px-5 sm:px-8 py-4 border-b border-[#262626] bg-[#000000] flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[#FFFFFF]">
                      Upload Posters &amp; Fav Quotes Together ({draftPosters.length}{' '}
                      {draftPosters.length === 1 ? 'card' : 'cards'})
                    </div>
                    <p className="text-[11px] text-[#8C8C8C]">
                      Pick multiple images at once or add cards below — give each poster its own lines and hang them all together.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#14B8A6] text-[#14B8A6] hover:bg-[#14B8A6] hover:text-[#000000] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Upload Multiple Images</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleBatchImagesUpload}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddDraftCard}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#FF5500] text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Add Another Poster</span>
                    </button>
                  </div>
                </div>

                {/* Draft Poster Cards */}
                <div className="divide-y divide-[#262626]">
                  {draftPosters.map((draft, dIdx) => {
                    const draftLines = parseLinesText(draft.linesText);
                    return (
                      <div
                        key={draft.localId}
                        onPaste={(e) => handleDraftPosterPaste(draft.localId, e)}
                        className="p-5 sm:p-8 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#FF5500]">
                              POSTER #{String(dIdx + 1).padStart(2, '0')}
                            </span>
                            {draftLines.length > 0 && (
                              <span className="font-mono text-[11px] text-[#14B8A6]">
                                · {draftLines.length} {draftLines.length === 1 ? 'line' : 'lines'}
                              </span>
                            )}
                          </div>

                          {draftPosters.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveDraftCard(draft.localId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#262626] hover:border-[#FF5500] text-[#8C8C8C] hover:text-[#FF5500] rounded-[2px] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                          {/* Image Paste / Upload / URL */}
                          <div className="lg:col-span-4 space-y-3">
                            <label className="block text-xs font-medium text-[#8C8C8C]">
                              Picture (Ctrl+V here, Upload, or URL)
                            </label>
                            <div className="border border-dashed border-[#262626] bg-[#000000] p-4 min-h-[168px] flex flex-col items-center justify-center text-center gap-2.5 relative">
                              {draft.imageUrl ? (
                                <>
                                  <img
                                    src={draft.imageUrl}
                                    alt={`Draft poster ${dIdx + 1}`}
                                    className="max-h-40 w-auto object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDraftPoster(draft.localId, { imageUrl: '' })
                                    }
                                    className="px-2.5 py-1 text-xs bg-[#000000] border border-[#262626] hover:border-[#FF5500] text-[#FF5500] rounded-[2px] cursor-pointer"
                                  >
                                    Remove Image
                                  </button>
                                </>
                              ) : (
                                <>
                                  <ImageIcon className="w-6 h-6 text-[#8C8C8C]" strokeWidth={1.5} />
                                  <p className="text-[11px] text-[#8C8C8C] max-w-xs">
                                    Paste (<span className="font-mono text-[#FFFFFF]">Ctrl+V</span>) or pick image (optional for quote-only poster)
                                  </p>
                                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer">
                                    <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                                    <span>Choose Image</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) =>
                                        handleDraftSingleFileUpload(draft.localId, e)
                                      }
                                      className="hidden"
                                    />
                                  </label>
                                </>
                              )}
                            </div>

                            <input
                              type="url"
                              placeholder="Or paste image URL (https://...)"
                              value={draft.imageUrl.startsWith('data:') ? '' : draft.imageUrl}
                              onChange={(e) =>
                                updateDraftPoster(draft.localId, { imageUrl: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                            />
                          </div>

                          {/* Poster Title, Quote, Own Lines & Style */}
                          <div className="lg:col-span-8 space-y-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                                  Person / Poster Title
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Kobe Bryant, Dieter Rams, My Rules"
                                  value={draft.author}
                                  onChange={(e) =>
                                    updateDraftPoster(draft.localId, { author: e.target.value })
                                  }
                                  className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                                  Poster Style
                                </label>
                                <select
                                  value={draft.layout}
                                  onChange={(e) =>
                                    updateDraftPoster(draft.localId, {
                                      layout: e.target.value as PosterLayout,
                                    })
                                  }
                                  className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                                >
                                  <option value="editorial">Editorial Split (Image + Lines)</option>
                                  <option value="full">Full Poster (Overlay Caption + Lines)</option>
                                  <option value="plaque">Typographic Quote Plaque</option>
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                                Headline Quote (optional main quote)
                              </label>
                              <input
                                type="text"
                                placeholder="Main quote featured at the top of this poster..."
                                value={draft.quote}
                                onChange={(e) =>
                                  updateDraftPoster(draft.localId, { quote: e.target.value })
                                }
                                className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <label className="text-xs font-medium text-[#8C8C8C]">
                                  This Poster&apos;s Own Fav Lines (one quote/line per row)
                                </label>
                                <span className="font-mono text-[11px] text-[#14B8A6]">
                                  {draftLines.length} {draftLines.length === 1 ? 'line' : 'lines'}
                                </span>
                              </div>
                              <textarea
                                rows={3}
                                placeholder="Line 1: Rest at the end, not in the middle.
Line 2: Obsession beats talent every single day.
Line 3: Keep stacking quiet work."
                                value={draft.linesText}
                                onChange={(e) =>
                                  updateDraftPoster(draft.localId, { linesText: e.target.value })
                                }
                                className="w-full p-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
                              />
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs text-[#E5E5E5] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={draft.pinned}
                                onChange={(e) =>
                                  updateDraftPoster(draft.localId, { pinned: e.target.checked })
                                }
                                className="accent-[#FF5500]"
                              />
                              <span>Pin this poster to top of wall</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Submit Bar */}
                <div className="px-5 sm:px-8 py-4 border-t border-[#262626] bg-[#000000] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#8C8C8C]">
                    {validDraftPosters.length === 0
                      ? 'Add at least one image or quote line to hang on The Wall.'
                      : `Ready to hang ${validDraftPosters.length} ${
                          validDraftPosters.length === 1 ? 'poster' : 'posters'
                        } together`}
                  </span>

                  <button
                    type="submit"
                    disabled={validDraftPosters.length === 0}
                    className="min-h-[42px] px-5 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
                  >
                    {validDraftPosters.length > 1
                      ? `Hang All ${validDraftPosters.length} on Wall`
                      : 'Hang on Wall'}
                  </button>
                </div>
              </form>
            )}

            {/* Wall Content: Fav Quotes View (with Quick Add) OR Posters Grid */}
            {wallFilter === 'quotes' ? (
              <div>
                {/* Quick Standalone Favorite Quote(s) Composer */}
                <form
                  onSubmit={handleAddQuickQuotes}
                  className="p-5 sm:px-8 border-b border-[#262626] bg-[#0A0A0A] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FFFFFF]">
                      Add Standalone Favorite Quote(s)
                    </span>
                    <label className="inline-flex items-center gap-2 text-[11px] text-[#8C8C8C] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={quickQuoteSplitSeparate}
                        onChange={(e) => setQuickQuoteSplitSeparate(e.target.checked)}
                        className="accent-[#14B8A6]"
                      />
                      <span>Make each line its own separate quote card</span>
                    </label>
                  </div>

                  <textarea
                    rows={3}
                    required
                    placeholder="Write or paste your favorite quotes (put one per line to add multiple standalone quotes at once)..."
                    value={quickQuoteText}
                    onChange={(e) => setQuickQuoteText(e.target.value)}
                    className="w-full p-3 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 flex-1">
                      <input
                        type="text"
                        placeholder="Author / Person (optional, e.g. Marcus Aurelius)"
                        value={quickQuoteAuthor}
                        onChange={(e) => setQuickQuoteAuthor(e.target.value)}
                        className="flex-1 min-w-[200px] min-h-[38px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#E5E5E5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={quickQuotePinned}
                          onChange={(e) => setQuickQuotePinned(e.target.checked)}
                          className="accent-[#FF5500]"
                        />
                        <span>Pin</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Add to Fav Quotes</span>
                    </button>
                  </div>
                </form>

                {wallQuoteItems.length === 0 ? (
                  <div className="p-8 sm:p-12 text-center sm:text-left">
                    <p className="text-sm font-semibold text-[#FFFFFF]">No favorite quote lines yet</p>
                    <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                      Add standalone quotes above, or click any poster on The Wall to attach quote lines to it.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 border-l border-[#262626]">
                    {wallQuoteItems.map((item, qIdx) => (
                      <article
                        key={item.id}
                        onClick={() => setLightboxPosterId(item.posterId)}
                        className="p-5 sm:p-6 bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] flex items-start gap-4 cursor-pointer transition-colors"
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.author || 'Poster'}
                            className="w-12 h-12 object-cover border border-[#262626] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 border border-[#262626] bg-[#0A0A0A] flex items-center justify-center font-mono text-xs font-semibold text-[#FF5500] shrink-0">
                            {String(qIdx + 1).padStart(2, '0')}
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-2">
                          <p className="text-sm sm:text-base font-semibold text-[#FFFFFF] leading-[1.45]">
                            &ldquo;{item.line}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-mono text-[#FF5500]">
                              #{String(qIdx + 1).padStart(2, '0')}
                            </span>
                            {item.author && (
                              <span className="font-mono text-[#14B8A6]">
                                — {item.author}
                              </span>
                            )}
                            {item.pinned && (
                              <span className="text-[#FF5500] font-mono">· PINNED</span>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : sortedPosters.length === 0 ? (
              <div className="p-8 sm:p-12 text-center sm:text-left">
                <p className="text-sm font-semibold text-[#FFFFFF]">Your wall is blank</p>
                <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                  Click &ldquo;Add Posters&rdquo; to upload multiple photos of your greats together, or switch to &ldquo;Fav Quotes&rdquo; to add standalone quotes.
                </p>
              </div>
            ) : filteredWallPosters.length === 0 ? (
              <div className="p-8 sm:p-12 text-center sm:text-left">
                <p className="text-sm font-semibold text-[#FFFFFF]">No photo posters yet</p>
                <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                  Upload photos in &ldquo;Add Posters&rdquo; or switch to &ldquo;Everything&rdquo; to view your quote plaques.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
                {filteredWallPosters.map((poster, idx) => {
                  const indexStr = String(idx + 1).padStart(2, '0');
                  const isPlaque = poster.layout === 'plaque' || !poster.imageUrl;
                  const isFull = poster.layout === 'full' && Boolean(poster.imageUrl);
                  const allLines = getPosterAllLines(poster);
                  const primaryQuote = poster.quote.trim();
                  const extraLines = primaryQuote
                    ? allLines.filter((l) => l !== primaryQuote)
                    : allLines;
                  const visibleLines = extraLines.slice(0, 4);
                  const remainingLinesCount = extraLines.length - visibleLines.length;

                  return (
                    <article
                      key={poster.id}
                      onClick={() => setLightboxPosterId(poster.id)}
                      className="group relative bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] flex flex-col justify-between cursor-pointer transition-colors duration-150"
                    >
                      {/* Top Poster Controls */}
                      <div className="px-4 py-3 border-b border-[#262626] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-semibold text-[#FF5500]">
                            {indexStr}
                          </span>
                          {poster.author && (
                            <span className="text-xs font-medium text-[#E5E5E5] truncate">
                              {poster.author}
                            </span>
                          )}
                          {allLines.length > 0 && (
                            <span className="font-mono text-[10px] text-[#14B8A6] border border-[#262626] px-1.5 py-0.5 rounded-[2px] shrink-0">
                              {allLines.length} {allLines.length === 1 ? 'line' : 'lines'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleTogglePinPoster(poster.id, e)}
                            className={`p-1.5 rounded-[2px] cursor-pointer ${
                              poster.pinned
                                ? 'text-[#FF5500]'
                                : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                            }`}
                            title={poster.pinned ? 'Unpin poster' : 'Pin poster'}
                          >
                            <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeletePoster(poster.id, e)}
                            className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                            title="Remove poster"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      {/* Poster Body by Layout */}
                      {isPlaque ? (
                        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4 bg-[#0A0A0A] min-h-[240px]">
                          <div className="space-y-3">
                            {primaryQuote && (
                              <p className="text-lg sm:text-xl font-bold text-[#FFFFFF] tracking-[-0.02em] leading-[1.3]">
                                &ldquo;{primaryQuote}&rdquo;
                              </p>
                            )}
                            {visibleLines.length > 0 && (
                              <div className="space-y-2">
                                {visibleLines.map((line, lIdx) => (
                                  <div key={lIdx} className="flex items-start gap-2.5">
                                    <span className="font-mono text-[11px] text-[#FF5500] mt-0.5 shrink-0">
                                      {String(lIdx + 1).padStart(2, '0')}
                                    </span>
                                    <p
                                      className={`${
                                        !primaryQuote && lIdx === 0
                                          ? 'text-base sm:text-lg font-bold text-[#FFFFFF]'
                                          : 'text-xs sm:text-sm text-[#E5E5E5]'
                                      } leading-[1.5]`}
                                    >
                                      {line}
                                    </p>
                                  </div>
                                ))}
                                {remainingLinesCount > 0 && (
                                  <p className="text-[11px] font-mono text-[#14B8A6]">
                                    +{remainingLinesCount} more {remainingLinesCount === 1 ? 'line' : 'lines'} — tap to view
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          {poster.author && (
                            <span className="font-mono text-xs text-[#14B8A6]">
                              — {poster.author}
                            </span>
                          )}
                        </div>
                      ) : isFull ? (
                        <div className="relative flex-1 flex flex-col bg-[#0A0A0A] overflow-hidden">
                          <img
                            src={poster.imageUrl}
                            alt={poster.author || 'Wall poster'}
                            className="w-full h-72 object-cover"
                          />
                          {(primaryQuote || extraLines.length > 0 || poster.author) && (
                            <div className="p-4 bg-[#000000]/95 border-t border-[#262626] space-y-2 flex-1">
                              {primaryQuote && (
                                <p className="text-sm font-semibold text-[#FFFFFF] leading-[1.4]">
                                  &ldquo;{primaryQuote}&rdquo;
                                </p>
                              )}
                              {visibleLines.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  {visibleLines.map((line, lIdx) => (
                                    <div key={lIdx} className="flex items-start gap-2">
                                      <span className="font-mono text-[10px] text-[#FF5500] mt-0.5 shrink-0">
                                        {String(lIdx + 1).padStart(2, '0')}
                                      </span>
                                      <p className="text-xs text-[#E5E5E5] leading-[1.5]">{line}</p>
                                    </div>
                                  ))}
                                  {remainingLinesCount > 0 && (
                                    <p className="text-[11px] font-mono text-[#14B8A6]">
                                      +{remainingLinesCount} more lines
                                    </p>
                                  )}
                                </div>
                              )}
                              {poster.author && (
                                <span className="block pt-1 font-mono text-[11px] text-[#14B8A6]">
                                  — {poster.author}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col">
                          <div className="bg-[#0A0A0A] border-b border-[#262626] overflow-hidden">
                            <img
                              src={poster.imageUrl}
                              alt={poster.author || 'Wall poster'}
                              className="w-full h-56 object-cover"
                            />
                          </div>
                          {(primaryQuote || visibleLines.length > 0) && (
                            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                              <div className="space-y-2.5">
                                {primaryQuote && (
                                  <p className="text-sm font-semibold text-[#FFFFFF] leading-[1.5]">
                                    &ldquo;{primaryQuote}&rdquo;
                                  </p>
                                )}
                                {visibleLines.length > 0 && (
                                  <div className="space-y-1.5">
                                    {visibleLines.map((line, lIdx) => (
                                      <div key={lIdx} className="flex items-start gap-2">
                                        <span className="font-mono text-[10px] text-[#FF5500] mt-0.5 shrink-0">
                                          {String(lIdx + 1).padStart(2, '0')}
                                        </span>
                                        <p className="text-xs sm:text-[13px] text-[#E5E5E5] leading-[1.55]">
                                          {line}
                                        </p>
                                      </div>
                                    ))}
                                    {remainingLinesCount > 0 && (
                                      <p className="text-[11px] font-mono text-[#14B8A6]">
                                        +{remainingLinesCount} more {remainingLinesCount === 1 ? 'line' : 'lines'} — tap to view
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION 02 & 03: MY WHY + BUCKET LIST */}
        {(showWhy || showBucket) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 sm:border-t sm:border-l border-[#262626]">
            {/* Section 02: My "Why" */}
            {showWhy && (
              <section
                className={`bg-[#000000] lg:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col ${
                  !showBucket ? 'lg:col-span-2 sm:border-r' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#FF5500]">02</span>
                      <h2 className="text-lg font-bold text-[#FFFFFF]">My &ldquo;Why&rdquo;</h2>
                    </div>
                    <p className="text-xs text-[#8C8C8C] mt-1">
                      Create your own topics and list the reasons you&apos;re doing them.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#8C8C8C]">
                    {data.reasons.length} reasons
                  </span>
                </div>

                {/* User-Defined Why Topics Bar */}
                <div className="py-4 border-b border-[#262626] space-y-3">
                  <form onSubmit={handleAddWhyTopic} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="New topic (e.g. Parsave, Fitness, Coding)..."
                      value={newWhyTopicInput}
                      onChange={(e) => setNewWhyTopicInput(e.target.value)}
                      className="flex-1 min-h-[38px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Topic</span>
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedWhyTopic('all')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors cursor-pointer ${
                        selectedWhyTopic === 'all'
                          ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                          : 'bg-transparent text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF] hover:border-[#14B8A6]'
                      }`}
                    >
                      All ({data.reasons.length})
                    </button>

                    {data.whyTopics.map((topic) => {
                      const isActive = selectedWhyTopic === topic;
                      const count = data.reasons.filter((r) => r.category === topic).length;
                      return (
                        <div
                          key={topic}
                          onClick={() => {
                            setSelectedWhyTopic(topic);
                            setWhyTopicInput(topic);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                              : 'bg-transparent text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6]'
                          }`}
                        >
                          <span>{topic}</span>
                          <span
                            className={`font-mono text-[10px] ${
                              isActive ? 'text-[#000000]/70' : 'text-[#8C8C8C]'
                            }`}
                          >
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteWhyTopic(topic, e)}
                            className={`p-0.5 cursor-pointer ${
                              isActive
                                ? 'text-[#000000]/60 hover:text-[#FF5500]'
                                : 'text-[#8C8C8C] hover:text-[#FF5500]'
                            }`}
                            title={`Delete topic "${topic}"`}
                          >
                            <X className="w-3 h-3" strokeWidth={1.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Add Why Reason Form */}
                <form onSubmit={handleAddWhy} className="py-5 border-b border-[#262626] space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      list="why-topics-datalist"
                      placeholder="Topic (your own, e.g. Parsave)"
                      value={whyTopicInput}
                      onChange={(e) => setWhyTopicInput(e.target.value)}
                      className="sm:w-44 min-h-[42px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#14B8A6] font-medium placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <datalist id="why-topics-datalist">
                      {data.whyTopics.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>

                    <input
                      type="text"
                      required
                      placeholder="Reason I'm doing this..."
                      value={whyTitle}
                      onChange={(e) => setWhyTitle(e.target.value)}
                      className="flex-1 min-h-[42px] px-3 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Optional note (what does this mean to you?)"
                      value={whyDetail}
                      onChange={(e) => setWhyDetail(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Add Why</span>
                    </button>
                  </div>
                </form>

                {/* Reasons List */}
                <div className="pt-4 flex-1">
                  {sortedReasons.length === 0 ? (
                    <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                      {selectedWhyTopic === 'all'
                        ? 'Enter your own topic and add the reasons you are doing it above.'
                        : `No reasons listed under "${selectedWhyTopic}" yet.`}
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-96 overflow-y-auto">
                      {sortedReasons.map((reason, idx) => (
                        <div
                          key={reason.id}
                          className={`p-4 border rounded-[2px] space-y-1.5 ${
                            reason.pinned
                              ? 'border-[#FFFFFF] bg-[#0A0A0A]'
                              : 'border-[#262626] bg-[#000000] hover:bg-[#0A0A0A]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-xs font-bold text-[#FF5500] shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="text-[11px] font-medium text-[#14B8A6]">
                                {reason.category}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTogglePinWhy(reason.id)}
                                className={`p-1 cursor-pointer ${
                                  reason.pinned
                                    ? 'text-[#FF5500]'
                                    : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                                }`}
                                title="Pin reason"
                              >
                                <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteWhy(reason.id)}
                                className="p-1 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                                title="Delete reason"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                            </div>
                          </div>

                          <h3 className="text-sm font-semibold text-[#FFFFFF]">
                            {reason.title}
                          </h3>
                          {reason.detail && (
                            <p className="text-xs text-[#E5E5E5] leading-[1.6]">
                              {reason.detail}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Section 03: Bucket List */}
            {showBucket && (
              <section
                className={`bg-[#000000] sm:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col ${
                  !showWhy ? 'lg:col-span-2' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
                      <h2 className="text-lg font-bold text-[#FFFFFF] flex items-center gap-2">
                        <Compass className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
                        <span>Bucket List</span>
                      </h2>
                    </div>
                    <p className="text-xs text-[#8C8C8C] mt-1">
                      Places to see, skills to master, and experiences to live.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs text-[#8C8C8C]">Lived</div>
                    <div className="font-mono text-sm font-bold text-[#14B8A6]">
                      {bucketLivedCount}/{data.bucketList.length}
                    </div>
                  </div>
                </div>

                {/* Add Bucket Item Form */}
                <form onSubmit={handleAddBucket} className="py-5 border-b border-[#262626] space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Add a dream or life experience..."
                      value={bucketTitle}
                      onChange={(e) => setBucketTitle(e.target.value)}
                      className="flex-1 min-h-[42px] px-3 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <select
                      value={bucketCategory}
                      onChange={(e) => setBucketCategory(e.target.value)}
                      className="min-h-[42px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    >
                      {BUCKET_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Optional note (location, inspiration, details)"
                      value={bucketNote}
                      onChange={(e) => setBucketNote(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Add Item</span>
                    </button>
                  </div>
                </form>

                {/* Filter + Bucket List */}
                <div className="pt-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 mb-3">
                    {(['all', 'dreaming', 'lived'] as BucketFilter[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setBucketFilter(tab)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer capitalize ${
                          bucketFilter === tab
                            ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                            : 'bg-transparent text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF] hover:border-[#14B8A6]'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  {filteredBucketList.length === 0 ? (
                    <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                      {data.bucketList.length === 0
                        ? 'Your bucket list is empty. Add something unforgettable above.'
                        : 'No items match this filter.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#262626] border border-[#262626] max-h-80 overflow-y-auto">
                      {filteredBucketList.map((item) => (
                        <div
                          key={item.id}
                          className="px-3.5 py-3 bg-[#000000] hover:bg-[#0A0A0A] flex items-start justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleBucket(item.id)}
                            className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors ${
                                item.completed
                                  ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                                  : 'border-[#8C8C8C]'
                              }`}
                            >
                              {item.completed && <Check className="w-3 h-3" strokeWidth={2.5} />}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-[13px] font-medium ${
                                  item.completed
                                    ? 'line-through text-[#8C8C8C]'
                                    : 'text-[#FFFFFF]'
                                }`}
                              >
                                {item.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]">
                                <span className="text-[#14B8A6]">{item.category}</span>
                                {item.note && (
                                  <span className="text-[#8C8C8C]">{item.note}</span>
                                )}
                                {item.completedDate && (
                                  <span className="font-mono text-[#FF5500]">
                                    Lived {item.completedDate}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteBucket(item.id)}
                            className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* SECTION 04: GOALS (Click Any Goal for Detailed Page) */}
        {showGoals && (
          <section className="border-b sm:border border-[#262626] bg-[#000000]">
            <div className="px-5 sm:px-8 py-5 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">04</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF] flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
                    <span>Dreams &amp; Goals</span>
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Organize Goals inside Dreams. Tick checklist items on any goal to grow its completion percentage, or open a goal for its full gallery &amp; log.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsDreamFormOpen(!isDreamFormOpen);
                    setIsGoalFormOpen(false);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{isDreamFormOpen ? 'Close Dream' : 'New Dream'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsGoalFormOpen(!isGoalFormOpen);
                    setIsDreamFormOpen(false);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>{isGoalFormOpen ? 'Close' : 'New Goal'}</span>
                </button>
              </div>
            </div>

            {/* New Dream Form */}
            {isDreamFormOpen && (
              <form
                onSubmit={handleCreateDream}
                className="p-5 sm:p-8 border-b border-[#14B8A6] bg-[#0A0A0A] space-y-4"
              >
                <div className="text-xs font-semibold text-[#14B8A6]">
                  Create a New Dream Container
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Dream Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Health, Wealth, Impact..."
                      value={newDreamTitle}
                      onChange={(e) => setNewDreamTitle(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Domain
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Career, Financial, Personal"
                      value={newDreamDomain}
                      onChange={(e) => setNewDreamDomain(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Target Year
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2032"
                      value={newDreamTargetYear}
                      onChange={(e) => setNewDreamTargetYear(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Vision: What does this dream look like when it's real?"
                    value={newDreamVision}
                    onChange={(e) => setNewDreamVision(e.target.value)}
                    className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Why this dream matters to you..."
                      value={newDreamWhy}
                      onChange={(e) => setNewDreamWhy(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 bg-[#FFFFFF] hover:bg-[#14B8A6] text-[#000000] text-xs font-semibold rounded-[2px] cursor-pointer shrink-0"
                    >
                      Save Dream
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* New Goal Form */}
            {isGoalFormOpen && (
              <form
                onSubmit={handleCreateGoal}
                onPaste={handleGoalCoverPaste}
                className="p-5 sm:p-8 border-b border-[#FFFFFF] bg-[#0A0A0A] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Goal Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Reach Senior Systems Engineer & 26L+"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      className="w-full min-h-[42px] px-3 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Inside Dream
                    </label>
                    <select
                      value={goalDreamId}
                      onChange={(e) => setGoalDreamId(e.target.value)}
                      className="w-full min-h-[42px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    >
                      <option value="">No Dream Linked</option>
                      {data.dreams.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Timeframe
                    </label>
                    <select
                      value={goalHorizon}
                      onChange={(e) => setGoalHorizon(e.target.value)}
                      className="w-full min-h-[42px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    >
                      {GOAL_HORIZONS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Target Outcome (What &ldquo;done&rdquo; looks like)
                    </label>
                    <input
                      type="text"
                      placeholder="Exact measurable result..."
                      value={goalOutcome}
                      onChange={(e) => setGoalOutcome(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Deadline (optional)
                    </label>
                    <input
                      type="date"
                      value={goalDeadline}
                      onChange={(e) => setGoalDeadline(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Tag / Category
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Career, Financial, Personal"
                      value={goalCategory}
                      onChange={(e) => setGoalCategory(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Goal Checklist Items (one step per line)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Step 1: Research & plan
Step 2: Execute v1
Step 3: Final milestone"
                      value={goalChecklistText}
                      onChange={(e) => setGoalChecklistText(e.target.value)}
                      className="w-full p-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Why This Goal Matters
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Why do you want this deeply?"
                      value={goalWhy}
                      onChange={(e) => setGoalWhy(e.target.value)}
                      className="w-full p-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[#E5E5E5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={goalCurrentFocus}
                        onChange={(e) => setGoalCurrentFocus(e.target.checked)}
                        className="accent-[#FF5500]"
                      />
                      <span>Mark as Current Focus</span>
                    </label>

                    <input
                      type="url"
                      placeholder="Cover image URL (or Ctrl+V)"
                      value={goalCoverUrl.startsWith('data:') ? 'Image attached' : goalCoverUrl}
                      onChange={(e) => setGoalCoverUrl(e.target.value)}
                      className="flex-1 min-w-[180px] min-h-[38px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                    <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 border border-[#262626] hover:border-[#14B8A6] text-xs text-[#FFFFFF] rounded-[2px] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Upload Cover</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleGoalCoverUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] px-5 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                  >
                    Create &amp; Open Goal
                  </button>
                </div>
              </form>
            )}

            {/* Dreams & Scope Filter Bar */}
            <div className="p-5 sm:px-8 border-b border-[#262626] bg-[#0A0A0A] space-y-4">
              {/* View Scope Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDreamFilter('all')}
                  className={`min-h-[34px] px-3 text-xs font-medium rounded-[2px] border cursor-pointer ${
                    selectedDreamFilter === 'all'
                      ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                      : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                  }`}
                >
                  All Goals ({data.goals.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDreamFilter('focus')}
                  className={`min-h-[34px] px-3 text-xs font-medium rounded-[2px] border cursor-pointer ${
                    selectedDreamFilter === 'focus'
                      ? 'bg-[#FF5500] text-[#FFFFFF] border-[#FF5500] font-semibold'
                      : 'bg-[#000000] text-[#E5E5E5] border-[#262626] hover:border-[#FF5500]'
                  }`}
                >
                  Current Focus ({data.goals.filter((g) => g.currentFocus).length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDreamFilter('checklist')}
                  className={`min-h-[34px] px-3 text-xs font-medium rounded-[2px] border cursor-pointer ${
                    selectedDreamFilter === 'checklist'
                      ? 'bg-[#14B8A6] text-[#000000] border-[#14B8A6] font-semibold'
                      : 'bg-[#000000] text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6]'
                  }`}
                >
                  Master Checklist
                </button>
              </div>

              {/* Dreams Cards Strip */}
              {data.dreams.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {data.dreams.map((dream) => {
                    const dreamGoalsCount = data.goals.filter(
                      (g) => g.dreamId === dream.id
                    ).length;
                    const dreamPct = getDreamProgress(dream.id, data.goals);
                    const isDreamActive = selectedDreamFilter === dream.id;

                    return (
                      <button
                        key={dream.id}
                        type="button"
                        onClick={() => {
                          setSelectedDreamFilter(isDreamActive ? 'all' : dream.id);
                          setGoalDreamId(dream.id);
                        }}
                        className={`p-3.5 text-left rounded-[2px] border transition-colors cursor-pointer space-y-2 ${
                          isDreamActive
                            ? 'bg-[#000000] border-[#FF5500]'
                            : 'bg-[#000000] border-[#262626] hover:border-[#14B8A6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono uppercase text-[#FF5500]">
                            DREAM {dream.targetYear ? `· ${dream.targetYear}` : ''}
                          </span>
                          <span className="font-mono text-[11px] text-[#14B8A6]">
                            {dreamPct !== null ? `${dreamPct}%` : '—'}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-[#FFFFFF] truncate">
                          {dream.title}
                        </div>
                        <div className="space-y-1">
                          <div className="w-full h-1 bg-[#262626]">
                            <div
                              className="h-full bg-[#14B8A6] transition-all duration-150"
                              style={{ width: `${dreamPct ?? 0}%` }}
                            />
                          </div>
                          <div className="text-[10px] font-mono text-[#8C8C8C]">
                            {dreamGoalsCount} {dreamGoalsCount === 1 ? 'goal' : 'goals'} linked
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Dream Vision & Reflections Callout */}
              {(() => {
                const selectedDream = data.dreams.find((d) => d.id === selectedDreamFilter);
                if (!selectedDream) return null;
                return (
                  <div className="p-4 sm:p-5 bg-[#000000] border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#FF5500]">
                        <span>DREAM: {selectedDream.title.toUpperCase()}</span>
                        {selectedDream.targetYear && (
                          <span className="text-[#8C8C8C]">· TARGET {selectedDream.targetYear}</span>
                        )}
                      </div>
                      {selectedDream.vision && (
                        <p className="text-xs sm:text-sm text-[#FFFFFF] leading-[1.6] max-w-[75ch]">
                          {selectedDream.vision}
                        </p>
                      )}
                      {selectedDream.why && (
                        <p className="text-xs text-[#8C8C8C]">
                          Why: <span className="text-[#E5E5E5]">{selectedDream.why}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGoalDreamId(selectedDream.id);
                        setGoalCategory(selectedDream.title);
                        setIsGoalFormOpen(true);
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#14B8A6] text-[#14B8A6] hover:bg-[#14B8A6] hover:text-[#000000] text-xs font-semibold rounded-[2px] cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Add Goal in {selectedDream.title}</span>
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Master Checklist View OR Goals Grid */}
            {selectedDreamFilter === 'checklist' ? (
              <div className="divide-y divide-[#262626]">
                {data.goals.filter((g) => g.milestones.length > 0).length === 0 ? (
                  <div className="p-8 text-xs text-[#8C8C8C]">
                    No goal checklists yet.
                  </div>
                ) : (
                  data.goals
                    .filter((g) => g.milestones.length > 0)
                    .map((goal) => {
                      const pct = getGoalProgress(goal);
                      const doneCount = goal.milestones.filter((m) => m.done).length;
                      const dreamObj = data.dreams.find((d) => d.id === goal.dreamId);

                      return (
                        <div key={goal.id} className="p-5 sm:p-6 bg-[#000000] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => setActiveGoalId(goal.id)}
                                className="text-sm sm:text-base font-bold text-[#FFFFFF] hover:text-[#14B8A6] cursor-pointer text-left"
                              >
                                {goal.title}
                              </button>
                              {dreamObj && (
                                <span className="px-2 py-0.5 text-[10px] font-mono border border-[#262626] text-[#14B8A6] rounded-[2px]">
                                  {dreamObj.title}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-xs font-bold text-[#14B8A6]">
                              {doneCount}/{goal.milestones.length} · {pct}%
                            </span>
                          </div>

                          <div className="w-full h-1.5 bg-[#262626]">
                            <div
                              className="h-full bg-[#14B8A6] transition-all duration-150"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                            {goal.milestones.map((ms) => (
                              <button
                                key={ms.id}
                                type="button"
                                onClick={() => handleToggleGoalChecklist(goal.id, ms.id)}
                                className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] hover:border-[#14B8A6] flex items-center gap-2.5 text-left rounded-[2px] cursor-pointer"
                              >
                                <span
                                  className={`w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 ${
                                    ms.done
                                      ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                                      : 'border-[#8C8C8C]'
                                  }`}
                                >
                                  {ms.done && <Check className="w-3 h-3" strokeWidth={2.5} />}
                                </span>
                                <span
                                  className={`text-xs ${
                                    ms.done ? 'line-through text-[#8C8C8C]' : 'text-[#FFFFFF]'
                                  }`}
                                >
                                  {ms.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            ) : (
              (() => {
                const visibleGoals = data.goals.filter((g) => {
                  if (selectedDreamFilter === 'focus') return Boolean(g.currentFocus);
                  if (
                    selectedDreamFilter !== 'all' &&
                    selectedDreamFilter !== 'checklist'
                  ) {
                    return g.dreamId === selectedDreamFilter;
                  }
                  return true;
                });

                if (visibleGoals.length === 0) {
                  return (
                    <div className="p-8 sm:p-12">
                      <p className="text-sm font-semibold text-[#FFFFFF]">
                        No goals in this view yet
                      </p>
                      <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                        Click &ldquo;New Goal&rdquo; to add a goal with its checklist items and start tracking completion %.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
                    {visibleGoals.map((goal, idx) => {
                      const pct = getGoalProgress(goal);
                      const doneCount = goal.milestones.filter((m) => m.done).length;
                      const dreamObj = data.dreams.find((d) => d.id === goal.dreamId);
                      const galleryCount = goal.galleryImages?.length || (goal.coverImageUrl ? 1 : 0);

                      return (
                        <article
                          key={goal.id}
                          className="group bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] flex flex-col justify-between transition-colors duration-150"
                        >
                          {goal.coverImageUrl && (
                            <div
                              onClick={() => setActiveGoalId(goal.id)}
                              className="relative border-b border-[#262626] bg-[#0A0A0A] h-40 overflow-hidden cursor-pointer"
                            >
                              <img
                                src={goal.coverImageUrl}
                                alt={goal.title}
                                className="w-full h-full object-cover"
                              />
                              {galleryCount > 1 && (
                                <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[10px] font-mono bg-[#000000]/90 border border-[#262626] text-[#FFFFFF] rounded-[2px]">
                                  {galleryCount} photos
                                </span>
                              )}
                            </div>
                          )}

                          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] min-w-0">
                                  <span className="font-mono font-semibold text-[#FF5500]">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  {dreamObj && (
                                    <span className="px-1.5 py-0.5 border border-[#262626] text-[#14B8A6] rounded-[2px] truncate">
                                      {dreamObj.title}
                                    </span>
                                  )}
                                  <span className="text-[#8C8C8C] font-mono truncate">
                                    {goal.horizon}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {goal.currentFocus && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#FF5500] text-[#FFFFFF] rounded-[2px]">
                                      FOCUS
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-[2px] capitalize ${
                                      goal.status === 'completed'
                                        ? 'bg-[#14B8A6] text-[#000000]'
                                        : goal.status === 'paused'
                                        ? 'border border-[#262626] text-[#8C8C8C]'
                                        : 'border border-[#FF5500] text-[#FF5500]'
                                    }`}
                                  >
                                    {goal.status}
                                  </span>
                                </div>
                              </div>

                              <div>
                                <h3
                                  onClick={() => setActiveGoalId(goal.id)}
                                  className="text-base sm:text-lg font-bold text-[#FFFFFF] hover:text-[#14B8A6] transition-colors leading-[1.3] cursor-pointer"
                                >
                                  {goal.title}
                                </h3>
                                {goal.deadline && (
                                  <div className="font-mono text-[11px] text-[#8C8C8C] mt-1">
                                    Deadline: <span className="text-[#E5E5E5]">{goal.deadline}</span>
                                  </div>
                                )}
                              </div>

                              {(goal.outcome || goal.why) && (
                                <p className="text-xs text-[#8C8C8C] line-clamp-2 leading-[1.6]">
                                  {goal.outcome || goal.why}
                                </p>
                              )}

                              {/* Completion Progress Bar */}
                              <div className="space-y-1.5 pt-1">
                                <div className="flex items-center justify-between text-[11px] font-mono">
                                  <span className="text-[#8C8C8C]">
                                    Checklist: {doneCount}/{goal.milestones.length}
                                  </span>
                                  <span className="text-[#14B8A6] font-bold">{pct}%</span>
                                </div>
                                <div className="w-full h-2 bg-[#262626]">
                                  <div
                                    className="h-full bg-[#14B8A6] transition-all duration-150"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>

                              {/* Interactive Inline Checklist (Ticking increases completion %!) */}
                              <div className="space-y-1.5 pt-1">
                                {goal.milestones.map((ms) => (
                                  <button
                                    key={ms.id}
                                    type="button"
                                    onClick={(e) => handleToggleGoalChecklist(goal.id, ms.id, e)}
                                    className="w-full px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] hover:border-[#14B8A6] flex items-start gap-2.5 text-left rounded-[2px] transition-colors cursor-pointer"
                                  >
                                    <span
                                      className={`mt-0.5 w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center shrink-0 ${
                                        ms.done
                                          ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                                          : 'border-[#8C8C8C]'
                                      }`}
                                    >
                                      {ms.done && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
                                    </span>
                                    <span
                                      className={`text-xs leading-[1.4] ${
                                        ms.done ? 'line-through text-[#8C8C8C]' : 'text-[#E5E5E5]'
                                      }`}
                                    >
                                      {ms.title}
                                    </span>
                                  </button>
                                ))}

                                <form
                                  onSubmit={(e) => handleAddInlineChecklistItem(goal.id, e)}
                                  className="flex items-center gap-1.5 pt-1"
                                >
                                  <input
                                    type="text"
                                    placeholder="+ Add checklist item..."
                                    value={inlineChecklistDrafts[goal.id] || ''}
                                    onChange={(e) =>
                                      setInlineChecklistDrafts((prev) => ({
                                        ...prev,
                                        [goal.id]: e.target.value,
                                      }))
                                    }
                                    className="flex-1 min-w-0 px-2.5 py-1 text-[11px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                                  />
                                  <button
                                    type="submit"
                                    className="px-2 py-1 text-[11px] font-semibold border border-[#262626] hover:border-[#14B8A6] text-[#E5E5E5] rounded-[2px] cursor-pointer"
                                  >
                                    Add
                                  </button>
                                </form>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setActiveGoalId(goal.id)}
                              className="pt-3 border-t border-[#262626] flex items-center justify-between text-xs font-medium text-[#FFFFFF] hover:text-[#14B8A6] cursor-pointer"
                            >
                              <span>Open full goal page</span>
                              <ArrowRight
                                className="w-3.5 h-3.5 text-[#14B8A6]"
                                strokeWidth={1.5}
                              />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                );
              })()
            )}
          </section>
        )}
      </main>

      {/* Poster Full-Screen Lightbox Modal (with Per-Poster Lines Editor) */}
      {lightboxPoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/90"
          onClick={() => {
            setLightboxPosterId(null);
            setLightboxNewLine('');
          }}
        >
          <div
            className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#262626] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-mono text-[#FF5500] truncate">
                  {lightboxPoster.author || 'Wall Poster'}
                </span>
                <span className="font-mono text-[11px] text-[#8C8C8C]">
                  · {getPosterAllLines(lightboxPoster).length}{' '}
                  {getPosterAllLines(lightboxPoster).length === 1 ? 'line' : 'lines'}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleTogglePinPoster(lightboxPoster.id)}
                  className={`p-1.5 border border-[#262626] rounded-[2px] cursor-pointer ${
                    lightboxPoster.pinned ? 'text-[#FF5500]' : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                >
                  <Pin className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxPosterId(null);
                    setLightboxNewLine('');
                  }}
                  className="p-1.5 border border-[#262626] text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {lightboxPoster.imageUrl && (
              <div className="bg-[#0A0A0A] border-b border-[#262626] flex justify-center">
                <img
                  src={lightboxPoster.imageUrl}
                  alt={lightboxPoster.author || 'Poster'}
                  className="max-h-[52vh] w-auto object-contain"
                />
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-6">
              {lightboxPoster.quote && (
                <div className="space-y-2 pb-5 border-b border-[#262626]">
                  <p className="text-lg sm:text-2xl font-bold text-[#FFFFFF] leading-[1.3]">
                    &ldquo;{lightboxPoster.quote}&rdquo;
                  </p>
                  {lightboxPoster.author && (
                    <p className="font-mono text-xs text-[#14B8A6]">
                      — {lightboxPoster.author}
                    </p>
                  )}
                </div>
              )}

              {/* Poster's Own Favorite Lines */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#FFFFFF]">
                    Poster Lines &amp; Quotes ({(lightboxPoster.lines || []).length})
                  </span>
                </div>

                {(lightboxPoster.lines || []).length > 0 ? (
                  <div className="border border-[#262626] divide-y divide-[#262626] bg-[#0A0A0A]">
                    {(lightboxPoster.lines || []).map((line, lIdx) => (
                      <div
                        key={lIdx}
                        className="px-4 py-3 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="font-mono text-xs font-semibold text-[#FF5500] mt-0.5 shrink-0">
                            {String(lIdx + 1).padStart(2, '0')}
                          </span>
                          <p className="text-sm text-[#E5E5E5] leading-[1.6] break-words">
                            {line}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveLineFromPoster(lightboxPoster.id, line, lIdx)
                          }
                          className="p-1 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                          title="Remove line"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8C8C8C]">
                    No extra lines on this poster yet. Add favorite lines below.
                  </p>
                )}

                <form
                  onSubmit={(e) => handleAddLinesToPoster(lightboxPoster.id, e)}
                  className="space-y-2 pt-2"
                >
                  <textarea
                    rows={2}
                    placeholder="Add one or more favorite lines to this poster (one per line)..."
                    value={lightboxNewLine}
                    onChange={(e) => setLightboxNewLine(e.target.value)}
                    className="w-full p-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!lightboxNewLine.trim()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Add to Poster</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Need a Lift Dynamic Collage Modal */}
      {isLiftModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#000000]/92"
          onClick={() => setIsLiftModalOpen(false)}
        >
          <div
            className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-[#FF5500]" strokeWidth={1.75} />
                <span className="text-sm sm:text-base font-bold text-[#FFFFFF]">
                  Lift Collage
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#8C8C8C]">
                  · Posters + Quotes + Whys + Goals to Conquer
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsLiftModalOpen(false)}
                className="p-1.5 border border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Collage Body */}
            <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
              {/* 1. Visual Posters Collage Grid */}
              {collagePosters.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#FF5500]">
                    <span>01 · WALL POSTER COLLAGE ({collagePosters.length})</span>
                    <span className="text-[#8C8C8C]">Tap any card to inspect</span>
                  </div>

                  <div
                    className={`grid gap-3 ${
                      collagePosters.length === 1
                        ? 'grid-cols-1'
                        : collagePosters.length === 2
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                    }`}
                  >
                    {collagePosters.map((poster) => {
                      const mainLine = getPosterPrimaryQuote(poster);
                      return (
                        <div
                          key={poster.id}
                          onClick={() => {
                            setIsLiftModalOpen(false);
                            setLightboxPosterId(poster.id);
                          }}
                          className="border border-[#262626] hover:border-[#FF5500] bg-[#0A0A0A] flex flex-col justify-between overflow-hidden cursor-pointer transition-colors"
                        >
                          {poster.imageUrl && (
                            <img
                              src={poster.imageUrl}
                              alt={poster.author || 'Collage poster'}
                              className="w-full h-40 object-cover border-b border-[#262626]"
                            />
                          )}
                          <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                            {mainLine ? (
                              <p className="text-xs font-semibold text-[#FFFFFF] leading-[1.45] line-clamp-4">
                                &ldquo;{mainLine}&rdquo;
                              </p>
                            ) : (
                              <p className="text-xs text-[#8C8C8C] italic">Visual anchor</p>
                            )}
                            {poster.author && (
                              <span className="font-mono text-[10px] text-[#14B8A6] truncate">
                                — {poster.author}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  Add posters and favorite quotes to The Wall to populate your visual Lift Collage.
                </div>
              )}

              {/* 2. Quotes + Whys Row */}
              {(collageQuotes.length > 0 || collageReasons.length > 0) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Random Fav Quotes */}
                  {collageQuotes.length > 0 && (
                    <div className="border border-[#262626] bg-[#0A0A0A] p-4 space-y-3">
                      <div className="text-[11px] font-mono text-[#14B8A6]">
                        02 · FAV QUOTE LINES
                      </div>
                      <div className="space-y-3 divide-y divide-[#262626]">
                        {collageQuotes.map((qItem, idx) => (
                          <div key={qItem.id} className={idx > 0 ? 'pt-3' : ''}>
                            <p className="text-sm sm:text-base font-bold text-[#FFFFFF] leading-[1.4]">
                              &ldquo;{qItem.line}&rdquo;
                            </p>
                            {qItem.author && (
                              <span className="block mt-1 font-mono text-[11px] text-[#14B8A6]">
                                — {qItem.author}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Random Your Whys */}
                  {collageReasons.length > 0 && (
                    <div className="border border-[#262626] bg-[#0A0A0A] p-4 space-y-3">
                      <div className="text-[11px] font-mono text-[#FF5500]">
                        03 · REMEMBER YOUR WHY
                      </div>
                      <div className="space-y-3 divide-y divide-[#262626]">
                        {collageReasons.map((reason, idx) => (
                          <div key={reason.id} className={idx > 0 ? 'pt-3' : ''}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-[#FFFFFF]">
                                {reason.title}
                              </span>
                              <span className="font-mono text-[10px] text-[#14B8A6] shrink-0">
                                {reason.category}
                              </span>
                            </div>
                            {reason.detail && (
                              <p className="text-xs text-[#E5E5E5] leading-[1.55] mt-1">
                                {reason.detail}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. Goals to Conquer & Bucket Dreams */}
              {(collageGoals.length > 0 || collageBuckets.length > 0) && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono text-[#14B8A6]">
                    04 · GOALS TO CONQUER
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {collageGoals.map((goal) => {
                      const pct = getGoalProgress(goal);
                      const nextStep = goal.milestones.find((m) => !m.done);
                      const dreamObj = data.dreams.find((d) => d.id === goal.dreamId);

                      return (
                        <button
                          key={goal.id}
                          type="button"
                          onClick={() => {
                            setIsLiftModalOpen(false);
                            setActiveGoalId(goal.id);
                          }}
                          className="p-4 bg-[#0A0A0A] border border-[#262626] hover:border-[#14B8A6] text-left flex items-start gap-3 cursor-pointer transition-colors"
                        >
                          {goal.coverImageUrl && (
                            <img
                              src={goal.coverImageUrl}
                              alt={goal.title}
                              className="w-16 h-16 object-cover border border-[#262626] shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[#FF5500] truncate">
                                {dreamObj ? dreamObj.title.toUpperCase() : goal.category.toUpperCase()}
                              </span>
                              <span className="text-[#14B8A6] font-bold">{pct}%</span>
                            </div>
                            <div className="text-sm font-bold text-[#FFFFFF] truncate">
                              {goal.title}
                            </div>
                            <div className="w-full h-1 bg-[#262626]">
                              <div
                                className="h-full bg-[#14B8A6]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            {nextStep && (
                              <p className="text-[11px] text-[#8C8C8C] truncate">
                                Next: <span className="text-[#E5E5E5]">{nextStep.title}</span>
                              </p>
                            )}
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#14B8A6] shrink-0 mt-1" strokeWidth={1.5} />
                        </button>
                      );
                    })}
                  </div>

                  {collageBuckets.map((bkt) => (
                    <div
                      key={bkt.id}
                      className="px-4 py-3 bg-[#0A0A0A] border border-[#262626] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Compass className="w-3.5 h-3.5 text-[#FF5500] shrink-0" strokeWidth={1.5} />
                        <span className="text-xs font-medium text-[#FFFFFF] truncate">
                          Bucket Dream: {bkt.title}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#14B8A6] shrink-0">
                        {bkt.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="px-5 sm:px-6 py-4 border-t border-[#262626] bg-[#0A0A0A] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={handleShuffleLift}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#14B8A6] text-[#14B8A6] hover:bg-[#14B8A6] hover:text-[#000000] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Shuffle Collage</span>
              </button>

              <button
                type="button"
                onClick={() => setIsLiftModalOpen(false)}
                className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
              >
                Back to Work
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
