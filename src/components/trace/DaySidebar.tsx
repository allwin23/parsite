import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  Search,
  Settings,
  FolderPlus,
  FileJson,
  Check,
  X,
  Sliders,
} from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import { getTodayDateLabel } from '../../lib/traceApi';
import type { TraceSessionStatus } from '../../types/database';

interface DaySidebarProps {
  onSessionPick?: () => void;
}

export const DaySidebar: React.FC<DaySidebarProps> = ({ onSessionPick }) => {
  const {
    days,
    activeDayId,
    setActiveDayId,
    activeDay,
    createDay,
    deleteDay,
    exportDayJson,
    filteredSessions,
    activeSessionId,
    setActiveSessionId,
    deleteSession,
    searchQuery,
    setSearchQuery,
    setIsBatchModalOpen,
    setIsSettingsModalOpen,
    setIsProjectPromptModalOpen,
    createSession,
    batchProgress,
  } = useTraceAssist();

  const [confirmDeleteDayId, setConfirmDeleteDayId] = useState<string | null>(null);
  const [isNewDayOpen, setIsNewDayOpen] = useState(false);
  const [newDayLabel, setNewDayLabel] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  const [isNewSessionOpen, setIsNewSessionOpen] = useState(false);
  const [newSessionTask, setNewSessionTask] = useState('');
  const [newSessionPrompt, setNewSessionPrompt] = useState('');

  const handleCreateCustomDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayLabel.trim()) return;
    try {
      await createDay(newDayLabel.trim());
      setNewDayLabel('');
      setIsNewDayOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyDayJson = async () => {
    const jsonStr = exportDayJson();
    await navigator.clipboard.writeText(jsonStr);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1500);
  };

  const handleDeleteActiveDay = () => {
    if (!activeDayId) return;
    if (confirmDeleteDayId === activeDayId) {
      deleteDay(activeDayId);
      setConfirmDeleteDayId(null);
    } else {
      setConfirmDeleteDayId(activeDayId);
    }
  };

  const handleCreateSingleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionTask.trim() || !newSessionPrompt.trim()) return;
    await createSession(newSessionTask.trim(), newSessionPrompt.trim());
    setNewSessionTask('');
    setNewSessionPrompt('');
    setIsNewSessionOpen(false);
  };

  const getStatusBadge = (status: TraceSessionStatus) => {
    const dotColor =
      status === 'warming'
        ? 'bg-[#FF5500]'
        : status === 'ready'
        ? 'bg-[#FFFFFF]'
        : status === 'active'
        ? 'bg-[#14B8A6]'
        : 'bg-[#8C8C8C]';

    const label =
      status === 'completed'
        ? 'Done'
        : status.charAt(0).toUpperCase() + status.slice(1);

    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E5E5E5] border border-[#262626] px-2 py-0.5 rounded-[2px]">
        <span className={`w-1.5 h-1.5 ${dotColor}`} />
        <span>{label}</span>
      </span>
    );
  };

  const isConfirmingDelete = Boolean(activeDayId && confirmDeleteDayId === activeDayId);

  return (
    <aside className="w-full lg:w-80 shrink-0 bg-[#000000] lg:border-r border-[#262626] flex flex-col h-full overflow-hidden">
      {/* 1. Clean Top Header */}
      <div className="px-4 py-3.5 border-b border-[#262626] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
          <h2 className="text-sm font-semibold text-[#FFFFFF] truncate">
            Trace Sessions
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="p-2 rounded-[2px] border border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF] hover:border-[#14B8A6] transition-colors duration-150 cursor-pointer"
            title="Trace Assist Settings"
            aria-label="Trace Assist Settings"
          >
            <Settings className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setIsBatchModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] text-xs font-semibold transition-colors duration-150 cursor-pointer"
            title="Launch batch of CLI trace tasks from JSON"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Batch JSON</span>
          </button>
        </div>
      </div>

      {/* Batch Progress Indicator */}
      {batchProgress.active && (
        <div className="px-4 py-3 bg-[#0A0A0A] border-b border-[#262626]">
          <div className="flex items-center justify-between text-xs text-[#FFFFFF] mb-1.5">
            <span>
              Warming ({batchProgress.completed}/{batchProgress.total})
            </span>
            <span className="font-mono text-[#FF5500]">
              {Math.round((batchProgress.completed / batchProgress.total) * 100)}%
            </span>
          </div>
          <div className="w-full h-1 bg-[#262626]">
            <div
              className="h-full bg-[#FF5500] transition-all duration-150"
              style={{ width: `${(batchProgress.completed / batchProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* 2. Folder Selector & Actions */}
      <div className="px-4 py-3.5 border-b border-[#262626] space-y-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="trace-folder-select"
            className="text-xs font-medium text-[#8C8C8C]"
          >
            Folder ({days.length})
          </label>

          <button
            type="button"
            onClick={() => {
              setIsNewDayOpen(!isNewDayOpen);
              if (!isNewDayOpen) setNewDayLabel('');
              setConfirmDeleteDayId(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#14B8A6] hover:text-[#FFFFFF] transition-colors duration-150 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{isNewDayOpen ? 'Cancel' : 'New Folder'}</span>
          </button>
        </div>

        {/* Inline New Folder Form */}
        {isNewDayOpen && (
          <form
            onSubmit={handleCreateCustomDay}
            className="p-3 bg-[#0A0A0A] border border-[#FFFFFF] rounded-[2px] space-y-2"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#FFFFFF]">Create Folder</span>
              <button
                type="button"
                onClick={() => setNewDayLabel(getTodayDateLabel())}
                className="text-[11px] text-[#14B8A6] hover:underline cursor-pointer"
              >
                Use today&apos;s date
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. 2026-12-06 or Sprint-Auth"
                value={newDayLabel}
                onChange={(e) => setNewDayLabel(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
              >
                Add
              </button>
            </div>
          </form>
        )}

        {/* Accessible Folder Dropdown */}
        <select
          id="trace-folder-select"
          value={activeDayId || ''}
          onChange={(e) => {
            setActiveDayId(e.target.value);
            setConfirmDeleteDayId(null);
          }}
          disabled={days.length === 0}
          className="w-full px-3 py-2 text-[13px] font-medium bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6] disabled:opacity-50 cursor-pointer"
        >
          {days.length === 0 ? (
            <option value="">No folders available</option>
          ) : (
            days.map((day) => (
              <option key={day.id} value={day.id}>
                {day.day_label} ({day.session_count || 0} sessions)
                {day.system_prompt ? ' · Custom Prompt' : ''}
              </option>
            ))
          )}
        </select>

        {/* Neat 3-Column Folder Action Strip */}
        <div
          className="grid grid-cols-3 border border-[#262626] divide-x divide-[#262626] rounded-[2px] bg-[#000000]"
          onMouseLeave={() => {
            if (isConfirmingDelete) setConfirmDeleteDayId(null);
          }}
        >
          <button
            type="button"
            disabled={!activeDay}
            onClick={() => setIsProjectPromptModalOpen(true)}
            className={`py-1.5 px-2 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:opacity-40 ${
              activeDay?.system_prompt
                ? 'text-[#14B8A6] bg-[#0A0A0A]'
                : 'text-[#E5E5E5] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]'
            }`}
            title="Configure system prompt for this folder"
          >
            <Sliders className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Prompt</span>
          </button>

          <button
            type="button"
            disabled={!activeDay}
            onClick={handleCopyDayJson}
            className="py-1.5 px-2 text-xs font-medium text-[#E5E5E5] hover:bg-[#0A0A0A] hover:text-[#FFFFFF] flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:opacity-40"
            title="Copy all tasks in folder as JSON"
          >
            {copiedJson ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                <span className="text-[#14B8A6]">Copied</span>
              </>
            ) : (
              <>
                <FileJson className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Export</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!activeDay}
            onClick={handleDeleteActiveDay}
            className={`py-1.5 px-2 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:opacity-40 ${
              isConfirmingDelete
                ? 'bg-[#FF5500] text-[#FFFFFF] font-semibold'
                : 'text-[#8C8C8C] hover:bg-[#0A0A0A] hover:text-[#FF5500]'
            }`}
            title={isConfirmingDelete ? 'Click again to delete folder' : 'Delete active folder'}
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{isConfirmingDelete ? 'Confirm?' : 'Delete'}</span>
          </button>
        </div>
      </div>

      {/* 3. Search & New Task Bar */}
      <div className="px-4 py-3 border-b border-[#262626] flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8C8C8C] pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            placeholder="Search sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-2 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsNewSessionOpen(!isNewSessionOpen)}
          className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-[2px] border text-xs font-medium transition-colors duration-150 shrink-0 cursor-pointer ${
            isNewSessionOpen
              ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF]'
              : 'border-[#262626] text-[#FFFFFF] hover:border-[#14B8A6]'
          }`}
          title="Add a single task session"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Task</span>
        </button>
      </div>

      {/* Manual Single Session Form */}
      {isNewSessionOpen && (
        <form
          onSubmit={handleCreateSingleSession}
          className="p-4 bg-[#0A0A0A] border-b border-[#FFFFFF] space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between font-semibold text-[#FFFFFF]">
            <span>New Task Session</span>
            <button
              type="button"
              onClick={() => setIsNewSessionOpen(false)}
              className="p-0.5 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <input
            type="text"
            required
            autoFocus
            placeholder="Task name (e.g. fix-oauth-callback)"
            value={newSessionTask}
            onChange={(e) => setNewSessionTask(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
          />
          <textarea
            required
            rows={2}
            placeholder="Initial CLI prompt..."
            value={newSessionPrompt}
            onChange={(e) => setNewSessionPrompt(e.target.value)}
            className="w-full px-3 py-1.5 bg-[#000000] border border-[#262626] rounded-[2px] text-xs text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
          />
          <button
            type="submit"
            className="w-full py-1.5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
          >
            Create &amp; Warmup
          </button>
        </form>
      )}

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#262626]">
        {filteredSessions.length === 0 ? (
          <div className="py-12 px-6 text-xs text-[#8C8C8C]">
            {searchQuery ? (
              'No sessions matched your search.'
            ) : (
              <div className="space-y-1.5">
                <p className="text-[#FFFFFF] font-semibold">No sessions in this folder</p>
                <p>Click Batch JSON or + Task above to add sessions.</p>
              </div>
            )}
          </div>
        ) : (
          filteredSessions.map((session, idx) => {
            const isSelected = session.id === activeSessionId;

            return (
              <div
                key={session.id}
                onClick={() => {
                  setActiveSessionId(session.id);
                  onSessionPick?.();
                }}
                className={`group relative p-3.5 transition-colors duration-150 cursor-pointer border-l-2 ${
                  isSelected
                    ? 'bg-[#0A0A0A] border-l-[#FF5500]'
                    : 'bg-[#000000] border-l-transparent hover:bg-[#0A0A0A]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-[#FF5500] shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-semibold text-[13px] truncate leading-snug ${
                        isSelected
                          ? 'text-[#FFFFFF]'
                          : 'text-[#E5E5E5] group-hover:text-[#14B8A6]'
                      }`}
                    >
                      {session.task_name}
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 text-[#8C8C8C] hover:text-[#FF5500] transition-opacity cursor-pointer"
                    title="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                <p className="text-xs text-[#8C8C8C] line-clamp-1 mb-2.5">
                  {session.initial_prompt}
                </p>

                <div className="flex items-center justify-between">
                  {getStatusBadge(session.status)}
                  <span className="font-mono text-[#8C8C8C] text-[11px]">
                    {session.turn_count || 0} turns
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
