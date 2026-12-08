import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  IndianRupee,
  CheckSquare,
  Moon,
  Dumbbell,
  ShieldCheck,
} from 'lucide-react';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  computeDayRowStats,
  computeStatsByDatePrefix,
  formatINR,
  formatLakhs,
  getLocalDateString,
  getMonthCalendarGrid,
  type ParsaveData,
} from '../../lib/parsaveStorage';

interface MonthlyStatsExplorerProps {
  data: ParsaveData;
  now: Date;
}

export const MonthlyStatsExplorer: React.FC<MonthlyStatsExplorerProps> = ({ data, now }) => {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayStr = getLocalDateString(now);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(currentMonth);
  const [inspectedDate, setInspectedDate] = useState<string>(todayStr);

  // Build available years dynamically (from earliest recorded year through currentYear + 2, e.g. 2026..2028+)
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear + 1, currentYear + 2]);
    const addYearFromDate = (dateStr?: string) => {
      if (!dateStr) return;
      const y = parseInt(dateStr.slice(0, 4), 10);
      if (!Number.isNaN(y) && y > 1990 && y < 2100) years.add(y);
    };
    addYearFromDate(data.startDate);
    data.hourLogs.forEach((h) => addYearFromDate(h.date));
    data.creditLogs.forEach((c) => addYearFromDate(c.date));
    data.todos.forEach((t) => addYearFromDate(t.date));
    data.dependabilityItems.forEach((d) => addYearFromDate(d.date));
    Object.keys(data.dailyHealth).forEach((d) => addYearFromDate(d));
    years.add(selectedYear);

    return Array.from(years).sort((a, b) => a - b);
  }, [data, currentYear, selectedYear]);

  // Yearly rollup stats
  const yearStats = useMemo(
    () => computeStatsByDatePrefix(String(selectedYear), String(selectedYear), data),
    [selectedYear, data]
  );

  // 12 months summary for the selected year
  const monthsSummary = useMemo(() => {
    return MONTH_SHORT.map((shortName, idx) => {
      const mm = String(idx + 1).padStart(2, '0');
      const prefix = `${selectedYear}-${mm}`;
      const stats = computeStatsByDatePrefix(prefix, `${MONTH_NAMES[idx]} ${selectedYear}`, data);
      return {
        index: idx,
        shortName,
        fullName: MONTH_NAMES[idx],
        prefix,
        stats,
      };
    });
  }, [selectedYear, data]);

  const activeMonth = monthsSummary[selectedMonthIndex];

  // Exact calendar grid for selectedYear + selectedMonthIndex
  const calendarGrid = useMemo(
    () => getMonthCalendarGrid(selectedYear, selectedMonthIndex, todayStr),
    [selectedYear, selectedMonthIndex, todayStr]
  );

  // Per-day computed stats for every day in the selected month
  const dayCells = useMemo(() => {
    return calendarGrid.days.map((dayInfo) => {
      const row = computeDayRowStats(
        {
          date: dayInfo.date,
          dayShort: '',
          dateLabel: '',
          isToday: dayInfo.isToday,
        },
        data
      );
      const dayCredits = data.creditLogs
        .filter((c) => c.date === dayInfo.date)
        .reduce((s, c) => s + c.amount, 0);
      const dayDeps = data.dependabilityItems.filter((d) => d.date === dayInfo.date).length;

      return {
        ...dayInfo,
        row,
        dayCredits,
        dayDeps,
      };
    });
  }, [calendarGrid.days, data]);

  // Detailed records for the inspected day inside the selected month
  const inspectedDayDetails = useMemo(() => {
    const info = dayCells.find((d) => d.date === inspectedDate) || dayCells[0];
    const targetDate = info.date;
    return {
      info,
      hourLogs: data.hourLogs.filter((h) => h.date === targetDate),
      todos: data.todos.filter((t) => t.date === targetDate),
      creditLogs: data.creditLogs.filter((c) => c.date === targetDate),
      dependabilityItems: data.dependabilityItems.filter((d) => d.date === targetDate),
    };
  }, [dayCells, inspectedDate, data]);

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
    if (year === currentYear) {
      setSelectedMonthIndex(currentMonth);
      setInspectedDate(todayStr);
    } else {
      setSelectedMonthIndex(0);
      setInspectedDate(`${year}-01-01`);
    }
  };

  const handleSelectMonth = (monthIdx: number) => {
    setSelectedMonthIndex(monthIdx);
    const mm = String(monthIdx + 1).padStart(2, '0');
    if (selectedYear === currentYear && monthIdx === currentMonth) {
      setInspectedDate(todayStr);
    } else {
      setInspectedDate(`${selectedYear}-${mm}-01`);
    }
  };

  return (
    <section className="border-b sm:border border-[#262626] bg-[#000000]">
      {/* Header + Year Switcher */}
      <div className="px-5 sm:px-8 py-5 border-b border-[#262626] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">05</span>
            <h2 className="text-lg font-bold text-[#FFFFFF] flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Stats &amp; Calendar Archive</span>
            </h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-1">
            Auto-updating yearly calendar. Pick a year and click any month to view all stats and daily records.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectYear(selectedYear - 1)}
            className="min-h-[38px] px-2.5 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
            title="Previous year"
            aria-label="Previous year"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <select
            value={selectedYear}
            onChange={(e) => handleSelectYear(Number(e.target.value))}
            className="min-h-[38px] px-3 text-xs font-mono font-semibold bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6] cursor-pointer"
            aria-label="Select year"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
                {y === currentYear ? ' (Current)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleSelectYear(selectedYear + 1)}
            className="min-h-[38px] px-2.5 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] rounded-[2px] cursor-pointer"
            title="Next year"
            aria-label="Next year"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>

          {(selectedYear !== currentYear || selectedMonthIndex !== currentMonth) && (
            <button
              type="button"
              onClick={() => {
                setSelectedYear(currentYear);
                setSelectedMonthIndex(currentMonth);
                setInspectedDate(todayStr);
              }}
              className="min-h-[38px] px-3 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Yearly Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#262626] divide-y sm:divide-y-0 divide-x divide-[#262626] bg-[#0A0A0A]">
        <div className="px-5 py-3.5">
          <div className="text-[11px] text-[#8C8C8C]">{selectedYear} Hours</div>
          <div className="font-mono text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5">
            {yearStats.hours}h{' '}
            <span className="text-xs font-normal text-[#FF5500]">
              {yearStats.timeEfficiency !== null ? `(${yearStats.timeEfficiency}% eff)` : ''}
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] text-[#8C8C8C]">{selectedYear} Credited</div>
          <div className="font-mono text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5">
            {formatINR(yearStats.creditedAmount)}{' '}
            <span className="text-xs font-normal text-[#14B8A6]">
              ({formatLakhs(yearStats.creditedAmount)})
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t lg:border-t-0 border-[#262626]">
          <div className="text-[11px] text-[#8C8C8C]">{selectedYear} Tasks</div>
          <div className="font-mono text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5">
            {yearStats.tasksDone}/{yearStats.tasksTotal}{' '}
            <span className="text-xs font-normal text-[#14B8A6]">
              {yearStats.workEfficiency !== null ? `(${yearStats.workEfficiency}%)` : ''}
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t lg:border-t-0 border-[#262626]">
          <div className="text-[11px] text-[#8C8C8C]">{selectedYear} Dependability</div>
          <div className="font-mono text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5">
            {yearStats.dependabilityCount} entries{' '}
            <span className="text-xs font-normal text-[#FF5500]">
              (+{yearStats.dependabilityPoints} pts)
            </span>
          </div>
        </div>
      </div>

      {/* 12-Month Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 border-b border-[#262626]">
        {monthsSummary.map((m) => {
          const isSelected = m.index === selectedMonthIndex;
          const isCurrentRealMonth =
            selectedYear === currentYear && m.index === currentMonth;
          const hasActivity =
            m.stats.hours > 0 ||
            m.stats.creditedAmount > 0 ||
            m.stats.tasksTotal > 0 ||
            m.stats.avgSleep !== null ||
            m.stats.avgProtein !== null;

          return (
            <button
              key={m.prefix}
              type="button"
              onClick={() => handleSelectMonth(m.index)}
              className={`p-3.5 text-left border-r border-b border-[#262626] transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2 min-h-[84px] ${
                isSelected
                  ? 'bg-[#FFFFFF] text-[#000000]'
                  : 'bg-[#000000] hover:bg-[#0A0A0A] text-[#E5E5E5]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-[11px] ${
                      isSelected ? 'text-[#FF5500] font-bold' : 'text-[#8C8C8C]'
                    }`}
                  >
                    {String(m.index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-[#000000]' : 'text-[#FFFFFF]'
                    }`}
                  >
                    {m.shortName}
                  </span>
                </div>
                {isCurrentRealMonth && (
                  <span
                    className="w-1.5 h-1.5 bg-[#FF5500] shrink-0"
                    title="Current month"
                  />
                )}
              </div>

              <div
                className={`font-mono text-[11px] space-y-0.5 ${
                  isSelected ? 'text-[#000000]/80' : 'text-[#8C8C8C]'
                }`}
              >
                {hasActivity ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span>{m.stats.hours > 0 ? `${m.stats.hours}h` : '—'}</span>
                      <span>
                        {m.stats.tasksTotal > 0
                          ? `${m.stats.tasksDone}/${m.stats.tasksTotal}`
                          : '—'}
                      </span>
                    </div>
                    {m.stats.creditedAmount > 0 && (
                      <div
                        className={
                          isSelected ? 'text-[#000000] font-semibold' : 'text-[#14B8A6]'
                        }
                      >
                        {formatLakhs(m.stats.creditedAmount)}
                      </div>
                    )}
                  </>
                ) : (
                  <span>No logs</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Month Detailed Stats */}
      <div className="p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#FFFFFF]">
              {activeMonth.fullName} {selectedYear}
            </h3>
            <p className="text-xs text-[#8C8C8C] mt-0.5">
              Complete monthly totals, averages, and day-by-day calendar activity.
            </p>
          </div>
          <div className="font-mono text-xs text-[#14B8A6]">
            {calendarGrid.days.length} days in month
          </div>
        </div>

        {/* Selected Month 6-Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-l border-[#262626]">
          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Work Hours</span>
            </div>
            <div className="font-mono text-base font-bold text-[#FFFFFF] mt-1">
              {activeMonth.stats.hours}h
            </div>
            <div className="text-[11px] font-mono text-[#8C8C8C]">
              {activeMonth.stats.loggedDays}d · {activeMonth.stats.avgHoursPerDay}h/d
            </div>
          </div>

          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C]">Time Eff.</div>
            <div className="font-mono text-base font-bold text-[#FF5500] mt-1">
              {activeMonth.stats.timeEfficiency !== null
                ? `${activeMonth.stats.timeEfficiency}%`
                : '—'}
            </div>
            <div className="text-[11px] text-[#8C8C8C]">Per-day locked</div>
          </div>

          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C] flex items-center gap-1">
              <CheckSquare className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Tasks / Work</span>
            </div>
            <div className="font-mono text-base font-bold text-[#FFFFFF] mt-1">
              {activeMonth.stats.tasksDone}/{activeMonth.stats.tasksTotal}
            </div>
            <div className="text-[11px] font-mono text-[#14B8A6]">
              {activeMonth.stats.workEfficiency !== null
                ? `${activeMonth.stats.workEfficiency}%`
                : '—'}
            </div>
          </div>

          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C] flex items-center gap-1">
              <IndianRupee className="w-3 h-3 text-[#FF5500]" strokeWidth={1.5} />
              <span>Credited</span>
            </div>
            <div className="font-mono text-base font-bold text-[#FFFFFF] mt-1 truncate">
              {formatINR(activeMonth.stats.creditedAmount)}
            </div>
            <div className="text-[11px] font-mono text-[#14B8A6]">
              {formatLakhs(activeMonth.stats.creditedAmount)}
            </div>
          </div>

          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C] flex items-center gap-1">
              <Moon className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Avg Sleep</span>
            </div>
            <div className="font-mono text-base font-bold text-[#FFFFFF] mt-1">
              {activeMonth.stats.avgSleep !== null ? `${activeMonth.stats.avgSleep}h` : '—'}
            </div>
            <div className="text-[11px] text-[#8C8C8C]">Monthly avg</div>
          </div>

          <div className="p-3.5 border-r border-b border-[#262626] bg-[#0A0A0A]">
            <div className="text-[11px] text-[#8C8C8C] flex items-center gap-1">
              <Dumbbell className="w-3 h-3 text-[#FF5500]" strokeWidth={1.5} />
              <span>Protein / Dep.</span>
            </div>
            <div className="font-mono text-base font-bold text-[#FFFFFF] mt-1">
              {activeMonth.stats.avgProtein !== null ? `${activeMonth.stats.avgProtein}g` : '—'}
            </div>
            <div className="text-[11px] font-mono text-[#8C8C8C]">
              {activeMonth.stats.dependabilityCount} dep (+{activeMonth.stats.dependabilityPoints})
            </div>
          </div>
        </div>

        {/* Exact Month Calendar + Selected Day Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Calendar Grid (Left 8 cols) */}
          <div className="xl:col-span-8 border border-[#262626] overflow-x-auto">
            <div className="min-w-[540px]">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 border-b border-[#262626] bg-[#0A0A0A] text-[11px] font-mono text-[#8C8C8C]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => (
                  <div key={wd} className="py-2 px-2.5 border-r last:border-r-0 border-[#262626]">
                    {wd}
                  </div>
                ))}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7">
                {Array.from({ length: calendarGrid.leadingEmptySlots }).map((_, idx) => (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[82px] p-2 border-r border-b border-[#262626] bg-[#000000]"
                  />
                ))}

                {dayCells.map((cell) => {
                  const isInspected = cell.date === inspectedDayDetails.info.date;
                  const hasData =
                    cell.row.workHours > 0 ||
                    cell.row.tasksTotal > 0 ||
                    cell.row.sleepHours !== null ||
                    cell.row.proteinGrams !== null ||
                    cell.dayCredits > 0 ||
                    cell.dayDeps > 0;

                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => setInspectedDate(cell.date)}
                      className={`min-h-[82px] p-2 text-left border-r border-b border-[#262626] transition-colors duration-150 cursor-pointer flex flex-col justify-between ${
                        isInspected
                          ? 'bg-[#0A0A0A] outline-1 -outline-offset-1 outline-[#FFFFFF]'
                          : 'bg-[#000000] hover:bg-[#0A0A0A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-mono text-xs font-semibold ${
                            cell.isToday
                              ? 'text-[#FF5500]'
                              : hasData
                              ? 'text-[#FFFFFF]'
                              : 'text-[#8C8C8C]'
                          }`}
                        >
                          {cell.dayOfMonth}
                        </span>
                        {cell.dayCredits > 0 && (
                          <span className="font-mono text-[10px] text-[#FF5500] font-bold">
                            ₹
                          </span>
                        )}
                      </div>

                      <div className="font-mono text-[10px] space-y-0.5">
                        {cell.row.workHours > 0 && (
                          <div className="text-[#E5E5E5] truncate">{cell.row.workHours}h</div>
                        )}
                        {cell.row.tasksTotal > 0 && (
                          <div className="text-[#14B8A6] truncate">
                            {cell.row.tasksDone}/{cell.row.tasksTotal}
                          </div>
                        )}
                        {(cell.row.sleepHours !== null || cell.row.proteinGrams !== null) && (
                          <div className="text-[#8C8C8C] truncate">
                            {cell.row.sleepHours !== null ? `${cell.row.sleepHours}s` : ''}
                            {cell.row.sleepHours !== null && cell.row.proteinGrams !== null
                              ? '·'
                              : ''}
                            {cell.row.proteinGrams !== null ? `${cell.row.proteinGrams}p` : ''}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Inspected Day Details (Right 4 cols) */}
          <div className="xl:col-span-4 border border-[#262626] bg-[#0A0A0A] p-4 sm:p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#262626] flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs font-bold text-[#FFFFFF]">
                    {inspectedDayDetails.info.date}
                  </div>
                  <div className="text-[11px] text-[#8C8C8C]">
                    Day breakdown
                  </div>
                </div>
                <div className="font-mono text-xs font-bold text-[#14B8A6]">
                  {inspectedDayDetails.info.row.combinedEfficiency !== null
                    ? `${inspectedDayDetails.info.row.combinedEfficiency}% Score`
                    : 'No score'}
                </div>
              </div>

              {/* Targets & Biometrics Summary */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 border border-[#262626] bg-[#000000]">
                  <div className="text-[10px] text-[#8C8C8C]">Work / Target</div>
                  <div className="text-[#FFFFFF] mt-0.5">
                    {inspectedDayDetails.info.row.workHours}h /{' '}
                    {inspectedDayDetails.info.row.targets.workHours}h
                  </div>
                </div>
                <div className="p-2.5 border border-[#262626] bg-[#000000]">
                  <div className="text-[10px] text-[#8C8C8C]">To-Dos</div>
                  <div className="text-[#14B8A6] mt-0.5">
                    {inspectedDayDetails.info.row.tasksDone}/
                    {inspectedDayDetails.info.row.tasksTotal}
                  </div>
                </div>
                <div className="p-2.5 border border-[#262626] bg-[#000000]">
                  <div className="text-[10px] text-[#8C8C8C]">Sleep / Target</div>
                  <div className="text-[#FFFFFF] mt-0.5">
                    {inspectedDayDetails.info.row.sleepHours !== null
                      ? `${inspectedDayDetails.info.row.sleepHours}h`
                      : '—'}{' '}
                    / {inspectedDayDetails.info.row.targets.sleepHours}h
                  </div>
                </div>
                <div className="p-2.5 border border-[#262626] bg-[#000000]">
                  <div className="text-[10px] text-[#8C8C8C]">Protein / Target</div>
                  <div className="text-[#FFFFFF] mt-0.5">
                    {inspectedDayDetails.info.row.proteinGrams !== null
                      ? `${inspectedDayDetails.info.row.proteinGrams}g`
                      : '—'}{' '}
                    / {inspectedDayDetails.info.row.targets.proteinGrams}g
                  </div>
                </div>
              </div>

              {/* Day Activity Lists */}
              <div className="space-y-3 text-xs">
                {inspectedDayDetails.hourLogs.length > 0 && (
                  <div>
                    <div className="text-[11px] font-medium text-[#8C8C8C] mb-1">
                      Hours Logged
                    </div>
                    <div className="space-y-1">
                      {inspectedDayDetails.hourLogs.map((h) => (
                        <div key={h.id} className="text-[#E5E5E5]">
                          <span className="font-mono text-[#FFFFFF]">{h.hours}h</span>
                          {h.note ? ` — ${h.note}` : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedDayDetails.todos.length > 0 && (
                  <div>
                    <div className="text-[11px] font-medium text-[#8C8C8C] mb-1">
                      Tasks ({inspectedDayDetails.todos.length})
                    </div>
                    <div className="space-y-1">
                      {inspectedDayDetails.todos.map((t) => (
                        <div
                          key={t.id}
                          className={
                            t.completed ? 'line-through text-[#8C8C8C]' : 'text-[#E5E5E5]'
                          }
                        >
                          {t.completed ? '[x] ' : '[ ] '}
                          {t.title}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedDayDetails.creditLogs.length > 0 && (
                  <div>
                    <div className="text-[11px] font-medium text-[#8C8C8C] mb-1">
                      Salary Credited
                    </div>
                    <div className="space-y-1">
                      {inspectedDayDetails.creditLogs.map((c) => (
                        <div key={c.id} className="text-[#FF5500] font-mono">
                          {formatINR(c.amount)}
                          {c.note ? ` (${c.note})` : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedDayDetails.dependabilityItems.length > 0 && (
                  <div>
                    <div className="text-[11px] font-medium text-[#8C8C8C] mb-1 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.5} />
                      <span>Dependability</span>
                    </div>
                    <div className="space-y-1">
                      {inspectedDayDetails.dependabilityItems.map((d) => (
                        <div key={d.id} className="text-[#E5E5E5]">
                          <strong className="text-[#FFFFFF]">{d.project}</strong> (+{d.score} pts)
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedDayDetails.hourLogs.length === 0 &&
                  inspectedDayDetails.todos.length === 0 &&
                  inspectedDayDetails.creditLogs.length === 0 &&
                  inspectedDayDetails.dependabilityItems.length === 0 &&
                  inspectedDayDetails.info.row.sleepHours === null &&
                  inspectedDayDetails.info.row.proteinGrams === null && (
                    <p className="text-xs text-[#8C8C8C]">
                      No records logged on {inspectedDayDetails.info.date}.
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
