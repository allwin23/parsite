import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Target,
  Upload,
  X,
  Calendar,
} from 'lucide-react';
import {
  compressAndUploadMotivationImage,
  deleteMotivationStorageImage,
  getGoalProgress,
  type DreamRecord,
  type GoalRecord,
  type GoalStatus,
} from '../../lib/motivationStorage';
import { getLocalDateString } from '../../lib/parsaveStorage';

interface GoalDetailViewProps {
  goal: GoalRecord;
  dreams: DreamRecord[];
  index: number;
  onBack: () => void;
  onUpdate: (updated: GoalRecord) => void;
  onDelete: (goalId: string) => void;
}

export const GoalDetailView: React.FC<GoalDetailViewProps> = ({
  goal,
  dreams,
  index,
  onBack,
  onUpdate,
  onDelete,
}) => {
  const [newMilestone, setNewMilestone] = useState('');
  const [newMetric, setNewMetric] = useState('');
  const [newLogNote, setNewLogNote] = useState('');
  const [newLogDate, setNewLogDate] = useState(() => getLocalDateString());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditingCover, setIsEditingCover] = useState(false);
  const [coverUrlDraft, setCoverUrlDraft] = useState(goal.coverImageUrl);

  const progress = getGoalProgress(goal);
  const doneMilestones = goal.milestones.filter((m) => m.done).length;

  const patchGoal = (partial: Partial<GoalRecord>) => {
    onUpdate({
      ...goal,
      ...partial,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestone.trim()) return;
    patchGoal({
      milestones: [
        ...goal.milestones,
        {
          id: `ms-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: newMilestone.trim(),
          done: false,
        },
      ],
    });
    setNewMilestone('');
  };

  const handleToggleMilestone = (msId: string) => {
    const nextMilestones = goal.milestones.map((m) =>
      m.id === msId ? { ...m, done: !m.done } : m
    );
    const allDone = nextMilestones.length > 0 && nextMilestones.every((m) => m.done);
    patchGoal({
      milestones: nextMilestones,
      status: allDone ? 'completed' : goal.status === 'completed' ? 'active' : goal.status,
    });
  };

  const handleDeleteMilestone = (msId: string) => {
    const nextMilestones = goal.milestones.filter((m) => m.id !== msId);
    const allDone = nextMilestones.length > 0 && nextMilestones.every((m) => m.done);
    patchGoal({
      milestones: nextMilestones,
      status: allDone ? 'completed' : goal.status === 'completed' ? 'active' : goal.status,
    });
  };

  const handleAddMetric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMetric.trim()) return;
    patchGoal({
      metrics: [...goal.metrics, newMetric.trim()],
    });
    setNewMetric('');
  };

  const handleDeleteMetric = (idx: number) => {
    patchGoal({
      metrics: goal.metrics.filter((_, i) => i !== idx),
    });
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogNote.trim()) return;
    patchGoal({
      logs: [
        {
          id: `glog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: newLogDate || getLocalDateString(),
          note: newLogNote.trim(),
          createdAt: new Date().toISOString(),
        },
        ...goal.logs,
      ],
    });
    setNewLogNote('');
  };

  const handleDeleteLog = (logId: string) => {
    patchGoal({
      logs: goal.logs.filter((l) => l.id !== logId),
    });
  };

  const handleCoverPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const imageUrl = await compressAndUploadMotivationImage(blob, 'goals', 1100, 0.82);
          setCoverUrlDraft(imageUrl);
          const nextGallery = Array.from(
            new Set([...(goal.galleryImages || []), imageUrl].filter(Boolean))
          );
          patchGoal({
            coverImageUrl: goal.coverImageUrl || imageUrl,
            galleryImages: nextGallery,
          });
          setIsEditingCover(false);
        }
        break;
      }
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    const uploaded = await Promise.all(
      files.map((file) => compressAndUploadMotivationImage(file, 'goals', 1100, 0.82))
    );
    const firstUrl = uploaded[0];
    setCoverUrlDraft(firstUrl);
    const nextGallery = Array.from(
      new Set([...(goal.galleryImages || []), ...uploaded].filter(Boolean))
    );
    patchGoal({
      coverImageUrl: goal.coverImageUrl || firstUrl,
      galleryImages: nextGallery,
    });
    setIsEditingCover(false);
  };

  const handleRemoveGalleryImage = (url: string) => {
    void deleteMotivationStorageImage(url);
    const nextGallery = (goal.galleryImages || []).filter((u) => u !== url);
    patchGoal({
      galleryImages: nextGallery,
      coverImageUrl: goal.coverImageUrl === url ? nextGallery[0] || '' : goal.coverImageUrl,
    });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-0 z-20 bg-[#000000] border-b border-[#262626] px-4 sm:px-8 lg:px-12 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Back to Motivation Corner</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => patchGoal({ currentFocus: !goal.currentFocus })}
              className={`min-h-[38px] px-3 text-xs font-medium rounded-[2px] border cursor-pointer ${
                goal.currentFocus
                  ? 'border-[#FF5500] text-[#FF5500] bg-[#0A0A0A]'
                  : 'border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF]'
              }`}
            >
              {goal.currentFocus ? 'Current Focus ★' : 'Set Focus'}
            </button>

            <select
              value={goal.status}
              onChange={(e) => patchGoal({ status: e.target.value as GoalStatus })}
              className="min-h-[38px] px-3 text-xs font-medium bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6] cursor-pointer"
              aria-label="Goal status"
            >
              <option value="active">Status: Active</option>
              <option value="completed">Status: Completed</option>
              <option value="paused">Status: Paused</option>
            </select>

            <button
              type="button"
              onClick={() => {
                if (confirmDelete) {
                  onDelete(goal.id);
                } else {
                  setConfirmDelete(true);
                }
              }}
              onMouseLeave={() => setConfirmDelete(false)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer ${
                confirmDelete
                  ? 'bg-[#FF5500] border-[#FF5500] text-[#FFFFFF] font-semibold'
                  : 'border-[#262626] text-[#8C8C8C] hover:text-[#FF5500] hover:border-[#FF5500]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{confirmDelete ? 'Confirm Delete?' : 'Delete'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-8">
        {/* Hero Goal Header */}
        <section className="border border-[#262626] bg-[#000000]">
          {goal.coverImageUrl && (
            <div className="relative border-b border-[#262626] bg-[#0A0A0A] max-h-72 overflow-hidden">
              <img
                src={goal.coverImageUrl}
                alt={goal.title}
                className="w-full h-64 sm:h-72 object-cover"
              />
              <button
                type="button"
                onClick={() => setIsEditingCover(!isEditingCover)}
                className="absolute top-3 right-3 px-2.5 py-1.5 bg-[#000000]/90 border border-[#FFFFFF] text-[11px] font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                + Cover / Photos
              </button>
            </div>
          )}

          {(goal.galleryImages && goal.galleryImages.length > 1) && (
            <div className="px-6 py-3 border-b border-[#262626] bg-[#0A0A0A] flex items-center gap-2.5 overflow-x-auto">
              {goal.galleryImages.map((imgUrl, gIdx) => (
                <div key={imgUrl + gIdx} className="relative shrink-0 group">
                  <img
                    src={imgUrl}
                    alt={`${goal.title} photo ${gIdx + 1}`}
                    onClick={() => patchGoal({ coverImageUrl: imgUrl })}
                    className={`w-20 h-14 object-cover border cursor-pointer ${
                      goal.coverImageUrl === imgUrl ? 'border-[#FF5500]' : 'border-[#262626]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveGalleryImage(imgUrl)}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#000000] border border-[#262626] text-[#FF5500] text-[10px] flex items-center justify-center rounded-[2px] opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Remove photo"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-[#FF5500]">
                  GOAL {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-[#262626]">/</span>
                <select
                  value={goal.dreamId || ''}
                  onChange={(e) => {
                    const nextDreamId = e.target.value || undefined;
                    const foundDream = dreams.find((d) => d.id === nextDreamId);
                    patchGoal({
                      dreamId: nextDreamId,
                      category: foundDream ? foundDream.title : goal.category,
                    });
                  }}
                  className="bg-[#0A0A0A] border border-[#262626] px-2 py-1 text-xs text-[#14B8A6] font-medium rounded-[2px] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Linked Dream"
                >
                  <option value="">No Dream Linked</option>
                  {dreams.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dream: {d.title}
                    </option>
                  ))}
                </select>
                <span className="text-[#262626]">/</span>
                <input
                  type="text"
                  value={goal.horizon}
                  onChange={(e) => patchGoal({ horizon: e.target.value })}
                  className="bg-transparent border-b border-transparent focus:border-[#14B8A6] text-[#8C8C8C] font-mono focus:outline-none w-24"
                  aria-label="Timeframe"
                />
                <span className="text-[#262626]">/</span>
                <label className="inline-flex items-center gap-1 text-[#8C8C8C]">
                  <span>Due:</span>
                  <input
                    type="date"
                    value={goal.deadline || ''}
                    onChange={(e) => patchGoal({ deadline: e.target.value || undefined })}
                    className="bg-transparent font-mono text-[#FFFFFF] text-xs focus:outline-none"
                  />
                </label>
              </div>

              {!goal.coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setIsEditingCover(!isEditingCover)}
                  className="text-xs text-[#8C8C8C] hover:text-[#14B8A6] border border-[#262626] px-2.5 py-1 rounded-[2px] cursor-pointer"
                >
                  + Cover Image
                </button>
              )}
            </div>

            {/* Cover Image Picker Drawer */}
            {isEditingCover && (
              <div
                onPaste={handleCoverPaste}
                className="p-4 bg-[#0A0A0A] border border-[#FFFFFF] rounded-[2px] space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#FFFFFF]">
                    Goal Cover Image (Paste Ctrl+V, Upload, or URL)
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingCover(false)}
                    className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    placeholder="Paste image URL or press Ctrl+V anywhere here..."
                    value={coverUrlDraft}
                    onChange={(e) => setCoverUrlDraft(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      patchGoal({ coverImageUrl: coverUrlDraft.trim() });
                      setIsEditingCover(false);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                  >
                    Apply
                  </button>
                  {goal.coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverUrlDraft('');
                        patchGoal({ coverImageUrl: '' });
                        setIsEditingCover(false);
                      }}
                      className="px-3 py-2 text-xs text-[#FF5500] border border-[#262626] rounded-[2px] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Editable Title */}
            <input
              type="text"
              value={goal.title}
              onChange={(e) => patchGoal({ title: e.target.value })}
              className="w-full text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em] bg-transparent border-b border-transparent focus:border-[#14B8A6] focus:outline-none pb-1"
              aria-label="Goal title"
            />

            {/* Editable Outcome / Definition of Done */}
            <div>
              <label className="block text-[11px] font-medium text-[#8C8C8C] mb-1">
                Definition of Done / Target Outcome
              </label>
              <input
                type="text"
                placeholder="What exact state proves this goal is achieved?"
                value={goal.outcome}
                onChange={(e) => patchGoal({ outcome: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
            </div>

            {/* Progress Bar */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#E5E5E5] flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                  <span>Goal Completion ({doneMilestones}/{goal.milestones.length} checklist items)</span>
                </span>
                <span className="font-mono font-bold text-[#14B8A6]">{progress}%</span>
              </div>
              <div className="w-full h-2 bg-[#262626]">
                <div
                  className="h-full bg-[#14B8A6] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2-Column Architectural Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[#262626]">
          {/* 01: Why This Goal Matters */}
          <section className="bg-[#000000] border-r border-b border-[#262626] p-6 sm:p-7 space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-[#262626]">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
              <h2 className="text-base font-bold text-[#FFFFFF]">Why This Goal Matters</h2>
            </div>
            <textarea
              rows={6}
              placeholder="Write why this goal matters to your life, family, or career. Read this whenever energy drops..."
              value={goal.why}
              onChange={(e) => patchGoal({ why: e.target.value })}
              className="w-full p-3.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-y leading-[1.65]"
            />
          </section>

          {/* 02: Milestones & Action Steps */}
          <section className="bg-[#000000] border-r border-b border-[#262626] p-6 sm:p-7 flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">02</span>
                <h2 className="text-base font-bold text-[#FFFFFF]">Goal Checklist</h2>
              </div>
              <span className="font-mono text-xs text-[#14B8A6]">
                {doneMilestones}/{goal.milestones.length}
              </span>
            </div>

            <form onSubmit={handleAddMilestone} className="flex gap-2">
              <input
                type="text"
                placeholder="Add next milestone or action step..."
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                className="flex-1 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1 px-3.5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add</span>
              </button>
            </form>

            {goal.milestones.length === 0 ? (
              <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                Break this goal into concrete milestones above.
              </div>
            ) : (
              <div className="divide-y divide-[#262626] border border-[#262626] max-h-60 overflow-y-auto">
                {goal.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="px-3 py-2 bg-[#000000] hover:bg-[#0A0A0A] flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(ms.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-1 cursor-pointer"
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
                        className={`text-[13px] truncate ${
                          ms.done ? 'line-through text-[#8C8C8C]' : 'text-[#FFFFFF]'
                        }`}
                      >
                        {ms.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMilestone(ms.id)}
                      className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 03: Success Criteria / Key Metrics */}
          <section className="bg-[#000000] border-r border-b border-[#262626] p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#262626]">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
              <h2 className="text-base font-bold text-[#FFFFFF]">Success Criteria &amp; Rules</h2>
            </div>

            <form onSubmit={handleAddMetric} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Ship 3 apps, Save 22 Lakhs, Run 5km..."
                value={newMetric}
                onChange={(e) => setNewMetric(e.target.value)}
                className="flex-1 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1 px-3.5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add</span>
              </button>
            </form>

            {goal.metrics.length === 0 ? (
              <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                Add measurable metrics or non-negotiable standards for this goal.
              </div>
            ) : (
              <ul className="divide-y divide-[#262626] border border-[#262626]">
                {goal.metrics.map((metric, i) => (
                  <li
                    key={`${metric}-${i}`}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px] text-[#E5E5E5]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] text-[#14B8A6]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{metric}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMetric(i)}
                      className="p-1 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 04: Obstacles, Playbook & Resources */}
          <section className="bg-[#000000] border-r border-b border-[#262626] p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#262626]">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">04</span>
              <h2 className="text-base font-bold text-[#FFFFFF]">Obstacles &amp; Resources</h2>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#8C8C8C] mb-1">
                Expected Obstacles &amp; How You Will Beat Them
              </label>
              <textarea
                rows={3}
                placeholder="When motivation drops or blockers hit, what is your fallback plan?"
                value={goal.obstaclesPlan}
                onChange={(e) => patchGoal({ obstaclesPlan: e.target.value })}
                className="w-full p-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-y leading-[1.6]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#8C8C8C] mb-1">
                Resources, Links &amp; References
              </label>
              <textarea
                rows={3}
                placeholder="Books, courses, mentors, URLs, or key notes..."
                value={goal.resources}
                onChange={(e) => patchGoal({ resources: e.target.value })}
                className="w-full p-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-y leading-[1.6]"
              />
            </div>
          </section>
        </div>

        {/* 05: Goal Progress Journal */}
        <section className="border border-[#262626] bg-[#000000] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#262626]">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">05</span>
                <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                  Progress Log &amp; Wins
                </h2>
              </div>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Record every small step forward so you can see proof of your momentum.
              </p>
            </div>
            <span className="font-mono text-xs text-[#8C8C8C]">{goal.logs.length} entries</span>
          </div>

          <form onSubmit={handleAddLog} className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex items-center gap-2 px-3 bg-[#0A0A0A] border border-[#262626] rounded-[2px]">
              <Calendar className="w-3.5 h-3.5 text-[#8C8C8C]" strokeWidth={1.5} />
              <input
                type="date"
                value={newLogDate}
                onChange={(e) => setNewLogDate(e.target.value)}
                className="min-h-[40px] bg-transparent font-mono text-xs text-[#FFFFFF] focus:outline-none"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Log a milestone hit, lesson learned, or win today..."
              value={newLogNote}
              onChange={(e) => setNewLogNote(e.target.value)}
              className="flex-1 min-h-[42px] px-3.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Log Entry</span>
            </button>
          </form>

          {goal.logs.length === 0 ? (
            <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
              No progress entries logged for this goal yet.
            </div>
          ) : (
            <div className="divide-y divide-[#262626] border border-[#262626]">
              {goal.logs.map((entry) => (
                <div
                  key={entry.id}
                  className="px-4 py-3 bg-[#000000] hover:bg-[#0A0A0A] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-mono text-[11px] text-[#14B8A6]">{entry.date}</div>
                    <p className="text-sm text-[#E5E5E5] leading-[1.6]">{entry.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLog(entry.id)}
                    className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
