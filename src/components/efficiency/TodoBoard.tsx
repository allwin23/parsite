import React, { useState, useMemo } from 'react';
import {
  ArrowRightCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flag,
  ListPlus,
  Plus,
  Search,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  calculateDaysSinceDate,
  getLocalDateString,
  type ParsaveTodoItem,
  type TodoPriority,
} from '../../lib/parsaveStorage';

type SmartView = 'all' | 'today' | 'starred' | 'nodate' | 'date';

interface TodoBoardProps {
  todos: ParsaveTodoItem[];
  todoLists: string[];
  workEfficiency: number | null;
  now: Date;
  onChangeTodos: (nextTodos: ParsaveTodoItem[]) => void;
  onChangeLists: (nextLists: string[]) => void;
}

const CATEGORIES = ['Deep Work', 'Code', 'Health', 'Admin', 'Personal'];

export const TodoBoard: React.FC<TodoBoardProps> = ({
  todos,
  todoLists,
  workEfficiency,
  now,
  onChangeTodos,
  onChangeLists,
}) => {
  const todayStr = useMemo(() => getLocalDateString(now), [now]);
  const tomorrowStr = useMemo(() => {
    const tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return getLocalDateString(tmr);
  }, [now]);

  // Active Navigation (either a Smart View OR a specific List)
  const [navMode, setNavMode] = useState<'smart' | 'list'>('smart');
  const [smartView, setSmartView] = useState<SmartView>('all');
  const [selectedList, setSelectedList] = useState<string>('My Tasks');
  const [filterDate, setFilterDate] = useState<string>(() => getLocalDateString(now));

  // New List inline creator
  const [isNewListOpen, setIsNewListOpen] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Quick Add Task State
  const [title, setTitle] = useState('');
  const [taskDate, setTaskDate] = useState<string>(() => getLocalDateString(now));
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [taskDeadline, setTaskDeadline] = useState<string>('');
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [taskList, setTaskList] = useState<string>('My Tasks');
  const [taskPriority, setTaskPriority] = useState<TodoPriority>('medium');
  const [taskCategory, setTaskCategory] = useState<string>('Deep Work');
  const [taskNotes, setTaskNotes] = useState('');
  const [showNotesInput, setShowNotesInput] = useState(false);

  // Filters & UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TodoPriority>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [showCompletedSection, setShowCompletedSection] = useState(false);

  // Counts for sidebar
  const counts = useMemo(() => {
    const pending = todos.filter((t) => !t.completed);
    return {
      all: pending.length,
      today: pending.filter((t) => t.date === todayStr).length,
      starred: pending.filter((t) => Boolean(t.starred)).length,
      nodate: pending.filter((t) => !t.date).length,
      overdue: pending.filter(
        (t) =>
          (Boolean(t.date) && t.date < todayStr) ||
          (Boolean(t.deadline) && (t.deadline as string) < todayStr)
      ).length,
    };
  }, [todos, todayStr]);

  // Filter + Split into Pending vs Completed (Google Tasks style)
  const { pendingTodos, completedTodos } = useMemo(() => {
    const priorityRank: Record<TodoPriority, number> = { high: 0, medium: 1, low: 2 };
    const q = searchQuery.trim().toLowerCase();

    const matches = todos.filter((t) => {
      const list = t.listName || 'My Tasks';
      if (navMode === 'list') {
        if (list !== selectedList) return false;
      } else {
        if (smartView === 'today' && t.date !== todayStr) return false;
        if (smartView === 'starred' && !t.starred) return false;
        if (smartView === 'nodate' && Boolean(t.date)) return false;
        if (smartView === 'date' && t.date !== filterDate) return false;
      }

      const p = t.priority || 'medium';
      if (priorityFilter !== 'all' && p !== priorityFilter) return false;

      if (q) {
        const hit =
          t.title.toLowerCase().includes(q) ||
          list.toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const sortTasks = (arr: ParsaveTodoItem[]) =>
      [...arr].sort((a, b) => {
        if (Boolean(a.starred) !== Boolean(b.starred)) return a.starred ? -1 : 1;
        const pa = priorityRank[a.priority || 'medium'];
        const pb = priorityRank[b.priority || 'medium'];
        if (pa !== pb) return pa - pb;
        return (b.date || '').localeCompare(a.date || '');
      });

    return {
      pendingTodos: sortTasks(matches.filter((t) => !t.completed)),
      completedTodos: sortTasks(matches.filter((t) => t.completed)),
    };
  }, [
    todos,
    navMode,
    selectedList,
    smartView,
    filterDate,
    todayStr,
    priorityFilter,
    searchQuery,
  ]);

  // Navigation Handlers
  const selectSmartView = (view: SmartView) => {
    setNavMode('smart');
    setSmartView(view);
    if (view === 'today') setTaskDate(todayStr);
    else if (view === 'nodate') setTaskDate('');
    else if (view === 'date') setTaskDate(filterDate);
  };

  const selectListView = (listName: string) => {
    setNavMode('list');
    setSelectedList(listName);
    setTaskList(listName);
  };

  // List CRUD
  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    const exists = todoLists.some((l) => l.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      onChangeLists([...todoLists, trimmed]);
    }
    selectListView(trimmed);
    setNewListName('');
    setIsNewListOpen(false);
  };

  const handleDeleteList = (listName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (listName === 'My Tasks') return;
    onChangeLists(todoLists.filter((l) => l !== listName));
    onChangeTodos(
      todos.map((t) =>
        (t.listName || 'My Tasks') === listName ? { ...t, listName: 'My Tasks' } : t
      )
    );
    if (navMode === 'list' && selectedList === listName) {
      selectSmartView('all');
    }
    if (taskList === listName) {
      setTaskList('My Tasks');
    }
  };

  // Task CRUD
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const item: ParsaveTodoItem = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      date: taskDate, // '' for No Date
      deadline: taskDeadline || undefined,
      listName: taskList || 'My Tasks',
      notes: taskNotes.trim() || undefined,
      starred: navMode === 'smart' && smartView === 'starred',
      completed: false,
      priority: taskPriority,
      category: taskCategory,
      subtasks: [],
      createdAt: new Date().toISOString(),
    };

    onChangeTodos([item, ...todos]);
    setTitle('');
    setTaskNotes('');
    setTaskDeadline('');
    setShowNotesInput(false);
    setShowDeadlinePicker(false);
  };

  const updateTodo = (id: string, patch: Partial<ParsaveTodoItem>) => {
    onChangeTodos(todos.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleDeleteTodo = (id: string) => {
    onChangeTodos(todos.filter((t) => t.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const handleCyclePriority = (item: ParsaveTodoItem) => {
    const order: TodoPriority[] = ['high', 'medium', 'low'];
    const curr = item.priority || 'medium';
    const next = order[(order.indexOf(curr) + 1) % order.length];
    updateTodo(item.id, { priority: next });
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

  const handleCarryOverOverdue = () => {
    onChangeTodos(
      todos.map((t) =>
        !t.completed && Boolean(t.date) && t.date < todayStr
          ? { ...t, date: todayStr }
          : t
      )
    );
  };

  const handleClearCompletedInView = () => {
    const completedIds = new Set(completedTodos.map((t) => t.id));
    onChangeTodos(todos.filter((t) => !completedIds.has(t.id)));
  };

  const activeHeading =
    navMode === 'list'
      ? selectedList
      : smartView === 'today'
      ? 'Today'
      : smartView === 'starred'
      ? 'Starred'
      : smartView === 'nodate'
      ? 'No Date'
      : smartView === 'date'
      ? `Date: ${filterDate}`
      : 'All Tasks';

  const isCustomDateSelected =
    Boolean(taskDate) && taskDate !== todayStr && taskDate !== tomorrowStr;

  const renderTaskRow = (item: ParsaveTodoItem) => {
    const p = item.priority || 'medium';
    const subtasks = item.subtasks || [];
    const subDone = subtasks.filter((s) => s.done).length;
    const isExpanded = expandedId === item.id;
    const isDateOverdue = !item.completed && Boolean(item.date) && item.date < todayStr;
    const deadlineDaysLeft = item.deadline
      ? (() => {
          const d = calculateDaysSinceDate(item.deadline, now);
          return d !== null ? -d : null;
        })()
      : null;

    const priorityDot =
      p === 'high' ? 'bg-[#FF5500]' : p === 'medium' ? 'bg-[#FFFFFF]' : 'bg-[#8C8C8C]';

    return (
      <div
        key={item.id}
        className={`transition-colors ${
          isExpanded ? 'bg-[#0A0A0A]' : 'bg-[#000000] hover:bg-[#0A0A0A]'
        }`}
      >
        <div className="px-4 py-3 flex items-start justify-between gap-3">
          {/* Left: Checkbox + Content */}
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => updateTodo(item.id, { completed: !item.completed })}
              className="mt-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer shrink-0"
              aria-label={`Mark "${item.title}" as ${
                item.completed ? 'pending' : 'completed'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                  item.completed
                    ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                    : 'border-[#8C8C8C] hover:border-[#FFFFFF]'
                }`}
              >
                {item.completed && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCyclePriority(item)}
                  className="p-0.5 cursor-pointer shrink-0"
                  title={`Priority: ${p} (click to cycle)`}
                >
                  <span className={`block w-1.5 h-1.5 rounded-full ${priorityDot}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpandedId(isExpanded ? null : item.id);
                    setSubtaskDraft('');
                  }}
                  className={`text-left text-sm leading-snug truncate cursor-pointer ${
                    item.completed
                      ? 'line-through text-[#8C8C8C]'
                      : 'text-[#FFFFFF] font-medium hover:text-[#14B8A6]'
                  }`}
                >
                  {item.title}
                </button>
              </div>

              {item.notes && !isExpanded && (
                <p className="text-xs text-[#8C8C8C] line-clamp-1 pl-3.5">
                  {item.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pl-3.5 text-[11px]">
                <span
                  className={`font-mono ${
                    isDateOverdue ? 'text-[#FF5500]' : 'text-[#8C8C8C]'
                  }`}
                >
                  {item.date
                    ? item.date === todayStr
                      ? 'Today'
                      : item.date === tomorrowStr
                      ? 'Tomorrow'
                      : item.date
                    : 'No date'}
                  {isDateOverdue ? ' · overdue' : ''}
                </span>

                {item.deadline && (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] border font-mono ${
                      !item.completed && deadlineDaysLeft !== null && deadlineDaysLeft <= 0
                        ? 'border-[#FF5500] text-[#FF5500]'
                        : 'border-[#262626] text-[#14B8A6]'
                    }`}
                  >
                    <Flag className="w-2.5 h-2.5" strokeWidth={1.5} />
                    <span>
                      Due {item.deadline}
                      {!item.completed && deadlineDaysLeft !== null
                        ? deadlineDaysLeft < 0
                          ? ' (past)'
                          : deadlineDaysLeft === 0
                          ? ' (today)'
                          : ` (${deadlineDaysLeft}d)`
                        : ''}
                    </span>
                  </span>
                )}

                {navMode !== 'list' && (
                  <span className="text-[#8C8C8C] border border-[#262626] px-1.5 py-0.5 rounded-[2px]">
                    {item.listName || 'My Tasks'}
                  </span>
                )}

                {item.category && (
                  <span className="text-[#14B8A6]">{item.category}</span>
                )}

                {subtasks.length > 0 && (
                  <span className="font-mono text-[#8C8C8C]">
                    {subDone}/{subtasks.length} steps
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Star, Expand, Delete */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => updateTodo(item.id, { starred: !item.starred })}
              className={`min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer ${
                item.starred ? 'text-[#FF5500]' : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
              }`}
              title={item.starred ? 'Unstar' : 'Star'}
            >
              <Star
                className="w-3.5 h-3.5"
                strokeWidth={1.5}
                fill={item.starred ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                setExpandedId(isExpanded ? null : item.id);
                setSubtaskDraft('');
              }}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              title="Edit details, date, deadline & subtasks"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDeleteTodo(item.id)}
              className="min-w-[32px] min-h-[32px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
              title="Delete task"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Clean Google-Tasks-Style Inline Details Drawer */}
        {isExpanded && (
          <div className="px-4 sm:px-6 pb-4 pt-3 border-t border-[#262626] bg-[#0A0A0A] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <label className="space-y-1">
                <span className="block text-[10px] text-[#8C8C8C]">List</span>
                <select
                  value={item.listName || 'My Tasks'}
                  onChange={(e) => updateTodo(item.id, { listName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                >
                  {todoLists.map((list) => (
                    <option key={list} value={list}>
                      {list}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[10px] text-[#8C8C8C]">Category</span>
                <select
                  value={item.category || 'Deep Work'}
                  onChange={(e) => updateTodo(item.id, { category: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1">
                <span className="block text-[10px] text-[#8C8C8C]">Scheduled Date</span>
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={item.date}
                    onChange={(e) => updateTodo(item.id, { date: e.target.value })}
                    className="flex-1 min-w-0 px-2 py-1.5 text-[11px] font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <button
                    type="button"
                    onClick={() => updateTodo(item.id, { date: '' })}
                    className={`px-2 py-1.5 text-[11px] border rounded-[2px] cursor-pointer ${
                      !item.date
                        ? 'border-[#FF5500] text-[#FF5500]'
                        : 'border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF]'
                    }`}
                  >
                    No Date
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] text-[#8C8C8C]">Deadline</span>
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={item.deadline || ''}
                    onChange={(e) =>
                      updateTodo(item.id, { deadline: e.target.value || undefined })
                    }
                    className="flex-1 min-w-0 px-2 py-1.5 text-[11px] font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  />
                  {item.deadline && (
                    <button
                      type="button"
                      onClick={() => updateTodo(item.id, { deadline: undefined })}
                      className="p-1.5 border border-[#262626] hover:border-[#FF5500] text-[#8C8C8C] hover:text-[#FF5500] rounded-[2px] cursor-pointer"
                      title="Clear deadline"
                    >
                      <X className="w-3 h-3" strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Notes or details..."
              value={item.notes || ''}
              onChange={(e) => updateTodo(item.id, { notes: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] leading-[1.6]"
            />

            {/* Subtasks */}
            <div className="space-y-2">
              {subtasks.length > 0 && (
                <div className="space-y-1">
                  {subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleSubtask(item.id, sub.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            sub.done
                              ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                              : 'border-[#8C8C8C]'
                          }`}
                        >
                          {sub.done && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`text-xs truncate ${
                            sub.done ? 'line-through text-[#8C8C8C]' : 'text-[#E5E5E5]'
                          }`}
                        >
                          {sub.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(item.id, sub.id)}
                        className="p-1 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => handleAddSubtask(item.id, e)}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Add subtask..."
                  value={subtaskDraft}
                  onChange={(e) => setSubtaskDraft(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  Add
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="border border-[#262626] bg-[#000000]">
      {/* Section Header */}
      <div className="px-5 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
            <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">To-Do List</h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Clean daily task board with lists, Today/No Date scheduling, deadlines, and notes.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {counts.overdue > 0 && (
            <button
              type="button"
              onClick={handleCarryOverOverdue}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[#FF5500] text-[#FF5500] hover:bg-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] transition-colors cursor-pointer"
            >
              <ArrowRightCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Move {counts.overdue} overdue to today</span>
            </button>
          )}
          <div className="text-right shrink-0">
            <div className="text-[11px] text-[#8C8C8C]">Work Efficiency</div>
            <div className="font-mono text-sm sm:text-base font-bold text-[#14B8A6]">
              {workEfficiency !== null ? `${workEfficiency}%` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Google Tasks Split Body: Left Views/Lists Rail + Right Task Feed */}
      <div className="flex flex-col lg:flex-row">
        {/* Left Navigation Rail */}
        <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-[#262626] bg-[#0A0A0A] p-3.5 space-y-4">
          {/* Smart Views */}
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#8C8C8C]">
              Views
            </div>
            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {(
                [
                  { id: 'all', label: 'All Tasks', count: counts.all },
                  { id: 'today', label: 'Today', count: counts.today },
                  { id: 'starred', label: 'Starred', count: counts.starred },
                  { id: 'nodate', label: 'No Date', count: counts.nodate },
                ] as { id: SmartView; label: string; count: number }[]
              ).map((v) => {
                const isActive = navMode === 'smart' && smartView === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectSmartView(v.id)}
                    className={`min-h-[34px] px-2.5 py-1.5 rounded-[2px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                        : 'text-[#E5E5E5] hover:bg-[#000000]'
                    }`}
                  >
                    <span className="truncate">{v.label}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        isActive ? 'text-[#000000]/70' : 'text-[#8C8C8C]'
                      }`}
                    >
                      {v.count}
                    </span>
                  </button>
                );
              })}

              {/* By Date Picker */}
              <div
                className={`px-2.5 py-1.5 rounded-[2px] flex items-center justify-between gap-2 shrink-0 ${
                  navMode === 'smart' && smartView === 'date'
                    ? 'border border-[#14B8A6] bg-[#000000]'
                    : 'border border-transparent'
                }`}
              >
                <span className="text-xs text-[#8C8C8C] shrink-0">Date:</span>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    setFilterDate(val);
                    setNavMode('smart');
                    setSmartView('date');
                    setTaskDate(val);
                  }}
                  className="bg-transparent text-[11px] font-mono text-[#FFFFFF] focus:outline-none cursor-pointer"
                  aria-label="Filter by date"
                />
              </div>
            </div>
          </div>

          {/* Lists Section */}
          <div className="space-y-1 pt-2 border-t border-[#262626]">
            <div className="px-2 pb-1 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C8C8C]">
                Lists
              </span>
              <button
                type="button"
                onClick={() => setIsNewListOpen(!isNewListOpen)}
                className="text-[11px] text-[#14B8A6] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ListPlus className="w-3 h-3" strokeWidth={1.5} />
                <span>New</span>
              </button>
            </div>

            {isNewListOpen && (
              <form onSubmit={handleCreateList} className="pb-2 space-y-1.5">
                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="List name..."
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#000000] border border-[#14B8A6] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    className="flex-1 py-1 text-[11px] font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsNewListOpen(false)}
                    className="px-2 py-1 text-[11px] border border-[#262626] text-[#8C8C8C] rounded-[2px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {todoLists.map((list) => {
                const listPending = todos.filter(
                  (t) => (t.listName || 'My Tasks') === list && !t.completed
                ).length;
                const isActive = navMode === 'list' && selectedList === list;
                return (
                  <div
                    key={list}
                    onClick={() => selectListView(list)}
                    className={`min-h-[34px] px-2.5 py-1.5 rounded-[2px] text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                        : 'text-[#E5E5E5] hover:bg-[#000000]'
                    }`}
                  >
                    <span className="truncate">{list}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-mono text-[11px] ${
                          isActive ? 'text-[#000000]/70' : 'text-[#8C8C8C]'
                        }`}
                      >
                        {listPending}
                      </span>
                      {list !== 'My Tasks' && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteList(list, e)}
                          className={`text-xs cursor-pointer ${
                            isActive
                              ? 'text-[#000000]/60 hover:text-[#FF5500]'
                              : 'text-[#8C8C8C] hover:text-[#FF5500]'
                          }`}
                          title={`Delete list "${list}"`}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Main Task Canvas */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Bar: Active Heading + Search + Priority Filter */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h3 className="text-sm sm:text-base font-bold text-[#FFFFFF]">
                {activeHeading}
              </h3>
              <span className="font-mono text-xs text-[#8C8C8C]">
                {pendingTodos.length} active
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search
                  className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8C8C8C] pointer-events-none"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <select
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as 'all' | TodoPriority)
                }
                className="px-2.5 py-1.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                aria-label="Priority filter"
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Sleek Everyday Quick-Add Composer */}
          <form
            onSubmit={handleAddTask}
            className="px-4 sm:px-6 py-3.5 border-b border-[#262626] bg-[#0A0A0A] space-y-2.5"
          >
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder={`Add a task to ${taskList}...`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex-1 min-h-[40px] px-3.5 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>Add</span>
              </button>
            </div>

            {/* Single Clean Inline Pill Strip */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setTaskDate(todayStr);
                  setShowCustomDatePicker(false);
                }}
                className={`px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  taskDate === todayStr
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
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
                className={`px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  taskDate === tomorrowStr
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                }`}
              >
                Tomorrow
              </button>

              <button
                type="button"
                onClick={() => {
                  setTaskDate('');
                  setShowCustomDatePicker(false);
                }}
                className={`px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  taskDate === ''
                    ? 'bg-[#FF5500] text-[#FFFFFF] border-[#FF5500] font-semibold'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                }`}
              >
                No Date
              </button>

              <button
                type="button"
                onClick={() => setShowCustomDatePicker(!showCustomDatePicker)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  isCustomDateSelected || showCustomDatePicker
                    ? 'border-[#14B8A6] text-[#14B8A6] bg-[#000000]'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                }`}
              >
                <Calendar className="w-3 h-3" strokeWidth={1.5} />
                <span>{isCustomDateSelected ? taskDate : 'Pick Date'}</span>
              </button>

              <span className="text-[#262626]">|</span>

              <button
                type="button"
                onClick={() => setShowDeadlinePicker(!showDeadlinePicker)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  taskDeadline || showDeadlinePicker
                    ? 'border-[#FF5500] text-[#FF5500] bg-[#000000]'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                }`}
              >
                <Flag className="w-3 h-3" strokeWidth={1.5} />
                <span>{taskDeadline ? `Due ${taskDeadline}` : 'Deadline'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNotesInput(!showNotesInput)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border cursor-pointer ${
                  taskNotes.trim() || showNotesInput
                    ? 'border-[#14B8A6] text-[#14B8A6] bg-[#000000]'
                    : 'bg-[#000000] text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF]'
                }`}
              >
                <StickyNote className="w-3 h-3" strokeWidth={1.5} />
                <span>Note</span>
              </button>

              <div className="flex items-center gap-1.5 ml-auto">
                <select
                  value={taskList}
                  onChange={(e) => setTaskList(e.target.value)}
                  className="px-2 py-1 text-[11px] bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Task list"
                >
                  {todoLists.map((list) => (
                    <option key={list} value={list}>
                      {list}
                    </option>
                  ))}
                </select>

                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TodoPriority)}
                  className="px-2 py-1 text-[11px] bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Priority"
                >
                  <option value="high">High</option>
                  <option value="medium">Med</option>
                  <option value="low">Low</option>
                </select>

                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  className="px-2 py-1 text-[11px] bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Category"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Optional Expanded Date / Deadline / Note Inputs (only shown when toggled) */}
            {(showCustomDatePicker || showDeadlinePicker || showNotesInput) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {showCustomDatePicker && (
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#000000] border border-[#14B8A6] rounded-[2px] text-[11px] text-[#8C8C8C]">
                    <span>Date:</span>
                    <input
                      type="date"
                      value={taskDate}
                      onChange={(e) => setTaskDate(e.target.value)}
                      className="bg-transparent font-mono text-[#FFFFFF] focus:outline-none"
                    />
                  </label>
                )}

                {showDeadlinePicker && (
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#000000] border border-[#FF5500] rounded-[2px] text-[11px] text-[#8C8C8C]">
                    <span>Deadline:</span>
                    <input
                      type="date"
                      value={taskDeadline}
                      onChange={(e) => setTaskDeadline(e.target.value)}
                      className="bg-transparent font-mono text-[#FFFFFF] focus:outline-none"
                    />
                    {taskDeadline && (
                      <button
                        type="button"
                        onClick={() => setTaskDeadline('')}
                        className="text-[#FF5500] hover:text-[#FFFFFF] cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </label>
                )}

                {showNotesInput && (
                  <input
                    type="text"
                    placeholder="Add details or notes..."
                    value={taskNotes}
                    onChange={(e) => setTaskNotes(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                )}
              </div>
            )}
          </form>

          {/* Pending Tasks List */}
          <div className="flex-1">
            {pendingTodos.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#FFFFFF]">
                  {completedTodos.length > 0 ? 'All tasks completed' : 'No pending tasks'}
                </p>
                <p className="text-xs text-[#8C8C8C]">
                  {completedTodos.length > 0
                    ? 'Great work. Expand Completed below to review finished tasks.'
                    : 'Type a task above and hit Enter to add it in seconds.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#262626]">
                {pendingTodos.map((item) => renderTaskRow(item))}
              </div>
            )}
          </div>

          {/* Collapsible Completed Section (Google Tasks style) */}
          {completedTodos.length > 0 && (
            <div className="border-t border-[#262626] bg-[#0A0A0A]">
              <div className="px-4 sm:px-6 py-2.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowCompletedSection(!showCompletedSection)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                >
                  {showCompletedSection ? (
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  <span>Completed ({completedTodos.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearCompletedInView}
                  className="text-[11px] text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                >
                  Clear completed
                </button>
              </div>

              {showCompletedSection && (
                <div className="divide-y divide-[#262626] border-t border-[#262626]">
                  {completedTodos.map((item) => renderTaskRow(item))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
