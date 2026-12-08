import React, { useState, useMemo } from 'react';
import { Award, Calendar, Dumbbell, Flame, Plus, Trash2 } from 'lucide-react';
import {
  getLocalDateString,
  type ExerciseLibraryItem,
  type ExerciseLogEntry,
  type ExerciseMetricUnit,
} from '../../lib/parsaveStorage';

interface ExerciseTrackerProps {
  exercises: ExerciseLibraryItem[];
  exerciseLogs: ExerciseLogEntry[];
  onChangeExercises: (nextExercises: ExerciseLibraryItem[]) => void;
  onChangeLogs: (nextLogs: ExerciseLogEntry[]) => void;
  now: Date;
  sectionNumber?: string;
}

const EXERCISE_CATEGORIES = [
  'Strength',
  'Cardio',
  'Core',
  'Mobility',
  'Full Body',
  'Sports',
];

const METRIC_UNITS: { value: ExerciseMetricUnit; label: string }[] = [
  { value: 'reps', label: 'Reps' },
  { value: 'min', label: 'Minutes (min)' },
  { value: 'sec', label: 'Seconds (sec)' },
  { value: 'sets', label: 'Sets' },
  { value: 'km', label: 'Distance (km)' },
  { value: 'steps', label: 'Steps' },
  { value: 'cal', label: 'Calories (cal)' },
  { value: 'kg', label: 'Weight (kg)' },
];

export const ExerciseTracker: React.FC<ExerciseTrackerProps> = ({
  exercises,
  exerciseLogs,
  onChangeExercises,
  onChangeLogs,
  now,
  sectionNumber = '07',
}) => {
  const todayStr = useMemo(() => getLocalDateString(now), [now]);

  // Active logging & viewing date
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString(now));
  const [logScope, setLogScope] = useState<'date' | 'all'>('date');

  // Add learnt exercise form state
  const [newExName, setNewExName] = useState('');
  const [newExCategory, setNewExCategory] = useState('Strength');
  const [newExUnit, setNewExUnit] = useState<ExerciseMetricUnit>('reps');
  const [newExNote, setNewExNote] = useState('');

  // Log entry form state
  const [selectedExId, setSelectedExId] = useState<string>(() =>
    exercises.length > 0 ? exercises[0].id : ''
  );
  const [logValue, setLogValue] = useState('');
  const [logUnit, setLogUnit] = useState<ExerciseMetricUnit>(() =>
    exercises.length > 0 ? exercises[0].defaultUnit : 'reps'
  );
  const [logSets, setLogSets] = useState('');
  const [logWeightKg, setLogWeightKg] = useState('');
  const [logNote, setLogNote] = useState('');

  const activeExercise = useMemo(() => {
    if (exercises.length === 0) return null;
    return exercises.find((e) => e.id === selectedExId) || exercises[0];
  }, [exercises, selectedExId]);

  const effectiveLogUnit: ExerciseMetricUnit = activeExercise
    ? logUnit || activeExercise.defaultUnit
    : logUnit;

  // Per-exercise stats (today total, all-time total, PR/best log, active days)
  const exerciseStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        todayTotal: number;
        allTimeTotal: number;
        bestSingle: number;
        activeDays: number;
        lastDate: string | null;
      }
    >();

    for (const ex of exercises) {
      const logs = exerciseLogs.filter((l) => l.exerciseId === ex.id);
      const sameUnitLogs = logs.filter((l) => l.unit === ex.defaultUnit);
      const todayTotal = sameUnitLogs
        .filter((l) => l.date === selectedDate)
        .reduce((sum, l) => sum + l.value, 0);
      const allTimeTotal = sameUnitLogs.reduce((sum, l) => sum + l.value, 0);
      const bestSingle = sameUnitLogs.reduce(
        (max, l) => (l.value > max ? l.value : max),
        0
      );
      const uniqueDates = new Set(logs.map((l) => l.date));
      const sortedDates = [...logs].sort((a, b) => b.date.localeCompare(a.date));

      map.set(ex.id, {
        todayTotal: Math.round(todayTotal * 100) / 100,
        allTimeTotal: Math.round(allTimeTotal * 100) / 100,
        bestSingle: Math.round(bestSingle * 100) / 100,
        activeDays: uniqueDates.size,
        lastDate: sortedDates[0]?.date || null,
      });
    }

    return map;
  }, [exercises, exerciseLogs, selectedDate]);

  // Selected date logs & aggregated totals by exercise + unit
  const logsForSelectedDate = useMemo(
    () =>
      [...exerciseLogs]
        .filter((l) => l.date === selectedDate)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [exerciseLogs, selectedDate]
  );

  const displayedLogs = useMemo(() => {
    if (logScope === 'date') return logsForSelectedDate;
    return [...exerciseLogs].sort((a, b) => {
      const cmp = b.date.localeCompare(a.date);
      return cmp !== 0 ? cmp : b.createdAt.localeCompare(a.createdAt);
    });
  }, [exerciseLogs, logsForSelectedDate, logScope]);

  const dailySummaryByExercise = useMemo(() => {
    const grouped = new Map<
      string,
      { name: string; total: number; unit: ExerciseMetricUnit; count: number }
    >();
    for (const log of logsForSelectedDate) {
      const key = `${log.exerciseName}::${log.unit}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.total = Math.round((existing.total + log.value) * 100) / 100;
        existing.count += 1;
      } else {
        grouped.set(key, {
          name: log.exerciseName,
          total: Math.round(log.value * 100) / 100,
          unit: log.unit,
          count: 1,
        });
      }
    }
    return Array.from(grouped.values());
  }, [logsForSelectedDate]);

  // Workout streak across all exercises (days with >= 1 exercise log)
  const workoutDaysCount = useMemo(
    () => new Set(exerciseLogs.map((l) => l.date)).size,
    [exerciseLogs]
  );

  const handleSelectExercise = (ex: ExerciseLibraryItem) => {
    setSelectedExId(ex.id);
    setLogUnit(ex.defaultUnit);
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const nameTrimmed = newExName.trim();
    if (!nameTrimmed) return;

    const item: ExerciseLibraryItem = {
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: nameTrimmed,
      category: newExCategory,
      defaultUnit: newExUnit,
      note: newExNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onChangeExercises([item, ...exercises]);
    setSelectedExId(item.id);
    setLogUnit(item.defaultUnit);
    setNewExName('');
    setNewExNote('');
  };

  const handleDeleteExercise = (exId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = exercises.filter((ex) => ex.id !== exId);
    onChangeExercises(next);
    if (selectedExId === exId) {
      if (next.length > 0) {
        setSelectedExId(next[0].id);
        setLogUnit(next[0].defaultUnit);
      } else {
        setSelectedExId('');
      }
    }
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExercise) return;
    const parsedVal = parseFloat(logValue);
    if (Number.isNaN(parsedVal) || parsedVal <= 0) return;

    const parsedSets = parseInt(logSets, 10);
    const parsedWeight = parseFloat(logWeightKg);

    const entry: ExerciseLogEntry = {
      id: `exlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: activeExercise.id,
      exerciseName: activeExercise.name,
      date: selectedDate,
      value: Math.round(parsedVal * 100) / 100,
      unit: effectiveLogUnit,
      sets: !Number.isNaN(parsedSets) && parsedSets > 0 ? parsedSets : undefined,
      weightKg: !Number.isNaN(parsedWeight) && parsedWeight > 0 ? parsedWeight : undefined,
      note: logNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onChangeLogs([entry, ...exerciseLogs]);
    setLogValue('');
    setLogSets('');
    setLogWeightKg('');
    setLogNote('');
  };

  const handleDeleteLog = (logId: string) => {
    onChangeLogs(exerciseLogs.filter((l) => l.id !== logId));
  };

  const handleQuickBumpValue = (delta: number) => {
    const curr = parseFloat(logValue);
    const nextVal = (Number.isNaN(curr) ? 0 : curr) + delta;
    setLogValue(String(nextVal));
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
            <Dumbbell className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
            <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF]">
              Exercise Tracker
            </h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Save exercises you&apos;ve learnt and log daily reps, minutes, sets, or distance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
              aria-label="Workout date"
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

          <span className="font-mono text-[#8C8C8C]">
            <strong className="text-[#FFFFFF]">{exercises.length}</strong> learnt ·{' '}
            <strong className="text-[#14B8A6]">{workoutDaysCount}</strong> active days
          </span>
        </div>
      </div>

      {/* Main 12-Col Grid: Left Learnt Exercise List | Right Daily Log & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
        {/* Left 5 Columns: Learnt Exercise List */}
        <div className="lg:col-span-5 p-5 space-y-5">
          <form
            onSubmit={handleAddExercise}
            className="p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3"
          >
            <div className="text-xs font-semibold text-[#FFFFFF]">
              Add Exercise You Learnt
            </div>

            <input
              type="text"
              required
              placeholder="Exercise name (e.g. Push-ups, Plank, Running)..."
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              className="w-full min-h-[40px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={newExCategory}
                onChange={(e) => setNewExCategory(e.target.value)}
                className="min-h-[38px] px-2.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                aria-label="Exercise category"
              >
                {EXERCISE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={newExUnit}
                onChange={(e) => setNewExUnit(e.target.value as ExerciseMetricUnit)}
                className="min-h-[38px] px-2.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                aria-label="Default metric unit"
              >
                {METRIC_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    Metric: {u.label}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Form cue or what you learnt (optional)..."
              value={newExNote}
              onChange={(e) => setNewExNote(e.target.value)}
              className="w-full min-h-[38px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />

            <button
              type="submit"
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Save to Exercise List</span>
            </button>
          </form>

          {/* Exercise Library List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#8C8C8C]">
              <span>My Exercise List ({exercises.length})</span>
              <span className="text-[11px]">Tap any to log</span>
            </div>

            {exercises.length === 0 ? (
              <div className="p-6 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                Add exercises you know or learnt above (like Push-ups, Squats, Plank, or Cycling) to start counting your daily volume.
              </div>
            ) : (
              <div className="border border-[#262626] divide-y divide-[#262626] max-h-[440px] overflow-y-auto">
                {exercises.map((ex) => {
                  const stats = exerciseStatsMap.get(ex.id);
                  const isSelected = activeExercise?.id === ex.id;
                  return (
                    <div
                      key={ex.id}
                      onClick={() => handleSelectExercise(ex)}
                      className={`p-3.5 cursor-pointer transition-colors border-l-2 ${
                        isSelected
                          ? 'bg-[#0A0A0A] border-l-[#FF5500]'
                          : 'bg-[#000000] hover:bg-[#0A0A0A] border-l-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#FFFFFF] truncate">
                              {ex.name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 border border-[#262626] text-[#14B8A6] rounded-[2px]">
                              {ex.category}
                            </span>
                            <span className="font-mono text-[10px] text-[#8C8C8C]">
                              [{ex.defaultUnit}]
                            </span>
                          </div>

                          {ex.note && (
                            <p className="text-[11px] text-[#8C8C8C] line-clamp-1">
                              {ex.note}
                            </p>
                          )}

                          {stats && (
                            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] font-mono">
                              <span className="text-[#FFFFFF]">
                                {selectedDate === todayStr ? 'Today' : selectedDate}:{' '}
                                <strong className="text-[#14B8A6]">
                                  {stats.todayTotal} {ex.defaultUnit}
                                </strong>
                              </span>
                              <span className="text-[#8C8C8C]">
                                Total: <strong className="text-[#E5E5E5]">{stats.allTimeTotal}</strong>
                              </span>
                              {stats.bestSingle > 0 && (
                                <span className="inline-flex items-center gap-1 text-[#FF5500]">
                                  <Award className="w-3 h-3" strokeWidth={1.5} />
                                  <span>PR {stats.bestSingle}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteExercise(ex.id, e)}
                          className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                          title="Remove from exercise list"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 7 Columns: Daily Workout Logger + Volume Breakdown */}
        <div className="lg:col-span-7 p-5 space-y-5 flex flex-col">
          {/* Log Workout Form */}
          <form
            onSubmit={handleAddLog}
            className="p-4 sm:p-5 bg-[#0A0A0A] border border-[#262626] rounded-[2px] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#FFFFFF] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.5} />
                <span>Log Exercise for {selectedDate}</span>
              </span>
              {activeExercise && (
                <span className="font-mono text-[11px] text-[#14B8A6]">
                  Selected: {activeExercise.name}
                </span>
              )}
            </div>

            {exercises.length === 0 ? (
              <p className="text-xs text-[#8C8C8C]">
                Add an exercise to your list on the left first (e.g. Push-ups), then log your reps or minutes here.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <select
                    value={activeExercise?.id || ''}
                    onChange={(e) => {
                      const found = exercises.find((ex) => ex.id === e.target.value);
                      if (found) handleSelectExercise(found);
                    }}
                    className="sm:col-span-5 min-h-[42px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    aria-label="Select exercise"
                  >
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name} ({ex.defaultUnit})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.1"
                    step="0.1"
                    placeholder="Count (e.g. 45)"
                    value={logValue}
                    onChange={(e) => setLogValue(e.target.value)}
                    className="sm:col-span-4 min-h-[42px] px-3 text-sm font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />

                  <select
                    value={effectiveLogUnit}
                    onChange={(e) => setLogUnit(e.target.value as ExerciseMetricUnit)}
                    className="sm:col-span-3 min-h-[42px] px-2.5 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] focus:outline-none focus:border-[#14B8A6]"
                    aria-label="Log metric unit"
                  >
                    {METRIC_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.value}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quick Add Value Chips + Optional Sets / Weight / Note */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#8C8C8C] mr-1">Quick add:</span>
                  {[5, 10, 15, 25, 50].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleQuickBumpValue(amt)}
                      className="px-2.5 py-1 text-[11px] font-mono bg-[#000000] border border-[#262626] hover:border-[#FF5500] text-[#E5E5E5] rounded-[2px] cursor-pointer"
                    >
                      +{amt}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    placeholder="Sets (opt.)"
                    value={logSets}
                    onChange={(e) => setLogSets(e.target.value)}
                    className="sm:col-span-3 min-h-[38px] px-3 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.5"
                    step="0.5"
                    placeholder="Weight kg (opt.)"
                    value={logWeightKg}
                    onChange={(e) => setLogWeightKg(e.target.value)}
                    className="sm:col-span-3 min-h-[38px] px-3 text-xs font-mono bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                  <input
                    type="text"
                    placeholder="Note (e.g. felt strong, drop set)..."
                    value={logNote}
                    onChange={(e) => setLogNote(e.target.value)}
                    className="sm:col-span-6 min-h-[38px] px-3 text-xs bg-[#000000] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>Log Exercise</span>
                </button>
              </>
            )}
          </form>

          {/* Totals Breakdown for Selected Date */}
          {dailySummaryByExercise.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#FFFFFF]">
                Total Done on {selectedDate === todayStr ? 'Today' : selectedDate}
              </div>
              <div className="flex flex-wrap gap-2">
                {dailySummaryByExercise.map((item) => (
                  <div
                    key={`${item.name}-${item.unit}`}
                    className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-xs flex items-center gap-2"
                  >
                    <span className="font-semibold text-[#FFFFFF]">{item.name}:</span>
                    <span className="font-mono font-bold text-[#14B8A6]">
                      {item.total} {item.unit}
                    </span>
                    {item.count > 1 && (
                      <span className="font-mono text-[10px] text-[#8C8C8C]">
                        ({item.count} logs)
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Workout Log History */}
          <div className="flex-1 flex flex-col space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#FFFFFF]">
                Exercise Logs ({displayedLogs.length})
              </span>

              <div className="inline-flex border border-[#262626] rounded-[2px] divide-x divide-[#262626]">
                <button
                  type="button"
                  onClick={() => setLogScope('date')}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    logScope === 'date'
                      ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                >
                  {selectedDate === todayStr ? 'Today' : selectedDate}
                </button>
                <button
                  type="button"
                  onClick={() => setLogScope('all')}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    logScope === 'all'
                      ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                      : 'bg-[#000000] text-[#8C8C8C] hover:text-[#FFFFFF]'
                  }`}
                >
                  All History
                </button>
              </div>
            </div>

            {displayedLogs.length === 0 ? (
              <div className="p-6 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                {logScope === 'date'
                  ? `No exercise logged for ${selectedDate}.`
                  : 'No workout logs yet.'}
              </div>
            ) : (
              <div className="border border-[#262626] divide-y divide-[#262626] max-h-[300px] overflow-y-auto">
                {displayedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-4 py-3 bg-[#000000] hover:bg-[#0A0A0A] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#FFFFFF]">
                          {log.exerciseName}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#FF5500]">
                          {log.value} {log.unit}
                        </span>
                        {log.sets && (
                          <span className="font-mono text-[11px] text-[#14B8A6]">
                            · {log.sets} sets
                          </span>
                        )}
                        {log.weightKg && (
                          <span className="font-mono text-[11px] text-[#E5E5E5]">
                            · {log.weightKg} kg
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8C8C8C]">
                        <span className="font-mono">{log.date}</span>
                        {log.note && (
                          <>
                            <span>·</span>
                            <span className="text-[#E5E5E5]">{log.note}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-1.5 text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                      title="Delete log entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
