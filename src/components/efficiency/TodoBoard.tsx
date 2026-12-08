import React, { useState, useMemo } from 'react';
import {
  AlignLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  ListChecks,
  ListPlus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getLocalDateString, type ParsaveTodoItem } from '../../lib/parsaveStorage';

type SmartView = 'all' | 'starred';
type DateScope = 'all' | 'today' | 'tomorrow' | 'custom';

interface TodoBoardProps {
  todos: ParsaveTodoItem[];
  todoLists: string[];
  workEfficiency: number | null;
  now: Date;
  onChangeTodos: (nextTodos: ParsaveTodoItem[]) => void;
  onChangeLists: (nextLists: string[]) => void;
  elongated?: boolean;
  apkLayout?: boolean;
}

function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return getLocalDateString();
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
  return getLocalDateString(d);
}

function formatReadableDate(dateStr: string, todayStr: string, tomorrowStr: string): string {
  if (!dateStr) return 'No Date';
  if (dateStr === todayStr) return 'Today';
  if (dateStr === tomorrowStr) return 'Tomorrow';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const parsed = new Date(y, m - 1, d);
  return parsed.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const TodoBoard: React.FC<TodoBoardProps> = ({
  todos,
  todoLists,
  workEfficiency,
  now,
  onChangeTodos,
  onChangeLists,
  elongated = false,
  apkLayout = false,
}) => {
  const todayStr = useMemo(() => getLocalDateString(now), [now]);
  const tomorrowStr = useMemo(() => {
    const tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return getLocalDateString(tmr);
  }, [now]);

  // Active Topic + Clean Date Filter
  const [navMode, setNavMode] = useState<'smart' | 'topic'>('smart');
  const [smartView, setSmartView] = useState<SmartView>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('My Tasks');
  const [dateScope, setDateScope] = useState<DateScope>('all');
  const [customFilterDate, setCustomFilterDate] = useState<string>(() => getLocalDateString(now));

  // New Topic creator
  const [isNewTopicOpen, setIsNewTopicOpen] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');

  // Composer Modal / Sheet (Title + Topic + Date + Optional Details/Subtasks)
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [taskTopic, setTaskTopic] = useState<string>('My Tasks');
  const [taskDate, setTaskDate] = useState<string>(() => getLocalDateString(now));
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [taskNotes, setTaskNotes] = useState('');
  const [showNotesInput, setShowNotesInput] = useState(false);
  const [showStepsInput, setShowStepsInput] = useState(false);
  const [composerStepDraft, setComposerStepDraft] = useState('');
  const [composerSteps, setComposerSteps] = useState<string[]>([]);

  // Subtle search toggle
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Task Detail Sheet
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [showCompletedSection, setShowCompletedSection] = useState(false);

  const detailTask = useMemo(
    () => (detailTaskId ? todos.find((t) => t.id === detailTaskId) ?? null : null),
    [todos, detailTaskId]
  );

  // Active Exact Date if filtering strictly by date
  const activeExactDate: string | null = useMemo(() => {
    if (dateScope === 'today') return todayStr;
    if (dateScope === 'tomorrow') return tomorrowStr;
    if (dateScope === 'custom') return customFilterDate;
    return null;
  }, [dateScope, customFilterDate, todayStr, tomorrowStr]);

  // Counts
  const counts = useMemo(() => {
    const pending = todos.filter((t) => !t.completed);
    return {
      all: pending.length,
      starred: pending.filter((t) => Boolean(t.starred)).length,
    };
  }, [todos]);

  // Filter + Sort (Starred first, then newest)
  const { pendingTodos, completedTodos } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = todos.filter((t) => {
      const topic = t.listName || 'My Tasks';

      if (navMode === 'topic') {
        if (topic !== selectedTopic) return false;
      } else if (smartView === 'starred' && !t.starred) {
        return false;
      }

      if (dateScope === 'today' && t.date !== todayStr) return false;
      if (dateScope === 'tomorrow' && t.date !== tomorrowStr) return false;
      if (dateScope === 'custom' && t.date !== customFilterDate) return false;

      if (q) {
        const hit =
          t.title.toLowerCase().includes(q) ||
          topic.toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });

    const sortTasks = (arr: ParsaveTodoItem[]) =>
      [...arr].sort((a, b) => {
        if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
        return (b.date || '').localeCompare(a.date || '') ||
          (b.createdAt || '').localeCompare(a.createdAt || '');
      });

    return {
      pendingTodos: sortTasks(matches.filter((t) => !t.completed)),
      completedTodos: sortTasks(matches.filter((t) => t.completed)),
    };
  }, [
    todos,
    navMode,
    selectedTopic,
    smartView,
    dateScope,
    customFilterDate,
    todayStr,
    tomorrowStr,
    searchQuery,
  ]);

  // Topic & View Selection
  const selectSmartView = (view: SmartView) => {
    setNavMode('smart');
    setSmartView(view);
  };

  const selectTopicView = (topicName: string) => {
    setNavMode('topic');
    setSelectedTopic(topicName);
    setTaskTopic(topicName);
  };

  // Date Scope Handler
  const applyDateScope = (scope: DateScope, dateVal?: string) => {
    setDateScope(scope);
    if (scope === 'today') {
      setTaskDate(todayStr);
      setCustomFilterDate(todayStr);
    } else if (scope === 'tomorrow') {
      setTaskDate(tomorrowStr);
      setCustomFilterDate(tomorrowStr);
    } else if (scope === 'custom') {
      const next = dateVal || customFilterDate || todayStr;
      setCustomFilterDate(next);
      setTaskDate(next);
    }
  };

  const handleStepCustomDate = (deltaDays: number) => {
    const base =
      dateScope === 'today'
        ? todayStr
        : dateScope === 'tomorrow'
        ? tomorrowStr
        : dateScope === 'custom'
        ? customFilterDate
        : todayStr;
    const nextDate = shiftIsoDate(base, deltaDays);
    if (nextDate === todayStr) applyDateScope('today');
    else if (nextDate === tomorrowStr) applyDateScope('tomorrow');
    else applyDateScope('custom', nextDate);
  };

  // Topic CRUD
  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    const exists = todoLists.some((l) => l.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      onChangeLists([...todoLists, trimmed]);
    }
    selectTopicView(trimmed);
    setNewTopicName('');
    setIsNewTopicOpen(false);
  };

  const handleDeleteTopic = (topicName: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (topicName === 'My Tasks') return;
    onChangeLists(todoLists.filter((l) => l !== topicName));
    onChangeTodos(
      todos.map((t) =>
        (t.listName || 'My Tasks') === topicName ? { ...t, listName: 'My Tasks' } : t
      )
    );
    if (navMode === 'topic' && selectedTopic === topicName) {
      selectSmartView('all');
    }
    if (taskTopic === topicName) {
      setTaskTopic('My Tasks');
    }
  };

  // Task CRUD
  const openComposer = () => {
    if (navMode === 'topic') {
      setTaskTopic(selectedTopic);
    } else if (!todoLists.includes(taskTopic)) {
      setTaskTopic('My Tasks');
    }
    setTaskDate(activeExactDate ?? todayStr);
    setShowCustomDatePicker(false);
    setIsComposerOpen(true);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const cleanSteps = composerSteps
      .map((s) => s.trim())
      .filter(Boolean)
      .map((stepTitle, idx) => ({
        id: `sub-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        title: stepTitle,
        done: false,
      }));
    if (composerStepDraft.trim()) {
      cleanSteps.push({
        id: `sub-${Date.now()}-last-${Math.random().toString(36).slice(2, 5)}`,
        title: composerStepDraft.trim(),
        done: false,
      });
    }

    const item: ParsaveTodoItem = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      date: taskDate || todayStr,
      listName: taskTopic || 'My Tasks',
      notes: taskNotes.trim() || undefined,
      starred: navMode === 'smart' && smartView === 'starred',
      completed: false,
      subtasks: cleanSteps,
      createdAt: new Date().toISOString(),
    };

    onChangeTodos([item, ...todos]);
    setTitle('');
    setTaskNotes('');
    setShowNotesInput(false);
    setShowStepsInput(false);
    setComposerStepDraft('');
    setComposerSteps([]);
    setShowCustomDatePicker(false);
    setIsComposerOpen(false);
  };

  const updateTodo = (id: string, patch: Partial<ParsaveTodoItem>) => {
    onChangeTodos(todos.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleDeleteTodo = (id: string) => {
    onChangeTodos(todos.filter((t) => t.id !== id));
    if (detailTaskId === id) setDetailTaskId(null);
  };

  const handleAddSubtask = (todoId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskDraft.trim()) return;
    const sub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: subtaskDraft.trim(),
      done: false,
    };
    onChangeTodos(
      todos.map((t) =>
        t.id === todoId ? { ...t, subtasks: [...(t.subtasks || []), sub] } : t
      )
    );
    setSubtaskDraft('');
  };

  const handleToggleSubtask = (todoId: string, subId: string) => {
    onChangeTodos(
      todos.map((t) =>
        t.id === todoId
          ? {
              ...t,
              subtasks: (t.subtasks || []).map((s) =>
                s.id === subId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      )
    );
  };

  const handleDeleteSubtask = (todoId: string, subId: string) => {
    onChangeTodos(
      todos.map((t) =>
        t.id === todoId
          ? {
              ...t,
              subtasks: (t.subtasks || []).filter((s) => s.id !== subId),
            }
          : t
      )
    );
  };

  const handleClearCompletedInView = () => {
    const completedIds = new Set(completedTodos.map((t) => t.id));
    onChangeTodos(todos.filter((t) => !completedIds.has(t.id)));
  };

  const activeTopicLabel =
    navMode === 'topic'
      ? selectedTopic
      : smartView === 'starred'
      ? 'Starred'
      : 'All Topics';

  const pickerDateValue =
    dateScope === 'today'
      ? todayStr
      : dateScope === 'tomorrow'
      ? tomorrowStr
      : customFilterDate;

  const isCustomDateSelected =
    Boolean(taskDate) && taskDate !== todayStr && taskDate !== tomorrowStr;

  const renderTaskRow = (item: ParsaveTodoItem) => {
    const subtasks = item.subtasks || [];
    const subDone = subtasks.filter((s) => s.done).length;
    const topicLabel = item.listName || 'My Tasks';
    const showTopicPill = navMode !== 'topic';
    const isDatePast = !item.completed && Boolean(item.date) && item.date < todayStr;

    return (
      <div
        key={item.id}
        className={
          apkLayout
            ? `rounded-xl overflow-hidden transition-all duration-150 ${
                item.starred && !item.completed
                  ? 'apk-task-card-starred'
                  : 'apk-task-card'
              }`
            : 'bg-[#000000]'
        }
      >
        <div
          onClick={() => {
            setDetailTaskId(item.id);
            setSubtaskDraft('');
          }}
          className={`group px-3.5 sm:px-6 py-3 sm:py-3.5 flex items-start justify-between gap-2.5 transition-colors cursor-pointer ${
            apkLayout ? 'hover:bg-white/[0.02] active:bg-white/[0.04]' : 'hover:bg-[#0A0A0A] active:bg-[#0A0A0A]'
          }`}
        >
          {/* Left: Google Tasks Circle Checkbox */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              updateTodo(item.id, { completed: !item.completed });
            }}
            className="mt-0.5 min-w-[34px] min-h-[34px] -ml-1.5 flex items-center justify-center rounded-full hover:bg-white/[0.06] cursor-pointer shrink-0"
            aria-label={`Mark "${item.title}" as ${item.completed ? 'pending' : 'completed'}`}
          >
            <span
              className={`w-[19px] h-[19px] rounded-full border-2 flex items-center justify-center transition-colors ${
                item.completed
                  ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                  : item.starred
                  ? 'border-[#FF5500] group-hover:border-[#FFFFFF]'
                  : 'border-[#8C8C8C] group-hover:border-[#FFFFFF]'
              }`}
            >
              {item.completed && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>
          </button>

          {/* Center: Title + Optional Note + Date / Topic / Steps */}
          <div className="flex-1 min-w-0 pt-1">
            <div
              className={`text-[15px] leading-snug break-words ${
                item.completed ? 'line-through text-[#737373]' : 'text-[#FFFFFF] font-medium'
              }`}
            >
              {item.title}
            </div>

            {item.notes && (
              <p className="text-xs text-[#8C8C8C] line-clamp-1 mt-0.5 leading-relaxed">
                {item.notes}
              </p>
            )}

            {(Boolean(item.date) || showTopicPill || subtasks.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                {item.date && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (item.date === todayStr) applyDateScope('today');
                      else if (item.date === tomorrowStr) applyDateScope('tomorrow');
                      else applyDateScope('custom', item.date);
                    }}
                    className={`font-mono px-2 py-0.5 rounded-md border cursor-pointer ${
                      isDatePast
                        ? 'border-[#FF5500]/50 text-[#FF5500] bg-[#000000]'
                        : 'border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF] bg-[#000000]'
                    }`}
                    title="Filter to this date"
                  >
                    {formatReadableDate(item.date, todayStr, tomorrowStr)}
                  </button>
                )}

                {showTopicPill && (
                  <span className="text-[#8C8C8C] bg-[#000000] border border-[#262626] px-2 py-0.5 rounded-md">
                    {topicLabel}
                  </span>
                )}

                {subtasks.length > 0 && (
                  <span className="font-mono text-[#14B8A6] bg-[#14B8A6]/10 px-1.5 py-0.5 rounded">
                    {subDone}/{subtasks.length} steps
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right: Single Clean Star Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              updateTodo(item.id, { starred: !item.starred });
            }}
            className={`min-w-[36px] min-h-[36px] -mr-1.5 flex items-center justify-center rounded-full hover:bg-white/[0.06] cursor-pointer shrink-0 ${
              item.starred ? 'text-[#FF5500]' : 'text-[#525252] hover:text-[#FFFFFF]'
            }`}
            title={item.starred ? 'Remove from Starred' : 'Star'}
            aria-label={item.starred ? 'Remove from Starred' : 'Star'}
          >
            <Star
              className="w-4 h-4"
              strokeWidth={1.75}
              fill={item.starred ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {/* Google Tasks Style Inline Indented Subtasks (Tickable Directly on Opening Page) */}
        {subtasks.length > 0 && (
          <div
            className={`${
              apkLayout
                ? 'mx-3.5 mb-2.5 pl-3 border-l border-[#14B8A6]/30 border-t border-t-white/[0.05] pt-1.5'
                : 'pl-11 pr-3.5 sm:pl-14 sm:pr-6 pb-3 -mt-1'
            } space-y-0.5`}
          >
            {subtasks.map((sub) => (
              <div
                key={sub.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleSubtask(item.id, sub.id);
                }}
                className="flex items-start gap-2.5 py-1 px-1.5 -mx-1.5 rounded-lg hover:bg-white/[0.04] active:bg-white/[0.06] cursor-pointer group/sub"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleSubtask(item.id, sub.id);
                  }}
                  className="mt-0.5 min-w-[26px] min-h-[26px] -ml-1 flex items-center justify-center rounded-full shrink-0 cursor-pointer"
                  aria-label={`Mark subtask "${sub.title}" as ${sub.done ? 'pending' : 'completed'}`}
                >
                  <span
                    className={`w-[16px] h-[16px] rounded-full border-[1.75px] flex items-center justify-center transition-colors ${
                      sub.done
                        ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                        : 'border-[#737373] group-hover/sub:border-[#FFFFFF]'
                    }`}
                  >
                    {sub.done && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                  </span>
                </button>
                <span
                  className={`text-[13px] leading-snug pt-0.5 break-words flex-1 ${
                    sub.done ? 'line-through text-[#666666]' : 'text-[#D4D4D4]'
                  }`}
                >
                  {sub.title}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      className={`${
        apkLayout ? 'border-b border-[#262626]' : 'border-b sm:border border-[#262626]'
      } bg-[#000000] relative`}
    >
      {/* Desktop Web Header (hidden in APK for calm direct Google Tasks view) */}
      {!apkLayout && (
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
              <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">To-Do List</h2>
            </div>
            <p className="text-xs text-[#8C8C8C] mt-0.5 hidden sm:block">
              Create topics, assign task dates for Work Efficiency tracking, and tick subtasks inline.
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] text-[#8C8C8C]">Work Eff.</div>
            <div className="font-mono text-sm font-bold text-[#14B8A6]">
              {workEfficiency !== null ? `${workEfficiency}%` : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Split Container: Desktop Topics Rail + Main Google Tasks Canvas */}
      <div
        className={`flex flex-col lg:flex-row ${
          elongated || apkLayout ? 'min-h-[560px] sm:min-h-[660px]' : 'min-h-[520px]'
        }`}
      >
        {/* Desktop Left Topics Rail (hidden on mobile & APK) */}
        {!apkLayout && (
          <aside className="hidden lg:flex lg:w-56 shrink-0 border-r border-[#262626] bg-[#0A0A0A] p-3.5 flex-col gap-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => selectSmartView('all')}
                className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[2px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  navMode === 'smart' && smartView === 'all'
                    ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                    : 'text-[#E5E5E5] hover:bg-[#000000]'
                }`}
              >
                <span>All Topics</span>
                <span className="font-mono text-[11px] opacity-70">{counts.all}</span>
              </button>

              <button
                type="button"
                onClick={() => selectSmartView('starred')}
                className={`w-full min-h-[34px] px-2.5 py-1.5 rounded-[2px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  navMode === 'smart' && smartView === 'starred'
                    ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                    : 'text-[#E5E5E5] hover:bg-[#000000]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                  <span>Starred</span>
                </span>
                <span className="font-mono text-[11px] opacity-70">{counts.starred}</span>
              </button>
            </div>

            <div className="space-y-1 pt-2 border-t border-[#262626]">
              <div className="px-2 pb-1 flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C8C8C]">
                  Topics
                </span>
                <button
                  type="button"
                  onClick={() => setIsNewTopicOpen(!isNewTopicOpen)}
                  className="text-[11px] text-[#14B8A6] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>New</span>
                </button>
              </div>

              {todoLists.map((topic) => {
                const topicPending = todos.filter(
                  (t) => (t.listName || 'My Tasks') === topic && !t.completed
                ).length;
                const isActive = navMode === 'topic' && selectedTopic === topic;
                return (
                  <div
                    key={topic}
                    onClick={() => selectTopicView(topic)}
                    className={`min-h-[34px] px-2.5 py-1.5 rounded-[2px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                        : 'text-[#E5E5E5] hover:bg-[#000000]'
                    }`}
                  >
                    <span className="truncate">{topic}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] opacity-70">{topicPending}</span>
                      {topic !== 'My Tasks' && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteTopic(topic, e)}
                          className="text-xs opacity-60 hover:text-[#FF5500] cursor-pointer"
                          title={`Delete topic "${topic}"`}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Main Google Tasks Canvas */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Topics Underline Bar */}
          <div className="flex items-center justify-between border-b border-[#262626] bg-[#000000] px-1.5 sm:px-4">
            <div
              className={`${
                apkLayout ? 'flex' : 'flex lg:hidden'
              } items-center gap-0.5 overflow-x-auto scrollbar-none flex-1 min-w-0`}
            >
              {/* Starred Icon Tab */}
              <button
                type="button"
                onClick={() => selectSmartView('starred')}
                className={`min-h-[42px] px-3 flex items-center justify-center border-b-2 transition-colors shrink-0 cursor-pointer ${
                  navMode === 'smart' && smartView === 'starred'
                    ? 'border-[#FF5500] text-[#FF5500]'
                    : 'border-transparent text-[#8C8C8C] hover:text-[#FFFFFF]'
                }`}
                title="Starred"
                aria-label="Starred"
              >
                <Star
                  className="w-4 h-4"
                  strokeWidth={1.75}
                  fill={navMode === 'smart' && smartView === 'starred' ? 'currentColor' : 'none'}
                />
              </button>

              {/* All Topics Tab */}
              <button
                type="button"
                onClick={() => selectSmartView('all')}
                className={`min-h-[42px] px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  navMode === 'smart' && smartView === 'all'
                    ? 'border-[#FFFFFF] text-[#FFFFFF]'
                    : 'border-transparent text-[#8C8C8C] hover:text-[#FFFFFF]'
                }`}
              >
                All ({counts.all})
              </button>

              {/* Custom Topics Tabs */}
              {todoLists.map((topic) => {
                const isActive = navMode === 'topic' && selectedTopic === topic;
                const topicCount = todos.filter(
                  (t) => (t.listName || 'My Tasks') === topic && !t.completed
                ).length;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => selectTopicView(topic)}
                    className={`min-h-[42px] px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'border-[#14B8A6] text-[#FFFFFF]'
                        : 'border-transparent text-[#8C8C8C] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <span>{topic}</span>
                    {topicCount > 0 && (
                      <span className="font-mono text-[10px] opacity-70">{topicCount}</span>
                    )}
                  </button>
                );
              })}

              {/* + New Topic Button */}
              <button
                type="button"
                onClick={() => setIsNewTopicOpen(!isNewTopicOpen)}
                className="min-h-[42px] px-2.5 text-xs font-medium text-[#14B8A6] hover:text-[#FFFFFF] whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>New topic</span>
              </button>
            </div>

            {/* Desktop Heading when sidebar is shown */}
            {!apkLayout && (
              <div className="hidden lg:flex items-center gap-2 py-2.5">
                <span className="text-sm font-bold text-[#FFFFFF]">{activeTopicLabel}</span>
                <span className="font-mono text-xs text-[#8C8C8C]">
                  {pendingTodos.length} active
                </span>
              </div>
            )}

            {/* Right Controls: Delete active custom topic + Search */}
            <div className="flex items-center gap-1 pl-1 shrink-0">
              {navMode === 'topic' && selectedTopic !== 'My Tasks' && (
                <button
                  type="button"
                  onClick={() => handleDeleteTopic(selectedTopic)}
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                  title={`Delete topic "${selectedTopic}"`}
                  aria-label={`Delete topic "${selectedTopic}"`}
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSearchBar((s) => !s)}
                className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full cursor-pointer ${
                  showSearchBar || searchQuery
                    ? 'text-[#14B8A6] bg-[#0A0A0A]'
                    : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                }`}
                title="Search"
                aria-label="Search tasks"
              >
                <Search className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Slim Date Bar (Restored cleanly for Work Efficiency date filtering — no Deadlines) */}
          <div className="px-3 sm:px-6 py-2 border-b border-[#262626] bg-[#000000] flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1 shrink-0">
              {(
                [
                  { id: 'all', label: 'All Dates' },
                  { id: 'today', label: 'Today' },
                  { id: 'tomorrow', label: 'Tomorrow' },
                ] as { id: DateScope; label: string }[]
              ).map((pill) => {
                const isSelected = dateScope === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => applyDateScope(pill.id)}
                    className={`min-h-[28px] px-2.5 text-[11px] rounded-[4px] border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                        : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleStepCustomDate(-1)}
                className="min-h-[28px] min-w-[28px] flex items-center justify-center bg-[#000000] border border-[#262626] hover:border-[#FFFFFF] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[4px] cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <input
                type="date"
                value={pickerDateValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    applyDateScope('all');
                    return;
                  }
                  if (val === todayStr) applyDateScope('today');
                  else if (val === tomorrowStr) applyDateScope('tomorrow');
                  else applyDateScope('custom', val);
                }}
                className={`min-h-[28px] px-2 text-[11px] font-mono rounded-[4px] border bg-[#000000] focus:outline-none cursor-pointer ${
                  dateScope === 'custom'
                    ? 'border-[#14B8A6] text-[#14B8A6]'
                    : 'border-[#262626] text-[#FFFFFF]'
                }`}
                aria-label="Filter by date"
                title="Pick a date to filter items for that date"
              />

              <button
                type="button"
                onClick={() => handleStepCustomDate(1)}
                className="min-h-[28px] min-w-[28px] flex items-center justify-center bg-[#000000] border border-[#262626] hover:border-[#FFFFFF] text-[#8C8C8C] hover:text-[#FFFFFF] rounded-[4px] cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Inline New Topic Creator */}
          {isNewTopicOpen && (
            <form
              onSubmit={handleCreateTopic}
              className="px-3.5 sm:px-6 py-2.5 border-b border-[#262626] bg-[#0A0A0A] flex items-center gap-2"
            >
              <input
                type="text"
                autoFocus
                required
                placeholder="Topic name (e.g. DSA, Errands, Gym)..."
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                className="flex-1 min-h-[36px] px-3 text-xs bg-[#000000] border border-[#14B8A6] rounded-[4px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[36px] px-3 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[4px] cursor-pointer"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setIsNewTopicOpen(false)}
                className="min-h-[36px] px-2.5 text-xs text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Expandable Search Bar */}
          {showSearchBar && (
            <div className="px-3.5 sm:px-6 py-2.5 border-b border-[#262626] bg-[#0A0A0A] flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8C8C8C] pointer-events-none"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search topics or items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[34px] pl-8 pr-3 text-xs bg-[#000000] border border-[#262626] rounded-[4px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-[#FF5500] px-1.5 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Calm Single-Line "Add item" Trigger */}
          <div className={apkLayout ? 'px-3 pt-3 pb-2' : ''}>
            <button
              type="button"
              onClick={openComposer}
              className={
                apkLayout
                  ? 'w-full px-3.5 py-3 rounded-xl apk-mini-tile border border-[#14B8A6]/30 hover:border-[#14B8A6]/60 flex items-center gap-3 text-left transition-all active:scale-[0.99] cursor-pointer group'
                  : 'w-full px-3.5 sm:px-6 py-3.5 border-b border-[#262626] bg-[#000000] hover:bg-[#0A0A0A] flex items-center gap-3 text-left transition-colors cursor-pointer group'
              }
            >
              <span className="w-6 h-6 rounded-full bg-[#14B8A6]/15 flex items-center justify-center text-[#14B8A6] group-hover:text-[#FFFFFF] shrink-0">
                <Plus className="w-4 h-4" strokeWidth={2.25} />
              </span>
              <span className="text-sm text-[#8C8C8C] group-hover:text-[#FFFFFF]">
                Add item{navMode === 'topic' ? ` in ${selectedTopic}` : ''}
                {activeExactDate ? ` · ${formatReadableDate(activeExactDate, todayStr, tomorrowStr)}` : ''}...
              </span>
            </button>
          </div>

          {/* Calm Items Feed */}
          <div className="flex-1 pb-6">
            {pendingTodos.length === 0 ? (
              <div className="px-6 py-16 text-center space-y-2">
                <p className="text-sm font-semibold text-[#FFFFFF]">
                  {activeExactDate
                    ? `No items for ${formatReadableDate(activeExactDate, todayStr, tomorrowStr)}`
                    : completedTodos.length > 0
                    ? 'All items completed'
                    : `No items in ${activeTopicLabel}`}
                </p>
                <p className="text-xs text-[#8C8C8C]">
                  {activeExactDate
                    ? 'Showing only tasks scheduled for this date.'
                    : completedTodos.length > 0
                    ? 'Expand Completed below to review finished items.'
                    : 'Tap + Add item above or the + button to add something here.'}
                </p>
                {dateScope !== 'all' && (
                  <button
                    type="button"
                    onClick={() => applyDateScope('all')}
                    className="mt-2 min-h-[32px] px-3 py-1 text-xs font-medium border border-[#262626] hover:border-[#FFFFFF] text-[#E5E5E5] rounded-[4px] cursor-pointer"
                  >
                    Show All Dates
                  </button>
                )}
              </div>
            ) : (
              <div className={apkLayout ? 'px-3 space-y-2.5' : 'divide-y divide-[#1A1A1A]'}>
                {pendingTodos.map((item) => renderTaskRow(item))}
              </div>
            )}
          </div>

          {/* Collapsible Completed Section */}
          {completedTodos.length > 0 && (
            <div
              className={
                apkLayout
                  ? 'mx-3 mb-20 rounded-xl bg-[#000000] border border-[#262626] overflow-hidden'
                  : 'border-t border-[#262626] bg-[#050505]'
              }
            >
              <div className="px-4 sm:px-6 py-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowCompletedSection(!showCompletedSection)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#A3A3A3] hover:text-[#FFFFFF] cursor-pointer"
                >
                  {showCompletedSection ? (
                    <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  )}
                  <span>Completed ({completedTodos.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearCompletedInView}
                  className="text-xs text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                >
                  Clear
                </button>
              </div>

              {showCompletedSection && (
                <div
                  className={
                    apkLayout
                      ? 'px-2.5 pb-2.5 space-y-2 border-t border-white/[0.06] pt-2'
                      : 'divide-y divide-[#1A1A1A] border-t border-[#262626]'
                  }
                >
                  {completedTodos.map((item) => renderTaskRow(item))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Google Tasks Floating Action Button (+) */}
      <button
        type="button"
        onClick={openComposer}
        className={`${
          apkLayout ? 'flex' : 'flex lg:hidden'
        } fixed bottom-[72px] right-4 z-40 w-13 h-13 rounded-2xl ${
          apkLayout
            ? 'bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] border border-[#FFFFFF] shadow-[0_10px_28px_rgba(255,255,255,0.18)]'
            : 'bg-[#FF5500] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#000000] border border-[#FF5500] shadow-[0_10px_30px_rgba(255,85,0,0.42)] ring-1 ring-white/25'
        } items-center justify-center active:scale-90 transition-all duration-150 cursor-pointer`}
        title="New item"
        aria-label="New item"
      >
        <Plus className="w-6 h-6" strokeWidth={2.25} />
      </button>

      {/* Clean Google Tasks Bottom-Sheet Composer (Topics + Date + Title + Details/Steps) */}
      {isComposerOpen && (
        <div
          className="fixed inset-0 z-50 pop-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsComposerOpen(false)}
        >
          <form
            onSubmit={handleAddTask}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg pop-sheet-panel rounded-t-3xl sm:rounded-xl p-5 pt-3 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="w-10 h-1 rounded-full bg-[#404040] mx-auto" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#8C8C8C]">
                New Item · {taskTopic}
              </span>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                aria-label="Close composer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              required
              placeholder="New task..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-1 py-2 text-base bg-transparent border-b border-[#262626] text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-[#14B8A6]"
            />

            {showNotesInput && (
              <textarea
                rows={2}
                placeholder="Add details..."
                value={taskNotes}
                onChange={(e) => setTaskNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[4px] text-[#E5E5E5] placeholder:text-[#737373] focus:outline-none focus:border-[#14B8A6] resize-none"
              />
            )}

            {showStepsInput && (
              <div className="space-y-2 p-3 bg-[#000000] border border-[#262626] rounded-[4px]">
                {composerSteps.map((step, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-xs text-[#E5E5E5]">
                    <span className="flex items-center gap-2 truncate">
                      <span className="w-3.5 h-3.5 rounded-full border border-[#737373] inline-block shrink-0" />
                      <span className="truncate">{step}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setComposerSteps((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add subtask step..."
                    value={composerStepDraft}
                    onChange={(e) => setComposerStepDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && composerStepDraft.trim()) {
                        e.preventDefault();
                        setComposerSteps((prev) => [...prev, composerStepDraft.trim()]);
                        setComposerStepDraft('');
                      }
                    }}
                    className="flex-1 min-h-[32px] px-2.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[4px] text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!composerStepDraft.trim()) return;
                      setComposerSteps((prev) => [...prev, composerStepDraft.trim()]);
                      setComposerStepDraft('');
                    }}
                    className="min-h-[32px] px-2.5 text-xs font-semibold border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[4px] cursor-pointer"
                  >
                    + Step
                  </button>
                </div>
              </div>
            )}

            {/* Topic Pills Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {todoLists.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTaskTopic(topic)}
                  className={`min-h-[30px] px-3 text-xs rounded-full border cursor-pointer ${
                    taskTopic === topic
                      ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                      : 'bg-[#000000] text-[#A3A3A3] border-[#262626] hover:border-[#14B8A6]'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Clean Date Picker Row (For Work Efficiency) */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTaskDate(todayStr);
                  setShowCustomDatePicker(false);
                }}
                className={`min-h-[30px] px-3 text-xs rounded-full border cursor-pointer ${
                  taskDate === todayStr
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626]'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setTaskDate(tomorrowStr);
                  setShowCustomDatePicker(false);
                }}
                className={`min-h-[30px] px-3 text-xs rounded-full border cursor-pointer ${
                  taskDate === tomorrowStr
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626]'
                }`}
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setShowCustomDatePicker((s) => !s)}
                className={`min-h-[30px] px-3 text-xs rounded-full border inline-flex items-center gap-1 cursor-pointer ${
                  isCustomDateSelected || showCustomDatePicker
                    ? 'border-[#14B8A6] text-[#14B8A6] bg-[#000000]'
                    : 'border-[#262626] text-[#8C8C8C] bg-[#000000]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{isCustomDateSelected ? taskDate : 'Pick Date'}</span>
              </button>
            </div>

            {showCustomDatePicker && (
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="w-full min-h-[36px] px-3 text-xs font-mono bg-[#000000] border border-[#14B8A6] rounded-[4px] text-[#FFFFFF] focus:outline-none"
              />
            )}

            {/* Bottom Toolbar: Note + Subtasks + Save */}
            <div className="pt-2 border-t border-[#262626] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNotesInput((s) => !s)}
                  className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-full text-xs cursor-pointer ${
                    showNotesInput || taskNotes.trim()
                      ? 'text-[#14B8A6] bg-[#000000] border border-[#14B8A6]'
                      : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                >
                  <AlignLeft className="w-4 h-4" strokeWidth={1.75} />
                  <span>Details</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowStepsInput((s) => !s)}
                  className={`min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-full text-xs cursor-pointer ${
                    showStepsInput || composerSteps.length > 0
                      ? 'text-[#14B8A6] bg-[#000000] border border-[#14B8A6]'
                      : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                >
                  <ListChecks className="w-4 h-4" strokeWidth={1.75} />
                  <span>Subtasks</span>
                </button>
              </div>

              <button
                type="submit"
                className="min-h-[38px] px-5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-full transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clean Google Tasks Item Detail Sheet (Title + Topic + Date + Details + Subtasks) */}
      {detailTask && (
        <div
          className="fixed inset-0 z-50 pop-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailTaskId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto pop-sheet-panel rounded-t-3xl sm:rounded-xl p-5 pt-3 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="w-10 h-1 rounded-full bg-[#404040] mx-auto" />
            {/* Top Controls: Topic Picker + Star + Delete + Close */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
                <select
                  value={detailTask.listName || 'My Tasks'}
                  onChange={(e) => updateTodo(detailTask.id, { listName: e.target.value })}
                  className="text-xs font-medium bg-[#000000] border border-[#262626] rounded-[4px] px-2.5 py-1 text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                >
                  {todoLists.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateTodo(detailTask.id, { starred: !detailTask.starred })}
                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full cursor-pointer ${
                    detailTask.starred ? 'text-[#FF5500]' : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                  title={detailTask.starred ? 'Unstar' : 'Star'}
                >
                  <Star
                    className="w-4 h-4"
                    strokeWidth={1.75}
                    fill={detailTask.starred ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTodo(detailTask.id)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTaskId(null)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                  title="Close"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Title & Complete Toggle */}
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() =>
                  updateTodo(detailTask.id, { completed: !detailTask.completed })
                }
                className="mt-1.5 shrink-0 cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    detailTask.completed
                      ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                      : 'border-[#8C8C8C]'
                  }`}
                >
                  {detailTask.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </button>
              <input
                type="text"
                value={detailTask.title}
                onChange={(e) => updateTodo(detailTask.id, { title: e.target.value })}
                className="flex-1 px-1 py-1 text-base sm:text-lg font-semibold bg-transparent border-b border-transparent focus:border-[#14B8A6] text-[#FFFFFF] focus:outline-none"
              />
            </div>

            {/* Date Picker (For Work Efficiency Calculation — No Deadline) */}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
              <input
                type="date"
                value={detailTask.date}
                onChange={(e) => updateTodo(detailTask.id, { date: e.target.value })}
                className="flex-1 min-h-[36px] px-2.5 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[4px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="button"
                onClick={() => updateTodo(detailTask.id, { date: todayStr })}
                className={`min-h-[36px] px-2.5 text-xs rounded-[4px] border cursor-pointer ${
                  detailTask.date === todayStr
                    ? 'border-[#FFFFFF] text-[#FFFFFF]'
                    : 'border-[#262626] text-[#8C8C8C]'
                }`}
              >
                Today
              </button>
            </div>

            {/* Notes / Details */}
            <div className="flex items-start gap-3">
              <AlignLeft className="w-4 h-4 text-[#8C8C8C] mt-2.5 shrink-0" strokeWidth={1.5} />
              <textarea
                rows={3}
                placeholder="Add details..."
                value={detailTask.notes || ''}
                onChange={(e) => updateTodo(detailTask.id, { notes: e.target.value })}
                className="flex-1 px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[4px] text-[#E5E5E5] placeholder:text-[#737373] focus:outline-none focus:border-[#14B8A6] resize-none leading-relaxed"
              />
            </div>

            {/* Subtasks */}
            <div className="space-y-2 pt-2 border-t border-[#262626]">
              <span className="block text-[11px] font-medium text-[#8C8C8C]">
                Subtasks ({(detailTask.subtasks || []).length})
              </span>

              {(detailTask.subtasks || []).length > 0 && (
                <div className="space-y-1">
                  {(detailTask.subtasks || []).map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between gap-2 py-1">
                      <button
                        type="button"
                        onClick={() => handleToggleSubtask(detailTask.id, sub.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 min-h-[30px] cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            sub.done
                              ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                              : 'border-[#8C8C8C]'
                          }`}
                        >
                          {sub.done && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`text-xs break-words ${
                            sub.done ? 'line-through text-[#8C8C8C]' : 'text-[#E5E5E5]'
                          }`}
                        >
                          {sub.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(detailTask.id, sub.id)}
                        className="min-w-[30px] min-h-[30px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => handleAddSubtask(detailTask.id, e)}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Add subtask..."
                  value={subtaskDraft}
                  onChange={(e) => setSubtaskDraft(e.target.value)}
                  className="flex-1 min-h-[36px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[4px] text-[#FFFFFF] placeholder:text-[#737373] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[36px] px-3.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[4px] cursor-pointer"
                >
                  Add
                </button>
              </form>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailTaskId(null)}
                className="min-h-[38px] px-5 text-xs font-semibold bg-[#FFFFFF] text-[#000000] hover:bg-[#14B8A6] rounded-full cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
