import React, { useState, useEffect, useMemo } from 'react';
import {
  Flame,
  Clock,
  IndianRupee,
  ShieldCheck,
  FileText,
  Plus,
  Trash2,
  Check,
  Copy,
  Download,
  BarChart3,
  Coffee,
  LayoutGrid,
} from 'lucide-react';
import {
  COMPENSATION_TARGETS,
  calculateStreakDays,
  formatINR,
  formatLakhs,
  getLocalDateString,
  loadParsaveData,
  saveParsaveData,
  syncParsaveWorkspace,
  type ParsaveData,
} from '../../lib/parsaveStorage';
import { MonthlyStatsExplorer } from './MonthlyStatsExplorer';
import { BreakCorner } from '../BreakCorner';

type ParsaveSectionTab = 'ledger' | 'impact' | 'monthly' | 'breaks' | 'all';

export const ParsaveWorkspace: React.FC = () => {
  const [data, setData] = useState<ParsaveData>(() => loadParsaveData());
  const [now, setNow] = useState<Date>(() => new Date());
  const [activeTab, setActiveTab] = useState<ParsaveSectionTab>('ledger');

  // Hours form state
  const [hoursDate, setHoursDate] = useState<string>(() => getLocalDateString());
  const [hoursInput, setHoursInput] = useState<string>('');
  const [hoursNote, setHoursNote] = useState<string>('');

  // Salary / credit form state
  const [creditDate, setCreditDate] = useState<string>(() => getLocalDateString());
  const [creditAmountInput, setCreditAmountInput] = useState<string>('');
  const [creditNote, setCreditNote] = useState<string>('');

  // Dependability form state
  const [depProject, setDepProject] = useState<string>('');
  const [depContribution, setDepContribution] = useState<string>('');
  const [depScore, setDepScore] = useState<number>(8);

  // UI feedback states
  const [copiedNotes, setCopiedNotes] = useState<boolean>(false);
  const [exportedJson, setExportedJson] = useState<boolean>(false);

  // Persist changes to localStorage & Supabase
  useEffect(() => {
    saveParsaveData(data);
  }, [data]);

  useEffect(() => {
    void syncParsaveWorkspace(setData);
  }, []);

  // Keep calendar date fresh automatically for midnight streak rollover
  useEffect(() => {
    const refreshClock = () => setNow(new Date());
    const interval = setInterval(refreshClock, 60_000);
    window.addEventListener('focus', refreshClock);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshClock);
    };
  }, []);

  // Derived metrics
  const streakDays = useMemo(() => {
    if (!data.isAutoStreakActive) return 0;
    return calculateStreakDays(data.startDate, now);
  }, [data.startDate, data.isAutoStreakActive, now]);

  const totalHours = useMemo(() => {
    return data.hourLogs.reduce((sum, item) => sum + item.hours, 0);
  }, [data.hourLogs]);

  const avgHours = useMemo(() => {
    if (data.hourLogs.length === 0) return 0;
    return totalHours / data.hourLogs.length;
  }, [totalHours, data.hourLogs.length]);

  const totalCredited = useMemo(() => {
    return data.creditLogs.reduce((sum, item) => sum + item.amount, 0);
  }, [data.creditLogs]);

  const totalDependabilityPoints = useMemo(() => {
    return data.dependabilityItems.reduce((sum, item) => sum + item.score, 0);
  }, [data.dependabilityItems]);

  const dependabilityProgress = useMemo(() => {
    return Math.min(100, totalDependabilityPoints);
  }, [totalDependabilityPoints]);

  const highestAttainedTarget = useMemo(() => {
    const attained = COMPENSATION_TARGETS.filter((t) => totalCredited >= t.amount);
    return attained.length > 0 ? attained[attained.length - 1] : null;
  }, [totalCredited]);

  const activeInProgressTargetId = useMemo(() => {
    const firstUnattained = COMPENSATION_TARGETS.find((t) => totalCredited < t.amount);
    return firstUnattained ? firstUnattained.id : null;
  }, [totalCredited]);

  // Handlers
  const handleStartDateChange = (nextDate: string) => {
    if (!nextDate) return;
    setData((prev) => ({ ...prev, startDate: nextDate }));
  };

  const handleToggleAutoStreak = () => {
    setData((prev) => ({ ...prev, isAutoStreakActive: !prev.isAutoStreakActive }));
  };

  const handleAddHours = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(hoursInput);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 24) return;

    const entry = {
      id: `hrs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: hoursDate || getLocalDateString(),
      hours: Math.round(parsed * 100) / 100,
      note: hoursNote.trim(),
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      hourLogs: [entry, ...prev.hourLogs],
    }));
    setHoursInput('');
    setHoursNote('');
  };

  const handleDeleteHours = (id: string) => {
    setData((prev) => ({
      ...prev,
      hourLogs: prev.hourLogs.filter((item) => item.id !== id),
    }));
  };

  const handleAddCredit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = creditAmountInput.replace(/,/g, '').trim();
    const parsed = parseFloat(cleaned);
    if (Number.isNaN(parsed) || parsed <= 0) return;

    const entry = {
      id: `crd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: creditDate || getLocalDateString(),
      amount: Math.round(parsed),
      note: creditNote.trim(),
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      creditLogs: [entry, ...prev.creditLogs],
    }));
    setCreditAmountInput('');
    setCreditNote('');
  };

  const handleDeleteCredit = (id: string) => {
    setData((prev) => ({
      ...prev,
      creditLogs: prev.creditLogs.filter((item) => item.id !== id),
    }));
  };

  const handleAddDependability = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depProject.trim() || !depContribution.trim()) return;

    const entry = {
      id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      project: depProject.trim(),
      contribution: depContribution.trim(),
      score: depScore,
      date: getLocalDateString(),
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      dependabilityItems: [entry, ...prev.dependabilityItems],
    }));
    setDepProject('');
    setDepContribution('');
    setDepScore(8);
  };

  const handleDeleteDependability = (id: string) => {
    setData((prev) => ({
      ...prev,
      dependabilityItems: prev.dependabilityItems.filter((item) => item.id !== id),
    }));
  };

  const handleCopyNotepad = async () => {
    if (!data.notepad) return;
    await navigator.clipboard.writeText(data.notepad);
    setCopiedNotes(true);
    setTimeout(() => setCopiedNotes(false), 1500);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parsave-records-${getLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedJson(true);
    setTimeout(() => setExportedJson(false), 1500);
  };

  const parsedCreditPreview = parseFloat(creditAmountInput.replace(/,/g, '').trim());
  const showCreditPreview = !Number.isNaN(parsedCreditPreview) && parsedCreditPreview > 0;

  return (
    <div className="flex-1 overflow-y-auto bg-[#000000]">
      {/* Page Header */}
      <header className="border-b border-[#262626] bg-[#000000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 bg-[#FF5500]" />
              <span className="text-xs font-medium text-[#8C8C8C]">
                Personal Work Ledger
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em]">
              Parsave
            </h1>
            <p className="text-sm text-[#8C8C8C] max-w-[65ch]">
              Automatic tenure streak, nightly hours worked, salary targets, and project dependability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs text-[#8C8C8C]">
              <span>Start date:</span>
              <input
                type="date"
                value={data.startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="bg-transparent text-[#FFFFFF] font-mono text-xs focus:outline-none cursor-pointer"
              />
            </label>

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
                  <span>Export JSON</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Section Quick-Access Bar */}
        <div className="border-t border-[#262626] bg-[#050505]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 flex items-center gap-1 overflow-x-auto scrollbar-none">
            {(
              [
                {
                  id: 'ledger',
                  label: 'Work & Credits',
                  icon: Clock,
                  count: undefined,
                },
                {
                  id: 'impact',
                  label: 'Impact & Notes',
                  icon: ShieldCheck,
                  count: data.dependabilityItems.length,
                },
                {
                  id: 'monthly',
                  label: 'Monthly Stats',
                  icon: BarChart3,
                  count: undefined,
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
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[#FF5500] text-[#FFFFFF] bg-[#0A0A0A]'
                      : 'border-transparent text-[#8C8C8C] hover:text-[#E5E5E5]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? 'text-[#FF5500]' : 'text-[#8C8C8C]'}`}
                    strokeWidth={1.75}
                  />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#121212] border border-[#262626] rounded-[2px] text-[#A3A3A3]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Top 4-Column Summary KPI Grid */}
      <section className="border-b border-[#262626]">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#262626]">
          {/* KPI 1: Streak Maintainer */}
          <div className="p-4 sm:p-6 bg-[#000000] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                <span>Streak Maintainer</span>
              </span>
              <button
                type="button"
                onClick={handleToggleAutoStreak}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-[2px] border transition-colors duration-150 cursor-pointer ${
                  data.isAutoStreakActive
                    ? 'border-[#14B8A6] text-[#14B8A6]'
                    : 'border-[#262626] text-[#8C8C8C] hover:text-[#FFFFFF]'
                }`}
              >
                {data.isAutoStreakActive ? 'Auto On' : 'Paused'}
              </button>
            </div>

            <div>
              <div className="text-3xl font-bold text-[#FFFFFF] tracking-tight font-mono">
                {data.isAutoStreakActive ? `Day ${streakDays}` : 'Paused'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1.5">
                {data.isAutoStreakActive
                  ? `${streakDays} ${streakDays === 1 ? 'day' : 'days'} started · Auto-advances daily`
                  : 'Turn Auto On to resume counting'}
              </p>
            </div>
          </div>

          {/* KPI 2: Total Hours Worked */}
          <div className="p-4 sm:p-6 bg-[#000000] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>Total Hours Worked</span>
              </span>
              <span className="font-mono text-[11px] text-[#8C8C8C]">
                {data.hourLogs.length} logs
              </span>
            </div>

            <div>
              <div className="text-3xl font-bold text-[#FFFFFF] tracking-tight font-mono">
                {totalHours % 1 === 0 ? totalHours : totalHours.toFixed(1)}{' '}
                <span className="text-base font-normal text-[#8C8C8C]">hrs</span>
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1.5">
                {data.hourLogs.length > 0
                  ? `Average ${avgHours.toFixed(1)} hrs per logged day`
                  : 'Log your hours at night below'}
              </p>
            </div>
          </div>

          {/* KPI 3: Total Credited in Parsave */}
          <div className="p-4 sm:p-6 bg-[#000000] flex flex-col justify-between gap-3 border-t lg:border-t-0 border-[#262626]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <IndianRupee className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                <span>Credited in Parsave</span>
              </span>
              <span className="font-mono text-[11px] text-[#14B8A6]">
                {formatLakhs(totalCredited)}
              </span>
            </div>

            <div>
              <div className="text-3xl font-bold text-[#FFFFFF] tracking-tight font-mono">
                {formatINR(totalCredited)}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1.5">
                {data.creditLogs.length} {data.creditLogs.length === 1 ? 'credit' : 'credits'} recorded
              </p>
            </div>
          </div>

          {/* KPI 4: Target & Dependability */}
          <div className="p-4 sm:p-6 bg-[#000000] flex flex-col justify-between gap-3 border-t lg:border-t-0 border-[#262626]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>Target &amp; Dependability</span>
              </span>
              <span className="font-mono text-[11px] text-[#FF5500]">
                {totalDependabilityPoints} pts
              </span>
            </div>

            <div>
              <div className="text-2xl font-bold text-[#FFFFFF] tracking-tight">
                {highestAttainedTarget
                  ? `${highestAttainedTarget.label} Attained`
                  : 'Targeting 16L'}
              </div>
              <p className="text-xs text-[#8C8C8C] mt-1.5">
                Dependability score: {dependabilityProgress}/100
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Architectural Workspace */}
      <main className="max-w-7xl mx-auto px-0 sm:px-8 lg:px-12 py-0 sm:py-8 space-y-4 sm:space-y-8">
        {/* Row 1: Daily Hours + Compensation & Targets */}
        {(activeTab === 'ledger' || activeTab === 'all') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 sm:border-t sm:border-l border-[#262626]">
          {/* Panel 01: Hours Calculator & Accumulator */}
          <section className="bg-[#000000] lg:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">Daily Hours Worked</h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-1">
                  Enter your hours each night to accumulate total time worked.
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-[#8C8C8C]">Total</div>
                <div className="font-mono text-base font-bold text-[#FFFFFF]">
                  {totalHours % 1 === 0 ? totalHours : totalHours.toFixed(1)}h
                </div>
              </div>
            </div>

            {/* Nightly Log Form */}
            <form onSubmit={handleAddHours} className="py-5 border-b border-[#262626] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={hoursDate}
                    onChange={(e) => setHoursDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                    Hours Worked *
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.25"
                    max="24"
                    step="0.25"
                    placeholder="e.g. 12 or 15"
                    value={hoursInput}
                    onChange={(e) => setHoursInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  placeholder="Optional note (what did you work on?)"
                  value={hoursNote}
                  onChange={(e) => setHoursNote(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Log Hours</span>
                </button>
              </div>
            </form>

            {/* Hours History */}
            <div className="pt-4 flex-1">
              <div className="text-xs font-medium text-[#8C8C8C] mb-3">
                Recent Logs ({data.hourLogs.length})
              </div>
              {data.hourLogs.length === 0 ? (
                <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  No hours logged yet. Add tonight&apos;s hours above.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-[#262626] border border-[#262626]">
                  {data.hourLogs.map((log) => (
                    <div
                      key={log.id}
                      className="px-3.5 py-2.5 bg-[#000000] hover:bg-[#0A0A0A] flex items-center justify-between gap-3 transition-colors duration-150"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-[#8C8C8C]">
                            {log.date}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#FFFFFF]">
                            {log.hours} hrs
                          </span>
                        </div>
                        {log.note && (
                          <p className="text-xs text-[#E5E5E5] truncate mt-0.5">
                            {log.note}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteHours(log.id)}
                        className="p-2 text-[#8C8C8C] hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Panel 02: Compensation & 3 Target Tiers */}
          <section className="bg-[#000000] sm:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">02</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">
                    Salary &amp; Targets
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-1">
                  Log credited amounts and track attainment across 16L, 22L, and 26L+.
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-[#8C8C8C]">Credited</div>
                <div className="font-mono text-base font-bold text-[#14B8A6]">
                  {formatLakhs(totalCredited)}
                </div>
              </div>
            </div>

            {/* Credit Form */}
            <form onSubmit={handleAddCredit} className="py-5 border-b border-[#262626] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                    Credit Date
                  </label>
                  <input
                    type="date"
                    required
                    value={creditDate}
                    onChange={(e) => setCreditDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#8C8C8C]">
                      Amount Credited (₹) *
                    </label>
                    {showCreditPreview && (
                      <span className="font-mono text-[11px] text-[#14B8A6]">
                        {formatLakhs(parsedCreditPreview)}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    required
                    min="1"
                    step="1"
                    placeholder="e.g. 150000"
                    value={creditAmountInput}
                    onChange={(e) => setCreditAmountInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  placeholder="Optional note (e.g. Dec Salary, Bonus)"
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Add Credit</span>
                </button>
              </div>
            </form>

            {/* 3 Target Milestones */}
            <div className="py-5 border-b border-[#262626] space-y-2.5">
              <div className="text-xs font-medium text-[#8C8C8C] mb-1">
                Target Status
              </div>
              {COMPENSATION_TARGETS.map((target) => {
                const isAttained = totalCredited >= target.amount;
                const isInProgress = !isAttained && activeInProgressTargetId === target.id;
                const pct = Math.min(100, Math.round((totalCredited / target.amount) * 100));
                const remaining = Math.max(0, target.amount - totalCredited);
                const surplus = target.isPlus && isAttained ? totalCredited - target.amount : 0;

                return (
                  <div
                    key={target.id}
                    className={`p-3 border rounded-[2px] ${
                      isAttained
                        ? 'border-[#14B8A6] bg-[#0A0A0A]'
                        : isInProgress
                        ? 'border-[#FFFFFF] bg-[#0A0A0A]'
                        : 'border-[#262626] bg-[#000000]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#FFFFFF]">
                          {target.label}
                        </span>
                        <span className="font-mono text-xs text-[#8C8C8C]">
                          ({formatINR(target.amount)}
                          {target.isPlus ? '+' : ''})
                        </span>
                      </div>

                      {isAttained ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11px] font-semibold bg-[#14B8A6] text-[#000000]">
                          <Check className="w-3 h-3" strokeWidth={2.5} />
                          <span>Attained</span>
                        </span>
                      ) : isInProgress ? (
                        <span className="px-2 py-0.5 rounded-[2px] text-[11px] font-medium border border-[#FF5500] text-[#FF5500]">
                          In Progress · {pct}%
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-[2px] text-[11px] font-medium border border-[#262626] text-[#8C8C8C]">
                          Pending · {pct}%
                        </span>
                      )}
                    </div>

                    <div className="w-full h-1.5 bg-[#262626] mb-1.5">
                      <div
                        className={`h-full transition-all duration-150 ${
                          isAttained ? 'bg-[#14B8A6]' : 'bg-[#FF5500]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="text-[11px] font-mono text-[#8C8C8C]">
                      {isAttained
                        ? surplus > 0
                          ? `Target exceeded by ${formatINR(surplus)}`
                          : 'Target reached'
                        : `${formatINR(remaining)} remaining`}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Credit History */}
            <div className="pt-4">
              <div className="text-xs font-medium text-[#8C8C8C] mb-3">
                Credit History ({data.creditLogs.length})
              </div>
              {data.creditLogs.length === 0 ? (
                <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  No salary credits logged yet.
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto divide-y divide-[#262626] border border-[#262626]">
                  {data.creditLogs.map((item) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 bg-[#000000] hover:bg-[#0A0A0A] flex items-center justify-between gap-3 transition-colors duration-150"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-[#8C8C8C]">
                            {item.date}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#FFFFFF]">
                            {formatINR(item.amount)}
                          </span>
                          <span className="font-mono text-[11px] text-[#14B8A6]">
                            {formatLakhs(item.amount)}
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-xs text-[#E5E5E5] truncate mt-0.5">
                            {item.note}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCredit(item.id)}
                        className="p-2 text-[#8C8C8C] hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
        )}

        {/* Row 2: Dependability List + Notepad */}
        {(activeTab === 'impact' || activeTab === 'all') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 sm:border-t sm:border-l border-[#262626]">
          {/* Panel 03: Dependability & Contributions */}
          <section className="bg-[#000000] lg:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">03</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">
                    Dependability &amp; Impact
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-1">
                  Record projects where your contributions raised team dependability.
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-[#8C8C8C]">Score</div>
                <div className="font-mono text-base font-bold text-[#FFFFFF]">
                  {dependabilityProgress}/100
                </div>
              </div>
            </div>

            {/* Overall Dependability Bar */}
            <div className="py-4 border-b border-[#262626] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#E5E5E5]">
                  Overall Dependability Bar
                </span>
                <span className="font-mono text-[#14B8A6]">
                  {dependabilityProgress}% ({totalDependabilityPoints} pts)
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#262626] rounded-[1px]">
                <div
                  className="h-full bg-[#14B8A6] transition-all duration-150"
                  style={{ width: `${dependabilityProgress}%` }}
                />
              </div>
            </div>

            {/* Add Dependability Entry Form */}
            <form
              onSubmit={handleAddDependability}
              className="py-5 border-b border-[#262626] space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Payment Service Migration"
                  value={depProject}
                  onChange={(e) => setDepProject(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8C8C8C] mb-1">
                  What You Contributed &amp; Why It Added Dependability *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Owned zero-downtime rollout and fixed webhook retries — kept production stable."
                  value={depContribution}
                  onChange={(e) => setDepContribution(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-none leading-[1.6]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3 flex-1">
                  <label className="text-xs font-medium text-[#8C8C8C] shrink-0">
                    Impact Weight:
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={depScore}
                    onChange={(e) => setDepScore(Number(e.target.value))}
                    className="flex-1 accent-[#FF5500] cursor-pointer"
                  />
                  <span className="font-mono text-xs font-semibold text-[#FF5500] w-10 text-right">
                    +{depScore}
                  </span>
                </div>

                <button
                  type="submit"
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Add to List</span>
                </button>
              </div>
            </form>

            {/* Dependability Contributions List */}
            <div className="pt-4 flex-1">
              <div className="text-xs font-medium text-[#8C8C8C] mb-3">
                Contributions ({data.dependabilityItems.length})
              </div>

              {data.dependabilityItems.length === 0 ? (
                <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  No dependability entries yet. Add your first project contribution above.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2.5">
                  {data.dependabilityItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#FFFFFF] truncate">
                              {item.project}
                            </h3>
                            <span className="font-mono text-[11px] text-[#FF5500] shrink-0">
                              +{item.score} pts
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-[#8C8C8C]">
                            {item.date}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteDependability(item.id)}
                          className="p-2 text-[#8C8C8C] hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>

                      <p className="text-xs text-[#E5E5E5] leading-[1.6]">
                        {item.contribution}
                      </p>

                      <div className="w-full h-1.5 bg-[#262626]">
                        <div
                          className="h-full bg-[#FF5500]"
                          style={{ width: `${item.score * 10}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Panel 04: Parsave Notepad */}
          <section className="bg-[#000000] sm:border-r border-b border-[#262626] p-4 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#262626]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#FF5500]">04</span>
                  <h2 className="text-lg font-bold text-[#FFFFFF]">
                    Parsave Notepad
                  </h2>
                </div>
                <p className="text-xs text-[#8C8C8C] mt-1">
                  Save reminders, appraisal talking points, or personal notes.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyNotepad}
                disabled={!data.notepad}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] disabled:opacity-40 text-xs font-medium text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
              >
                {copiedNotes ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={2} />
                    <span className="text-[#14B8A6]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-5 flex-1 flex flex-col space-y-3">
              <div className="flex items-center justify-between text-xs text-[#8C8C8C]">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                  <span>Autosaved locally</span>
                </span>
                <span className="font-mono text-[11px]">
                  {data.notepad.trim() ? data.notepad.trim().split(/\s+/).length : 0} words ·{' '}
                  {data.notepad.length} chars
                </span>
              </div>

              <textarea
                value={data.notepad}
                onChange={(e) =>
                  setData((prev) => ({ ...prev, notepad: e.target.value }))
                }
                placeholder="Write anything you want to remember for Parsave...
- Review milestones & achievements
- Compensation / appraisal notes
- Key deadlines & deliverables"
                className="flex-1 min-h-[340px] w-full p-4 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-y leading-[1.65]"
              />
            </div>
          </section>
        </div>
        )}

        {/* Section 05: Yearly & Monthly Stats Explorer */}
        {(activeTab === 'monthly' || activeTab === 'all') && (
          <MonthlyStatsExplorer data={data} now={now} />
        )}

        {/* Section 06: Break Corner */}
        {(activeTab === 'breaks' || activeTab === 'all') && (
          <BreakCorner
            breakLogs={data.breakLogs}
            onChange={(breakLogs) => setData((prev) => ({ ...prev, breakLogs }))}
            now={now}
            sectionNumber="06"
          />
        )}
      </main>
    </div>
  );
};
