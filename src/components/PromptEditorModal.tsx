import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Trash2,
  CopyCheck,
  FolderSync,
  Type,
  Code,
} from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';
import type { Prompt } from '../types/database';

export const PromptEditorModal: React.FC = () => {
  const {
    editingPrompt,
    closePromptModal,
    projects,
    selectedProjectId,
    createPrompt,
    updatePrompt,
    deletePrompt,
    duplicatePromptToProject,
    copyPromptToClipboard,
  } = usePromptVault();

  const isEditing = editingPrompt && editingPrompt !== 'new';
  const promptData = isEditing ? (editingPrompt as Prompt) : null;

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [taskTag, setTaskTag] = useState('');
  const [content, setContent] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  // Default to Sans for comfortable everyday reading; toggleable to Monospace
  const [isMonospace, setIsMonospace] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDuplicateOpen, setIsDuplicateOpen] = useState(false);
  const [duplicateTargetId, setDuplicateTargetId] = useState('');
  const [deleteConfirmStep, setDeleteConfirmStep] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (promptData) {
      setTitle(promptData.title);
      setProjectId(promptData.project_id);
      setTaskTag(promptData.task_tag || '');
      setContent(promptData.content);
      setIsFavorite(promptData.is_favorite);
    } else {
      setTitle('');
      const defaultProjId =
        selectedProjectId || (projects.length > 0 ? projects[0].id : '');
      setProjectId(defaultProjId);
      setTaskTag('');
      setContent('');
      setIsFavorite(false);
    }
    setCopied(false);
    setIsDuplicateOpen(false);
    setDeleteConfirmStep(false);
  }, [editingPrompt, promptData, selectedProjectId, projects]);

  if (!editingPrompt) return null;

  const charCount = content.length;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !projectId) return;

    try {
      setIsSubmitting(true);
      if (isEditing && promptData) {
        await updatePrompt(promptData.id, {
          title: title.trim(),
          project_id: projectId,
          task_tag: taskTag.trim() || undefined,
          content: content.trim(),
          is_favorite: isFavorite,
        });
      } else {
        await createPrompt({
          title: title.trim(),
          project_id: projectId,
          task_tag: taskTag.trim() || undefined,
          content: content.trim(),
          is_favorite: isFavorite,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!content) return;
    if (promptData) {
      await copyPromptToClipboard(promptData);
    } else {
      await navigator.clipboard.writeText(content);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDuplicate = async () => {
    if (!promptData || !duplicateTargetId) return;
    await duplicatePromptToProject(promptData.id, duplicateTargetId);
    setIsDuplicateOpen(false);
    closePromptModal();
  };

  const handleDelete = async () => {
    if (!promptData) return;
    if (!deleteConfirmStep) {
      setDeleteConfirmStep(true);
      return;
    }
    await deletePrompt(promptData.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#000000]/85 overflow-y-auto">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between bg-[#0A0A0A]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">
              {isEditing ? 'Edit' : 'New'}
            </span>
            <div>
              <h2 className="text-base font-bold text-[#FFFFFF]">
                {isEditing ? 'Prompt Details & Editor' : 'Create New Prompt'}
              </h2>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                {isEditing
                  ? 'Edit, copy, or duplicate across project folders'
                  : 'Add a reusable prompt to your library'}
              </p>
            </div>
          </div>

          <button
            onClick={closePromptModal}
            className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] transition-colors duration-150 ease-out cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Title Input */}
          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
              Prompt Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. React Hook Performance & Memoization Audit"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C] transition-colors duration-150"
            />
          </div>

          {/* Project Folder & Task Tag Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                Project Folder *
              </label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF]"
              >
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
                Task Tag (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Refactor, SQL, Debugging"
                value={taskTag}
                onChange={(e) => setTaskTag(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C]"
              />
            </div>
          </div>

          {/* Content Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#8C8C8C]">
                Prompt Content *
              </label>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsMonospace(!isMonospace)}
                  className="flex items-center gap-1.5 text-xs text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                  title="Toggle Sans / Monospace font"
                >
                  {isMonospace ? (
                    <Code className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  ) : (
                    <Type className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  <span>{isMonospace ? 'Monospace' : 'Sans-serif'}</span>
                </button>

                <div className="text-xs font-mono text-[#8C8C8C]">
                  {wordCount} words · {charCount} chars
                </div>
              </div>
            </div>

            <textarea
              required
              rows={10}
              placeholder="Write or paste your prompt, instructions, or examples here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className={`w-full p-4 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#E5E5E5] placeholder:text-[#8C8C8C] leading-[1.65] resize-y ${
                isMonospace ? 'font-mono text-[13px]' : 'font-sans'
              }`}
            />
          </div>

          {/* Duplicate to Project Section */}
          {isEditing && (
            <div className="pt-1">
              {!isDuplicateOpen ? (
                <button
                  type="button"
                  onClick={() => setIsDuplicateOpen(true)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#8C8C8C] hover:text-[#14B8A6] transition-colors duration-150 cursor-pointer"
                >
                  <CopyCheck className="w-4 h-4" strokeWidth={1.5} />
                  <span>Duplicate prompt to another folder</span>
                </button>
              ) : (
                <div className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#FFFFFF] flex items-center gap-2">
                      <FolderSync className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                      <span>Clone into folder</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsDuplicateOpen(false)}
                      className="text-xs text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={duplicateTargetId}
                      onChange={(e) => setDuplicateTargetId(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF]"
                    >
                      <option value="">Select target project...</option>
                      {projects
                        .filter((p) => p.id !== promptData?.project_id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!duplicateTargetId}
                      onClick={handleDuplicate}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 rounded-[2px] transition-colors duration-150 cursor-pointer"
                    >
                      Duplicate
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="pt-5 border-t border-[#262626] flex flex-wrap items-center justify-between gap-3">
            <div>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer ${
                    deleteConfirmStep
                      ? 'bg-[#FF5500] border-[#FF5500] text-[#FFFFFF] font-semibold'
                      : 'border-[#262626] text-[#FF5500] hover:border-[#FF5500]'
                  }`}
                  title={deleteConfirmStep ? 'Click again to permanently delete' : 'Delete prompt'}
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{deleteConfirmStep ? 'Confirm Delete?' : 'Delete'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FFFFFF] border border-[#262626] hover:border-[#14B8A6] rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>{copied ? 'Copied' : 'Copy Prompt'}</span>
              </button>

              <button
                type="button"
                onClick={closePromptModal}
                className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !title.trim() || !content.trim() || !projectId}
                className="px-5 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 rounded-[2px] transition-colors duration-150 ease-out cursor-pointer"
              >
                {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Prompt'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
