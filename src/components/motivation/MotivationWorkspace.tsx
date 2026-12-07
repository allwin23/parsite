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
  compressImageToDataUrl,
  getGoalProgress,
  loadMotivationData,
  saveMotivationData,
  type GoalRecord,
  type MotivationData,
  type PosterLayout,
} from '../../lib/motivationStorage';
import { getLocalDateString } from '../../lib/parsaveStorage';
import { GoalDetailView } from './GoalDetailView';

type MotivationSectionTab = 'all' | 'wall' | 'why' | 'bucket' | 'goals';
type BucketFilter = 'all' | 'dreaming' | 'lived';

const BUCKET_CATEGORIES = ['Travel', 'Experience', 'Skill', 'Ownership', 'Milestone'];
const GOAL_HORIZONS = ['90 Days', '2026', '2027', '2028', 'Long-Term'];

export const MotivationWorkspace: React.FC = () => {
  const [data, setData] = useState<MotivationData>(() => loadMotivationData());
  const [activeTab, setActiveTab] = useState<MotivationSectionTab>('all');
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);

  // Spotlight / Lift modal state
  const [liftIndex, setLiftIndex] = useState<number>(0);
  const [isLiftModalOpen, setIsLiftModalOpen] = useState<boolean>(false);

  // Poster form & lightbox
  const [isPosterFormOpen, setIsPosterFormOpen] = useState<boolean>(false);
  const [posterImageUrl, setPosterImageUrl] = useState<string>('');
  const [posterQuote, setPosterQuote] = useState<string>('');
  const [posterAuthor, setPosterAuthor] = useState<string>('');
  const [posterLayout, setPosterLayout] = useState<PosterLayout>('editorial');
  const [posterPinned, setPosterPinned] = useState<boolean>(false);
  const [lightboxPosterId, setLightboxPosterId] = useState<string | null>(null);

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

  // New Goal drawer form
  const [isGoalFormOpen, setIsGoalFormOpen] = useState<boolean>(false);
  const [goalTitle, setGoalTitle] = useState<string>('');
  const [goalCategory, setGoalCategory] = useState<string>('Career');
  const [goalHorizon, setGoalHorizon] = useState<string>('2026');
  const [goalOutcome, setGoalOutcome] = useState<string>('');
  const [goalWhy, setGoalWhy] = useState<string>('');
  const [goalCoverUrl, setGoalCoverUrl] = useState<string>('');

  const [exportedJson, setExportedJson] = useState<boolean>(false);

  // Save to localStorage
  useEffect(() => {
    saveMotivationData(data);
  }, [data]);

  const sortedPosters = useMemo(() => {
    return [...data.posters].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [data.posters]);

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

  // Featured Lift content (used in Hero & Need a Lift modal)
  const liftPoster =
    sortedPosters.length > 0 ? sortedPosters[liftIndex % sortedPosters.length] : null;
  const liftReason =
    sortedReasons.length > 0 ? sortedReasons[liftIndex % sortedReasons.length] : null;
  const activeGoals = useMemo(
    () => data.goals.filter((g) => g.status === 'active'),
    [data.goals]
  );
  const liftGoal =
    activeGoals.length > 0 ? activeGoals[liftIndex % activeGoals.length] : null;

  // If a goal is selected, render the dedicated Goal Detail Page View
  if (activeGoal) {
    return (
      <GoalDetailView
        goal={activeGoal}
        index={activeGoalIndex >= 0 ? activeGoalIndex : 0}
        onBack={() => setActiveGoalId(null)}
        onUpdate={(updated) => {
          setData((prev) => ({
            ...prev,
            goals: prev.goals.map((g) => (g.id === updated.id ? updated : g)),
          }));
        }}
        onDelete={(goalId) => {
          setData((prev) => ({
            ...prev,
            goals: prev.goals.filter((g) => g.id !== goalId),
          }));
          setActiveGoalId(null);
        }}
      />
    );
  }

  // Image paste / upload handlers
  const handlePosterPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const dataUrl = await compressImageToDataUrl(blob, 960, 0.82);
          setPosterImageUrl(dataUrl);
        }
        break;
      }
    }
  };

  const handlePosterFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 960, 0.82);
    setPosterImageUrl(dataUrl);
  };

  const handleGoalCoverPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const dataUrl = await compressImageToDataUrl(blob, 1000, 0.82);
          setGoalCoverUrl(dataUrl);
        }
        break;
      }
    }
  };

  const handleGoalCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 1000, 0.82);
    setGoalCoverUrl(dataUrl);
  };

  // Poster CRUD
  const handleCreatePoster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posterImageUrl.trim() && !posterQuote.trim()) return;

    const poster = {
      id: `pst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      imageUrl: posterImageUrl.trim(),
      quote: posterQuote.trim(),
      author: posterAuthor.trim(),
      layout: posterLayout,
      pinned: posterPinned,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      posters: [poster, ...prev.posters],
    }));
    setPosterImageUrl('');
    setPosterQuote('');
    setPosterAuthor('');
    setPosterPinned(false);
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
    setData((prev) => ({
      ...prev,
      posters: prev.posters.filter((p) => p.id !== id),
    }));
    if (lightboxPosterId === id) setLightboxPosterId(null);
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

  // Goal Create
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const nowIso = new Date().toISOString();

    const newGoal: GoalRecord = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: goalTitle.trim(),
      category: goalCategory.trim() || 'Personal',
      horizon: goalHorizon,
      status: 'active',
      why: goalWhy.trim(),
      outcome: goalOutcome.trim(),
      metrics: [],
      obstaclesPlan: '',
      resources: '',
      coverImageUrl: goalCoverUrl.trim(),
      milestones: [],
      logs: [],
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
    setGoalCoverUrl('');
    setIsGoalFormOpen(false);
    setActiveGoalId(newGoal.id);
  };

  const handleShuffleLift = () => {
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
                { id: 'goals', label: `Goals (${data.goals.length})` },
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

      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-10">
        {/* Hero Anchor Banner when any poster or reason exists */}
        {activeTab === 'all' && (liftPoster || liftReason) && (
          <section className="border border-[#262626] bg-[#0A0A0A] grid grid-cols-1 lg:grid-cols-12">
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

              {liftPoster && liftPoster.quote ? (
                <blockquote className="space-y-2">
                  <p className="text-xl sm:text-2xl font-bold text-[#FFFFFF] tracking-[-0.02em] leading-[1.3]">
                    &ldquo;{liftPoster.quote}&rdquo;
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

              {liftReason && liftPoster && liftPoster.quote && (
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

        {/* SECTION 01: THE WALL (Posters & Favorite Quotes) */}
        {showWall && (
          <section className="border border-[#262626] bg-[#000000]">
            <div className="px-5 sm:px-8 py-5 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">The Wall</h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Paste pictures of your greats (Ctrl+V), upload photos, and craft custom Swiss quote posters.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsPosterFormOpen(!isPosterFormOpen)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>{isPosterFormOpen ? 'Close' : 'Add Poster'}</span>
              </button>
            </div>

            {/* Create Poster Studio Form */}
            {isPosterFormOpen && (
              <form
                onSubmit={handleCreatePoster}
                onPaste={handlePosterPaste}
                className="p-5 sm:p-8 border-b border-[#FFFFFF] bg-[#0A0A0A] space-y-5"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Image Paste / Upload / URL */}
                  <div className="lg:col-span-5 space-y-3">
                    <label className="block text-xs font-medium text-[#8C8C8C]">
                      Picture (Press Ctrl+V here, Upload, or Paste URL)
                    </label>
                    <div className="border border-dashed border-[#262626] bg-[#000000] p-4 min-h-[180px] flex flex-col items-center justify-center text-center gap-3 relative">
                      {posterImageUrl ? (
                        <>
                          <img
                            src={posterImageUrl}
                            alt="Poster preview"
                            className="max-h-48 w-auto object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => setPosterImageUrl('')}
                            className="px-2.5 py-1 text-xs bg-[#000000] border border-[#262626] hover:border-[#FF5500] text-[#FF5500] rounded-[2px] cursor-pointer"
                          >
                            Remove Image
                          </button>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-7 h-7 text-[#8C8C8C]" strokeWidth={1.5} />
                          <p className="text-xs text-[#8C8C8C] max-w-xs">
                            Paste an image from clipboard (<span className="font-mono text-[#FFFFFF]">Ctrl+V</span>) or upload from device
                          </p>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Choose Image</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePosterFileUpload}
                              className="hidden"
                            />
                          </label>
                        </>
                      )}
                    </div>

                    <input
                      type="url"
                      placeholder="Or paste image URL (https://...)"
                      value={posterImageUrl.startsWith('data:') ? '' : posterImageUrl}
                      onChange={(e) => setPosterImageUrl(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>

                  {/* Quote, Author, Style */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                        Favorite Quote or Manifesto Line
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Write a quote or truth that fires you up..."
                        value={posterQuote}
                        onChange={(e) => setPosterQuote(e.target.value)}
                        className="w-full p-3 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                          Person / Author (Your Greats)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Kobe Bryant, Dieter Rams"
                          value={posterAuthor}
                          onChange={(e) => setPosterAuthor(e.target.value)}
                          className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                          Poster Style
                        </label>
                        <select
                          value={posterLayout}
                          onChange={(e) => setPosterLayout(e.target.value as PosterLayout)}
                          className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                        >
                          <option value="editorial">Editorial Split (Image + Text)</option>
                          <option value="full">Full Poster (Overlay Caption)</option>
                          <option value="plaque">Typographic Quote Plaque</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <label className="inline-flex items-center gap-2 text-xs text-[#E5E5E5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={posterPinned}
                          onChange={(e) => setPosterPinned(e.target.checked)}
                          className="accent-[#FF5500]"
                        />
                        <span>Pin to top of wall</span>
                      </label>

                      <button
                        type="submit"
                        disabled={!posterImageUrl.trim() && !posterQuote.trim()}
                        className="min-h-[42px] px-5 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
                      >
                        Hang on Wall
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* Wall Posters Grid */}
            {sortedPosters.length === 0 ? (
              <div className="p-8 sm:p-12 text-center sm:text-left">
                <p className="text-sm font-semibold text-[#FFFFFF]">Your wall is blank</p>
                <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                  Click &ldquo;Add Poster&rdquo; to paste a photo of someone you admire, upload from gallery, or frame your favorite quote.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
                {sortedPosters.map((poster, idx) => {
                  const indexStr = String(idx + 1).padStart(2, '0');
                  const isPlaque = poster.layout === 'plaque' || !poster.imageUrl;
                  const isFull = poster.layout === 'full' && Boolean(poster.imageUrl);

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
                        <div className="p-6 sm:p-8 flex-1 flex flex-col justify-center bg-[#0A0A0A] min-h-[240px]">
                          <p className="text-lg sm:text-xl font-bold text-[#FFFFFF] tracking-[-0.02em] leading-[1.3]">
                            &ldquo;{poster.quote}&rdquo;
                          </p>
                          {poster.author && (
                            <span className="mt-4 font-mono text-xs text-[#14B8A6]">
                              — {poster.author}
                            </span>
                          )}
                        </div>
                      ) : isFull ? (
                        <div className="relative flex-1 min-h-[280px] bg-[#0A0A0A] overflow-hidden">
                          <img
                            src={poster.imageUrl}
                            alt={poster.author || 'Wall poster'}
                            className="w-full h-72 object-cover"
                          />
                          {(poster.quote || poster.author) && (
                            <div className="p-4 bg-[#000000]/95 border-t border-[#262626]">
                              {poster.quote && (
                                <p className="text-sm font-semibold text-[#FFFFFF] leading-[1.4]">
                                  &ldquo;{poster.quote}&rdquo;
                                </p>
                              )}
                              {poster.author && (
                                <span className="block mt-1 font-mono text-[11px] text-[#14B8A6]">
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
                          {poster.quote && (
                            <div className="p-5 flex-1 flex flex-col justify-between">
                              <p className="text-sm font-medium text-[#E5E5E5] leading-[1.6]">
                                &ldquo;{poster.quote}&rdquo;
                              </p>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[#262626]">
            {/* Section 02: My "Why" */}
            {showWhy && (
              <section
                className={`bg-[#000000] border-r border-b border-[#262626] p-5 sm:p-8 flex flex-col ${
                  !showBucket ? 'lg:col-span-2' : ''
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
                className={`bg-[#000000] border-r border-b border-[#262626] p-5 sm:p-8 flex flex-col ${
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
          <section className="border border-[#262626] bg-[#000000]">
            <div className="px-5 sm:px-8 py-5 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">04</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF] flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
                    <span>Goals</span>
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Click any goal to open its dedicated detail page with milestones, metrics, why, and progress journal.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsGoalFormOpen(!isGoalFormOpen)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>{isGoalFormOpen ? 'Close' : 'New Goal'}</span>
              </button>
            </div>

            {/* New Goal Form */}
            {isGoalFormOpen && (
              <form
                onSubmit={handleCreateGoal}
                onPaste={handleGoalCoverPaste}
                className="p-5 sm:p-8 border-b border-[#FFFFFF] bg-[#0A0A0A] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                      Horizon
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Career, Health, Wealth, Craft"
                      value={goalCategory}
                      onChange={(e) => setGoalCategory(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                      Target Outcome (Definition of Done)
                    </label>
                    <input
                      type="text"
                      placeholder="Exact measurable result..."
                      value={goalOutcome}
                      onChange={(e) => setGoalOutcome(e.target.value)}
                      className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                    Why This Goal Matters
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Why do you want this deeply?"
                    value={goalWhy}
                    onChange={(e) => setGoalWhy(e.target.value)}
                    className="w-full p-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      type="url"
                      placeholder="Optional cover image URL (or Ctrl+V anywhere above)"
                      value={goalCoverUrl.startsWith('data:') ? 'Image attached' : goalCoverUrl}
                      onChange={(e) => setGoalCoverUrl(e.target.value)}
                      className="flex-1 min-w-[200px] min-h-[38px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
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

            {/* Goals Grid */}
            {data.goals.length === 0 ? (
              <div className="p-8 sm:p-12">
                <p className="text-sm font-semibold text-[#FFFFFF]">No goals created yet</p>
                <p className="text-xs text-[#8C8C8C] mt-1 max-w-md">
                  Click &ldquo;New Goal&rdquo; to define a goal, then click any goal card to open its full blueprint page.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
                {data.goals.map((goal, idx) => {
                  const pct = getGoalProgress(goal);
                  const doneCount = goal.milestones.filter((m) => m.done).length;

                  return (
                    <article
                      key={goal.id}
                      onClick={() => setActiveGoalId(goal.id)}
                      className="group bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] flex flex-col justify-between cursor-pointer transition-colors duration-150"
                    >
                      {goal.coverImageUrl && (
                        <div className="border-b border-[#262626] bg-[#0A0A0A] h-36 overflow-hidden">
                          <img
                            src={goal.coverImageUrl}
                            alt={goal.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2 text-xs min-w-0">
                              <span className="font-mono font-semibold text-[#FF5500]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="text-[#8C8C8C] truncate">
                                {goal.category} · {goal.horizon}
                              </span>
                            </div>

                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold rounded-[2px] capitalize shrink-0 ${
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

                          <h3 className="text-base sm:text-lg font-bold text-[#FFFFFF] group-hover:text-[#14B8A6] transition-colors leading-[1.3] mb-2">
                            {goal.title}
                          </h3>

                          {(goal.outcome || goal.why) && (
                            <p className="text-xs text-[#8C8C8C] line-clamp-2 leading-[1.6]">
                              {goal.outcome || goal.why}
                            </p>
                          )}
                        </div>

                        <div className="space-y-3 pt-3 border-t border-[#262626]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-[#8C8C8C]">
                                {doneCount}/{goal.milestones.length} milestones
                              </span>
                              <span className="text-[#14B8A6] font-semibold">{pct}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-[#262626]">
                              <div
                                className="h-full bg-[#14B8A6]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs font-medium text-[#FFFFFF]">
                            <span>Open full goal page</span>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-[#14B8A6]"
                              strokeWidth={1.5}
                            />
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Poster Full-Screen Lightbox Modal */}
      {lightboxPoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/90"
          onClick={() => setLightboxPosterId(null)}
        >
          <div
            className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#262626] flex items-center justify-between">
              <span className="text-xs font-mono text-[#FF5500]">
                {lightboxPoster.author || 'Wall Poster'}
              </span>
              <div className="flex items-center gap-2">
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
                  onClick={() => setLightboxPosterId(null)}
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
                  className="max-h-[60vh] w-auto object-contain"
                />
              </div>
            )}

            {lightboxPoster.quote && (
              <div className="p-6 sm:p-8 space-y-2">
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
          </div>
        </div>
      )}

      {/* Need a Lift Focus Spotlight Modal */}
      {isLiftModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/90"
          onClick={() => setIsLiftModalOpen(false)}
        >
          <div
            className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] max-w-xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
                <span className="text-sm font-bold text-[#FFFFFF]">Daily Lift</span>
              </div>
              <button
                type="button"
                onClick={() => setIsLiftModalOpen(false)}
                className="p-1.5 border border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {liftPoster && liftPoster.imageUrl && (
                <img
                  src={liftPoster.imageUrl}
                  alt={liftPoster.author || 'Inspiration'}
                  className="w-full max-h-56 object-cover border border-[#262626]"
                />
              )}

              {liftPoster && liftPoster.quote ? (
                <div className="space-y-1.5">
                  <p className="text-lg sm:text-xl font-bold text-[#FFFFFF] leading-[1.35]">
                    &ldquo;{liftPoster.quote}&rdquo;
                  </p>
                  {liftPoster.author && (
                    <p className="font-mono text-xs text-[#14B8A6]">
                      — {liftPoster.author}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#8C8C8C]">
                  Add posters and quotes to The Wall so your Daily Lift can pull them up anytime you need a reset.
                </p>
              )}

              {liftReason && (
                <div className="p-4 bg-[#0A0A0A] border border-[#262626] space-y-1">
                  <div className="text-[11px] font-mono text-[#FF5500]">YOUR WHY</div>
                  <div className="text-sm font-semibold text-[#FFFFFF]">{liftReason.title}</div>
                  {liftReason.detail && (
                    <p className="text-xs text-[#E5E5E5] leading-[1.6]">{liftReason.detail}</p>
                  )}
                </div>
              )}

              {liftGoal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsLiftModalOpen(false);
                    setActiveGoalId(liftGoal.id);
                  }}
                  className="w-full p-4 bg-[#0A0A0A] border border-[#262626] hover:border-[#14B8A6] text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-[#14B8A6]">
                      ACTIVE GOAL · {getGoalProgress(liftGoal)}%
                    </div>
                    <div className="text-sm font-semibold text-[#FFFFFF] truncate">
                      {liftGoal.title}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
                </button>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setLiftIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Shuffle Another</span>
              </button>

              <button
                type="button"
                onClick={() => setIsLiftModalOpen(false)}
                className="px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] cursor-pointer"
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
