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
  Download,
  Lock,
  SlidersHorizontal,
  Flame,
  Calendar,
  Compass,
  Coffee,
  LayoutGrid,
  CheckCircle2,
  ListTodo,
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
  syncParsaveWorkspace,
  type ParsaveData,
} from '../../lib/parsaveStorage';
import { SideQuest } from './SideQuest';
import { BreakCorner } from '../BreakCorner';
import { TodoBoard } from './TodoBoard';
import { RoutineTracker } from './RoutineTracker';
import { ExerciseTracker } from './ExerciseTracker';

type EfficiencySectionTab =
  | 'today'
  | 'todos'
  | 'checkin'
  | 'weekly'
  | 'routines'
  | 'exercise'
  | 'quests'
  | 'breaks'
  | 'all';

interface EfficiencyWorkspaceProps {
  apkLayout?: boolean;
}

export const EfficiencyWorkspace: React.FC<EfficiencyWorkspaceProps> = ({
  apkLayout = false,
}) => {
  const [data, setData] = useState<ParsaveData>(() => loadParsaveData());
  const [now, setNow] = useState<Date>(() => new Date());
  const [activeTab, setActiveTab] = useState<EfficiencySectionTab>(() =>
    apkLayout ? 'todos' : 'today'
  );
  const [showMobileTargets, setShowMobileTargets] = useState<boolean>(false);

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

  const [exportedJson, setExportedJson] = useState<boolean>(false);

  // Persist to localStorage & Supabase
  useEffect(() => {
    saveParsaveData(data);
  }, [data]);

  useEffect(() => {
    void syncParsaveWorkspace(setData);
  }, []);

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
        {!apkLayout && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 flex flex-col xl:flex-row xl:items-end justify-between gap-4 sm:gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[#14B8A6]" />
                <span className="text-xs font-medium text-[#8C8C8C]">
                  Daily Output &amp; Recovery
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em]">
                Efficiency
              </h1>
              <p className="text-xs sm:text-sm text-[#8C8C8C] max-w-[65ch]">
                Daily check-ins, to-dos, routines, exercise logs, and weekly stats.
              </p>
            </div>

            {/* Mobile-only compact targets + backup toggle */}
            <button
              type="button"
              onClick={() => setShowMobileTargets((prev) => !prev)}
              className={`sm:hidden shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2 border rounded-[2px] text-xs font-medium transition-colors cursor-pointer ${
                showMobileTargets
                  ? 'border-[#14B8A6] text-[#14B8A6] bg-[#0A0A0A]'
                  : 'border-[#262626] text-[#E5E5E5] bg-[#0A0A0A]'
              }`}
              title="Edit daily targets"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Targets</span>
            </button>
          </div>

          {/* Configurable Daily Targets (Applies from Today Forward; Past Days Stay Locked) */}
          <form
            onSubmit={handleApplyTargetsFromToday}
            className={`${showMobileTargets ? 'block' : 'hidden'} sm:block space-y-1.5`}
          >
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
        )}

        {/* Section Quick-Access Bar */}
        <div className={`${apkLayout ? 'bg-[#000000] py-2 border-t border-[#262626]' : 'border-t border-[#262626] bg-[#050505]'}`}>
          <div className={`max-w-7xl mx-auto ${apkLayout ? 'px-3 gap-1.5' : 'px-4 sm:px-8 lg:px-12 gap-1'} flex items-center overflow-x-auto scrollbar-none`}>
            {(
              apkLayout
                ? ([
                    {
                      id: 'todos',
                      label: 'To-Do',
                      icon: ListTodo,
                      count: data.todos.filter((t) => !t.completed).length,
                    },
                    {
                      id: 'weekly',
                      label: 'Weekly Stats',
                      icon: Calendar,
                      count: undefined,
                    },
                    {
                      id: 'checkin',
                      label: 'Check-In',
                      icon: CheckCircle2,
                      count: undefined,
                    },
                    {
                      id: 'routines',
                      label: 'Routines',
                      icon: Flame,
                      count: data.routines.length,
                    },
                    {
                      id: 'exercise',
                      label: 'Exercise',
                      icon: Dumbbell,
                      count: data.exercises.length,
                    },
                    {
                      id: 'quests',
                      label: 'Side Quest',
                      icon: Compass,
                      count: data.sideQuestFolders.reduce(
                        (acc, f) => acc + f.tasks.filter((i) => !i.done).length,
                        0
                      ),
                    },
                    {
                      id: 'breaks',
                      label: 'Break Corner',
                      icon: Coffee,
                      count: data.breakLogs.length,
                    },
                    {
                      id: 'all',
                      label: 'All',
                      icon: LayoutGrid,
                      count: undefined,
                    },
                  ] as const)
                : ([
                    {
                      id: 'today',
                      label: 'Today',
                      icon: CheckCircle2,
                      count: undefined,
                    },
                    {
                      id: 'todos',
                      label: 'To-Do List',
                      icon: ListTodo,
                      count: data.todos.filter((t) => !t.completed).length,
                    },
                    {
                      id: 'routines',
                      label: 'Routines',
                      icon: Flame,
                      count: data.routines.length,
                    },
                    {
                      id: 'exercise',
                      label: 'Exercise',
                      icon: Dumbbell,
                      count: data.exercises.length,
                    },
                    {
                      id: 'weekly',
                      label: 'Weekly Stats',
                      icon: Calendar,
                      count: undefined,
                    },
                    {
                      id: 'quests',
                      label: 'Side Quest',
                      icon: Compass,
                      count: data.sideQuestFolders.reduce(
                        (acc, f) => acc + f.tasks.filter((i) => !i.done).length,
                        0
                      ),
                    },
                    {
                      id: 'breaks',
                      label: 'Break Corner',
                      icon: Coffee,
                      count: data.breakLogs.length,
                    },
                    {
                      id: 'all',
                      label: 'All',
                      icon: LayoutGrid,
                      count: undefined,
                    },
                  ] as const)
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={
                    apkLayout
                      ? `shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6] text-[#FFFFFF]'
                            : 'bg-[#000000] border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF]'
                        }`
                      : `shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'border-[#14B8A6] text-[#FFFFFF] bg-[#0A0A0A]'
                            : 'border-transparent text-[#8C8C8C] hover:text-[#E5E5E5]'
                        }`
                  }
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? 'text-[#14B8A6]' : 'text-[#8C8C8C]'}`}
                    strokeWidth={1.75}
                  />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                        apkLayout
                          ? isActive
                            ? 'bg-[#14B8A6] text-[#000000] font-bold'
                            : 'bg-[#000000] border border-[#262626] text-[#8C8C8C]'
                          : 'bg-[#121212] border border-[#262626] rounded-[2px] text-[#A3A3A3]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Top KPI Summary: Layered Hero Telemetry in APK, Classic 4-Col Grid on Web */}
      {apkLayout ? (
        <section className="px-3 py-3 space-y-2.5 bg-[#000000] border-b border-[#262626]">
          {/* Primary Hero Pair */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="apk-hero-blue rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                  <span>Overall</span>
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-[#262626] rounded text-[#8C8C8C]">
                  All-Time
                </span>
              </div>

              <div>
                <div className="text-2xl font-bold text-[#FFFFFF] font-mono tracking-tight">
                  {overallStats.combinedEfficiency !== null
                    ? `${overallStats.combinedEfficiency}%`
                    : '—'}
                </div>
                <div className="w-full h-1.5 bg-[#262626] rounded-full overflow-hidden my-1.5">
                  <div
                    className="h-full bg-[#14B8A6] rounded-full transition-all duration-300"
                    style={{ width: `${overallStats.combinedEfficiency ?? 0}%` }}
                  />
                </div>
                <p className="text-[10px] font-mono text-[#8C8C8C] truncate">
                  T {overallStats.timeEfficiency !== null ? `${overallStats.timeEfficiency}%` : '—'} ·{' '}
                  W {overallStats.workEfficiency !== null ? `${overallStats.workEfficiency}%` : '—'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('weekly')}
              className={`apk-hero-orange rounded-xl p-3.5 flex flex-col justify-between gap-2.5 text-left active:scale-[0.98] transition-all cursor-pointer ${
                activeTab === 'weekly' ? 'ring-1 ring-[#FF5500]' : ''
              }`}
              title="Open Weekly Stats"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[11px] font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={2} />
                  <span>This Week</span>
                </span>
                <span className="font-mono text-[10px] font-semibold text-[#FF5500] bg-[#FF5500]/15 px-1.5 py-0.5 rounded">
                  Stats →
                </span>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-2xl font-bold text-[#FFFFFF] font-mono tracking-tight">
                    {currentWeekStats.combinedEfficiency !== null
                      ? `${currentWeekStats.combinedEfficiency}%`
                      : '—'}
                  </span>
                  <span className="font-mono text-[11px] text-[#14B8A6]">
                    {currentWeekStats.hours}h
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#262626] rounded-full overflow-hidden my-1.5">
                  <div
                    className="h-full bg-[#FF5500] rounded-full transition-all duration-300"
                    style={{ width: `${currentWeekStats.combinedEfficiency ?? 0}%` }}
                  />
                </div>
                <p className="text-[10px] font-mono text-[#8C8C8C] truncate">
                  T {currentWeekStats.timeEfficiency !== null ? `${currentWeekStats.timeEfficiency}%` : '—'} ·{' '}
                  W {currentWeekStats.workEfficiency !== null ? `${currentWeekStats.workEfficiency}%` : '—'}
                </p>
              </div>
            </button>
          </div>

          {/* Secondary Recovery Biometrics Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className="apk-mini-tile rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-left active:scale-[0.98] transition-transform cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[10px] text-[#8C8C8C]">
                  <Moon className="w-3 h-3 text-[#14B8A6]" strokeWidth={2} />
                  <span>Avg Sleep</span>
                </div>
                <div className="font-mono text-sm font-bold text-[#FFFFFF] mt-0.5">
                  {monthStats.avgSleep !== null ? `${monthStats.avgSleep}h` : '—'}
                  <span className="text-[10px] font-normal text-[#8C8C8C]">
                    {' '}/ {data.dailySleepTarget}h
                  </span>
                </div>
              </div>
              <div className="w-10 h-1.5 bg-[#262626] rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-[#14B8A6] rounded-full"
                  style={{
                    width: `${
                      monthStats.avgSleep !== null
                        ? Math.min(100, Math.round((monthStats.avgSleep / data.dailySleepTarget) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className="apk-mini-tile rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-left active:scale-[0.98] transition-transform cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[10px] text-[#8C8C8C]">
                  <Dumbbell className="w-3 h-3 text-[#FF5500]" strokeWidth={2} />
                  <span>Avg Protein</span>
                </div>
                <div className="font-mono text-sm font-bold text-[#FFFFFF] mt-0.5">
                  {monthStats.avgProtein !== null ? `${monthStats.avgProtein}g` : '—'}
                  <span className="text-[10px] font-normal text-[#6E7585]">
                    {' '}/ {data.dailyProteinTarget}g
                  </span>
                </div>
              </div>
              <div className="w-10 h-1.5 bg-white/[0.08] rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-[#FF5500] rounded-full"
                  style={{
                    width: `${
                      monthStats.avgProtein !== null
                        ? Math.min(100, Math.round((monthStats.avgProtein / data.dailyProteinTarget) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </button>
          </div>
        </section>
      ) : (
        activeTab !== 'todos' && (
        <section className="border-b border-[#262626]">
          <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#262626]">
            <div className="p-4 sm:p-6 gap-2.5 bg-[#000000] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] sm:text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                  <span>Overall Eff.</span>
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] text-[#8C8C8C]">All-Time</span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                  {overallStats.combinedEfficiency !== null
                    ? `${overallStats.combinedEfficiency}%`
                    : '—'}
                </div>
                <p className="text-[11px] sm:text-xs text-[#8C8C8C] mt-0.5 sm:mt-1 truncate">
                  Time {overallStats.timeEfficiency !== null ? `${overallStats.timeEfficiency}%` : '—'} ·{' '}
                  Work {overallStats.workEfficiency !== null ? `${overallStats.workEfficiency}%` : '—'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('weekly')}
              className={`p-4 sm:p-6 gap-2.5 bg-[#000000] hover:bg-[#0A0A0A] flex flex-col justify-between text-left transition-colors cursor-pointer ${
                activeTab === 'weekly' ? 'ring-1 ring-inset ring-[#14B8A6]' : ''
              }`}
              title="Open Weekly Stats"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[11px] sm:text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  <span>This Week</span>
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] text-[#14B8A6]">
                  {currentWeekStats.hours}h · Stats →
                </span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                  {currentWeekStats.combinedEfficiency !== null
                    ? `${currentWeekStats.combinedEfficiency}%`
                    : '—'}
                </div>
                <p className="text-[11px] sm:text-xs text-[#8C8C8C] mt-0.5 sm:mt-1 truncate">
                  Time {currentWeekStats.timeEfficiency !== null ? `${currentWeekStats.timeEfficiency}%` : '—'} ·{' '}
                  Work {currentWeekStats.workEfficiency !== null ? `${currentWeekStats.workEfficiency}%` : '—'}
                </p>
              </div>
            </button>

            <div className="p-4 sm:p-6 gap-2.5 bg-[#000000] flex flex-col justify-between border-t lg:border-t-0 border-[#262626]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] sm:text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  <span>Avg Sleep</span>
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] text-[#8C8C8C]">
                  /{data.dailySleepTarget}h
                </span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                  {monthStats.avgSleep !== null ? `${monthStats.avgSleep}h` : '—'}
                </div>
                <p className="text-[11px] sm:text-xs text-[#8C8C8C] mt-0.5 sm:mt-1 truncate">
                  This month avg
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-6 gap-2.5 bg-[#000000] flex flex-col justify-between border-t lg:border-t-0 border-[#262626]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] sm:text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                  <span>Avg Protein</span>
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] text-[#8C8C8C]">
                  /{data.dailyProteinTarget}g
                </span>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] font-mono">
                  {monthStats.avgProtein !== null ? `${monthStats.avgProtein}g` : '—'}
                </div>
                <p className="text-[11px] sm:text-xs text-[#8C8C8C] mt-0.5 sm:mt-1 truncate">
                  This month avg
                </p>
              </div>
            </div>
          </div>
        </section>
        )
      )}

      {/* Main Content */}
      <main className={`max-w-7xl mx-auto ${apkLayout ? 'px-0 sm:px-8 lg:px-12 py-0 sm:py-8 space-y-4 sm:space-y-8' : 'px-0 sm:px-8 lg:px-12 py-0 sm:py-8 space-y-4 sm:space-y-8'}`}>
        {/* Section 01: Clean Google-Tasks-Style To-Do List (Always First) */}
        {(activeTab === 'today' || activeTab === 'todos' || activeTab === 'all') && (
        <TodoBoard
          todos={data.todos}
          todoLists={data.todoLists}
          workEfficiency={overallStats.workEfficiency}
          now={now}
          onChangeTodos={(todos) => setData((prev) => ({ ...prev, todos }))}
          onChangeLists={(todoLists) => setData((prev) => ({ ...prev, todoLists }))}
          elongated={activeTab === 'todos'}
          apkLayout={apkLayout}
        />
        )}

        {/* Section 02: Daily Check-In (Separate tab in APK, below To-Do in Desktop Today/All) */}
        {(activeTab === 'today' || activeTab === 'checkin' || activeTab === 'all') && (
        <section className="border-b sm:border border-[#262626] bg-[#000000]">
          <div className="px-5 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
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

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {apkLayout && (
                <button
                  type="button"
                  onClick={() => setShowMobileTargets((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border rounded-[2px] text-xs font-medium cursor-pointer ${
                    showMobileTargets
                      ? 'border-[#14B8A6] text-[#14B8A6] bg-[#0A0A0A]'
                      : 'border-[#262626] text-[#E5E5E5] bg-[#0A0A0A]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Targets</span>
                </button>
              )}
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

          {apkLayout && showMobileTargets && (
            <form
              onSubmit={handleApplyTargetsFromToday}
              className="px-4 sm:px-5 py-3.5 border-b border-[#262626] bg-[#050505] space-y-2.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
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
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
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
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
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
                  className={`px-3 py-1.5 text-xs font-semibold rounded-[2px] cursor-pointer ${
                    targetsSavedFeedback
                      ? 'bg-[#14B8A6] text-[#000000]'
                      : hasUnsavedTargetChanges
                      ? 'bg-[#FFFFFF] text-[#000000]'
                      : 'border border-[#262626] text-[#8C8C8C] opacity-60'
                  }`}
                >
                  {targetsSavedFeedback ? 'Applied' : 'Apply'}
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] text-xs font-medium text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{exportedJson ? 'Exported' : 'Backup'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
            {/* Sleep Hours Logger */}
            <div className="p-5 bg-[#000000] space-y-3">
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
                className="w-full min-h-[40px] px-3 text-sm font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />

              <div className="grid grid-cols-5 gap-1.5">
                {[6, 7, 7.5, 8, 9].map((preset) => {
                  const active = selectedHealth.sleepHours === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSleepForSelectedDate(preset)}
                      className={`min-h-[36px] text-xs font-mono border rounded-[2px] transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                          : 'bg-[#0A0A0A] text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6]'
                      }`}
                    >
                      {preset}h
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Protein Intake Logger */}
            <div className="p-5 bg-[#000000] space-y-3">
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
                  className="flex-1 min-h-[40px] px-3 text-sm font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                {selectedHealth.proteinGrams !== null && selectedHealth.proteinGrams > 0 && (
                  <button
                    type="button"
                    onClick={() => setProteinForSelectedDate(0)}
                    className="min-h-[40px] px-3 text-xs border border-[#262626] text-[#8C8C8C] hover:text-[#FF5500] hover:border-[#FF5500] rounded-[2px] cursor-pointer"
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
                    className="min-h-[36px] text-xs font-mono bg-[#0A0A0A] text-[#E5E5E5] border border-[#262626] hover:border-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
                  >
                    +{delta}g
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Work Hours Log (Synced with Parsave) */}
            <form
              onSubmit={handleLogWorkHours}
              className="p-5 bg-[#000000] flex flex-col justify-between gap-3"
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
                  className="w-28 min-h-[40px] px-3 text-sm font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={workHoursNote}
                  onChange={(e) => setWorkHoursNote(e.target.value)}
                  className="flex-1 min-w-0 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Add Work Hours</span>
              </button>
            </form>
          </div>
        </section>
        )}

        {/* Section 03: Weekly Day-by-Day Table */}
        {(activeTab === 'weekly' || activeTab === 'all') && (
        <section className="border-b sm:border border-[#262626] bg-[#000000]">
          <div className="px-5 py-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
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
        )}

        {/* Section 04: Side Quest (Simple Folder-Based To-Do List, Separate from Work Efficiency) */}
        {(activeTab === 'quests' || activeTab === 'all') && (
        <SideQuest
          folders={data.sideQuestFolders}
          onChange={(sideQuestFolders) =>
            setData((prev) => ({ ...prev, sideQuestFolders }))
          }
        />
        )}

        {/* Section 05: Break Corner (Days Since Last Break & Break Kind Log) */}
        {(activeTab === 'breaks' || activeTab === 'all') && (
        <BreakCorner
          breakLogs={data.breakLogs}
          onChange={(breakLogs) => setData((prev) => ({ ...prev, breakLogs }))}
          now={now}
          sectionNumber="05"
        />
        )}

        {/* Section 06: Routine Tracker (Daily Follow/Miss Days & Flame Streaks) */}
        {(activeTab === 'routines' || activeTab === 'all') && (
        <RoutineTracker
          routines={data.routines}
          onChange={(routines) => setData((prev) => ({ ...prev, routines }))}
          now={now}
          sectionNumber="06"
        />
        )}

        {/* Section 07: Exercise Tracker (Learnt Exercises + Daily Reps/Min/Sets Logs) */}
        {(activeTab === 'exercise' || activeTab === 'all') && (
        <ExerciseTracker
          exercises={data.exercises}
          exerciseLogs={data.exerciseLogs}
          onChangeExercises={(exercises) => setData((prev) => ({ ...prev, exercises }))}
          onChangeLogs={(exerciseLogs) => setData((prev) => ({ ...prev, exerciseLogs }))}
          now={now}
          sectionNumber="07"
        />
        )}
      </main>
    </div>
  );
};
