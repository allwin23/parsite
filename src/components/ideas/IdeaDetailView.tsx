import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  extractDomainLabel,
  normalizeUrl,
  type IdeaLink,
  type IdeaParagraph,
  type IdeaRecord,
  type IdeaStage,
} from '../../lib/ideasStorage';

interface IdeaDetailViewProps {
  idea: IdeaRecord;
  index: number;
  categories: string[];
  onBack: () => void;
  onUpdate: (updated: IdeaRecord) => void;
  onDelete: (ideaId: string) => void;
}

const STAGE_OPTIONS: { value: IdeaStage; label: string; colorClass: string }[] = [
  { value: 'spark', label: 'Spark', colorClass: 'text-[#FF5500] border-[#FF5500]' },
  { value: 'exploring', label: 'Exploring', colorClass: 'text-[#14B8A6] border-[#14B8A6]' },
  { value: 'building', label: 'Building', colorClass: 'text-[#FFFFFF] border-[#FFFFFF]' },
  { value: 'parked', label: 'Parked', colorClass: 'text-[#8C8C8C] border-[#262626]' },
];

function renderTextWithLinks(text: string): React.ReactNode {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#14B8A6] underline underline-offset-2 hover:text-[#FF5500] break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const IdeaDetailView: React.FC<IdeaDetailViewProps> = ({
  idea,
  index,
  categories,
  onBack,
  onUpdate,
  onDelete,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(idea.title);

  // Add Paragraph form
  const [paraHeading, setParaHeading] = useState('');
  const [paraBody, setParaBody] = useState('');

  // Edit Paragraph inline
  const [editingParaId, setEditingParaId] = useState<string | null>(null);
  const [editParaHeading, setEditParaHeading] = useState('');
  const [editParaBody, setEditParaBody] = useState('');

  // Add Link form
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkNote, setLinkNote] = useState('');

  const [copiedAll, setCopiedAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const indexStr = String(index + 1).padStart(2, '0');
  const stageMeta = STAGE_OPTIONS.find((s) => s.value === idea.stage) || STAGE_OPTIONS[0];

  const categoryChoices = Array.from(
    new Set(['General', ...categories, idea.category].filter((c) => c.trim() !== ''))
  );

  const commitUpdate = (patch: Partial<IdeaRecord>) => {
    onUpdate({
      ...idea,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleDraft.trim();
    if (!trimmed) return;
    commitUpdate({ title: trimmed });
    setIsEditingTitle(false);
  };

  const handleAddParagraph = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = paraBody.trim();
    if (!trimmed) return;

    // Split blank-line separated chunks into distinct paragraph blocks if multiple exist
    const blocks = trimmed
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter((b) => b.length > 0);

    const nowIso = new Date().toISOString();
    const created: IdeaParagraph[] = blocks.map((block, bIdx) => ({
      id: `para-${Date.now() + bIdx}-${Math.random().toString(36).slice(2, 6)}`,
      heading: bIdx === 0 && paraHeading.trim() ? paraHeading.trim() : undefined,
      body: block,
      createdAt: nowIso,
    }));

    commitUpdate({
      paragraphs: [...idea.paragraphs, ...created],
    });
    setParaHeading('');
    setParaBody('');
  };

  const handleStartEditParagraph = (para: IdeaParagraph) => {
    setEditingParaId(para.id);
    setEditParaHeading(para.heading || '');
    setEditParaBody(para.body);
  };

  const handleSaveParagraphEdit = (paraId: string, e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editParaBody.trim();
    if (!trimmed) return;
    commitUpdate({
      paragraphs: idea.paragraphs.map((p) =>
        p.id === paraId
          ? {
              ...p,
              heading: editParaHeading.trim() || undefined,
              body: trimmed,
            }
          : p
      ),
    });
    setEditingParaId(null);
  };

  const handleDeleteParagraph = (paraId: string) => {
    commitUpdate({
      paragraphs: idea.paragraphs.filter((p) => p.id !== paraId),
    });
    if (editingParaId === paraId) setEditingParaId(null);
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUrl(linkUrl);
    if (!normalized) return;

    const entry: IdeaLink = {
      id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: normalized,
      title: linkTitle.trim() || extractDomainLabel(normalized),
      note: linkNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    commitUpdate({
      links: [...idea.links, entry],
    });
    setLinkUrl('');
    setLinkTitle('');
    setLinkNote('');
  };

  const handleDeleteLink = (linkId: string) => {
    commitUpdate({
      links: idea.links.filter((l) => l.id !== linkId),
    });
  };

  const handleCopyIdeaMarkdown = async () => {
    const lines: string[] = [
      `# ${idea.title}`,
      `Category: ${idea.category} | Stage: ${stageMeta.label}`,
      '',
    ];
    idea.paragraphs.forEach((p, idx) => {
      if (p.heading) lines.push(`## ${p.heading}`);
      else lines.push(`### Note ${idx + 1}`);
      lines.push(p.body, '');
    });
    if (idea.links.length > 0) {
      lines.push('## Links');
      idea.links.forEach((l) => {
        lines.push(`- ${l.title}: ${l.url}${l.note ? ` — ${l.note}` : ''}`);
      });
    }
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1500);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-0 z-20 bg-[#000000]/95 border-b border-[#262626] px-4 sm:px-8 lg:px-12 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Back to Ideas</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyIdeaMarkdown}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                  <span className="text-[#14B8A6]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Copy Note</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => commitUpdate({ pinned: !idea.pinned })}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-[2px] text-xs font-medium cursor-pointer ${
                idea.pinned
                  ? 'border-[#FF5500] text-[#FF5500]'
                  : 'border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF]'
              }`}
            >
              <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{idea.pinned ? 'Pinned' : 'Pin'}</span>
            </button>

            {confirmDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDelete(idea.id)}
                  className="min-h-[38px] px-3 py-1.5 bg-[#FF5500] text-[#FFFFFF] text-xs font-semibold rounded-[2px] cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] px-2.5 py-1.5 border border-[#262626] text-xs text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#FF5500] text-xs text-[#8C8C8C] hover:text-[#FF5500] rounded-[2px] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden sm:inline">Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-8">
        {/* Idea Header & Metadata */}
        <section className="border border-[#262626] bg-[#0A0A0A] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">
                IDEA #{indexStr}
              </span>
              <span className={`px-2 py-0.5 text-[11px] font-mono border rounded-[2px] ${stageMeta.colorClass}`}>
                {stageMeta.label.toUpperCase()}
              </span>
            </div>

            <span className="font-mono text-[11px] text-[#8C8C8C]">
              Updated {idea.updatedAt.slice(0, 10)}
            </span>
          </div>

          {isEditingTitle ? (
            <form onSubmit={handleSaveTitle} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                autoFocus
                required
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="flex-1 px-3 py-2 text-lg sm:text-xl font-bold bg-[#000000] border border-[#14B8A6] rounded-[2px] text-[#FFFFFF] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingTitle(false);
                    setTitleDraft(idea.title);
                  }}
                  className="min-h-[40px] px-3 py-2 border border-[#262626] text-xs text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em] leading-[1.2]">
                {idea.title}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(idea.title);
                  setIsEditingTitle(true);
                }}
                className="p-2 border border-[#262626] hover:border-[#14B8A6] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer shrink-0"
                title="Edit title"
              >
                <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {/* Category & Stage Controls */}
          <div className="pt-4 border-t border-[#262626] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center justify-between gap-3 px-3 py-2 bg-[#000000] border border-[#262626] rounded-[2px]">
              <span className="text-xs text-[#8C8C8C]">Category</span>
              <select
                value={idea.category}
                onChange={(e) => commitUpdate({ category: e.target.value })}
                className="bg-transparent text-xs font-medium text-[#14B8A6] focus:outline-none cursor-pointer text-right"
              >
                {categoryChoices.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#000000] text-[#FFFFFF]">
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3 px-3 py-2 bg-[#000000] border border-[#262626] rounded-[2px]">
              <span className="text-xs text-[#8C8C8C]">Stage</span>
              <select
                value={idea.stage}
                onChange={(e) => commitUpdate({ stage: e.target.value as IdeaStage })}
                className="bg-transparent text-xs font-medium text-[#FFFFFF] focus:outline-none cursor-pointer text-right"
              >
                {STAGE_OPTIONS.map((st) => (
                  <option key={st.value} value={st.value} className="bg-[#000000] text-[#FFFFFF]">
                    {st.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* SECTION 01: Paragraphs & Notes */}
        <section className="border border-[#262626] bg-[#000000]">
          <div className="px-5 sm:px-6 py-4 border-b border-[#262626] flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
                <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                  Paragraphs &amp; Notes
                </h2>
              </div>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Write out your thoughts in sections or paragraphs. URLs inside text become clickable automatically.
              </p>
            </div>
            <span className="font-mono text-xs text-[#8C8C8C] shrink-0">
              {idea.paragraphs.length} {idea.paragraphs.length === 1 ? 'para' : 'paras'}
            </span>
          </div>

          <div className="divide-y divide-[#262626]">
            {idea.paragraphs.length === 0 ? (
              <div className="p-6 text-xs text-[#8C8C8C]">
                No paragraphs written for this idea yet. Start writing below.
              </div>
            ) : (
              idea.paragraphs.map((para, pIdx) => {
                const isEditing = editingParaId === para.id;
                return (
                  <div key={para.id} className="p-5 sm:p-6 bg-[#000000]">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveParagraphEdit(para.id, e)}
                        className="space-y-3"
                      >
                        <input
                          type="text"
                          placeholder="Optional section heading..."
                          value={editParaHeading}
                          onChange={(e) => setEditParaHeading(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-semibold bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                        />
                        <textarea
                          rows={4}
                          required
                          value={editParaBody}
                          onChange={(e) => setEditParaBody(e.target.value)}
                          className="w-full p-3 text-sm bg-[#0A0A0A] border border-[#14B8A6] rounded-[2px] text-[#E5E5E5] focus:outline-none leading-[1.7]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingParaId(null)}
                            className="px-3 py-1.5 text-xs border border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                          >
                            Save Paragraph
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#FF5500]">
                              ¶{String(pIdx + 1).padStart(2, '0')}
                            </span>
                            {para.heading && (
                              <h3 className="text-sm font-bold text-[#FFFFFF]">
                                {para.heading}
                              </h3>
                            )}
                          </div>
                          <p className="text-sm text-[#E5E5E5] leading-[1.75] whitespace-pre-wrap break-words max-w-[75ch]">
                            {renderTextWithLinks(para.body)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditParagraph(para)}
                            className="p-2 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                            title="Edit paragraph"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteParagraph(para.id)}
                            className="p-2 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                            title="Delete paragraph"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Add Paragraph Form */}
            <form onSubmit={handleAddParagraph} className="p-5 sm:p-6 bg-[#0A0A0A] space-y-3">
              <div className="text-xs font-semibold text-[#FFFFFF]">
                Add Paragraph / Section
              </div>
              <input
                type="text"
                placeholder="Subheading / section label (optional, e.g. How it works, Why now, Revenue)..."
                value={paraHeading}
                onChange={(e) => setParaHeading(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <textarea
                rows={4}
                required
                placeholder="Write a paragraph (leave a blank line between chunks to add multiple paragraphs at once)..."
                value={paraBody}
                onChange={(e) => setParaBody(e.target.value)}
                className="w-full p-3 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.7]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Add Paragraph</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* SECTION 02: Reference Links */}
        <section className="border border-[#262626] bg-[#000000]">
          <div className="px-5 sm:px-6 py-4 border-b border-[#262626] flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">02</span>
                <Link2 className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
                <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                  Links &amp; References
                </h2>
              </div>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Save articles, repos, videos, tools, or inspiration URLs attached to this idea.
              </p>
            </div>
            <span className="font-mono text-xs text-[#8C8C8C] shrink-0">
              {idea.links.length} {idea.links.length === 1 ? 'link' : 'links'}
            </span>
          </div>

          <div className="divide-y divide-[#262626]">
            {idea.links.length === 0 ? (
              <div className="p-6 text-xs text-[#8C8C8C]">
                No links attached yet. Add URLs below whenever you collect references.
              </div>
            ) : (
              idea.links.map((link) => (
                <div
                  key={link.id}
                  className="px-5 sm:px-6 py-4 bg-[#000000] hover:bg-[#0A0A0A] flex items-start justify-between gap-4 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FFFFFF] hover:text-[#14B8A6] transition-colors break-words"
                      >
                        <span>{link.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
                      </a>
                      <span className="font-mono text-[10px] text-[#8C8C8C] border border-[#262626] px-1.5 py-0.5 rounded-[2px]">
                        {extractDomainLabel(link.url)}
                      </span>
                    </div>

                    <p className="font-mono text-[11px] text-[#8C8C8C] truncate">
                      {link.url}
                    </p>

                    {link.note && (
                      <p className="text-xs text-[#E5E5E5] leading-[1.6] pt-0.5">
                        {link.note}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteLink(link.id)}
                    className="p-2 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                    title="Remove link"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))
            )}

            {/* Add Link Form */}
            <form onSubmit={handleAddLink} className="p-5 sm:p-6 bg-[#0A0A0A] space-y-3">
              <div className="text-xs font-semibold text-[#FFFFFF]">
                Attach a Link
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="URL * (e.g. https://github.com/...)"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <input
                  type="text"
                  placeholder="Link title / label (optional)"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Why this link matters for the idea (optional note)..."
                  value={linkNote}
                  onChange={(e) => setLinkNote(e.target.value)}
                  className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Add Link</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
};
