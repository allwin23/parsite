import React, { useEffect, useState } from 'react';
import {
  Gauge,
  Briefcase,
  Lightbulb,
  Flame,
  Layers,
  Terminal,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { subscribeSyncStatus } from '../../lib/workspaceSync';
import { calculateStreakDays, loadParsaveData } from '../../lib/parsaveStorage';
import type { AppMode } from '../TopNav';

export interface ApkNavItem {
  id: AppMode;
  label: string;
  shortLabel: string;
  sectionGroup: 'core' | 'tools';
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

/**
 * APK navigation order:
 * Primary daily workspaces first (Efficiency/To-Do -> Parsave -> Ideas -> Motivation),
 * Developer tools (Prompt Library & Trace Assist) moved cleanly to the end.
 */
const APK_NAV_ITEMS: ApkNavItem[] = [
  {
    id: 'efficiency',
    label: 'Efficiency',
    shortLabel: 'To-Do',
    sectionGroup: 'core',
    icon: Gauge,
  },
  {
    id: 'parsave',
    label: 'Parsave',
    shortLabel: 'Parsave',
    sectionGroup: 'core',
    icon: Briefcase,
  },
  {
    id: 'ideas',
    label: 'Ideas',
    shortLabel: 'Ideas',
    sectionGroup: 'core',
    icon: Lightbulb,
  },
  {
    id: 'motivation',
    label: 'Motivation Corner',
    shortLabel: 'Motive',
    sectionGroup: 'core',
    icon: Flame,
  },
  {
    id: 'library',
    label: 'Prompt Library',
    shortLabel: 'Prompts',
    sectionGroup: 'tools',
    icon: Layers,
  },
  {
    id: 'trace',
    label: 'Trace Assist',
    shortLabel: 'Trace',
    sectionGroup: 'tools',
    icon: Terminal,
  },
];

interface ApkTopBarProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  phonePreview: boolean;
  onTogglePhonePreview: () => void;
}

function readTopBarTelemetry() {
  const data = loadParsaveData();
  const streakDays = data.isAutoStreakActive ? calculateStreakDays(data.startDate) : 0;
  const openTasks = data.todos.filter((t) => !t.completed).length;
  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return { streakDays, openTasks, dateLabel };
}

export const ApkTopBar: React.FC<ApkTopBarProps> = ({
  currentMode,
  onModeChange,
  phonePreview,
  onTogglePhonePreview,
}) => {
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const [telemetry, setTelemetry] = useState(() => readTopBarTelemetry());

  useEffect(() => {
    const unsub = subscribeSyncStatus(setSyncStatus);
    const refresh = () => setTelemetry(readTopBarTelemetry());
    window.addEventListener('parsave-telemetry-change', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 60_000);
    return () => {
      unsub();
      window.removeEventListener('parsave-telemetry-change', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, []);

  const dotColorClass = !isSupabaseConfigured
    ? 'bg-[#8C8C8C]'
    : syncStatus === 'error'
    ? 'bg-[#FF5500]'
    : syncStatus === 'syncing'
    ? 'bg-[#FF5500] animate-pulse'
    : 'bg-[#14B8A6]';

  const statusText = !isSupabaseConfigured
    ? 'Local'
    : syncStatus === 'error'
    ? 'Retry'
    : syncStatus === 'syncing'
    ? 'Syncing'
    : 'Cloud';

  const activeItem = APK_NAV_ITEMS.find((item) => item.id === currentMode) ?? APK_NAV_ITEMS[0];
  const coreItems = APK_NAV_ITEMS.filter((i) => i.sectionGroup === 'core');
  const toolItems = APK_NAV_ITEMS.filter((i) => i.sectionGroup === 'tools');

  return (
    <header className="shrink-0 bg-[#000000] border-b border-[#262626] z-30 pt-[env(safe-area-inset-top)]">
      <div className="px-3 sm:px-5 min-h-[54px] py-2 flex items-center justify-between gap-2">
        {/* Left: allspk App Identity & Live Date Subtitle */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 border border-[#FFFFFF] bg-[#000000] text-[#FFFFFF] flex items-center justify-center font-mono font-bold text-[11px] shrink-0 rounded-[4px]">
            AS
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-bold tracking-[-0.02em] text-[#FFFFFF] truncate">
                {activeItem.label}
              </span>
              <span className="px-1.5 py-[1px] text-[9px] font-mono tracking-wider border border-[#FFFFFF]/35 bg-[#000000] text-[#FFFFFF] rounded-[3px]">
                allspk
              </span>
            </div>
            <div className="text-[10px] font-mono text-[#8C8C8C] truncate">
              {telemetry.dateLabel}
            </div>
          </div>
        </div>

        {/* Center Navigation Pills (Wide screens when not in phone-frame preview) */}
        {!phonePreview && (
          <nav
            aria-label="APK top navigation"
            className="hidden lg:flex items-center gap-2 overflow-x-auto scrollbar-none"
          >
            <div className="flex items-center border border-[#262626] bg-[#0A0A0A] rounded-[2px] divide-x divide-[#262626]">
              {coreItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onModeChange(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                        : 'text-[#A3A3A3] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-[#262626] font-mono text-xs">|</span>

            <div className="flex items-center border border-[#262626] bg-[#050505] rounded-[2px] divide-x divide-[#262626]">
              {toolItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onModeChange(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#FF5500] text-[#FFFFFF] font-semibold'
                        : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Right: Telemetry Pills + Desktop Frame Toggle + Cloud Sync */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onModeChange('parsave')}
            className="inline-flex items-center gap-1 px-2 py-1 border border-[#262626] hover:border-[#FF5500] bg-[#0A0A0A] rounded-[4px] text-[10px] font-mono text-[#E5E5E5] cursor-pointer"
            title="Tenure streak — open Parsave"
          >
            <Flame className="w-3 h-3 text-[#FF5500]" strokeWidth={2} />
            <span>{telemetry.streakDays}d</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('efficiency')}
            className="inline-flex items-center gap-1 px-2 py-1 border border-[#262626] hover:border-[#14B8A6] bg-[#0A0A0A] rounded-[4px] text-[10px] font-mono text-[#E5E5E5] cursor-pointer"
            title="Open tasks — jump to To-Do"
          >
            <CheckCircle2 className="w-3 h-3 text-[#14B8A6]" strokeWidth={2} />
            <span>{telemetry.openTasks}</span>
          </button>

          {!phonePreview && (
            <button
              type="button"
              onClick={onTogglePhonePreview}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border border-[#262626] hover:border-[#14B8A6] text-[#E5E5E5] bg-[#0A0A0A] rounded-[4px] cursor-pointer"
              title="Preview true 412px Android APK screen"
            >
              <Smartphone className="w-3 h-3 text-[#FF5500]" strokeWidth={1.75} />
              <span>Phone Frame</span>
            </button>
          )}

          <div
            className="flex items-center gap-1.5 px-2 py-1 border border-[#262626] bg-[#0A0A0A] rounded-[4px] text-[10px] text-[#8C8C8C]"
            title={
              isSupabaseConfigured
                ? 'Connected to Supabase PostgreSQL & Storage'
                : 'Local Browser Storage Mode'
            }
          >
            <span className={`w-1.5 h-1.5 rounded-full inline-block ${dotColorClass}`} />
            <span className="font-mono text-[10px] text-[#E5E5E5]">{statusText}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

interface ApkBottomDockProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  phonePreview: boolean;
}

export const ApkBottomDock: React.FC<ApkBottomDockProps> = ({
  currentMode,
  onModeChange,
  phonePreview,
}) => {
  return (
    <nav
      aria-label="APK primary navigation"
      className={`${
        phonePreview ? 'flex' : 'lg:hidden flex'
      } shrink-0 bg-[#000000] border-t border-[#FFFFFF]/25 pb-[env(safe-area-inset-bottom)] z-30`}
    >
      <div className="w-full grid grid-cols-6 px-1 py-1 gap-0.5">
        {APK_NAV_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = currentMode === item.id;
          const isToolsBoundary = idx === 4;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl transition-all duration-150 active:scale-95 cursor-pointer ${
                isToolsBoundary ? 'border-l border-[#262626] rounded-l-none' : ''
              } ${
                isActive
                  ? 'bg-[#FFFFFF]/12 text-[#FFFFFF] border border-[#FFFFFF]/45'
                  : 'text-[#8C8C8C] border border-transparent hover:text-[#FFFFFF]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0.5 w-6 h-[2.5px] rounded-full bg-[#FFFFFF]" />
              )}
              <Icon
                className={`w-[18px] h-[18px] transition-transform ${
                  isActive ? 'text-[#FFFFFF] scale-105' : ''
                }`}
                strokeWidth={isActive ? 2.1 : 1.6}
              />
              <span
                className={`text-[10px] leading-none truncate max-w-full ${
                  isActive ? 'font-bold text-[#FFFFFF]' : 'font-medium'
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
