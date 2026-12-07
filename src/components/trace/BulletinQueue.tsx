import React, { useState } from 'react';
import {
  ListOrdered,
  Copy,
  Check,
  Pencil,
  Trash2,
  Plus,
  X,
  Maximize2,
  Terminal,
} from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import type { TraceBulletinItem } from '../../types/database';

interface PromptModalState {
  title: string;
  badge: string;
  prompt: string;
  isInitial?: boolean;
  item?: TraceBulletinItem;
}

export const BulletinQueue: React.FC = () => {
  const {
    bulletinItems,
    copyBulletinItem,
    updateBulletinItem,
    deleteBulletinItem,
    saveToBulletin,
    activeSession,
  } = useTraceAssist();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalCopied, setModalCopied] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [activeModal, setActiveModal] = useState<PromptModalState | null>(null);

  if (!activeSession) return null;

  const handleCopyBulletin = async (item: TraceBulletinItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    await copyBulletinItem(item);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCopyInitialPrompt = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    await navigator.clipboard.writeText(activeSession.initial_prompt);
    setCopiedId('initial');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleModalCopy = async () => {
    if (!activeModal) return;
    if (activeModal.isInitial) {
      await navigator.clipboard.writeText(activeModal.prompt);
    } else if (activeModal.item) {
      await copyBulletinItem(activeModal.item);
    } else {
      await navigator.clipboard.writeText(activeModal.prompt);
    }
    setModalCopied(true);
    setTimeout(() => setModalCopied(false), 1500);
  };

  const handleStartEdit = (item: TraceBulletinItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditText(item.prompt_text);
  };

  const handleSaveEdit = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editText.trim()) {
      await updateBulletinItem(id, editText.trim());
    }
    setEditingId(null);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteBulletinItem(id);
    if (activeModal?.item?.id === id) {
      setActiveModal(null);
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    await saveToBulletin(customPrompt.trim());
    setCustomPrompt('');
    setIsAddingCustom(false);
  };

  const subsequentTurns = bulletinItems.filter(
    (item) => item.prompt_text.trim() !== activeSession.initial_prompt.trim()
  );

  const totalQueued = 1 + subsequentTurns.length;

  return (
    <>
      <div className="bg-[#000000] border-b border-[#262626] p-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <ListOrdered className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
            <span className="text-xs font-semibold text-[#FFFFFF]">
              Turn Bulletin Queue
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 border border-[#262626] text-[#FF5500] rounded-[2px]">
              {totalQueued}
            </span>
            <span className="hidden sm:inline text-xs text-[#8C8C8C]">
              — Click any card to inspect full prompt
            </span>
          </div>

          <button
            onClick={() => setIsAddingCustom(!isAddingCustom)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#FFFFFF] hover:text-[#14B8A6] border border-[#262626] hover:border-[#14B8A6] px-2.5 py-1 rounded-[2px] transition-colors duration-150 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Add Turn</span>
          </button>
        </div>

        {/* Inline Quick Add Form */}
        {isAddingCustom && (
          <form onSubmit={handleAddCustom} className="mb-3 flex items-center gap-2">
            <input
              type="text"
              required
              autoFocus
              placeholder="Queue a prompt for the upcoming turn..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setIsAddingCustom(false)}
              className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </form>
        )}

        {/* Bulletin Cards Strip */}
        <div className="flex items-stretch gap-3 overflow-x-auto pb-1 scrollbar-none">
          {/* Card #1: Turn 1 Initial Prompt */}
          <div
            onClick={() =>
              setActiveModal({
                title: `Turn 1: Initial Task Prompt`,
                badge: `${activeSession.task_name} (Turn 1)`,
                prompt: activeSession.initial_prompt,
                isInitial: true,
              })
            }
            className="group shrink-0 w-72 sm:w-80 p-3.5 rounded-[2px] border border-[#FFFFFF] bg-[#0A0A0A] hover:border-[#14B8A6] transition-colors duration-150 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#FF5500]">
                    01
                  </span>
                  <span className="text-xs font-medium text-[#FFFFFF]">
                    Initial Prompt
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-medium text-[#14B8A6]">
                  <Maximize2 className="w-3 h-3" strokeWidth={1.5} />
                  <span>Open</span>
                </div>
              </div>

              <p className="text-[13px] line-clamp-3 leading-[1.55] mb-3 text-[#E5E5E5]">
                {activeSession.initial_prompt}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[#262626] flex items-center justify-between">
              <span className="text-[11px] text-[#8C8C8C]">Turn 1</span>

              <button
                type="button"
                onClick={handleCopyInitialPrompt}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  copiedId === 'initial'
                    ? 'bg-[#14B8A6] text-[#000000]'
                    : 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
                }`}
              >
                {copiedId === 'initial' ? (
                  <>
                    <Check className="w-3 h-3" strokeWidth={2} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" strokeWidth={1.5} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Cards #2+: Pre-generated turn prompts */}
          {subsequentTurns.map((item, idx) => {
            const isCopied = copiedId === item.id;
            const isEditing = editingId === item.id;
            const turnNumber = idx + 2;

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!isEditing) {
                    setActiveModal({
                      title: `Turn ${turnNumber} Prompt`,
                      badge: item.is_used ? 'Used' : 'Ready',
                      prompt: item.prompt_text,
                      item,
                    });
                  }
                }}
                className={`group shrink-0 w-72 sm:w-80 p-3.5 rounded-[2px] border transition-colors duration-150 flex flex-col justify-between cursor-pointer ${
                  item.is_used
                    ? 'bg-[#000000] border-[#262626] opacity-60'
                    : 'bg-[#000000] border-[#262626] hover:bg-[#0A0A0A] hover:border-[#14B8A6]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#FF5500]">
                        {String(turnNumber).padStart(2, '0')}
                      </span>
                      {item.is_used ? (
                        <span className="text-[11px] font-medium text-[#8C8C8C] flex items-center gap-1">
                          <Check className="w-3 h-3" strokeWidth={1.5} />
                          <span>Used</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#8C8C8C]">
                          Turn {turnNumber}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveModal({
                            title: `Turn ${turnNumber} Prompt`,
                            badge: item.is_used ? 'Used' : 'Ready',
                            prompt: item.prompt_text,
                            item,
                          });
                        }}
                        className="p-1 text-[#8C8C8C] hover:text-[#14B8A6]"
                        title="View full prompt"
                      >
                        <Maximize2 className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleStartEdit(item, e)}
                        className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF]"
                        title="Edit prompt text"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item.id, e)}
                        className="p-1 text-[#8C8C8C] hover:text-[#FF5500]"
                        title="Delete from bulletin"
                      >
                        <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 mb-2" onClick={(e) => e.stopPropagation()}>
                      <textarea
                        rows={3}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full p-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2 py-0.5 text-xs text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleSaveEdit(item.id, e)}
                          className="px-2.5 py-0.5 text-xs font-semibold bg-[#FFFFFF] text-[#000000] rounded-[2px] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p
                      className={`text-[13px] line-clamp-3 leading-[1.55] mb-3 ${
                        item.is_used ? 'line-through text-[#8C8C8C]' : 'text-[#E5E5E5]'
                      }`}
                    >
                      {item.prompt_text}
                    </p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#262626] flex items-center justify-between">
                  <span className="text-[11px] text-[#8C8C8C]">1-click steer</span>

                  <button
                    type="button"
                    onClick={(e) => handleCopyBulletin(item, e)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      isCopied
                        ? 'bg-[#14B8A6] text-[#000000]'
                        : item.is_used
                        ? 'border border-[#262626] text-[#E5E5E5] hover:border-[#FFFFFF]'
                        : 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3" strokeWidth={2} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" strokeWidth={1.5} />
                        <span>{item.is_used ? 'Copy again' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pop Card Modal to View Full Prompt */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Terminal className="w-4 h-4 text-[#FF5500] shrink-0" strokeWidth={1.5} />
                <div className="min-w-0">
                  <h3 className="font-bold text-[#FFFFFF] text-sm truncate">
                    {activeModal.title}
                  </h3>
                  <span className="text-xs text-[#14B8A6]">{activeModal.badge}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#000000]">
              <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#262626] text-xs text-[#8C8C8C]">
                  <span>Full Prompt Text</span>
                  <span className="font-mono">
                    {activeModal.prompt.length} chars ·{' '}
                    {activeModal.prompt.split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>
                <pre className="font-sans text-sm text-[#E5E5E5] whitespace-pre-wrap leading-[1.65] select-all">
                  {activeModal.prompt}
                </pre>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-[#262626] bg-[#0A0A0A] flex items-center justify-between gap-3">
              <span className="text-xs text-[#8C8C8C]">Click text to select all</span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleModalCopy}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer ${
                    modalCopied
                      ? 'bg-[#14B8A6] text-[#000000]'
                      : 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
                  }`}
                >
                  {modalCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Copy Full Prompt</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
