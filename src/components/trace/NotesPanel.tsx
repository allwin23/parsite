import React, { useState } from 'react';
import {
  FileText,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
} from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';

export const NotesPanel: React.FC = () => {
  const { notes, setNotes, activeSession } = useTraceAssist();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!activeSession) return null;

  const handleCopyNotes = async () => {
    if (!notes) return;
    await navigator.clipboard.writeText(notes);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={`lg:border-l border-[#262626] bg-[#000000] flex flex-col transition-all duration-150 ease-out h-full ${
        isCollapsed ? 'w-full lg:w-10' : 'w-full lg:w-72 xl:w-80'
      }`}
    >
      {/* Panel Header */}
      <div className="p-3.5 border-b border-[#262626] flex items-center justify-between">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:inline-flex p-1 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] rounded-[2px] cursor-pointer"
          title={isCollapsed ? 'Expand Scratchpad' : 'Collapse Scratchpad'}
        >
          {isCollapsed ? (
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>

        <div className={`${isCollapsed ? 'lg:hidden' : 'flex'} items-center gap-2 flex-1 min-w-0 lg:ml-2.5 flex`}>
          <FileText className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0" strokeWidth={1.5} />
          <span className="text-xs font-semibold text-[#FFFFFF] truncate">
            Notes
          </span>
        </div>

        <button
          onClick={handleCopyNotes}
          className={`${isCollapsed ? 'lg:hidden' : 'inline-flex'} p-1 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#14B8A6] rounded-[2px] cursor-pointer`}
          title="Copy notes"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
          ) : (
            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Panel Body */}
      <div className={`${isCollapsed ? 'flex lg:hidden' : 'flex'} flex-1 flex-col p-4 space-y-3 overflow-hidden`}>
        <div className="flex items-center gap-2 px-3 py-2 rounded-[2px] bg-[#0A0A0A] border border-[#262626] text-[11px] text-[#8C8C8C]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
          <span className="leading-tight">
            <strong className="text-[#FFFFFF] font-medium">Local only:</strong> Never sent to API
            prompts.
          </span>
        </div>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Personal scratchpad...
- Terminal flags to re-run
- Edge cases to verify
- Snippets to copy later"
          className="flex-1 w-full p-3.5 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-none leading-[1.6]"
        />

        <div className="text-[11px] text-[#8C8C8C] text-right">
          Autosaved to session
        </div>
      </div>
      {isCollapsed && (
        <div className="hidden lg:flex flex-1 items-center justify-center p-2">
          <span className="text-xs font-medium text-[#8C8C8C] [writing-mode:vertical-rl] rotate-180">
            Notes
          </span>
        </div>
      )}
    </div>
  );
};
