import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeRoutineStats,
  getLocalDateString,
  getMonthCalendarGrid,
  MONTH_NAMES,
  type RoutineItem,
} from '../../lib/parsaveStorage';

interface RoutineTrackerProps {
  routines: RoutineItem[];
  onChange: (nextRoutines: RoutineItem[]) => void;
  now: Date;
  sectionNumber?: string;
}

const ROUTINE_CATEGORIES = ['Health', 'Focus', 'Fitness', 'Mindset', 'Study', 'Lifestyle'];

function getLastNDates(now: Date, daysCount: number): { date: string; shortLabel: string }[] {
  const result: { date: string; shortLabel: string }[] = [];
  const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    result.push({
      date: getLocalDateString(d),
      shortLabel: dayNames[d.getDay()],
    });
  }
  return result;
}

export const RoutineTracker: React.FC<RoutineTrackerProps> = ({
  routines,
  onChange,
  now,
  sectionNumber = '06',
}) => {
  const todayStr = useMemo(() => getLocalDateString(now), [now]);
  const last7Days = useMemo(() => getLastNDates(now, 7), [now]);

  // Add routine form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Health');
  const [startDate, setStartDate] = useState(() => getLocalDateString(now));

  // Selected routine for comfortable stats inspection
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(() =>
    routines.length > 0 ? routines[0].id : null
  );

  // Calendar navigation in stats panel
  const [viewYear, setViewYear] = useState(() => now.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => now.getMonth());

  // Stats cache per routine
  const routinesWithStats = useMemo(
    () =>
      routines.map((routine) => ({
        routine,
        stats: computeRoutineStats(routine, now),
      })),
    [routines, now]
  );

  const selectedEntry = useMemo(() => {
    if (routinesWithStats.length === 0) return null;
    return (
      routinesWithStats.find((r) => r.routine.id === selectedRoutineId) ||
      routinesWithStats[0]
    );
  }, [routinesWithStats, selectedRoutineId]);

  // Aggregate summary
  const summary = useMemo(() => {
    const total = routinesWithStats.length;
    const doneToday = routinesWithStats.filter((r) => r.stats.doneToday).length;
    const topStreak = routinesWithStats.reduce(
      (max, r) => (r.stats.currentStreak > max ? r.stats.currentStreak : max),
      0
    );
    const totalFollowed = routinesWithStats.reduce(
      (sum, r) => sum + r.stats.followedDays.length,
      0
    );
    const totalMissed = routinesWithStats.reduce(
      (sum, r) => sum + r.stats.missedDays.length,
      0
    );
    const overallAdherence =
      totalFollowed + totalMissed > 0
        ? Math.round((totalFollowed / (totalFollowed + totalMissed)) * 100)
        : null;

    return { total, doneToday, topStreak, overallAdherence };
  }, [routinesWithStats]);

  const calendarGrid = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth, todayStr),
    [viewYear, viewMonth, todayStr]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleAddRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const entry: RoutineItem = {
      id: `rtn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      category,
      startDate: startDate || todayStr,
      completedDates: [],
      missedDates: [],
      createdAt: new Date().toISOString(),
    };

    onChange([entry, ...routines]);
    setSelectedRoutineId(entry.id);
    setTitle('');
    setStartDate(todayStr);
  };

  const handleDeleteRoutine = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = routines.filter((r) => r.id !== id);
    onChange(next);
    if (selectedRoutineId === id) {
      setSelectedRoutineId(next.length > 0 ? next[0].id : null);
    }
  };

  // Toggle a specific date between Followed and Not Followed / Missed
  const handleToggleDate = (routineId: string, dateStr: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (dateStr > todayStr) return;

    onChange(
      routines.map((r) => {
        if (r.id !== routineId) return r;
        const isDone = r.completedDates.includes(dateStr);
        const completedDates = isDone
          ? r.completedDates.filter((d) => d !== dateStr)
          : Array.from(new Set([...r.completedDates, dateStr])).sort();
        const missedDates = (r.missedDates || []).filter((d) => d !== dateStr);

        return {
          ...r,
          completedDates,
          missedDates,
        };
      })
    );
  };

  // Explicitly mark today as Missed (breaks streak intentionally & logs under Missed Days)
  const handleToggleMissedToday = (routineId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange(
      routines.map((r) => {
        if (r.id !== routineId) return r;
        const currentMissed = r.missedDates || [];
        const isAlreadyMissed = currentMissed.includes(todayStr);
        return {
          ...r,
          completedDates: r.completedDates.filter((d) => d !== todayStr),
          missedDates: isAlreadyMissed
            ? currentMissed.filter((d) => d !== todayStr)
            : [...currentMissed, todayStr],
        };
      })
    );
  };

  return (
    <section className="border-b sm:border border-[#262626] bg-[#000000]">
      {/* Section Header */}
      <div className="px-5 py-4 border-b border-[#262626] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">
              {sectionNumber}
            </span>
            <Repeat className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
            <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
              Routine Tracker
            </h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Track daily routines, see followed vs. missed days clearly, and build flame streaks.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
          <div>
            <span className="text-[#8C8C8C]">Done Today: </span>
            <strong className="font-mono text-[#14B8A6]">
              {summary.doneToday}/{summary.total}
            </strong>
          </div>
          <div className="inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
            <span className="text-[#8C8C8C]">Top Streak: </span>
            <strong className="font-mono text-[#FFFFFF]">{summary.topStreak}d</strong>
          </div>
          <div>
            <span className="text-[#8C8C8C]">Adherence: </span>
            <strong className="font-mono text-[#FFFFFF]">
              {summary.overallAdherence !== null ? `${summary.overallAdherence}%` : '—'}
            </strong>
          </div>
        </div>
      </div>

      {/* Add Routine Form */}
      <form
        onSubmit={handleAddRoutine}
        className="px-5 py-4 border-b border-[#262626] bg-[#0A0A0A] flex flex-col lg:flex-row gap-2.5"
      >
        <input
          type="text"
          required
          placeholder="Add a daily routine (e.g. Read 20 pages, Morning walk, Zero sugar)..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 min-h-[40px] px-3.5 text-sm bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
        />

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
            aria-label="Routine category"
          >
            {ROUTINE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="min-h-[40px] px-3 bg-[#000000] border border-[#262626] rounded-[2px] inline-flex items-center gap-1.5 text-xs text-[#8C8C8C]">
            <span>Started:</span>
            <input
              type="date"
              max={todayStr}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value || todayStr)}
              className="bg-transparent font-mono text-[#FFFFFF] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Add Routine</span>
          </button>
        </div>
      </form>

      {/* Main Split: Routine List (Left) + Stats Inspector (Right) */}
      {routinesWithStats.length === 0 ? (
        <div className="p-8 sm:p-10 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#FFFFFF]">No routines added yet</p>
          <p className="text-xs text-[#8C8C8C] max-w-md mx-auto">
            Add your daily routines above to track which days you followed them, which days you missed, and keep your flame streak alive.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
          {/* Left 6 Columns: Routine List with Flame Streaks & Last 7 Days */}
          <div className="lg:col-span-6 divide-y divide-[#262626] max-h-[640px] overflow-y-auto">
            {routinesWithStats.map(({ routine, stats }) => {
              const isSelected = selectedEntry?.routine.id === routine.id;
              return (
                <div
                  key={routine.id}
                  onClick={() => setSelectedRoutineId(routine.id)}
                  className={`p-4 sm:p-5 cursor-pointer transition-colors border-l-2 ${
                    isSelected
                      ? 'bg-[#0A0A0A] border-l-[#FF5500]'
                      : 'bg-[#000000] hover:bg-[#0A0A0A] border-l-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Today Follow Toggle */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleDate(routine.id, todayStr, e)}
                        className={`mt-0.5 w-8 h-8 rounded-[2px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                          stats.doneToday
                            ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                            : 'bg-[#000000] border-[#8C8C8C] hover:border-[#14B8A6] text-transparent hover:text-[#14B8A6]'
                        }`}
                        title={
                          stats.doneToday
                            ? 'Followed today (click to uncheck)'
                            : 'Mark as followed today'
                        }
                      >
                        <Check className="w-4 h-4" strokeWidth={2.5} />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#FFFFFF] truncate">
                            {routine.title}
                          </h3>
                          {routine.category && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 border border-[#262626] text-[#14B8A6] rounded-[2px]">
                              {routine.category}
                            </span>
                          )}
                        </div>

                        {/* Flame Streak & Stats Chips */}
                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          <span
                            className={`inline-flex items-center gap-1 font-mono font-semibold px-2 py-0.5 rounded-[2px] border ${
                              stats.currentStreak > 0
                                ? 'border-[#FF5500] text-[#FF5500] bg-[#000000]'
                                : 'border-[#262626] text-[#8C8C8C]'
                            }`}
                          >
                            <Flame
                              className="w-3 h-3"
                              strokeWidth={2}
                              fill={stats.currentStreak > 0 ? 'currentColor' : 'none'}
                            />
                            <span>{stats.currentStreak}d streak</span>
                          </span>

                          <span className="font-mono text-[#8C8C8C]">
                            Best: <strong className="text-[#E5E5E5]">{stats.bestStreak}d</strong>
                          </span>

                          <span className="font-mono text-[#14B8A6]">
                            {stats.followedDays.length} followed
                          </span>

                          <span className="font-mono text-[#FF5500]">
                            {stats.missedDays.length} missed
                          </span>

                          {stats.adherenceRate !== null && (
                            <span className="font-mono text-[#FFFFFF]">
                              ({stats.adherenceRate}%)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Actions: Missed Today + Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      {!stats.doneToday && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleMissedToday(routine.id, e)}
                          className={`px-2 py-1 text-[10px] font-mono border rounded-[2px] cursor-pointer ${
                            stats.missedToday
                              ? 'border-[#FF5500] bg-[#FF5500] text-[#FFFFFF]'
                              : 'border-[#262626] text-[#8C8C8C] hover:border-[#FF5500] hover:text-[#FF5500]'
                          }`}
                          title="Mark today as missed"
                        >
                          {stats.missedToday ? 'Missed' : 'Skip'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDeleteRoutine(routine.id, e)}
                        className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                        title="Delete routine"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Last 7 Days Mini Strip */}
                  <div className="mt-3 pt-2.5 border-t border-[#262626]/60 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-[#8C8C8C]">LAST 7 DAYS</span>
                    <div className="flex items-center gap-1.5">
                      {last7Days.map((d) => {
                        const isFollowed = routine.completedDates.includes(d.date);
                        const isBeforeStart = d.date < stats.effectiveStart;
                        const isTodayCell = d.date === todayStr;
                        const isMissed =
                          !isFollowed &&
                          !isBeforeStart &&
                          (d.date < todayStr ||
                            (isTodayCell && stats.missedToday));

                        return (
                          <button
                            key={d.date}
                            type="button"
                            onClick={(e) => handleToggleDate(routine.id, d.date, e)}
                            title={`${d.date} — ${
                              isFollowed
                                ? 'Followed (click to toggle)'
                                : isMissed
                                ? 'Missed (click to mark followed)'
                                : 'Pending (click to mark followed)'
                            }`}
                            className={`w-7 h-7 rounded-[2px] border flex flex-col items-center justify-center text-[9px] font-mono transition-colors cursor-pointer ${
                              isFollowed
                                ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000] font-bold'
                                : isMissed
                                ? 'bg-[#000000] border-[#FF5500]/70 text-[#FF5500]'
                                : isTodayCell
                                ? 'bg-[#000000] border-[#FFFFFF]/60 text-[#FFFFFF]'
                                : 'bg-[#000000] border-[#262626] text-[#8C8C8C]'
                            }`}
                          >
                            <span>{d.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right 6 Columns: Comfortable Stats Inspector for Selected Routine */}
          {selectedEntry && (
            <div className="lg:col-span-6 p-5 sm:p-6 bg-[#000000] space-y-5">
              {/* Selected Routine Header + Flame Streak Hero */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#262626]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#8C8C8C]">
                    <Calendar className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                    <span>ROUTINE STATS · STARTED {selectedEntry.stats.effectiveStart}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#FFFFFF]">
                    {selectedEntry.routine.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className={`px-3 py-1.5 border rounded-[2px] inline-flex items-center gap-1.5 font-mono text-xs font-bold ${
                      selectedEntry.stats.currentStreak > 0
                        ? 'border-[#FF5500] text-[#FF5500] bg-[#0A0A0A]'
                        : 'border-[#262626] text-[#8C8C8C]'
                    }`}
                  >
                    <Flame
                      className="w-4 h-4"
                      strokeWidth={1.75}
                      fill={selectedEntry.stats.currentStreak > 0 ? 'currentColor' : 'none'}
                    />
                    <span>{selectedEntry.stats.currentStreak}d Streak</span>
                  </div>
                </div>
              </div>

              {/* 4-Metric Adherence Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#262626] divide-y sm:divide-y-0 divide-x divide-[#262626] bg-[#0A0A0A]">
                <div className="p-3">
                  <div className="text-[10px] text-[#8C8C8C]">Followed</div>
                  <div className="text-lg font-bold font-mono text-[#14B8A6]">
                    {selectedEntry.stats.followedDays.length}d
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] text-[#8C8C8C]">Missed</div>
                  <div className="text-lg font-bold font-mono text-[#FF5500]">
                    {selectedEntry.stats.missedDays.length}d
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] text-[#8C8C8C]">Best Streak</div>
                  <div className="text-lg font-bold font-mono text-[#FFFFFF]">
                    {selectedEntry.stats.bestStreak}d
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] text-[#8C8C8C]">Consistency</div>
                  <div className="text-lg font-bold font-mono text-[#FFFFFF]">
                    {selectedEntry.stats.adherenceRate !== null
                      ? `${selectedEntry.stats.adherenceRate}%`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Interactive Month Calendar */}
              <div className="border border-[#262626] bg-[#0A0A0A] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#FFFFFF]">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="p-1 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="p-1 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
                      aria-label="Next month"
                    >
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono text-[#8C8C8C]">
                  {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: calendarGrid.leadingEmptySlots }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="h-8" />
                  ))}
                  {calendarGrid.days.map((day) => {
                    const isFuture = day.date > todayStr;
                    const isFollowed = selectedEntry.routine.completedDates.includes(day.date);
                    const isBeforeStart = day.date < selectedEntry.stats.effectiveStart;
                    const isMissed =
                      !isFuture &&
                      !isFollowed &&
                      !isBeforeStart &&
                      (day.date < todayStr ||
                        (day.isToday && selectedEntry.stats.missedToday));

                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={isFuture}
                        onClick={() => handleToggleDate(selectedEntry.routine.id, day.date)}
                        title={
                          isFuture
                            ? `${day.date} (future)`
                            : `${day.date} — ${
                                isFollowed
                                  ? 'Followed (click to toggle)'
                                  : isMissed
                                  ? 'Missed (click to mark followed)'
                                  : 'Click to mark followed'
                              }`
                        }
                        className={`h-8 rounded-[2px] border text-[11px] font-mono flex items-center justify-center transition-colors ${
                          isFuture
                            ? 'border-[#262626]/40 text-[#8C8C8C]/40 cursor-default'
                            : isFollowed
                            ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000] font-bold cursor-pointer'
                            : isMissed
                            ? 'bg-[#000000] border-[#FF5500] text-[#FF5500] cursor-pointer hover:border-[#14B8A6]'
                            : day.isToday
                            ? 'bg-[#000000] border-[#FFFFFF] text-[#FFFFFF] cursor-pointer'
                            : 'bg-[#000000] border-[#262626] text-[#8C8C8C] cursor-pointer hover:border-[#14B8A6] hover:text-[#FFFFFF]'
                        }`}
                      >
                        {day.dayOfMonth}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-[10px] text-[#8C8C8C]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-[#14B8A6] inline-block" />
                    <span>Followed</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 border border-[#FF5500] inline-block" />
                    <span>Missed</span>
                  </span>
                  <span>Tap any day up to today to toggle</span>
                </div>
              </div>

              {/* Followed Days vs Missed Days Explicit Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#262626] divide-y sm:divide-y-0 sm:divide-x divide-[#262626]">
                {/* Days Followed */}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#14B8A6] flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Days Followed</span>
                    </span>
                    <span className="font-mono text-[#8C8C8C]">
                      {selectedEntry.stats.followedDays.length}
                    </span>
                  </div>

                  {selectedEntry.stats.followedDays.length === 0 ? (
                    <p className="text-[11px] text-[#8C8C8C]">No followed days logged yet.</p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {selectedEntry.stats.followedDays.map((d) => (
                        <div
                          key={d}
                          className="px-2 py-1 bg-[#0A0A0A] border border-[#262626] flex items-center justify-between text-[11px] font-mono"
                        >
                          <span className="text-[#E5E5E5]">
                            {d}
                            {d === todayStr ? ' (Today)' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleDate(selectedEntry.routine.id, d)}
                            className="text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer"
                            title="Unmark day"
                          >
                            <X className="w-3 h-3" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Days Missed */}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#FF5500] flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Days Didn&apos;t Follow</span>
                    </span>
                    <span className="font-mono text-[#8C8C8C]">
                      {selectedEntry.stats.missedDays.length}
                    </span>
                  </div>

                  {selectedEntry.stats.missedDays.length === 0 ? (
                    <p className="text-[11px] text-[#14B8A6]">
                      Zero missed days since {selectedEntry.stats.effectiveStart}.
                    </p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {selectedEntry.stats.missedDays.map((d) => (
                        <div
                          key={d}
                          className="px-2 py-1 bg-[#0A0A0A] border border-[#262626] flex items-center justify-between text-[11px] font-mono"
                        >
                          <span className="text-[#FF5500]">{d}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleDate(selectedEntry.routine.id, d)}
                            className="text-[10px] text-[#8C8C8C] hover:text-[#14B8A6] cursor-pointer"
                            title="Mark as followed"
                          >
                            Mark done
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
