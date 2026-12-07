import React, { useState, useEffect, useMemo } from 'react';
import {
  Gauge,
  Moon,
  Dumbbell,
  Clock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Trash2,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowRightCircle,
  Download,
  Lock,
} from 'lucide-react';
import {
  applyTargetsFromDate,
  computeDayRowStats,
  computeEfficiencyForPeriod,
  getLocalDateString,
  getMonthPrefix,
  getTargetsForDate,
  getWeekDateBounds,
  getWeekDays,
  loadParsaveData,
  saveParsaveData,
  type ParsaveData,
  type TodoPriority,
} from '../../lib/parsaveStorage';
import { SideQuest } from './SideQuest';

type TodoScopeFilter = 'today' | 'date' | 'week' | 'all' | 'pending' | 'done';

const CATEGORIES = ['Deep Work', 'Code', 'Health', 'Admin', 'Personal'];

export const EfficiencyWorkspace: React.FC = () => {
  const [data, setData] = useState<ParsaveData>(() => loadParsaveData());
  const [now, setNow] = useState<Date>(() => new Date());

  // Draft default targets (applied from today forward without altering past stats)
  const [draftWork, setDraftWork] = useState<string>(() => String(data.dailyTargetHours));
  const [draftSleep, setDraftSleep] = useState<string>(() => String(data.dailySleepTarget));
  const [draftProtein, setDraftProtein] = useState<string>(() => String(data.dailyProteinTarget));
  const [targetsSavedFeedback, setTargetsSavedFeedback] = useState<boolean>(false);

  // Weekly table navigation & active check-in date
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString());

  // Quick work hours input for selectedDate
  const [workHoursInput, setWorkHoursInput] = useState<string>('');
  const [workHoursNote, setWorkHoursNote] = useState<string>('');

  // To-Do form & filters
  const [todoTitle, setTodoTitle] = useState<string>('');
  const [todoDate, setTodoDate] = useState<string>(() => getLocalDateString());
  const [todoPriority, setTodoPriority] = useState<TodoPriority>('high');
  const [todoCategory, setTodoCategory] = useState<string>('Deep Work');
  const [todoScope, setTodoScope] = useState<TodoScopeFilter>('all');
  const [todoFilterDate, setTodoFilterDate] = useState<string>(() => getLocalDateString());
  const [priorityFilter, setPriorityFilter] = useState<'all' | TodoPriority>('all');
  const [todoSearch, setTodoSearch] = useState<string>('');
  const [expandedTodoId, setExpandedTodoId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState<string>('');
  const [exportedJson, setExportedJson] = useState<boolean>(false);

  // Persist to localStorage
  useEffect(() => {
    saveParsaveData(data);
  }, [data]);

  // Keep clock current on focus / minute tick
  useEffect(() => {
    const refreshClock = () => setNow(new Date());
    const interval = setInterval(refreshClock, 60_000);
    window.addEventListener('focus', refreshClock);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshClock);
    };
  }, []);

  const todayStr = useMemo(() => getLocalDateString(now), [now]);

  // Fixed target snapshot for selectedDate (past dates stay locked to historical target)
  const selectedTargets = useMemo(
    () => getTargetsForDate(selectedDate, data),
    [selectedDate, data]
  );

  // Check if draft targets differ from current saved defaults
  const hasUnsavedTargetChanges = useMemo(() => {
    const w = parseFloat(draftWork);
    const s = parseFloat(draftSleep);
    const p = parseFloat(draftProtein);
    if (Number.isNaN(w) || Number.isNaN(s) || Number.isNaN(p)) return false;
    return (
      w !== data.dailyTargetHours ||
      s !== data.dailySleepTarget ||
      p !== data.dailyProteinTarget
    );
  }, [draftWork, draftSleep, draftProtein, data.dailyTargetHours, data.dailySleepTarget, data.dailyProteinTarget]);

  // Weekly Day-by-Day Table Rows (Mon -> Sun)
  const weekDays = useMemo(() => getWeekDays(now, weekOffset), [now, weekOffset]);
  const weekRows = useMemo(
    () => weekDays.map((day) => computeDayRowStats(day, data)),
    [weekDays, data]
  );

  // Weekly footer aggregates
  const weekSummary = useMemo(() => {
    const totalWorkHours =
      Math.round(weekRows.reduce((s, r) => s + r.workHours, 0) * 100) / 100;
    const totalTasksDone = weekRows.reduce((s, r) => s + r.tasksDone, 0);
    const totalTasks = weekRows.reduce((s, r) => s + r.tasksTotal, 0);

    const timeEffDays = weekRows
      .map((r) => r.timeEfficiency)
      .filter((v): v is number => v !== null);
    const avgTimeEff =
      timeEffDays.length > 0
        ? Math.round(timeEffDays.reduce((a, b) => a + b, 0) / timeEffDays.length)
        : null;

    const workEff =
      totalTasks > 0 ? Math.round((totalTasksDone / totalTasks) * 100) : null;

    const sleepVals = weekRows
      .map((r) => r.sleepHours)
      .filter((v): v is number => v !== null);
    const avgSleep =
      sleepVals.length > 0
        ? Math.round((sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length) * 10) / 10
        : null;

    const proteinVals = weekRows
      .map((r) => r.proteinGrams)
      .filter((v): v is number => v !== null);
    const avgProtein =
      proteinVals.length > 0
        ? Math.round(proteinVals.reduce((a, b) => a + b, 0) / proteinVals.length)
        : null;

    let combined: number | null = null;
    if (avgTimeEff !== null && workEff !== null) {
      combined = Math.round((avgTimeEff + workEff) / 2);
    } else if (avgTimeEff !== null) {
      combined = avgTimeEff;
    } else if (workEff !== null) {
      combined = workEff;
    }

    return {
      totalWorkHours,
      avgTimeEff,
      totalTasksDone,
      totalTasks,
      workEff,
      avgSleep,
      avgProtein,
      combined,
    };
  }, [weekRows]);

  // Period Comparison Stats (This Week, This Month, All-Time Avg)
  const { currentWeekStats, monthStats, overallStats } = useMemo(() => {
    const weekBounds = getWeekDateBounds(now);
    const monthPrefix = getMonthPrefix(now);

    const weekHours = data.hourLogs.filter(
      (h) => h.date >= weekBounds.start && h.date <= weekBounds.end
    );
    const weekTodos = data.todos.filter(
      (t) => t.date >= weekBounds.start && t.date <= weekBounds.end
    );
    const weekHealth = Object.entries(data.dailyHealth)
      .filter(([d]) => d >= weekBounds.start && d <= weekBounds.end)
      .map(([, v]) => v);

    const monthHours = data.hourLogs.filter((h) => h.date.startsWith(monthPrefix));
    const monthTodos = data.todos.filter((t) => t.date.startsWith(monthPrefix));
    const monthHealth = Object.entries(data.dailyHealth)
      .filter(([d]) => d.startsWith(monthPrefix))
      .map(([, v]) => v);

    const allHealth = Object.values(data.dailyHealth);

    return {
      currentWeekStats: computeEfficiencyForPeriod(
        'This Week',
        weekHours,
        weekTodos,
        data,
        weekHealth
      ),
      monthStats: computeEfficiencyForPeriod(
        'This Month',
        monthHours,
        monthTodos,
        data,
        monthHealth
      ),
      overallStats: computeEfficiencyForPeriod(
        'All-Time Avg',
        data.hourLogs,
        data.todos,
        data,
        allHealth
      ),
    };
  }, [data, now]);

  // Active selected date health & work hours
  const selectedHealth = data.dailyHealth[selectedDate] || {
    sleepHours: null,
    proteinGrams: null,
    updatedAt: '',
  };

  const selectedDayWorkHours = useMemo(() => {
    return (
      Math.round(
        data.hourLogs
          .filter((h) => h.date === selectedDate)
          .reduce((sum, h) => sum + h.hours, 0) * 100
      ) / 100
    );
  }, [data.hourLogs, selectedDate]);

  // Overdue incomplete tasks count (date < today)
  const overdueCount = useMemo(
    () => data.todos.filter((t) => !t.completed && t.date < todayStr).length,
    [data.todos, todayStr]
  );

  // Filtered To-Do list
  const filteredTodos = useMemo(() => {
    const weekBounds = getWeekDateBounds(now);
    const priorityRank: Record<TodoPriority, number> = { high: 0, medium: 1, low: 2 };

    return data.todos
      .filter((t) => {
        if (todoScope === 'today' && t.date !== todayStr) return false;
        if (todoScope === 'date' && t.date !== todoFilterDate) return false;
        if (todoScope === 'week' && (t.date < weekBounds.start || t.date > weekBounds.end)) {
          return false;
        }
        if (todoScope === 'pending' && t.completed) return false;
        if (todoScope === 'done' && !t.completed) return false;

        const p = t.priority || 'medium';
        if (priorityFilter !== 'all' && p !== priorityFilter) return false;

        if (todoSearch.trim()) {
          const q = todoSearch.toLowerCase().trim();
          const matchesTitle = t.title.toLowerCase().includes(q);
          const matchesCat = (t.category || '').toLowerCase().includes(q);
          if (!matchesTitle && !matchesCat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const pa = priorityRank[a.priority || 'medium'];
        const pb = priorityRank[b.priority || 'medium'];
        if (pa !== pb) return pa - pb;
        return b.date.localeCompare(a.date);
      });
  }, [data.todos, todoScope, todoFilterDate, priorityFilter, todoSearch, todayStr, now]);

  // Apply new default targets starting from today (leaving past days locked)
  const handleApplyTargetsFromToday = (e: React.FormEvent) => {
    e.preventDefault();
    const work = parseFloat(draftWork);
    const sleep = parseFloat(draftSleep);
    const protein = parseInt(draftProtein, 10);

    if (
      Number.isNaN(work) ||
      work <= 0 ||
      work > 24 ||
      Number.isNaN(sleep) ||
      sleep <= 0 ||
      sleep > 24 ||
      Number.isNaN(protein) ||
      protein <= 0
    ) {
      return;
    }

    setData((prev) =>
      applyTargetsFromDate(prev, todayStr, {
        workHours: work,
        sleepHours: sleep,
        proteinGrams: protein,
      })
    );
    setTargetsSavedFeedback(true);
    setTimeout(() => setTargetsSavedFeedback(false), 1800);
  };

  // Handlers for Sleep & Protein
  const setSleepForSelectedDate = (hours: number | null) => {
    setData((prev) => {
      const curr = prev.dailyHealth[selectedDate] || {
        sleepHours: null,
        proteinGrams: null,
        updatedAt: '',
      };
      return {
        ...prev,
        dailyHealth: {
          ...prev.dailyHealth,
          [selectedDate]: {
            ...curr,
            sleepHours: hours,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const setProteinForSelectedDate = (grams: number | null) => {
    setData((prev) => {
      const curr = prev.dailyHealth[selectedDate] || {
        sleepHours: null,
        proteinGrams: null,
        updatedAt: '',
      };
      return {
        ...prev,
        dailyHealth: {
          ...prev.dailyHealth,
          [selectedDate]: {
            ...curr,
            proteinGrams: grams,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const addProteinDelta = (delta: number) => {
    const current = selectedHealth.proteinGrams ?? 0;
    setProteinForSelectedDate(Math.max(0, current + delta));
  };

  // Handler for logging work hours directly on Efficiency page
  const handleLogWorkHours = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(workHoursInput);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 24) return;

    const entry = {
      id: `hrs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: selectedDate,
      hours: Math.round(parsed * 100) / 100,
      note: workHoursNote.trim(),
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      hourLogs: [entry, ...prev.hourLogs],
    }));
    setWorkHoursInput('');
    setWorkHoursNote('');
  };

  // To-Do Handlers
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;

    const item = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: todoTitle.trim(),
      date: todoDate || todayStr,
      completed: false,
      priority: todoPriority,
      category: todoCategory,
      subtasks: [],
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      todos: [item, ...prev.todos],
    }));
    setTodoTitle('');
  };

  const handleToggleTodo = (id: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleDeleteTodo = (id: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => t.id !== id),
    }));
    if (expandedTodoId === id) setExpandedTodoId(null);
  };

  const handleCyclePriority = (id: string) => {
    const order: TodoPriority[] = ['high', 'medium', 'low'];
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => {
        if (t.id !== id) return t;
        const curr = t.priority || 'medium';
        const next = order[(order.indexOf(curr) + 1) % order.length];
        return { ...t, priority: next };
      }),
    }));
  };

  const handleAddSubtask = (todoId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskDraft.trim()) return;
    const sub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: subtaskDraft.trim(),
      done: false,
    };
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        t.id === todoId ? { ...t, subtasks: [...(t.subtasks || []), sub] } : t
      ),
    }));
    setSubtaskDraft('');
  };

  const handleToggleSubtask = (todoId: string, subId: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => {
        if (t.id !== todoId) return t;
        const updatedSubs = (t.subtasks || []).map((s) =>
          s.id === subId ? { ...s, done: !s.done } : s
        );
        return { ...t, subtasks: updatedSubs };
      }),
    }));
  };

  const handleDeleteSubtask = (todoId: string, subId: string) => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        t.id === todoId
          ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subId) }
          : t
      ),
    }));
  };

  const handleCarryOverOverdue = () => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) =>
        !t.completed && t.date < todayStr ? { ...t, date: todayStr } : t
      ),
    }));
  };

  const handleClearCompleted = () => {
    setData((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => !t.completed),
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `efficiency-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedJson(true);
    setTimeout(() => setExportedJson(false), 1500);
  };

  const sleepPct =
    selectedHealth.sleepHours !== null
      ? Math.min(100, Math.round((selectedHealth.sleepHours / selectedTargets.sleepHours) * 100))
      : 0;
  const proteinPct =
    selectedHealth.proteinGrams !== null
      ? Math.min(100, Math.round((selectedHealth.proteinGrams / selectedTargets.proteinGrams) * 100))
      : 0;

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Page Header */}
      <header className="border-b border-[#262626] bg-[#000000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8 flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#14B8A6]" />
              <span className="text-xs font-medium text-[#8C8C8C]">
                Daily Output &amp; Recovery
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em]">
              Efficiency
            </h1>
            <p className="text-sm text-[#8C8C8C] max-w-[65ch]">
              Day-by-day weekly breakdown, Time &amp; Work efficiency, To-Do tasks, sleep, and protein intake.
            </p>
          </div>

          {/* Configurable Daily Targets (Applies from Today Forward; Past Days Stay Locked) */}
          <form onSubmit={handleApplyTargetsFromToday} className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
                <span>Work:</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="24"
                  step="0.5"
                  value={draftWork}
                  onChange={(e) => setDraftWork(e.target.value)}
                  className="w-10 bg-transparent text-[#FFFFFF] font-mono text-xs text-right focus:outline-none"
                />
                <span>h</span>
              </label>

              <label className="flex items-center gap-1.5 px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
                <span>Sleep:</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="16"
                  step="0.5"
                  value={draftSleep}
                  onChange={(e) => setDraftSleep(e.target.value)}
                  className="w-10 bg-transparent text-[#FFFFFF] font-mono text-xs text-right focus:outline-none"
                />
                <span>h</span>
              </label>

              <label className="flex items-center gap-1.5 px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
                <span>Protein:</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="10"
                  max="500"
                  step="5"
                  value={draftProtein}
                  onChange={(e) => setDraftProtein(e.target.value)}
                  className="w-12 bg-transparent text-[#FFFFFF] font-mono text-xs text-right focus:outline-none"
                />
                <span>g</span>
              </label>

              <button
                type="submit"
                disabled={!hasUnsavedTargetChanges && !targetsSavedFeedback}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer ${
                  targetsSavedFeedback
                    ? 'bg-[#14B8A6] text-[#000000]'
                    : hasUnsavedTargetChanges
                    ? 'bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF]'
                    : 'border border-[#262626] text-[#8C8C8C] opacity-60 cursor-default'
                }`}
              >
                {targetsSavedFeedback ? 'Applied' : 'Apply from Today'}
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262626] hover:border-[#14B8A6] text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                {exportedJson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                    <span className="text-[#14B8A6]">Exported</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Backup</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#8C8C8C]">
              <Lock className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
              <span>
                Past days keep their locked target; updating applies from {todayStr} onward.
              </span>
            </div>
          </form>
        </div>
      </header>

      {/* Top 4-Column KPI Summary */}
      <section className="border-b border-[#262626]">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#262626]">
          <div className="p-5 sm:p-7 bg-[#000000] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                <span>Overall Eff.</span>
              </span>
              <span className="font-mono text-[11px] text-[#8C8C8C]">All-Time</span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                {overallStats.combinedEfficiency !== null
                  ? `${overallStats.combinedEfficiency}%`
                  : '—'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1">
                Time {overallStats.timeEfficiency !== null ? `${overallStats.timeEfficiency}%` : '—'} ·
                Work {overallStats.workEfficiency !== null ? `${overallStats.workEfficiency}%` : '—'}
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7 bg-[#000000] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>This Week</span>
              </span>
              <span className="font-mono text-[11px] text-[#14B8A6]">
                {currentWeekStats.hours}h
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                {currentWeekStats.combinedEfficiency !== null
                  ? `${currentWeekStats.combinedEfficiency}%`
                  : '—'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1">
                {currentWeekStats.tasksDone}/{currentWeekStats.tasksTotal} tasks done
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7 bg-[#000000] flex flex-col justify-between gap-3 border-t lg:border-t-0 border-[#262626]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>Avg Sleep</span>
              </span>
              <span className="font-mono text-[11px] text-[#8C8C8C]">
                /{data.dailySleepTarget}h
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                {monthStats.avgSleep !== null ? `${monthStats.avgSleep}h` : '—'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1">
                This month average
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7 bg-[#000000] flex flex-col justify-between gap-3 border-t lg:border-t-0 border-[#262626]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                <span>Avg Protein</span>
              </span>
              <span className="font-mono text-[11px] text-[#8C8C8C]">
                /{data.dailyProteinTarget}g
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                {monthStats.avgProtein !== null ? `${monthStats.avgProtein}g` : '—'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1">
                This month average
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-8">
        {/* Section 01: Weekly Day-by-Day Table */}
        <section className="border border-[#262626] bg-[#000000]">
          <div className="px-5 py-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
                <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                  Weekly Day-by-Day Stats
                </h2>
              </div>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Each day compares against the fixed target active on that date. Tap any row to log or inspect.
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                className="min-h-[38px] px-2.5 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
                title="Previous week"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className={`min-h-[38px] px-3 text-xs font-medium border rounded-[2px] transition-colors duration-150 cursor-pointer ${
                  weekOffset === 0
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'border-[#262626] text-[#E5E5E5] hover:border-[#14B8A6]'
                }`}
              >
                {weekDays[0]?.dateLabel} – {weekDays[6]?.dateLabel}
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                className="min-h-[38px] px-2.5 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
                title="Next week"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#262626] bg-[#0A0A0A] text-xs font-medium text-[#8C8C8C]">
                  <th className="py-3 px-4">Day</th>
                  <th className="py-3 px-4">Work / Target</th>
                  <th className="py-3 px-4">Time Eff.</th>
                  <th className="py-3 px-4">To-Dos</th>
                  <th className="py-3 px-4">Work Eff.</th>
                  <th className="py-3 px-4">Sleep / Target</th>
                  <th className="py-3 px-4">Protein / Target</th>
                  <th className="py-3 px-4 text-right">Day Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262626] text-xs sm:text-[13px]">
                {weekRows.map((row) => {
                  const isSelected = row.day.date === selectedDate;
                  const sleepMet =
                    row.sleepHours !== null && row.sleepHours >= row.targets.sleepHours;
                  const proteinMet =
                    row.proteinGrams !== null && row.proteinGrams >= row.targets.proteinGrams;

                  return (
                    <tr
                      key={row.day.date}
                      onClick={() => {
                        setSelectedDate(row.day.date);
                        setTodoDate(row.day.date);
                        setTodoFilterDate(row.day.date);
                      }}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[#0A0A0A]'
                          : 'bg-[#000000] hover:bg-[#0A0A0A]'
                      }`}
                    >
                      <td
                        className={`py-3 px-4 border-l-2 ${
                          isSelected ? 'border-l-[#FF5500]' : 'border-l-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#FFFFFF]">
                            {row.day.dayShort}
                          </span>
                          <span className="font-mono text-xs text-[#8C8C8C]">
                            {row.day.dateLabel}
                          </span>
                          {row.day.isToday && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#FF5500] text-[#FFFFFF] rounded-[2px]">
                              Today
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        {row.workHours > 0 ? (
                          <span className="text-[#E5E5E5]">
                            {row.workHours}h{' '}
                            <span className="text-[11px] text-[#8C8C8C]">
                              / {row.targets.workHours}h
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#8C8C8C] text-xs">
                            — <span className="text-[11px]">/ {row.targets.workHours}h</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[#FF5500]">
                        {row.timeEfficiency !== null ? `${row.timeEfficiency}%` : '—'}
                      </td>

                      <td className="py-3 px-4 font-mono text-[#E5E5E5]">
                        {row.tasksTotal > 0 ? `${row.tasksDone}/${row.tasksTotal}` : '—'}
                      </td>

                      <td className="py-3 px-4 font-mono text-[#14B8A6]">
                        {row.workEfficiency !== null ? `${row.workEfficiency}%` : '—'}
                      </td>

                      <td className="py-3 px-4 font-mono">
                        {row.sleepHours !== null ? (
                          <span className={sleepMet ? 'text-[#14B8A6]' : 'text-[#E5E5E5]'}>
                            {row.sleepHours}h{' '}
                            <span className="text-[11px] text-[#8C8C8C]">
                              / {row.targets.sleepHours}h
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#8C8C8C] text-xs">
                            — <span className="text-[11px]">/ {row.targets.sleepHours}h</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono">
                        {row.proteinGrams !== null ? (
                          <span className={proteinMet ? 'text-[#14B8A6]' : 'text-[#E5E5E5]'}>
                            {row.proteinGrams}g{' '}
                            <span className="text-[11px] text-[#8C8C8C]">
                              / {row.targets.proteinGrams}g
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#8C8C8C] text-xs">
                            — <span className="text-[11px]">/ {row.targets.proteinGrams}g</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <span className="font-mono font-semibold text-[#FFFFFF]">
                            {row.combinedEfficiency !== null
                              ? `${row.combinedEfficiency}%`
                              : '—'}
                          </span>
                          {row.combinedEfficiency !== null && (
                            <div className="w-12 h-1.5 bg-[#262626] hidden sm:block">
                              <div
                                className="h-full bg-[#14B8A6]"
                                style={{ width: `${row.combinedEfficiency}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#FFFFFF]/30 bg-[#0A0A0A] text-xs font-semibold">
                  <td className="py-3 px-4 text-[#FFFFFF]">Week Total / Avg</td>
                  <td className="py-3 px-4 font-mono text-[#FFFFFF]">
                    {weekSummary.totalWorkHours}h
                  </td>
                  <td className="py-3 px-4 font-mono text-[#FF5500]">
                    {weekSummary.avgTimeEff !== null ? `${weekSummary.avgTimeEff}%` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#FFFFFF]">
                    {weekSummary.totalTasksDone}/{weekSummary.totalTasks}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#14B8A6]">
                    {weekSummary.workEff !== null ? `${weekSummary.workEff}%` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#E5E5E5]">
                    {weekSummary.avgSleep !== null ? `${weekSummary.avgSleep}h` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#E5E5E5]">
                    {weekSummary.avgProtein !== null ? `${weekSummary.avgProtein}g` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#FFFFFF] text-right">
                    {weekSummary.combined !== null ? `${weekSummary.combined}%` : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Period Summary Strip: This Week / This Month / All-Time Avg */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#262626] divide-y md:divide-y-0 md:divide-x divide-[#262626]">
            {[currentWeekStats, monthStats, overallStats].map((period) => (
              <div key={period.label} className="p-4 sm:px-5 bg-[#000000] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#FFFFFF]">{period.label}</span>
                  <span className="font-mono text-xs font-bold text-[#FFFFFF]">
                    {period.combinedEfficiency !== null
                      ? `${period.combinedEfficiency}% Avg`
                      : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#8C8C8C]">
                  <span>
                    Work: <strong className="text-[#E5E5E5]">{period.hours}h</strong> (
                    <span className="text-[#FF5500]">
                      {period.timeEfficiency !== null ? `${period.timeEfficiency}%` : '—'}
                    </span>
                    )
                  </span>
                  <span>
                    Tasks:{' '}
                    <strong className="text-[#E5E5E5]">
                      {period.tasksDone}/{period.tasksTotal}
                    </strong>{' '}
                    (
                    <span className="text-[#14B8A6]">
                      {period.workEfficiency !== null ? `${period.workEfficiency}%` : '—'}
                    </span>
                    )
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 02 & 03: Daily Biometrics/Hours Logger + Full To-Do List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-l border-[#262626]">
          {/* Left 5 Cols: Daily Check-In (Sleep, Protein & Work Hours) */}
          <section className="lg:col-span-5 bg-[#000000] border-r border-b border-[#262626] p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">02</span>
                  <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                    Daily Check-In
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Target for {selectedDate}: {selectedTargets.workHours}h work ·{' '}
                  {selectedTargets.sleepHours}h sleep · {selectedTargets.proteinGrams}g protein
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                />
                {selectedDate !== todayStr && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayStr)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#000000] rounded-[2px] cursor-pointer"
                  >
                    Today
                  </button>
                )}
              </div>
            </div>

            {/* Sleep Hours Logger */}
            <div className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  <span>Sleep Hours</span>
                </span>
                <span className="font-mono text-xs text-[#14B8A6]">
                  {selectedHealth.sleepHours !== null
                    ? `${selectedHealth.sleepHours}h / ${selectedTargets.sleepHours}h`
                    : `0 / ${selectedTargets.sleepHours}h`}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#262626]">
                <div
                  className="h-full bg-[#14B8A6] transition-all duration-150"
                  style={{ width: `${sleepPct}%` }}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="24"
                  step="0.5"
                  placeholder="Hours slept (e.g. 7.5)"
                  value={selectedHealth.sleepHours ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '') {
                      setSleepForSelectedDate(null);
                    } else {
                      const num = parseFloat(v);
                      if (!Number.isNaN(num) && num >= 0 && num <= 24) {
                        setSleepForSelectedDate(num);
                      }
                    }
                  }}
                  className="flex-1 min-h-[42px] px-3 text-sm font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {[6, 7, 7.5, 8, 9].map((preset) => {
                  const active = selectedHealth.sleepHours === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSleepForSelectedDate(preset)}
                      className={`min-h-[38px] text-xs font-mono border rounded-[2px] transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                          : 'bg-[#000000] text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6]'
                      }`}
                    >
                      {preset}h
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Protein Intake Logger */}
            <div className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                  <span>Protein Intake (g)</span>
                </span>
                <span className="font-mono text-xs text-[#FF5500]">
                  {selectedHealth.proteinGrams !== null
                    ? `${selectedHealth.proteinGrams}g / ${selectedTargets.proteinGrams}g`
                    : `0 / ${selectedTargets.proteinGrams}g`}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#262626]">
                <div
                  className="h-full bg-[#FF5500] transition-all duration-150"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="500"
                  step="1"
                  placeholder="Grams (e.g. 130)"
                  value={selectedHealth.proteinGrams ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '') {
                      setProteinForSelectedDate(null);
                    } else {
                      const num = parseInt(v, 10);
                      if (!Number.isNaN(num) && num >= 0 && num <= 1000) {
                        setProteinForSelectedDate(num);
                      }
                    }
                  }}
                  className="flex-1 min-h-[42px] px-3 text-sm font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                {selectedHealth.proteinGrams !== null && selectedHealth.proteinGrams > 0 && (
                  <button
                    type="button"
                    onClick={() => setProteinForSelectedDate(0)}
                    className="min-h-[42px] px-3 text-xs border border-[#262626] text-[#8C8C8C] hover:text-[#FF5500] hover:border-[#FF5500] rounded-[2px] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[20, 30, 40, 50].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => addProteinDelta(delta)}
                    className="min-h-[38px] text-xs font-mono bg-[#000000] text-[#E5E5E5] border border-[#262626] hover:border-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
                  >
                    +{delta}g
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Work Hours Log (Synced with Parsave) */}
            <form
              onSubmit={handleLogWorkHours}
              className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  <span>Log Work Hours</span>
                </span>
                <span className="font-mono text-xs text-[#8C8C8C]">
                  {selectedDayWorkHours}h / {selectedTargets.workHours}h
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  min="0.25"
                  max="24"
                  step="0.25"
                  placeholder="Hours (e.g. 10)"
                  value={workHoursInput}
                  onChange={(e) => setWorkHoursInput(e.target.value)}
                  className="w-32 min-h-[42px] px-3 text-sm font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={workHoursNote}
                  onChange={(e) => setWorkHoursNote(e.target.value)}
                  className="flex-1 min-w-0 min-h-[42px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add Work Hours</span>
              </button>
            </form>
          </section>

          {/* Right 7 Cols: Best-in-Class To-Do List */}
          <section className="lg:col-span-7 bg-[#000000] border-r border-b border-[#262626] p-5 sm:p-7 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
                  <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
                    To-Do List
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  Priorities, categories, subtasks, and overdue carryover — powers Work Efficiency.
                </p>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] text-[#8C8C8C]">Work Efficiency</div>
                <div className="font-mono text-base font-bold text-[#14B8A6]">
                  {overallStats.workEfficiency !== null
                    ? `${overallStats.workEfficiency}%`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Rich Add Task Form */}
            <form onSubmit={handleAddTodo} className="py-4 border-b border-[#262626] space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  placeholder="What needs to get done?"
                  value={todoTitle}
                  onChange={(e) => setTodoTitle(e.target.value)}
                  className="flex-1 min-h-[42px] px-3.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>Add Task</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={todoPriority}
                  onChange={(e) => setTodoPriority(e.target.value as TodoPriority)}
                  className="min-h-[38px] px-2.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Priority"
                >
                  <option value="high">Priority: High</option>
                  <option value="medium">Priority: Medium</option>
                  <option value="low">Priority: Low</option>
                </select>

                <select
                  value={todoCategory}
                  onChange={(e) => setTodoCategory(e.target.value)}
                  className="min-h-[38px] px-2.5 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Category"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  required
                  value={todoDate}
                  onChange={(e) => setTodoDate(e.target.value)}
                  className="min-h-[38px] px-2.5 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Task date"
                />
              </div>
            </form>

            {/* Filter & Search Toolbar */}
            <div className="py-3.5 border-b border-[#262626] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['today', 'date', 'week', 'all', 'pending', 'done'] as TodoScopeFilter[]).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTodoScope(tab)}
                        className={`min-h-[34px] px-2.5 text-xs font-medium rounded-[2px] border transition-colors duration-150 cursor-pointer capitalize ${
                          todoScope === tab
                            ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                            : 'bg-transparent text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF] hover:border-[#14B8A6]'
                        }`}
                      >
                        {tab === 'date' ? 'By Date' : tab}
                      </button>
                    )
                  )}

                  <input
                    type="date"
                    value={todoFilterDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      setTodoFilterDate(val);
                      setTodoDate(val);
                      setTodoScope('date');
                    }}
                    className={`min-h-[34px] px-2.5 text-xs font-mono rounded-[2px] border transition-colors duration-150 focus:outline-none focus:border-[#14B8A6] ${
                      todoScope === 'date'
                        ? 'bg-[#0A0A0A] border-[#14B8A6] text-[#FFFFFF]'
                        : 'bg-[#0A0A0A] border-[#262626] text-[#8C8C8C]'
                    }`}
                    title="Filter tasks by specific date"
                    aria-label="Filter tasks by date"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {overdueCount > 0 && (
                    <button
                      type="button"
                      onClick={handleCarryOverOverdue}
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 text-xs font-medium border border-[#FF5500] text-[#FF5500] hover:bg-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
                      title="Move incomplete past tasks to today"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Move {overdueCount} overdue to today</span>
                    </button>
                  )}
                  {overallStats.tasksDone > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCompleted}
                      className="min-h-[34px] px-2.5 text-xs text-[#8C8C8C] hover:text-[#FF5500] border border-[#262626] rounded-[2px] cursor-pointer"
                    >
                      Clear done
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8C8C8C] pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    placeholder="Filter tasks or categories..."
                    value={todoSearch}
                    onChange={(e) => setTodoSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>

                <select
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as 'all' | TodoPriority)
                  }
                  className="px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  aria-label="Filter by priority"
                >
                  <option value="all">All priorities</option>
                  <option value="high">High only</option>
                  <option value="medium">Medium only</option>
                  <option value="low">Low only</option>
                </select>
              </div>
            </div>

            {/* Tasks Checklist */}
            <div className="pt-4 flex-1">
              {filteredTodos.length === 0 ? (
                <div className="p-6 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  {data.todos.length === 0
                    ? 'No tasks added yet. Add your first task above to start measuring Work Efficiency.'
                    : todoScope === 'date'
                    ? `No tasks logged for ${todoFilterDate}.`
                    : 'No tasks match the selected filters.'}
                </div>
              ) : (
                <div className="divide-y divide-[#262626] border border-[#262626] max-h-[520px] overflow-y-auto">
                  {filteredTodos.map((item) => {
                    const p = item.priority || 'medium';
                    const subtasks = item.subtasks || [];
                    const subDone = subtasks.filter((s) => s.done).length;
                    const isExpanded = expandedTodoId === item.id;
                    const isOverdue = !item.completed && item.date < todayStr;

                    const priorityDotColor =
                      p === 'high'
                        ? 'bg-[#FF5500]'
                        : p === 'medium'
                        ? 'bg-[#FFFFFF]'
                        : 'bg-[#8C8C8C]';

                    return (
                      <div key={item.id} className="bg-[#000000] hover:bg-[#0A0A0A]">
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => handleToggleTodo(item.id)}
                              className="min-w-[38px] min-h-[38px] flex items-center justify-center cursor-pointer shrink-0"
                              aria-label={`Mark "${item.title}" as ${
                                item.completed ? 'pending' : 'completed'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors duration-150 ${
                                  item.completed
                                    ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                                    : 'border-[#8C8C8C] bg-transparent'
                                }`}
                              >
                                {item.completed && <Check className="w-3 h-3" strokeWidth={2.5} />}
                              </span>
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCyclePriority(item.id)}
                                  className="p-1 cursor-pointer shrink-0"
                                  title={`Priority: ${p} (click to cycle)`}
                                >
                                  <span className={`block w-2 h-2 ${priorityDotColor}`} />
                                </button>
                                <span
                                  onClick={() => handleToggleTodo(item.id)}
                                  className={`text-[13px] sm:text-sm truncate cursor-pointer ${
                                    item.completed
                                      ? 'line-through text-[#8C8C8C]'
                                      : 'text-[#FFFFFF] font-medium'
                                  }`}
                                >
                                  {item.title}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 mt-0.5 pl-4 text-[11px]">
                                {item.category && (
                                  <span className="text-[#14B8A6]">{item.category}</span>
                                )}
                                <span
                                  className={`font-mono ${
                                    isOverdue ? 'text-[#FF5500]' : 'text-[#8C8C8C]'
                                  }`}
                                >
                                  {item.date}
                                  {isOverdue ? ' · overdue' : ''}
                                </span>
                                {subtasks.length > 0 && (
                                  <span className="font-mono text-[#8C8C8C]">
                                    · {subDone}/{subtasks.length} steps
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedTodoId(isExpanded ? null : item.id);
                                setSubtaskDraft('');
                              }}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                              title="Subtasks"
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
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-4 pb-3 pt-2 bg-[#0A0A0A] border-t border-[#262626] space-y-2">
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
                                        className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center shrink-0 ${
                                          sub.done
                                            ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                                            : 'border-[#8C8C8C]'
                                        }`}
                                      >
                                        {sub.done && (
                                          <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
                                        )}
                                      </span>
                                      <span
                                        className={`text-xs truncate ${
                                          sub.done
                                            ? 'line-through text-[#8C8C8C]'
                                            : 'text-[#E5E5E5]'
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
                                placeholder="Add subtask step..."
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
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Section 04: Side Quest (Simple Folder-Based To-Do List, Separate from Work Efficiency) */}
        <SideQuest
          folders={data.sideQuestFolders}
          onChange={(sideQuestFolders) =>
            setData((prev) => ({ ...prev, sideQuestFolders }))
          }
        />
      </main>
    </div>
  );
};
