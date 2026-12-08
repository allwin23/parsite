import React, { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Check,
  Send,
  Plus,
  BookmarkPlus,
  Terminal,
  Sliders,
  Loader2,
  BookmarkCheck,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import { BulletinQueue } from './BulletinQueue';
import type { TraceSessionStatus } from '../../types/database';

export interface SteeringTemplate {
  id: string;
  name: string;
  prompt: string;
}

const DEFAULT_TEMPLATES: SteeringTemplate[] = [
  {
    id: 'tpl-1',
    name: 'Follow-up & Inspect',
    prompt:
      'CLI is still running / took a different path — generate a realistic follow-up turn to inspect & verify',
  },
  {
    id: 'tpl-2',
    name: 'Debug Error Steering',
    prompt:
      'Agent hit an error (paste below) — write a concise steering prompt to debug without giving away the answer',
  },
  {
    id: 'tpl-3',
    name: 'Edge Cases & Tests',
    prompt: 'Ask the agent to check edge cases and run tests before wrapping up',
  },
  {
    id: 'tpl-4',
    name: 'Queue 3 Turn Prompts',
    prompt: 'Generate 3 sequential follow-up turn prompts I can queue in my bulletin',
  },
];

const TEMPLATES_STORAGE_KEY = 'promptvault_steering_templates';

export const ChatPane: React.FC = () => {
  const {
    activeSession,
    activeDay,
    messages,
    isGeneratingTurn,
    sendTurnMessage,
    saveToBulletin,
    updateSessionStatus,
    setIsProjectPromptModalOpen,
  } = useTraceAssist();

  const [inputPrompt, setInputPrompt] = useState('');
  const [copiedInitial, setCopiedInitial] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [savedMsgId, setSavedMsgId] = useState<string | null>(null);

  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [templates, setTemplates] = useState<SteeringTemplate[]>(() => {
    try {
      const stored = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.map((item, idx) => {
            if (typeof item === 'string') {
              return {
                id: `tpl-${Date.now()}-${idx}`,
                name: item.length > 28 ? item.slice(0, 28) + '...' : item,
                prompt: item,
              };
            }
            return item;
          });
        }
      }
      return DEFAULT_TEMPLATES;
    } catch {
      return DEFAULT_TEMPLATES;
    }
  });

  const [editorModal, setEditorModal] = useState<{
    isOpen: boolean;
    template: SteeringTemplate | null;
    name: string;
    prompt: string;
  }>({
    isOpen: false,
    template: null,
    name: '',
    prompt: '',
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGeneratingTurn]);

  if (!activeSession) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-16 bg-[#000000]">
        <div className="w-full border border-[#262626] p-8 sm:p-10 max-w-md">
          <div className="flex items-center gap-2 text-xs font-medium text-[#FF5500] mb-3">
            <Terminal className="w-4 h-4" strokeWidth={1.5} />
            <span>No active session</span>
          </div>
          <h3 className="text-xl font-bold text-[#FFFFFF] mb-2">
            No Session Selected
          </h3>
          <p className="text-sm text-[#8C8C8C] leading-[1.65]">
            Select a session from the left sidebar or launch tasks using Batch JSON.
          </p>
        </div>
      </div>
    );
  }

  const handleCopyInitialPrompt = async () => {
    await navigator.clipboard.writeText(activeSession.initial_prompt);
    setCopiedInitial(true);
    setTimeout(() => setCopiedInitial(false), 1500);
  };

  const handleCopyAssistantMessage = async (msgId: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 1500);
  };

  const handleSaveMessageToBulletin = async (msgId: string, content: string) => {
    await saveToBulletin(content);
    setSavedMsgId(msgId);
    setTimeout(() => setSavedMsgId(null), 1500);
  };

  const handleSelectTemplate = (tpl: SteeringTemplate) => {
    setInputPrompt(tpl.prompt);
    setIsTemplateMenuOpen(false);
  };

  const handleOpenAddTemplate = () => {
    setEditorModal({
      isOpen: true,
      template: null,
      name: '',
      prompt: '',
    });
  };

  const handleOpenEditTemplate = (tpl: SteeringTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditorModal({
      isOpen: true,
      template: tpl,
      name: tpl.name,
      prompt: tpl.prompt,
    });
  };

  const handleDeleteTemplate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = templates.filter((t) => t.id !== id);
    setTemplates(next);
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorModal.name.trim() || !editorModal.prompt.trim()) return;

    let next: SteeringTemplate[];
    if (editorModal.template) {
      next = templates.map((t) =>
        t.id === editorModal.template?.id
          ? { ...t, name: editorModal.name.trim(), prompt: editorModal.prompt.trim() }
          : t
      );
    } else {
      const created: SteeringTemplate = {
        id: `tpl-${Date.now()}`,
        name: editorModal.name.trim(),
        prompt: editorModal.prompt.trim(),
      };
      next = [...templates, created];
      setInputPrompt(created.prompt);
      setIsTemplateMenuOpen(false);
    }

    setTemplates(next);
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    setEditorModal({ isOpen: false, template: null, name: '', prompt: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim() || isGeneratingTurn) return;
    const toSend = inputPrompt.trim();
    setInputPrompt('');
    await sendTurnMessage(toSend);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#000000]">
      {/* 1. Task Header */}
      <div className="bg-[#000000] border-b border-[#262626] px-4 sm:px-6 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Terminal className="w-4 h-4 text-[#FF5500] shrink-0" strokeWidth={1.5} />
          <div className="min-w-0 flex items-center gap-3">
            <h2 className="text-sm font-bold text-[#FFFFFF] truncate">
              {activeSession.task_name}
            </h2>
            <select
              value={activeSession.status}
              onChange={(e) =>
                updateSessionStatus(activeSession.id, e.target.value as TraceSessionStatus)
              }
              className="text-xs font-medium py-0.5 px-2 rounded-[2px] bg-[#0A0A0A] border border-[#262626] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6] cursor-pointer"
            >
              <option value="warming">Warming</option>
              <option value="ready">Ready</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsProjectPromptModalOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer ${
              activeDay?.system_prompt
                ? 'border-[#14B8A6] text-[#14B8A6] bg-[#0A0A0A]'
                : 'border-[#262626] bg-[#000000] text-[#E5E5E5] hover:border-[#14B8A6]'
            }`}
            title={`Folder System Instruction (${activeDay?.system_prompt ? 'Custom' : 'Global Default'})`}
          >
            <Sliders className="w-3 h-3" strokeWidth={1.5} />
            <span>Prompt: {activeDay?.system_prompt ? 'Custom' : 'Default'}</span>
          </button>

          <button
            onClick={handleCopyInitialPrompt}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer ${
              copiedInitial
                ? 'bg-[#14B8A6] text-[#000000]'
                : 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
            }`}
            title="Copy initial task prompt"
          >
            {copiedInitial ? (
              <>
                <Check className="w-3 h-3" strokeWidth={2} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" strokeWidth={1.5} />
                <span>Copy Prompt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Pre-Generated Turn Bulletin Queue Strip */}
      <BulletinQueue />

      {/* 3. Turn-by-Turn Chat Message Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-5">
        {messages.length === 0 ? (
          <div className="py-10 px-6 border border-[#262626] max-w-md">
            <span className="text-xs font-medium text-[#FF5500]">
              Empty stream
            </span>
            <p className="font-semibold text-sm text-[#FFFFFF] mt-1.5">
              No turn history yet
            </p>
            <p className="text-xs text-[#8C8C8C] mt-1 leading-[1.65]">
              Choose a quick steering template or enter a prompt below to generate the next turn.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isCopied = copiedMsgId === msg.id;
            const isSaved = savedMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`w-full max-w-2xl rounded-[2px] p-5 border ${
                    isUser
                      ? 'bg-[#0A0A0A] border-[#262626]'
                      : 'bg-[#000000] border-[#262626]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 pb-2.5 mb-3 border-b border-[#262626]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#FF5500]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isUser ? 'text-[#8C8C8C]' : 'text-[#14B8A6]'
                        }`}
                      >
                        {isUser ? 'User Turn' : 'Gemini Steering Prompt'}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#8C8C8C] font-mono">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="text-sm text-[#E5E5E5] leading-[1.65] whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>

                  {!isUser && (
                    <div className="mt-4 pt-3 border-t border-[#262626] flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleSaveMessageToBulletin(msg.id, msg.content)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer ${
                          isSaved
                            ? 'border-[#14B8A6] text-[#14B8A6]'
                            : 'border-[#262626] text-[#FFFFFF] hover:border-[#14B8A6]'
                        }`}
                        title="Queue this prompt in the session bulletin strip"
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Queued</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Save to Queue</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleCopyAssistantMessage(msg.id, msg.content)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer ${
                          isCopied
                            ? 'bg-[#14B8A6] text-[#000000]'
                            : 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
                        }`}
                        title="Copy prompt text to clipboard"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isGeneratingTurn && (
          <div className="flex items-center gap-2.5 p-3.5 border border-[#14B8A6] bg-[#0A0A0A] text-[#FFFFFF] text-xs font-medium max-w-2xl rounded-[2px]">
            <Loader2 className="w-4 h-4 animate-spin text-[#14B8A6]" strokeWidth={1.5} />
            <span>Generating next steering prompt...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 4. Chat Input Composer */}
      <div className="p-4 sm:px-6 border-t border-[#262626] bg-[#000000] relative">
        {/* Steering Templates Popover */}
        {isTemplateMenuOpen && (
          <div className="absolute bottom-full left-4 sm:left-6 mb-2 z-30 w-80 sm:w-96 bg-[#000000] border border-[#FFFFFF] rounded-[2px] p-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#262626]">
              <span className="text-xs font-semibold text-[#FFFFFF]">
                Quick Steering Templates
              </span>
              <button
                type="button"
                onClick={() => setIsTemplateMenuOpen(false)}
                className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="py-2 space-y-1 max-h-56 overflow-y-auto">
              {templates.length === 0 ? (
                <p className="text-xs text-[#8C8C8C] py-4">
                  No templates yet. Add one below.
                </p>
              ) : (
                templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelectTemplate(tpl)}
                    className="group flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] text-xs text-[#E5E5E5] hover:bg-[#0A0A0A] hover:text-[#FFFFFF] border border-transparent hover:border-[#14B8A6] transition-colors duration-150 cursor-pointer"
                  >
                    <span className="font-medium truncate flex-1" title={tpl.prompt}>
                      {tpl.name}
                    </span>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => handleOpenEditTemplate(tpl, e)}
                        title="Edit template"
                        className="p-1 text-[#8C8C8C] hover:text-[#14B8A6]"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteTemplate(tpl.id, e)}
                        title="Delete template"
                        className="p-1 text-[#8C8C8C] hover:text-[#FF5500]"
                      >
                        <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2.5 border-t border-[#262626]">
              <button
                type="button"
                onClick={handleOpenAddTemplate}
                className="w-full py-1.5 px-3 text-xs font-semibold text-[#000000] bg-[#FFFFFF] hover:bg-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add Custom Template</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-stretch gap-2.5">
          <button
            type="button"
            onClick={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)}
            className="px-3 rounded-[2px] border border-[#262626] text-[#FFFFFF] hover:border-[#14B8A6] hover:text-[#14B8A6] transition-colors duration-150 shrink-0 cursor-pointer flex items-center justify-center"
            title="Steering templates"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <div className="flex-1">
            <textarea
              rows={2}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Steer agent or paste output (Enter to send, Shift+Enter for new line)..."
              className="w-full h-full p-3 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-none leading-[1.6]"
            />
          </div>

          <button
            type="submit"
            disabled={!inputPrompt.trim() || isGeneratingTurn}
            className="px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 rounded-[2px] transition-colors duration-150 shrink-0 cursor-pointer flex items-center justify-center"
            title="Generate Next Turn Prompt"
          >
            {isGeneratingTurn ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Send className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </form>
      </div>

      {/* Modal for Adding / Editing Steering Template */}
      {editorModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
          <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
              <h3 className="font-bold text-[#FFFFFF] text-sm">
                {editorModal.template ? 'Edit Steering Template' : 'New Steering Template'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Run Tests & Verify"
                  value={editorModal.name}
                  onChange={(e) =>
                    setEditorModal((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                  Prompt Content
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Enter reusable steering prompt..."
                  value={editorModal.prompt}
                  onChange={(e) =>
                    setEditorModal((prev) => ({ ...prev, prompt: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#E5E5E5] resize-none leading-[1.6]"
                />
              </div>

              <div className="pt-4 border-t border-[#262626] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>{editorModal.template ? 'Save Changes' : 'Create Template'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
