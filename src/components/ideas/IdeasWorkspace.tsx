import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  Lightbulb,
  Link2,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  extractDomainLabel,
  loadIdeasData,
  normalizeUrl,
  saveIdeasData,
  syncIdeasWorkspace,
  type IdeaLink,
  type IdeaParagraph,
  type IdeaRecord,
  type IdeasData,
  type IdeaStage,
} from '../../lib/ideasStorage';
import { getLocalDateString } from '../../lib/parsaveStorage';
import { IdeaDetailView } from './IdeaDetailView';

const STAGE_LABELS: Record<IdeaStage, string> = {
  spark: 'Spark',
  exploring: 'Exploring',
  building: 'Building',
  parked: 'Parked',
};

export const IdeasWorkspace: React.FC = () => {
  const [data, setData] = useState<IdeasData>(() => loadIdeasData());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeIdeaId, setActiveIdeaId] = useState<string | null>(null);

  // Category creator
  const [newCategoryInput, setNewCategoryInput] = useState<string>('');

  // New Idea form
  const [isIdeaFormOpen, setIsIdeaFormOpen] = useState<boolean>(false);
  const [ideaTitle, setIdeaTitle] = useState<string>('');
  const [ideaCategory, setIdeaCategory] = useState<string>(() =>
    data.categories.length > 0 ? data.categories[0] : ''
  );
  const [ideaStage, setIdeaStage] = useState<IdeaStage>('spark');
  const [ideaParagraphsText, setIdeaParagraphsText] = useState<string>('');
  const [ideaLinksText, setIdeaLinksText] = useState<string>('');
  const [ideaPinned, setIdeaPinned] = useState<boolean>(false);

  const [exportedJson, setExportedJson] = useState<boolean>(false);

  useEffect(() => {
    saveIdeasData(data);
  }, [data]);

  useEffect(() => {
    void syncIdeasWorkspace(setData);
  }, []);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.ideas]
      .filter((idea) => {
        if (selectedCategory !== 'all' && idea.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        const inTitle = idea.title.toLowerCase().includes(q);
        const inCategory = idea.category.toLowerCase().includes(q);
        const inParas = idea.paragraphs.some(
          (p) =>
            p.body.toLowerCase().includes(q) ||
            (p.heading && p.heading.toLowerCase().includes(q))
        );
        const inLinks = idea.links.some(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.url.toLowerCase().includes(q) ||
            (l.note && l.note.toLowerCase().includes(q))
        );
        return inTitle || inCategory || inParas || inLinks;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [data.ideas, selectedCategory, searchQuery]);

  const activeIdea = useMemo(
    () => data.ideas.find((i) => i.id === activeIdeaId) || null,
    [data.ideas, activeIdeaId]
  );

  const activeIdeaIndex = useMemo(
    () => data.ideas.findIndex((i) => i.id === activeIdeaId),
    [data.ideas, activeIdeaId]
  );

  if (activeIdea) {
    return (
      <IdeaDetailView
        idea={activeIdea}
        index={activeIdeaIndex >= 0 ? activeIdeaIndex : 0}
        categories={data.categories}
        onBack={() => setActiveIdeaId(null)}
        onUpdate={(updated) => {
          setData((prev) => {
            const hasCat = prev.categories.includes(updated.category);
            return {
              ...prev,
              categories:
                updated.category && updated.category !== 'General' && !hasCat
                  ? [...prev.categories, updated.category]
                  : prev.categories,
              ideas: prev.ideas.map((i) => (i.id === updated.id ? updated : i)),
            };
          });
        }}
        onDelete={(ideaId) => {
          setData((prev) => ({
            ...prev,
            ideas: prev.ideas.filter((i) => i.id !== ideaId),
          }));
          setActiveIdeaId(null);
        }}
      />
    );
  }

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;

    setData((prev) => {
      const exists = prev.categories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return { ...prev, categories: [...prev.categories, trimmed] };
    });
    setSelectedCategory(trimmed);
    setIdeaCategory(trimmed);
    setNewCategoryInput('');
  };

  const handleDeleteCategory = (cat: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== cat),
      ideas: prev.ideas.map((idea) =>
        idea.category === cat ? { ...idea, category: 'General' } : idea
      ),
    }));
    if (selectedCategory === cat) setSelectedCategory('all');
    if (ideaCategory === cat) setIdeaCategory('');
  };

  const createIdeaRecord = (): IdeaRecord | null => {
    const titleTrimmed = ideaTitle.trim();
    if (!titleTrimmed) return null;

    const categoryTrimmed =
      ideaCategory.trim() ||
      (selectedCategory !== 'all' ? selectedCategory : 'General');

    const nowIso = new Date().toISOString();

    const paraBlocks = ideaParagraphsText
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter((b) => b.length > 0);

    const paragraphs: IdeaParagraph[] = paraBlocks.map((body, idx) => ({
      id: `para-${Date.now() + idx}-${Math.random().toString(36).slice(2, 6)}`,
      body,
      createdAt: nowIso,
    }));

    const linkLines = ideaLinksText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const links: IdeaLink[] = linkLines
      .map((raw, idx) => {
        const url = normalizeUrl(raw);
        if (!url) return null;
        return {
          id: `lnk-${Date.now() + idx}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          title: extractDomainLabel(url),
          createdAt: nowIso,
        };
      })
      .filter((l): l is IdeaLink => l !== null);

    const newIdea: IdeaRecord = {
      id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: titleTrimmed,
      category: categoryTrimmed,
      stage: ideaStage,
      pinned: ideaPinned,
      paragraphs,
      links,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setData((prev) => {
      const catExists =
        categoryTrimmed === 'General' ||
        prev.categories.some(
          (c) => c.toLowerCase() === categoryTrimmed.toLowerCase()
        );
      return {
        categories: catExists
          ? prev.categories
          : [...prev.categories, categoryTrimmed],
        ideas: [newIdea, ...prev.ideas],
      };
    });

    setIdeaTitle('');
    setIdeaParagraphsText('');
    setIdeaLinksText('');
    setIdeaPinned(false);
    setIdeaStage('spark');
    setIsIdeaFormOpen(false);
    return newIdea;
  };

  const handleCreateIdeaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createIdeaRecord();
  };

  const handleCreateAndOpen = () => {
    const created = createIdeaRecord();
    if (created) {
      setActiveIdeaId(created.id);
    }
  };

  const handleTogglePinIdea = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setData((prev) => ({
      ...prev,
      ideas: prev.ideas.map((i) =>
        i.id === id ? { ...i, pinned: !i.pinned } : i
      ),
    }));
  };

  const handleDeleteIdea = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setData((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((i) => i.id !== id),
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ideas-vault-${getLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedJson(true);
    setTimeout(() => setExportedJson(false), 1500);
  };

  const allCategoryChips = Array.from(
    new Set([
      ...data.categories,
      ...data.ideas.map((i) => i.category).filter((c) => c.trim() !== ''),
    ])
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Page Header */}
      <header className="border-b border-[#262626] bg-[#000000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-4 sm:space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[#FF5500]" />
                <span className="text-xs font-medium text-[#8C8C8C]">
                  Idea Notebook &amp; Sparks
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em]">
                Ideas
              </h1>
              <p className="text-sm text-[#8C8C8C] max-w-[65ch]">
                Create your own categories, capture raw ideas, and build each one out with paragraphs and reference links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsIdeaFormOpen(!isIdeaFormOpen)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>{isIdeaFormOpen ? 'Close' : 'New Idea'}</span>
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

          {/* Search & Category Management Bar */}
          <div className="pt-5 border-t border-[#262626] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 relative">
              <Search
                className="w-4 h-4 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="text"
                placeholder="Search ideas, paragraphs, or links..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[40px] pl-9 pr-8 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>

            <form
              onSubmit={handleAddCategory}
              className="lg:col-span-7 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Create a category (e.g. SaaS, Content, Health, Finance)..."
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Add Category</span>
              </button>
            </form>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-[2px] border transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                  : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
              }`}
            >
              All Ideas ({data.ideas.length})
            </button>

            {allCategoryChips.map((cat) => {
              const count = data.ideas.filter((i) => i.category === cat).length;
              const isActive = selectedCategory === cat;
              return (
                <div
                  key={cat}
                  className={`inline-flex items-center rounded-[2px] border transition-colors ${
                    isActive
                      ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                      : 'bg-[#000000] text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setIdeaCategory(cat);
                    }}
                    className="min-h-[34px] pl-3 pr-2 text-xs cursor-pointer"
                  >
                    {cat} ({count})
                  </button>
                  {data.categories.includes(cat) && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCategory(cat, e)}
                      className={`pr-2 pl-1 py-1 text-xs cursor-pointer ${
                        isActive
                          ? 'text-[#000000]/70 hover:text-[#FF5500]'
                          : 'text-[#8C8C8C] hover:text-[#FF5500]'
                      }`}
                      title={`Delete category "${cat}"`}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-8 lg:px-12 py-4 sm:py-8 space-y-5 sm:space-y-8">
        {/* New Idea Capture Form */}
        {isIdeaFormOpen && (
          <form
            onSubmit={handleCreateIdeaSubmit}
            className="border border-[#FFFFFF] bg-[#0A0A0A] p-5 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#262626]">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
                <h2 className="text-base font-bold text-[#FFFFFF]">
                  Capture New Idea
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsIdeaFormOpen(false)}
                className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6">
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Idea Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Offline-first habit tracker for night shifts..."
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Category (pick or type new)
                </label>
                <input
                  type="text"
                  list="idea-categories-list"
                  placeholder="e.g. SaaS, Writing, General"
                  value={ideaCategory}
                  onChange={(e) => setIdeaCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <datalist id="idea-categories-list">
                  {allCategoryChips.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Stage
                </label>
                <select
                  value={ideaStage}
                  onChange={(e) => setIdeaStage(e.target.value as IdeaStage)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                >
                  <option value="spark">Spark</option>
                  <option value="exploring">Exploring</option>
                  <option value="building">Building</option>
                  <option value="parked">Parked</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7">
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Paragraphs &amp; Thoughts (leave a blank line to create separate paragraphs)
                </label>
                <textarea
                  rows={4}
                  placeholder="Write out how the idea works, why it's interesting, problems it solves...

Leave an empty line to start a second paragraph."
                  value={ideaParagraphsText}
                  onChange={(e) => setIdeaParagraphsText(e.target.value)}
                  className="w-full p-3 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.65]"
                />
              </div>

              <div className="lg:col-span-5">
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Reference Links (optional, one URL per line)
                </label>
                <textarea
                  rows={4}
                  placeholder="https://example.com/inspiration
https://github.com/..."
                  value={ideaLinksText}
                  onChange={(e) => setIdeaLinksText(e.target.value)}
                  className="w-full p-3 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.65]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#E5E5E5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ideaPinned}
                  onChange={(e) => setIdeaPinned(e.target.checked)}
                  className="accent-[#FF5500]"
                />
                <span>Pin this idea to top</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCreateAndOpen}
                  disabled={!ideaTitle.trim()}
                  className="min-h-[42px] px-4 py-2 border border-[#262626] hover:border-[#14B8A6] disabled:opacity-40 text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  Save &amp; Open Detail
                </button>
                <button
                  type="submit"
                  disabled={!ideaTitle.trim()}
                  className="min-h-[42px] px-5 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
                >
                  Save Idea
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Ideas Grid */}
        {filteredIdeas.length === 0 ? (
          <div className="border border-[#262626] bg-[#000000] p-8 sm:p-12 max-w-xl mx-auto text-left space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#FF5500]">
              <Lightbulb className="w-4 h-4" strokeWidth={1.5} />
              <span>{data.ideas.length === 0 ? 'Empty Idea Vault' : 'No Matching Ideas'}</span>
            </div>
            <h3 className="text-xl font-bold text-[#FFFFFF]">
              {data.ideas.length === 0
                ? 'No ideas captured yet'
                : 'No ideas match your current filter'}
            </h3>
            <p className="text-xs sm:text-sm text-[#8C8C8C] leading-[1.65]">
              {data.ideas.length === 0
                ? 'Create categories above and click "New Idea" to store thoughts, full multi-paragraph notes, and links.'
                : 'Try another category or clear your search filter.'}
            </p>
            {data.ideas.length === 0 && (
              <button
                type="button"
                onClick={() => setIsIdeaFormOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add First Idea</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
            {filteredIdeas.map((idea, idx) => {
              const indexStr = String(idx + 1).padStart(2, '0');
              const firstPara = idea.paragraphs[0];
              return (
                <article
                  key={idea.id}
                  onClick={() => setActiveIdeaId(idea.id)}
                  className="group bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer transition-colors"
                >
                  <div className="space-y-3">
                    {/* Top Meta Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#FF5500]">
                          {indexStr}
                        </span>
                        <span className="px-2 py-0.5 text-[11px] font-medium text-[#14B8A6] border border-[#262626] rounded-[2px] truncate">
                          {idea.category}
                        </span>
                        <span className="font-mono text-[10px] text-[#8C8C8C] uppercase">
                          {STAGE_LABELS[idea.stage]}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleTogglePinIdea(idea.id, e)}
                          className={`p-1.5 rounded-[2px] cursor-pointer ${
                            idea.pinned
                              ? 'text-[#FF5500]'
                              : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                          }`}
                          title={idea.pinned ? 'Unpin idea' : 'Pin idea'}
                        >
                          <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteIdea(idea.id, e)}
                          className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                          title="Delete idea"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-base sm:text-lg font-bold text-[#FFFFFF] leading-[1.3] group-hover:text-[#FF5500] transition-colors">
                      {idea.title}
                    </h3>

                    {/* Excerpt */}
                    {firstPara ? (
                      <p className="text-xs sm:text-sm text-[#8C8C8C] leading-[1.6] line-clamp-3">
                        {firstPara.heading ? `${firstPara.heading}: ` : ''}
                        {firstPara.body}
                      </p>
                    ) : (
                      <p className="text-xs text-[#8C8C8C] italic">
                        No paragraphs yet — click to write notes or add links.
                      </p>
                    )}
                  </div>

                  {/* Footer Counts */}
                  <div className="pt-4 border-t border-[#262626] flex items-center justify-between gap-3 text-[11px] font-mono text-[#8C8C8C]">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3 h-3 text-[#FF5500]" strokeWidth={1.5} />
                        <span>{idea.paragraphs.length} paras</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Link2 className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
                        <span>{idea.links.length} links</span>
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[#FFFFFF] group-hover:text-[#14B8A6]">
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
