import React, { useState, useMemo } from 'react';
import { Coffee, Plus, Trash2, Calendar, Flame, Clock } from 'lucide-react';
import {
  calculateDaysSinceDate,
  getBreakStreakStats,
  getLocalDateString,
  type ParsaveBreakLog,
} from '../lib/parsaveStorage';

interface BreakCornerProps {
  breakLogs: ParsaveBreakLog[];
  onChange: (nextLogs: ParsaveBreakLog[]) => void;
  now?: Date;
  sectionNumber?: string;
}

const BREAK_KIND_PRESETS = [
  'Rest Day',
  'Weekend Reset',
  'Vacation',
  'Mental Health',
  'Sick / Recovery',
  'Family / Event',
  'Cheat / Off Day',
];

function formatDaysAgoHeadline(days: number): string {
  if (days === 0) return 'Last break you took was today';
  if (days === 1) return 'Last break you took was 1 day ago';
  return `Last break you took was ${days} days ago`;
}

function formatRelativeDayLabel(diffDays: number | null): string {
  if (diffDays === null) return '';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays > 1) return `${diffDays} days ago`;
  const ahead = Math.abs(diffDays);
  return ahead === 1 ? 'In 1 day' : `In ${ahead} days`;
}

export const BreakCorner: React.FC<BreakCornerProps> = ({
  breakLogs,
  onChange,
  now,
  sectionNumber = '05',
}) => {
  const [fallbackNow] = useState<Date>(() => new Date());
  const effectiveNow = now ?? fallbackNow;

  const [breakKind, setBreakKind] = useState<string>('');
  const [breakDate, setBreakDate] = useState<string>(() => getLocalDateString(effectiveNow));
  const [durationDays, setDurationDays] = useState<string>('1');
  const [breakNote, setBreakNote] = useState<string>('');

  const stats = useMemo(() => getBreakStreakStats(breakLogs, effectiveNow), [breakLogs, effectiveNow]);

  const sortedLogs = useMemo(() => {
    return [...breakLogs].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [breakLogs]);

  const handleAddBreak = (e: React.FormEvent) => {
    e.preventDefault();
    const kindTrimmed = breakKind.trim();
    if (!kindTrimmed || !breakDate) return;

    const parsedDuration = parseFloat(durationDays);
    const validDuration =
      !Number.isNaN(parsedDuration) && parsedDuration > 0 ? parsedDuration : undefined;

    const entry: ParsaveBreakLog = {
      id: `brk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: breakDate,
      kind: kindTrimmed,
      durationDays: validDuration,
      note: breakNote.trim(),
      createdAt: new Date().toISOString(),
    };

    onChange([entry, ...breakLogs]);
    setBreakKind('');
    setBreakNote('');
    setDurationDays('1');
  };

  const handleDeleteBreak = (id: string) => {
    onChange(breakLogs.filter((b) => b.id !== id));
  };

  const daysSince = stats.daysSinceLastBreak;

  return (
    <section className="border-b sm:border border-[#262626] bg-[#000000]">
      {/* Section Header */}
      <div className="px-5 py-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">
              {sectionNumber}
            </span>
            <Coffee className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
            <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
              Break Corner
            </h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Track your unbroken streak since your last break and record what kind of break you took.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-[#8C8C8C] shrink-0">
          <span>
            <strong className="text-[#FFFFFF]">{stats.totalBreaks}</strong>{' '}
            {stats.totalBreaks === 1 ? 'break logged' : 'breaks logged'}
          </span>
        </div>
      </div>

      {/* Hero Streak Readout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#262626] divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
        <div className="lg:col-span-8 p-5 sm:p-8 bg-[#0A0A0A] flex flex-col justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#FF5500]">
            <Flame className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Last Break Streak</span>
          </div>

          {stats.lastBreak && daysSince !== null ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <span className="text-3xl sm:text-5xl font-bold font-mono text-[#FFFFFF] tracking-tight">
                  {daysSince === 0 ? '0 DAYS' : `${daysSince} ${daysSince === 1 ? 'DAY' : 'DAYS'}`}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-[#000000] border border-[#FF5500] text-[#FF5500] rounded-[2px]">
                  {stats.lastBreak.kind}
                </span>
              </div>

              <p className="text-base sm:text-lg font-semibold text-[#FFFFFF]">
                {formatDaysAgoHeadline(daysSince)}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8C8C8C]">
                <span className="font-mono text-[#E5E5E5]">{stats.lastBreak.date}</span>
                {stats.lastBreak.durationDays && (
                  <span>
                    Duration:{' '}
                    <strong className="text-[#FFFFFF] font-mono">
                      {stats.lastBreak.durationDays}{' '}
                      {stats.lastBreak.durationDays === 1 ? 'day' : 'days'}
                    </strong>
                  </span>
                )}
                {stats.lastBreak.note && (
                  <span className="text-[#E5E5E5]">&ldquo;{stats.lastBreak.note}&rdquo;</span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-2xl sm:text-3xl font-bold font-mono text-[#FFFFFF]">
                No Breaks Logged
              </div>
              <p className="text-xs sm:text-sm text-[#8C8C8C] max-w-[60ch]">
                Log your last break below (even if it was weeks or months ago) to see how many days
                it has been since your last pause.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 divide-x lg:divide-x-0 lg:divide-y divide-[#262626] bg-[#000000]">
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Longest Unbroken Gap</span>
            </span>
            <div>
              <div className="text-2xl font-bold font-mono text-[#FFFFFF]">
                {stats.longestGapDays !== null ? `${stats.longestGapDays}d` : '—'}
              </div>
              <p className="text-[11px] text-[#8C8C8C] mt-1">
                Max stretch between breaks
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
              <span>Last Break Type</span>
            </span>
            <div>
              <div className="text-base sm:text-lg font-bold text-[#FFFFFF] truncate">
                {stats.lastBreak ? stats.lastBreak.kind : '—'}
              </div>
              <p className="text-[11px] text-[#8C8C8C] mt-1 font-mono">
                {stats.lastBreak ? stats.lastBreak.date : 'Waiting for first entry'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form + History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
        {/* Left: Log Break Form */}
        <form onSubmit={handleAddBreak} className="lg:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="text-xs font-semibold text-[#FFFFFF]">
            Log a Break
          </div>

          {/* Preset Break Kinds */}
          <div className="space-y-1.5">
            <span className="block text-[11px] text-[#8C8C8C]">
              Quick pick or type your own break kind:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {BREAK_KIND_PRESETS.map((preset) => {
                const isSelected = breakKind.trim().toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBreakKind(isSelected ? '' : preset)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-[2px] border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                        : 'bg-[#0A0A0A] text-[#E5E5E5] border-[#262626] hover:border-[#FF5500]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
              What kind of break did you take? *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Weekend trip, Gaming day, Sick rest, Family visit..."
              value={breakKind}
              onChange={(e) => setBreakKind(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                Break Date *
              </label>
              <input
                type="date"
                required
                value={breakDate}
                onChange={(e) => setBreakDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                Duration (days)
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0.5"
                step="0.5"
                placeholder="1"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
              Reflection / Note (optional)
            </label>
            <input
              type="text"
              placeholder="How did the break feel? Anything memorable..."
              value={breakNote}
              onChange={(e) => setBreakNote(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Save Break Entry</span>
          </button>
        </form>

        {/* Right: Break History */}
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <span className="text-xs font-semibold text-[#FFFFFF]">
              Break History ({sortedLogs.length})
            </span>
            {stats.daysSinceLastBreak !== null && (
              <span className="text-[11px] font-mono text-[#14B8A6]">
                Active stretch: {stats.daysSinceLastBreak}d
              </span>
            )}
          </div>

          {sortedLogs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-8 border border-[#262626] bg-[#0A0A0A] text-center">
              <div className="space-y-1.5 max-w-sm">
                <p className="text-xs font-semibold text-[#FFFFFF]">
                  No breaks recorded yet
                </p>
                <p className="text-xs text-[#8C8C8C] leading-[1.6]">
                  Add when you last took a break and what kind it was to track your streak automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="max-h-[340px] overflow-y-auto border border-[#262626] divide-y divide-[#262626]">
              {sortedLogs.map((entry, idx) => {
                const diff = calculateDaysSinceDate(entry.date, effectiveNow);
                const isLatest = stats.lastBreak?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`px-4 py-3 flex items-center justify-between gap-3 ${
                      isLatest ? 'bg-[#0A0A0A]' : 'bg-[#000000]'
                    } hover:bg-[#0A0A0A] transition-colors`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#8C8C8C]">
                          #{sortedLogs.length - idx}
                        </span>
                        <span className="text-xs font-semibold text-[#FFFFFF]">
                          {entry.kind}
                        </span>
                        {isLatest && (
                          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#FF5500] border border-[#FF5500] rounded-[2px]">
                            LAST BREAK
                          </span>
                        )}
                        {entry.durationDays && (
                          <span className="font-mono text-[11px] text-[#14B8A6]">
                            {entry.durationDays}d
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8C8C8C]">
                        <span className="font-mono text-[#E5E5E5]">{entry.date}</span>
                        {diff !== null && (
                          <>
                            <span>·</span>
                            <span className={diff >= 0 ? 'text-[#FF5500] font-mono' : 'text-[#14B8A6] font-mono'}>
                              {formatRelativeDayLabel(diff)}
                            </span>
                          </>
                        )}
                        {entry.note && (
                          <>
                            <span>·</span>
                            <span className="text-[#E5E5E5] truncate max-w-[32ch]">
                              {entry.note}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteBreak(entry.id)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                      title="Delete break entry"
                      aria-label="Delete break entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
