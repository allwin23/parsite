import React, { useState } from 'react';
import { Copy, Check, Star } from 'lucide-react';
import type { Prompt } from '../types/database';
import { usePromptVault } from '../context/PromptVaultContext';

interface PromptCardProps {
  prompt: Prompt;
  index: number;
}

export const PromptCard: React.FC<PromptCardProps> = ({ prompt, index }) => {
  const {
    activeView,
    openPromptModal,
    toggleFavoritePrompt,
    copyPromptToClipboard,
  } = usePromptVault();

  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await copyPromptToClipboard(prompt);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  const handleStar = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoritePrompt(prompt.id);
  };

  const showProjectBadge = activeView !== 'project';
  const project = prompt.project;
  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <article
      onClick={() => openPromptModal(prompt)}
      className="group relative bg-[#000000] hover:bg-[#0A0A0A] border-r border-b border-[#262626] p-6 sm:p-8 transition-colors duration-150 ease-out cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Top Metadata Row */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold text-[#FF5500] shrink-0">
              {indexLabel}
            </span>
            <span className="text-[#262626] text-xs">/</span>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#8C8C8C] truncate">
              {showProjectBadge && project && (
                <span className="text-[#E5E5E5] truncate">{project.name}</span>
              )}
              {showProjectBadge && project && prompt.task_tag && (
                <span className="text-[#8C8C8C]">·</span>
              )}
              {prompt.task_tag && (
                <span className="text-[#14B8A6] shrink-0">{prompt.task_tag}</span>
              )}
              {!showProjectBadge && !prompt.task_tag && <span>Prompt</span>}
            </div>
          </div>

          {/* Star Toggle */}
          <button
            onClick={handleStar}
            className={`p-1.5 rounded-[2px] border transition-colors duration-150 ease-out cursor-pointer shrink-0 ${
              prompt.is_favorite
                ? 'border-[#FF5500] text-[#FF5500] bg-[#000000]'
                : 'border-transparent text-[#8C8C8C] hover:text-[#FFFFFF] hover:border-[#262626]'
            }`}
            title={prompt.is_favorite ? 'Remove from favorites' : 'Mark as favorite'}
            aria-label="Toggle favorite"
          >
            <Star
              className="w-3.5 h-3.5"
              strokeWidth={1.5}
              fill={prompt.is_favorite ? '#FF5500' : 'none'}
            />
          </button>
        </div>

        {/* Title */}
        <h3 className="font-semibold text-[#FFFFFF] text-[17px] tracking-[-0.02em] leading-[1.3] mb-4 group-hover:text-[#14B8A6] transition-colors duration-150 ease-out line-clamp-2">
          {prompt.title}
        </h3>

        {/* Clean Everyday Content Preview */}
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[2px] p-4 mb-6">
          <p className="text-[13px] text-[#E5E5E5] line-clamp-3 leading-[1.6] whitespace-pre-wrap break-words select-none">
            {prompt.content}
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-4 border-t border-[#262626] flex items-center justify-between gap-3 mt-auto">
        <span className="text-xs text-[#8C8C8C]">
          <span className="font-mono">{prompt.usage_count || 0}</span> copies
        </span>

        <button
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer ${
            copied
              ? 'bg-[#14B8A6] text-[#000000]'
              : 'bg-[#FFFFFF] text-[#000000] hover:bg-[#FF5500] hover:text-[#FFFFFF]'
          }`}
          title="Copy prompt text to clipboard"
        >
          {copied ? (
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
    </article>
  );
};
