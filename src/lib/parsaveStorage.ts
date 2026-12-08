import {
  scheduleWorkspacePush,
  setLocalUpdatedAt,
  syncWorkspaceOnMount,
} from './workspaceSync';

export interface ParsaveHourLog {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  note: string;
  createdAt: string;
}

export interface ParsaveCreditLog {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // INR in rupees
  note: string;
  createdAt: string;
}

export interface ParsaveDependabilityItem {
  id: string;
  project: string;
  contribution: string;
  score: number; // 1 to 10 weight
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export type TodoPriority = 'high' | 'medium' | 'low';

export interface TodoSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface ParsaveTodoItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD or '' for No Date
  deadline?: string; // Optional YYYY-MM-DD deadline
  listName?: string; // Custom list name (defaults to 'My Tasks')
  notes?: string;
  starred?: boolean;
  completed: boolean;
  priority?: TodoPriority;
  category?: string;
  subtasks?: TodoSubtask[];
  createdAt: string;
}

export interface DailyHealthEntry {
  sleepHours: number | null;
  proteinGrams: number | null;
  updatedAt: string;
}

export interface DailyTargetSnapshot {
  effectiveFrom: string; // YYYY-MM-DD (inclusive)
  workHours: number;
  sleepHours: number;
  proteinGrams: number;
}

export interface SideQuestTask {
  id: string;
  title: string;
  done: boolean;
}

export interface SideQuestFolder {
  id: string;
  name: string;
  tasks: SideQuestTask[];
  createdAt: string;
}

export interface ParsaveBreakLog {
  id: string;
  date: string; // YYYY-MM-DD
  kind: string;
  durationDays?: number;
  note: string;
  createdAt: string;
}

export interface RoutineItem {
  id: string;
  title: string;
  category?: string;
  startDate: string; // YYYY-MM-DD
  completedDates: string[]; // YYYY-MM-DD
  missedDates?: string[]; // optional explicit missed marks (e.g. for today)
  createdAt: string;
}

export type ExerciseMetricUnit =
  | 'reps'
  | 'min'
  | 'sec'
  | 'sets'
  | 'km'
  | 'steps'
  | 'cal'
  | 'kg';

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  category: string;
  defaultUnit: ExerciseMetricUnit;
  note?: string;
  createdAt: string;
}

export interface ExerciseLogEntry {
  id: string;
  exerciseId: string;
  exerciseName: string;
  date: string; // YYYY-MM-DD
  value: number;
  unit: ExerciseMetricUnit;
  sets?: number;
  weightKg?: number;
  note?: string;
  createdAt: string;
}

export interface ParsaveData {
  startDate: string; // YYYY-MM-DD
  isAutoStreakActive: boolean;
  dailyTargetHours: number;
  dailySleepTarget: number;
  dailyProteinTarget: number;
  targetHistory: DailyTargetSnapshot[];
  hourLogs: ParsaveHourLog[];
  creditLogs: ParsaveCreditLog[];
  dependabilityItems: ParsaveDependabilityItem[];
  todos: ParsaveTodoItem[];
  todoLists: string[];
  sideQuestFolders: SideQuestFolder[];
  breakLogs: ParsaveBreakLog[];
  routines: RoutineItem[];
  exercises: ExerciseLibraryItem[];
  exerciseLogs: ExerciseLogEntry[];
  dailyHealth: Record<string, DailyHealthEntry>;
  notepad: string;
}

export interface CompensationTarget {
  id: 'tier-16l' | 'tier-22l' | 'tier-26l';
  label: string;
  shortLabel: string;
  amount: number;
  isPlus?: boolean;
}

export interface PeriodEfficiencyStats {
  label: string;
  hours: number;
  loggedDays: number;
  avgHoursPerDay: number;
  timeEfficiency: number | null;
  tasksTotal: number;
  tasksDone: number;
  workEfficiency: number | null;
  combinedEfficiency: number | null;
  avgSleep: number | null;
  avgProtein: number | null;
}

export interface WeekDayInfo {
  date: string; // YYYY-MM-DD
  dayShort: string; // Mon..Sun
  dateLabel: string; // e.g. Dec 06
  isToday: boolean;
}

export interface DayRowStats {
  day: WeekDayInfo;
  targets: {
    workHours: number;
    sleepHours: number;
    proteinGrams: number;
  };
  workHours: number;
  timeEfficiency: number | null;
  tasksTotal: number;
  tasksDone: number;
  workEfficiency: number | null;
  sleepHours: number | null;
  proteinGrams: number | null;
  combinedEfficiency: number | null;
}

export const COMPENSATION_TARGETS: CompensationTarget[] = [
  {
    id: 'tier-16l',
    label: '16 Lakhs',
    shortLabel: '16L',
    amount: 1_600_000,
  },
  {
    id: 'tier-22l',
    label: '22 Lakhs',
    shortLabel: '22L',
    amount: 2_200_000,
  },
  {
    id: 'tier-26l',
    label: '26 Lakhs+',
    shortLabel: '26L+',
    amount: 2_600_000,
    isPlus: true,
  },
];

const STORAGE_KEY = 'parsave_workspace_v1';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekDateBounds(now: Date = new Date()): { start: string; end: string } {
  const dayOfWeek = now.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return {
    start: getLocalDateString(monday),
    end: getLocalDateString(sunday),
  };
}

export function getWeekDays(anchorDate: Date = new Date(), weekOffset: number = 0): WeekDayInfo[] {
  const dayOfWeek = anchorDate.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() + diffToMonday + weekOffset * 7
  );
  const todayStr = getLocalDateString(new Date());
  const shortDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  return shortDays.map((dayShort, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const dateStr = getLocalDateString(d);
    return {
      date: dateStr,
      dayShort,
      dateLabel: `${monthNames[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}`,
      isToday: dateStr === todayStr,
    };
  });
}

export function getMonthPrefix(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getDefaultParsaveData(): ParsaveData {
  const today = getLocalDateString();
  return {
    startDate: today,
    isAutoStreakActive: true,
    dailyTargetHours: 8,
    dailySleepTarget: 8,
    dailyProteinTarget: 120,
    targetHistory: [
      {
        effectiveFrom: today,
        workHours: 8,
        sleepHours: 8,
        proteinGrams: 120,
      },
    ],
    hourLogs: [],
    creditLogs: [],
    dependabilityItems: [],
    todos: [],
    todoLists: ['My Tasks'],
    sideQuestFolders: [],
    breakLogs: [],
    routines: [],
    exercises: [],
    exerciseLogs: [],
    dailyHealth: {},
    notepad: '',
  };
}

function findEarliestDate(parsed: Partial<ParsaveData>, fallback: string): string {
  const dates: string[] = [];
  if (parsed.startDate) dates.push(parsed.startDate);
  if (Array.isArray(parsed.hourLogs)) {
    for (const h of parsed.hourLogs) {
      if (h?.date) dates.push(h.date);
    }
  }
  if (Array.isArray(parsed.todos)) {
    for (const t of parsed.todos) {
      if (t?.date) dates.push(t.date);
    }
  }
  if (parsed.dailyHealth && typeof parsed.dailyHealth === 'object') {
    for (const d of Object.keys(parsed.dailyHealth)) {
      dates.push(d);
    }
  }
  if (dates.length === 0) return fallback;
  dates.sort();
  return dates[0];
}

export function normalizeParsaveData(rawInput: unknown): ParsaveData {
  const parsed =
    rawInput && typeof rawInput === 'object' ? (rawInput as Partial<ParsaveData>) : {};
  const today = getLocalDateString();

  const dailyTargetHours =
    typeof parsed.dailyTargetHours === 'number' && parsed.dailyTargetHours > 0
      ? parsed.dailyTargetHours
      : 8;
  const dailySleepTarget =
    typeof parsed.dailySleepTarget === 'number' && parsed.dailySleepTarget > 0
      ? parsed.dailySleepTarget
      : 8;
  const dailyProteinTarget =
    typeof parsed.dailyProteinTarget === 'number' && parsed.dailyProteinTarget > 0
      ? parsed.dailyProteinTarget
      : 120;

  let targetHistory: DailyTargetSnapshot[] = [];
  if (Array.isArray(parsed.targetHistory) && parsed.targetHistory.length > 0) {
    targetHistory = [...parsed.targetHistory].sort((a, b) =>
      a.effectiveFrom.localeCompare(b.effectiveFrom)
    );
  } else {
    const earliest = findEarliestDate(parsed, today);
    targetHistory = [
      {
        effectiveFrom: earliest,
        workHours: dailyTargetHours,
        sleepHours: dailySleepTarget,
        proteinGrams: dailyProteinTarget,
      },
    ];
  }

  const todos: ParsaveTodoItem[] = Array.isArray(parsed.todos)
    ? parsed.todos.map((t) => ({
        ...t,
        date: typeof t.date === 'string' ? t.date : '',
        listName:
          typeof t.listName === 'string' && t.listName.trim()
            ? t.listName.trim()
            : 'My Tasks',
      }))
    : [];

  const storedLists = Array.isArray(parsed.todoLists)
    ? parsed.todoLists.filter((l): l is string => typeof l === 'string' && l.trim() !== '')
    : ['My Tasks'];
  const mergedTodoLists = Array.from(
    new Set([
      'My Tasks',
      ...storedLists,
      ...todos.map((t) => t.listName || 'My Tasks'),
    ])
  );

  return {
    startDate: parsed.startDate || today,
    isAutoStreakActive:
      typeof parsed.isAutoStreakActive === 'boolean' ? parsed.isAutoStreakActive : true,
    dailyTargetHours,
    dailySleepTarget,
    dailyProteinTarget,
    targetHistory,
    hourLogs: Array.isArray(parsed.hourLogs) ? parsed.hourLogs : [],
    creditLogs: Array.isArray(parsed.creditLogs) ? parsed.creditLogs : [],
    dependabilityItems: Array.isArray(parsed.dependabilityItems)
      ? parsed.dependabilityItems
      : [],
    todos,
    todoLists: mergedTodoLists,
    sideQuestFolders: Array.isArray(parsed.sideQuestFolders) ? parsed.sideQuestFolders : [],
    breakLogs: Array.isArray(parsed.breakLogs) ? parsed.breakLogs : [],
    routines: Array.isArray(parsed.routines)
      ? parsed.routines.map((r) => ({
          ...r,
          startDate: typeof r.startDate === 'string' && r.startDate ? r.startDate : today,
          completedDates: Array.isArray(r.completedDates) ? r.completedDates : [],
          missedDates: Array.isArray(r.missedDates) ? r.missedDates : [],
        }))
      : [],
    exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
    exerciseLogs: Array.isArray(parsed.exerciseLogs) ? parsed.exerciseLogs : [],
    dailyHealth:
      parsed.dailyHealth && typeof parsed.dailyHealth === 'object' ? parsed.dailyHealth : {},
    notepad: typeof parsed.notepad === 'string' ? parsed.notepad : '',
  };
}

export function hasParsaveContent(data: ParsaveData): boolean {
  return (
    data.hourLogs.length > 0 ||
    data.creditLogs.length > 0 ||
    data.dependabilityItems.length > 0 ||
    data.todos.length > 0 ||
    data.todoLists.length > 1 ||
    data.sideQuestFolders.length > 0 ||
    data.breakLogs.length > 0 ||
    data.routines.length > 0 ||
    data.exercises.length > 0 ||
    data.exerciseLogs.length > 0 ||
    Object.keys(data.dailyHealth).length > 0 ||
    data.notepad.trim().length > 0
  );
}

export function loadParsaveData(): ParsaveData {
  if (typeof window === 'undefined') return getDefaultParsaveData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getDefaultParsaveData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return normalizeParsaveData(JSON.parse(raw));
  } catch {
    return getDefaultParsaveData();
  }
}

export function saveParsaveData(data: ParsaveData): void {
  if (typeof window === 'undefined') return;
  const nextRaw = JSON.stringify(data);
  const prevRaw = localStorage.getItem(STORAGE_KEY);
  if (nextRaw === prevRaw) return;

  const nowIso = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, nextRaw);
  setLocalUpdatedAt('parsave', nowIso);
  scheduleWorkspacePush('parsave', data, nowIso);
  window.dispatchEvent(new Event('parsave-telemetry-change'));
}

export function syncParsaveWorkspace(onHydrated: (data: ParsaveData) => void): Promise<void> {
  return syncWorkspaceOnMount({
    key: 'parsave',
    localData: loadParsaveData(),
    hasLocalContent: hasParsaveContent,
    normalizeRemote: normalizeParsaveData,
    writeLocalOnly: (remoteData, updatedAtIso) => {
      if (typeof window === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
      setLocalUpdatedAt('parsave', updatedAtIso);
      window.dispatchEvent(new Event('parsave-telemetry-change'));
    },
    onHydrated,
  });
}

/**
 * Resolves the fixed target snapshot active on a given calendar date (YYYY-MM-DD).
 * Past dates retain the target active at that time; changes applied today affect today+ onward.
 */
export function getTargetsForDate(
  dateStr: string,
  data: Pick<
    ParsaveData,
    'targetHistory' | 'dailyTargetHours' | 'dailySleepTarget' | 'dailyProteinTarget'
  >
): { workHours: number; sleepHours: number; proteinGrams: number } {
  const history = data.targetHistory;
  if (!history || history.length === 0) {
    return {
      workHours: data.dailyTargetHours > 0 ? data.dailyTargetHours : 8,
      sleepHours: data.dailySleepTarget > 0 ? data.dailySleepTarget : 8,
      proteinGrams: data.dailyProteinTarget > 0 ? data.dailyProteinTarget : 120,
    };
  }

  let matched = history[0];
  for (const snap of history) {
    if (snap.effectiveFrom <= dateStr) {
      matched = snap;
    } else {
      break;
    }
  }

  return {
    workHours: matched.workHours > 0 ? matched.workHours : 8,
    sleepHours: matched.sleepHours > 0 ? matched.sleepHours : 8,
    proteinGrams: matched.proteinGrams > 0 ? matched.proteinGrams : 120,
  };
}

/**
 * Updates default targets starting from `effectiveDate` (usually today) without mutating
 * any earlier snapshots, preserving all historical efficiency stats.
 */
export function applyTargetsFromDate(
  data: ParsaveData,
  effectiveDate: string,
  nextTargets: { workHours: number; sleepHours: number; proteinGrams: number }
): ParsaveData {
  const existing = [...(data.targetHistory || [])];
  const idx = existing.findIndex((item) => item.effectiveFrom === effectiveDate);

  const snapshot: DailyTargetSnapshot = {
    effectiveFrom: effectiveDate,
    workHours: nextTargets.workHours,
    sleepHours: nextTargets.sleepHours,
    proteinGrams: nextTargets.proteinGrams,
  };

  if (idx >= 0) {
    existing[idx] = snapshot;
  } else {
    existing.push(snapshot);
  }

  existing.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));

  return {
    ...data,
    dailyTargetHours: nextTargets.workHours,
    dailySleepTarget: nextTargets.sleepHours,
    dailyProteinTarget: nextTargets.proteinGrams,
    targetHistory: existing,
  };
}

export function calculateStreakDays(startDateStr: string, now: Date = new Date()): number {
  const parts = startDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 1;
  const startUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000);
  return diffDays >= 0 ? diffDays + 1 : 0;
}

export function calculateDaysSinceDate(dateStr: string, now: Date = new Date()): number | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const targetUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((todayUtc - targetUtc) / 86_400_000);
}

export interface BreakStreakStats {
  lastBreak: ParsaveBreakLog | null;
  daysSinceLastBreak: number | null;
  longestGapDays: number | null;
  totalBreaks: number;
}

export function getBreakStreakStats(
  breakLogs: ParsaveBreakLog[],
  now: Date = new Date()
): BreakStreakStats {
  const todayStr = getLocalDateString(now);
  const pastOrToday = [...breakLogs]
    .filter((b) => b.date <= todayStr)
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });

  if (pastOrToday.length === 0) {
    return {
      lastBreak: null,
      daysSinceLastBreak: null,
      longestGapDays: null,
      totalBreaks: breakLogs.length,
    };
  }

  const lastBreak = pastOrToday[0];
  const daysSinceLastBreak = calculateDaysSinceDate(lastBreak.date, now);

  let longestGapDays = daysSinceLastBreak ?? 0;
  for (let i = 0; i < pastOrToday.length - 1; i++) {
    const newerParts = pastOrToday[i].date.split('-').map(Number);
    const olderParts = pastOrToday[i + 1].date.split('-').map(Number);
    if (newerParts.length === 3 && olderParts.length === 3) {
      const newerUtc = Date.UTC(newerParts[0], newerParts[1] - 1, newerParts[2]);
      const olderUtc = Date.UTC(olderParts[0], olderParts[1] - 1, olderParts[2]);
      const gap = Math.floor((newerUtc - olderUtc) / 86_400_000);
      if (gap > longestGapDays) longestGapDays = gap;
    }
  }

  return {
    lastBreak,
    daysSinceLastBreak,
    longestGapDays,
    totalBreaks: breakLogs.length,
  };
}

export function computeDayRowStats(
  day: WeekDayInfo,
  data: ParsaveData
): DayRowStats {
  const targets = getTargetsForDate(day.date, data);

  const workHours =
    Math.round(
      data.hourLogs
        .filter((h) => h.date === day.date)
        .reduce((sum, h) => sum + h.hours, 0) * 100
    ) / 100;

  const timeEfficiency =
    workHours > 0 ? Math.min(100, Math.round((workHours / targets.workHours) * 100)) : null;

  const dayTodos = data.todos.filter((t) => t.date === day.date);
  const tasksTotal = dayTodos.length;
  const tasksDone = dayTodos.filter((t) => t.completed).length;
  const workEfficiency = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : null;

  const health = data.dailyHealth[day.date];
  const sleepHours = health?.sleepHours ?? null;
  const proteinGrams = health?.proteinGrams ?? null;

  let combinedEfficiency: number | null = null;
  if (timeEfficiency !== null && workEfficiency !== null) {
    combinedEfficiency = Math.round((timeEfficiency + workEfficiency) / 2);
  } else if (timeEfficiency !== null) {
    combinedEfficiency = timeEfficiency;
  } else if (workEfficiency !== null) {
    combinedEfficiency = workEfficiency;
  }

  return {
    day,
    targets,
    workHours,
    timeEfficiency,
    tasksTotal,
    tasksDone,
    workEfficiency,
    sleepHours,
    proteinGrams,
    combinedEfficiency,
  };
}

export function computeEfficiencyForPeriod(
  label: string,
  hourLogs: ParsaveHourLog[],
  todos: ParsaveTodoItem[],
  data: Pick<
    ParsaveData,
    'targetHistory' | 'dailyTargetHours' | 'dailySleepTarget' | 'dailyProteinTarget'
  >,
  healthEntries: DailyHealthEntry[] = []
): PeriodEfficiencyStats {
  const hoursByDate = new Map<string, number>();
  let totalHours = 0;

  for (const log of hourLogs) {
    totalHours += log.hours;
    hoursByDate.set(log.date, (hoursByDate.get(log.date) || 0) + log.hours);
  }

  const loggedDays = hoursByDate.size;
  const avgHoursPerDay = loggedDays > 0 ? totalHours / loggedDays : 0;

  // Evaluate each day against the fixed target active on that specific date
  let timeEfficiency: number | null = null;
  if (loggedDays > 0) {
    let sumDailyEff = 0;
    for (const [dateStr, dayHours] of hoursByDate.entries()) {
      const dayTarget = getTargetsForDate(dateStr, data).workHours;
      sumDailyEff += Math.min(100, (dayHours / dayTarget) * 100);
    }
    timeEfficiency = Math.round(sumDailyEff / loggedDays);
  }

  const tasksTotal = todos.length;
  const tasksDone = todos.filter((t) => t.completed).length;
  const workEfficiency = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : null;

  let combinedEfficiency: number | null = null;
  if (timeEfficiency !== null && workEfficiency !== null) {
    combinedEfficiency = Math.round((timeEfficiency + workEfficiency) / 2);
  } else if (timeEfficiency !== null) {
    combinedEfficiency = timeEfficiency;
  } else if (workEfficiency !== null) {
    combinedEfficiency = workEfficiency;
  }

  const sleepVals = healthEntries
    .map((h) => h.sleepHours)
    .filter((v): v is number => typeof v === 'number' && v >= 0);
  const proteinVals = healthEntries
    .map((h) => h.proteinGrams)
    .filter((v): v is number => typeof v === 'number' && v >= 0);

  const avgSleep =
    sleepVals.length > 0
      ? Math.round((sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length) * 10) / 10
      : null;
  const avgProtein =
    proteinVals.length > 0
      ? Math.round(proteinVals.reduce((a, b) => a + b, 0) / proteinVals.length)
      : null;

  return {
    label,
    hours: Math.round(totalHours * 100) / 100,
    loggedDays,
    avgHoursPerDay: Math.round(avgHoursPerDay * 10) / 10,
    timeEfficiency,
    tasksTotal,
    tasksDone,
    workEfficiency,
    combinedEfficiency,
    avgSleep,
    avgProtein,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatLakhs(amount: number): string {
  const lakhs = amount / 100_000;
  return `${lakhs.toFixed(2)} L`;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export interface MonthCalendarDay {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  isToday: boolean;
}

export interface MonthCalendarGrid {
  year: number;
  monthIndex: number; // 0..11
  prefix: string; // YYYY-MM
  leadingEmptySlots: number; // 0 (Mon) .. 6 (Sun)
  days: MonthCalendarDay[];
}

export function getMonthCalendarGrid(
  year: number,
  monthIndex: number,
  todayStr: string = getLocalDateString()
): MonthCalendarGrid {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const jsWeekday = firstDay.getDay(); // 0 (Sun) .. 6 (Sat)
  const leadingEmptySlots = jsWeekday === 0 ? 6 : jsWeekday - 1;
  const mm = String(monthIndex + 1).padStart(2, '0');
  const prefix = `${year}-${mm}`;

  const days: MonthCalendarDay[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${prefix}-${String(d).padStart(2, '0')}`;
    days.push({
      date,
      dayOfMonth: d,
      isToday: date === todayStr,
    });
  }

  return {
    year,
    monthIndex,
    prefix,
    leadingEmptySlots,
    days,
  };
}

export interface ExtendedPeriodStats extends PeriodEfficiencyStats {
  creditedAmount: number;
  creditsCount: number;
  dependabilityCount: number;
  dependabilityPoints: number;
}

export function computeStatsByDatePrefix(
  prefix: string,
  label: string,
  data: ParsaveData
): ExtendedPeriodStats {
  const hourLogs = data.hourLogs.filter((h) => h.date.startsWith(prefix));
  const todos = data.todos.filter((t) => t.date.startsWith(prefix));
  const healthEntries = Object.entries(data.dailyHealth)
    .filter(([d]) => d.startsWith(prefix))
    .map(([, v]) => v);

  const base = computeEfficiencyForPeriod(label, hourLogs, todos, data, healthEntries);

  const credits = data.creditLogs.filter((c) => c.date.startsWith(prefix));
  const creditedAmount = credits.reduce((sum, c) => sum + c.amount, 0);

  const deps = data.dependabilityItems.filter((dep) => dep.date.startsWith(prefix));
  const dependabilityPoints = deps.reduce((sum, dep) => sum + dep.score, 0);

  return {
    ...base,
    creditedAmount,
    creditsCount: credits.length,
    dependabilityCount: deps.length,
    dependabilityPoints,
  };
}

export interface RoutineStats {
  currentStreak: number;
  bestStreak: number;
  doneToday: boolean;
  missedToday: boolean;
  effectiveStart: string;
  followedDays: string[]; // newest first
  missedDays: string[]; // newest first
  adherenceRate: number | null;
}

function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeRoutineStats(
  routine: RoutineItem,
  now: Date = new Date()
): RoutineStats {
  const todayStr = getLocalDateString(now);
  const completedValid = Array.from(
    new Set(routine.completedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayStr))
  ).sort();
  const completedSet = new Set(completedValid);

  const explicitMissedSet = new Set(
    (routine.missedDates || []).filter(
      (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayStr && !completedSet.has(d)
    )
  );

  const candidateStarts = [routine.startDate || todayStr, ...completedValid, ...explicitMissedSet]
    .filter((d) => d <= todayStr)
    .sort();
  const effectiveStart = candidateStarts[0] || todayStr;

  const followedDays: string[] = [];
  const missedDays: string[] = [];

  let cursor = effectiveStart;
  let guard = 0;
  while (cursor <= todayStr && guard < 3660) {
    if (completedSet.has(cursor)) {
      followedDays.push(cursor);
    } else if (cursor < todayStr || explicitMissedSet.has(cursor)) {
      missedDays.push(cursor);
    }
    cursor = addDaysToDateStr(cursor, 1);
    guard++;
  }

  const doneToday = completedSet.has(todayStr);
  const missedToday = explicitMissedSet.has(todayStr);

  // Current streak: counts consecutive days ending today (or yesterday if today isn't marked missed)
  let currentStreak = 0;
  if (!missedToday) {
    let streakCursor = doneToday ? todayStr : addDaysToDateStr(todayStr, -1);
    let streakGuard = 0;
    while (completedSet.has(streakCursor) && streakGuard < 3660) {
      currentStreak++;
      streakCursor = addDaysToDateStr(streakCursor, -1);
      streakGuard++;
    }
  }

  // Best streak across all followed dates
  let bestStreak = 0;
  let run = 0;
  for (let i = 0; i < completedValid.length; i++) {
    if (i === 0) {
      run = 1;
    } else {
      const expectedNext = addDaysToDateStr(completedValid[i - 1], 1);
      run = completedValid[i] === expectedNext ? run + 1 : 1;
    }
    if (run > bestStreak) bestStreak = run;
  }

  const totalTracked = followedDays.length + missedDays.length;
  const adherenceRate =
    totalTracked > 0 ? Math.round((followedDays.length / totalTracked) * 100) : null;

  return {
    currentStreak,
    bestStreak,
    doneToday,
    missedToday,
    effectiveStart,
    followedDays: followedDays.reverse(),
    missedDays: missedDays.reverse(),
    adherenceRate,
  };
}
