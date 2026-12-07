import React, { useState, useMemo } from 'react';
import { X, Check, AlertCircle, Upload, Code2 } from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import { getTodayDateLabel } from '../../lib/traceApi';
import type { BatchTaskItem } from '../../types/database';

export const BatchJsonModal: React.FC = () => {
  const {
    isBatchModalOpen,
    setIsBatchModalOpen,
    launchBatchTasks,
    days,
    activeDayId,
    activeDay,
    createDay,
  } = useTraceAssist();

  const [destinationMode, setDestinationMode] = useState<'existing' | 'new'>('existing');
  const [selectedDayId, setSelectedDayId] = useState<string>(activeDayId || '');
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [customSystemPrompt, setCustomSystemPrompt] = useState<string>('');

  const [jsonInput, setJsonInput] = useState<string>(() => {
    return JSON.stringify(
      {
        'fix-auth-race':
          'Investigate why token refresh fails when multiple concurrent requests trigger 401.',
        'add-redis-cache':
          'Implement distributed cache around session validation queries with 5min TTL.',
        'optimize-vector-indexing':
          'Refactor pgvector HNSW index parameters for higher query throughput under load.',
        'docker-rootless-harden':
          'Update Dockerfile to run as non-root user nodejs with clean dumb-init.',
      },
      null,
      2
    );
  });

  const loadDictSample = () => {
    setJsonInput(
      JSON.stringify(
        {
          'fix-auth-race':
            'Investigate why token refresh fails when multiple concurrent requests trigger 401.',
          'add-redis-cache':
            'Implement distributed cache around session validation queries with 5min TTL.',
          'optimize-vector-indexing':
            'Refactor pgvector HNSW index parameters for higher query throughput under load.',
        },
        null,
        2
      )
    );
  };

  const loadArraySample = () => {
    setJsonInput(
      JSON.stringify(
        [
          {
            task_name: 'fix-auth-race',
            prompt:
              'Investigate why token refresh fails when multiple concurrent requests trigger 401.',
          },
          {
            task_name: 'add-redis-cache',
            prompt:
              'Implement distributed cache around session validation queries with 5min TTL.',
          },
          {
            task_name: 'optimize-vector-indexing',
            prompt:
              'Refactor pgvector HNSW index parameters for higher query throughput under load.',
          },
        ],
        null,
        2
      )
    );
  };

  const { parsedTasks, error } = useMemo<{
    parsedTasks: BatchTaskItem[];
    error: string | null;
  }>(() => {
    if (!jsonInput.trim()) {
      return { parsedTasks: [], error: null };
    }

    try {
      const parsed = JSON.parse(jsonInput);
      const results: BatchTaskItem[] = [];

      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'object' && item !== null) {
            const taskName =
              item.task_name || item.name || item.task || item.id || `task-${results.length + 1}`;
            const prompt =
              item.prompt || item.initial_prompt || item.content || item.description || '';
            if (prompt) {
              results.push({
                task_name: String(taskName),
                prompt: String(prompt),
              });
            }
          }
        }
      } else if (typeof parsed === 'object' && parsed !== null) {
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value === 'string') {
            results.push({
              task_name: key,
              prompt: value,
            });
          } else if (typeof value === 'object' && value !== null) {
            const prompt =
              (value as Record<string, unknown>).prompt ||
              (value as Record<string, unknown>).initial_prompt ||
              '';
            if (prompt) {
              results.push({
                task_name: key,
                prompt: String(prompt),
              });
            }
          }
        }
      }

      if (results.length === 0) {
        return {
          parsedTasks: [],
          error:
            'JSON parsed with zero valid tasks. Use { "task-name": "prompt" } or [{ "task_name": "...", "prompt": "..." }].',
        };
      }

      return { parsedTasks: results, error: null };
    } catch (err) {
      return { parsedTasks: [], error: 'Invalid JSON: ' + (err as Error).message };
    }
  }, [jsonInput]);

  if (!isBatchModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedTasks.length === 0) return;

    let targetDay = selectedDayId || activeDayId;

    if (destinationMode === 'new') {
      const folderName = newFolderName.trim() || getTodayDateLabel();
      const promptToUse = customSystemPrompt.trim() ? customSystemPrompt.trim() : null;
      const created = await createDay(folderName, promptToUse);
      targetDay = created.id;
    }

    if (!targetDay) return;

    await launchBatchTasks(parsedTasks, targetDay);
    setIsBatchModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">Batch</span>
              <h3 className="font-bold text-[#FFFFFF] text-base">
                JSON Session Launcher
              </h3>
            </div>
            <p className="text-xs text-[#8C8C8C] mt-0.5">
              Queue 30–50 CLI trace tasks into an existing or new folder
            </p>
          </div>

          <button
            onClick={() => setIsBatchModalOpen(false)}
            className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-5">
          {/* Destination Folder Selector */}
          <div className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3">
            <label className="block text-xs font-medium text-[#8C8C8C]">
              Target Folder
            </label>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer text-[#FFFFFF]">
                <input
                  type="radio"
                  name="destMode"
                  checked={destinationMode === 'existing'}
                  onChange={() => setDestinationMode('existing')}
                  className="accent-[#FF5500]"
                />
                <span>Existing:</span>
              </label>

              <select
                disabled={destinationMode !== 'existing'}
                value={selectedDayId}
                onChange={(e) => setSelectedDayId(e.target.value)}
                className="px-2.5 py-1.5 bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] disabled:opacity-40 text-xs"
              >
                {days.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.day_label} ({d.session_count || 0})
                  </option>
                ))}
              </select>

              <span className="text-[#262626]">|</span>

              <label className="flex items-center gap-1.5 cursor-pointer text-[#FFFFFF]">
                <input
                  type="radio"
                  name="destMode"
                  checked={destinationMode === 'new'}
                  onChange={() => setDestinationMode('new')}
                  className="accent-[#FF5500]"
                />
                <span>+ New Folder:</span>
              </label>

              {destinationMode === 'new' && (
                <input
                  type="text"
                  required={destinationMode === 'new'}
                  placeholder="e.g. Sprint-24, Evals-Run-1"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] flex-1 min-w-[140px] focus:outline-none focus:border-[#14B8A6]"
                />
              )}
            </div>

            {destinationMode === 'new' && (
              <div className="pt-3 border-t border-[#262626] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#FFFFFF] font-medium">System Instruction (Optional)</span>
                  <span className="text-[#8C8C8C]">Blank uses Global Default</span>
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional custom steering instructions..."
                  value={customSystemPrompt}
                  onChange={(e) => setCustomSystemPrompt(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>Paste JSON (Dict or Array)</span>
              </label>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#8C8C8C]">Samples:</span>
                <button
                  type="button"
                  onClick={loadDictSample}
                  className="text-[#14B8A6] hover:underline cursor-pointer"
                >
                  Key-Value Dict
                </button>
                <span className="text-[#262626]">·</span>
                <button
                  type="button"
                  onClick={loadArraySample}
                  className="text-[#14B8A6] hover:underline cursor-pointer"
                >
                  Array of Tasks
                </button>
              </div>
            </div>

            <textarea
              required
              rows={11}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{
  "task-1": "Implement user auth...",
  "task-2": "Fix memory leak..."
}'
              className="w-full p-4 font-mono text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
            />
          </div>

          {/* Validation Status */}
          {error ? (
            <div className="flex items-center gap-2.5 p-3.5 rounded-[2px] bg-[#0A0A0A] border border-[#FF5500] text-xs text-[#FF5500]">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3.5 rounded-[2px] bg-[#0A0A0A] border border-[#262626] text-xs text-[#E5E5E5]">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#14B8A6]" strokeWidth={2} />
                <span>
                  Detected <strong className="text-[#FFFFFF]">{parsedTasks.length}</strong> tasks —
                  ready for{' '}
                  <strong className="text-[#FFFFFF]">
                    {destinationMode === 'new'
                      ? newFolderName.trim() || getTodayDateLabel()
                      : activeDay?.day_label}
                  </strong>
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#8C8C8C]">5-worker pool</span>
            </div>
          )}

          {/* Footer actions */}
          <div className="pt-4 border-t border-[#262626] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsBatchModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsedTasks.length === 0 || Boolean(error)}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 rounded-[2px] transition-colors duration-150 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Launch {parsedTasks.length} Sessions</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
