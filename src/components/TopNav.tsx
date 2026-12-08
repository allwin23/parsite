import React, { useEffect, useState } from 'react';
import { Layers, Terminal, Settings, Briefcase, Gauge, Flame, Lightbulb } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { subscribeSyncStatus } from '../lib/workspaceSync';

export type AppMode = 'library' | 'trace' | 'parsave' | 'efficiency' | 'motivation' | 'ideas';

interface TopNavProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onOpenTraceSettings?: () => void;
}

const NAV_ITEMS: { id: AppMode; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'library', label: 'Prompt Library', shortLabel: 'Library', icon: Layers },
  { id: 'trace', label: 'Trace Assist', shortLabel: 'Trace', icon: Terminal },
  { id: 'parsave', label: 'Parsave', shortLabel: 'Parsave', icon: Briefcase },
  { id: 'efficiency', label: 'Efficiency', shortLabel: 'Eff.', icon: Gauge },
  { id: 'motivation', label: 'Motivation Corner', shortLabel: 'Motive', icon: Flame },
  { id: 'ideas', label: 'Ideas', shortLabel: 'Ideas', icon: Lightbulb },
];

export const TopNav: React.FC<TopNavProps> = ({
  currentMode,
  onModeChange,
  onOpenTraceSettings,
}) => {
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');

  useEffect(() => {
    return subscribeSyncStatus(setSyncStatus);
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
    ? 'Sync Retry'
    : syncStatus === 'syncing'
    ? 'Syncing'
    : 'Cloud Ready';

  return (
    <nav className="min-h-14 bg-[#000000] border-b border-[#262626] px-4 sm:px-6 py-2 flex items-center justify-between gap-3 sm:gap-4 shrink-0 z-30 pt-[max(0.5rem,env(safe-area-inset-top))]">
      {/* Brand Mark */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-7 h-7 border border-[#FFFFFF] bg-[#000000] text-[#FFFFFF] flex items-center justify-center font-semibold text-xs tracking-tight shrink-0">
          PV
        </div>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-bold text-[#FFFFFF] text-[15px] tracking-[-0.02em] truncate">
            PromptVault
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8C8C8C] border border-[#262626] px-2 py-0.5 rounded-[2px]">
            <span className="w-1.5 h-1.5 bg-[#FF5500] inline-block" />
            <span>Pro</span>
          </span>
        </div>
      </div>

      {/* Desktop Mode Switcher */}
      <div className="hidden md:flex items-center border border-[#262626] bg-[#000000] rounded-[2px] divide-x divide-[#262626]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onModeChange(item.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ease-out cursor-pointer ${
                isActive
                  ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                  : 'bg-transparent text-[#8C8C8C] hover:text-[#FFFFFF]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
              <span className="hidden xl:inline whitespace-nowrap">{item.label}</span>
              <span className="xl:hidden whitespace-nowrap">{item.shortLabel}</span>
              {item.id === 'trace' && (
                <span className="w-1.5 h-1.5 bg-[#FF5500] inline-block" />
              )}
            </button>
          );
        })}
      </div>

      {/* Right Status / Mobile Active Label */}
      <div className="flex items-center gap-3 shrink-0">
        {currentMode === 'trace' && onOpenTraceSettings && (
          <button
            onClick={onOpenTraceSettings}
            className="px-3 py-1.5 border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] text-xs font-medium transition-colors duration-150 ease-out cursor-pointer flex items-center gap-1.5 rounded-[2px]"
            title="Configure Gemini API Key & Model"
          >
            <Settings className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden md:inline">Gemini Key</span>
          </button>
        )}

        <div
          className="flex items-center gap-2 text-xs text-[#8C8C8C]"
          title={
            isSupabaseConfigured
              ? 'Connected to Supabase PostgreSQL & Storage'
              : 'Local Browser Storage Mode'
          }
        >
          <span className={`w-1.5 h-1.5 inline-block ${dotColorClass}`} />
          <span className="md:hidden font-medium text-[#FFFFFF]">
            {NAV_ITEMS.find((n) => n.id === currentMode)?.shortLabel}
          </span>
          <span className="hidden md:inline">{statusText}</span>
        </div>
      </div>
    </nav>
  );
};

interface MobileBottomNavProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentMode,
  onModeChange,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden shrink-0 bg-[#000000] border-t border-[#262626] grid grid-cols-6 divide-x divide-[#262626] pb-[env(safe-area-inset-bottom)] z-30"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = currentMode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onModeChange(item.id)}
            className={`min-h-[54px] flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors duration-150 cursor-pointer ${
              isActive
                ? 'bg-[#FFFFFF] text-[#000000] font-semibold'
                : 'bg-[#000000] text-[#8C8C8C] hover:text-[#FFFFFF]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.5} />
            <span>{item.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
};
