import React, { useState } from 'react';
import { List, MessageSquare, FileText } from 'lucide-react';
import { TraceAssistProvider, useTraceAssist } from '../../context/TraceAssistContext';
import { DaySidebar } from './DaySidebar';
import { ChatPane } from './ChatPane';
import { NotesPanel } from './NotesPanel';
import { BatchJsonModal } from './BatchJsonModal';
import { TraceSettingsModal } from './TraceSettingsModal';
import { ProjectSystemPromptModal } from './ProjectSystemPromptModal';

type MobileTracePane = 'sessions' | 'chat' | 'notes';

const TraceWorkspaceInner: React.FC = () => {
  const { activeSession, filteredSessions } = useTraceAssist();
  const [mobilePane, setMobilePane] = useState<MobileTracePane>('sessions');

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0 bg-[#000000]">
      {/* Mobile / Tablet (<lg) 3-Pane Switcher */}
      <div className="lg:hidden grid grid-cols-3 border-b border-[#262626] bg-[#0A0A0A] shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('sessions')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            mobilePane === 'sessions'
              ? 'border-[#FF5500] text-[#FFFFFF] bg-[#000000]'
              : 'border-transparent text-[#8C8C8C] hover:text-[#E5E5E5]'
          }`}
        >
          <List className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Sessions</span>
          <span className="font-mono text-[10px] text-[#FF5500]">
            ({filteredSessions.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane('chat')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer min-w-0 px-2 ${
            mobilePane === 'chat'
              ? 'border-[#FF5500] text-[#FFFFFF] bg-[#000000]'
              : 'border-transparent text-[#8C8C8C] hover:text-[#E5E5E5]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate">
            {activeSession ? activeSession.task_name : 'Chat'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane('notes')}
          disabled={!activeSession}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            !activeSession
              ? 'border-transparent text-[#404040] cursor-not-allowed'
              : mobilePane === 'notes'
              ? 'border-[#FF5500] text-[#FFFFFF] bg-[#000000] cursor-pointer'
              : 'border-transparent text-[#8C8C8C] hover:text-[#E5E5E5] cursor-pointer'
          }`}
        >
          <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Notes</span>
        </button>
      </div>

      {/* Main Responsive Workspace */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left 1: Date Folders & Sessions Navigator */}
        <div
          className={`${
            mobilePane === 'sessions' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-80 shrink-0 h-full overflow-hidden`}
        >
          <DaySidebar onSessionPick={() => setMobilePane('chat')} />
        </div>

        {/* Center 2: Chat & Turn Bulletin Generator */}
        <div
          className={`${
            mobilePane === 'chat' ? 'flex w-full' : 'hidden'
          } lg:flex flex-1 min-w-0 h-full overflow-hidden`}
        >
          <ChatPane />
        </div>

        {/* Right 3: Scratchpad (Strictly Local) */}
        <div
          className={`${
            mobilePane === 'notes' ? 'flex w-full' : 'hidden'
          } lg:flex shrink-0 h-full overflow-hidden`}
        >
          <NotesPanel />
        </div>
      </div>

      {/* Modals */}
      <BatchJsonModal />
      <TraceSettingsModal />
      <ProjectSystemPromptModal />
    </div>
  );
};

export const TraceWorkspace: React.FC = () => {
  return (
    <TraceAssistProvider>
      <TraceWorkspaceInner />
    </TraceAssistProvider>
  );
};
