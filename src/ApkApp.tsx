import React, { useState } from 'react';
import { Maximize2, Smartphone } from 'lucide-react';
import { PromptVaultProvider, usePromptVault } from './context/PromptVaultContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { PromptCard } from './components/PromptCard';
import { PromptEditorModal } from './components/PromptEditorModal';
import { ProjectModal } from './components/ProjectModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { SupabaseBanner } from './components/SupabaseBanner';
import { EmptyState } from './components/EmptyState';
import { SkeletonGrid } from './components/SkeletonGrid';
import { Toast } from './components/Toast';
import { type AppMode } from './components/TopNav';
import { ApkTopBar, ApkBottomDock } from './components/apk/ApkNav';
import { TraceWorkspace } from './components/trace/TraceWorkspace';
import { ParsaveWorkspace } from './components/parsave/ParsaveWorkspace';
import { EfficiencyWorkspace } from './components/efficiency/EfficiencyWorkspace';
import { MotivationWorkspace } from './components/motivation/MotivationWorkspace';
import { IdeasWorkspace } from './components/ideas/IdeasWorkspace';

const APK_MODE_STORAGE_KEY = 'parsite_apk_app_mode';

const ApkPromptLibraryWorkspace: React.FC = () => {
  const { isLoading, filteredPrompts } = usePromptVault();

  return (
    <div className="flex-1 flex overflow-hidden min-h-0 bg-[#000000]">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-[#000000]">
        <Header />

        <main className="flex-1 flex flex-col px-4 py-6 sm:px-8 sm:py-10">
          <div className="max-w-7xl w-full mx-auto flex-1 flex flex-col">
            {isLoading ? (
              <SkeletonGrid />
            ) : filteredPrompts.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
                {filteredPrompts.map((prompt, index) => (
                  <PromptCard key={prompt.id} prompt={prompt} index={index} />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <PromptEditorModal />
      <ProjectModal />
      <DeleteConfirmModal />
    </div>
  );
};

const ApkLayout: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(APK_MODE_STORAGE_KEY) as AppMode | null;
      if (
        stored === 'efficiency' ||
        stored === 'parsave' ||
        stored === 'ideas' ||
        stored === 'motivation' ||
        stored === 'library' ||
        stored === 'trace'
      ) {
        return stored;
      }
    }
    // Opening page in APK is Efficiency (Top Stats Box + To-Do List first + Weekly Stats next)
    return 'efficiency';
  });

  const isInApkFrame =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('apkFrame') === '1';

  // Default to true Android phone viewport simulator (412px iframe) on wide desktop screens;
  // inside the iframe or on real mobile devices, render native full-bleed APK UI.
  const [phonePreview, setPhonePreview] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && !isInApkFrame) {
      return window.innerWidth >= 1024;
    }
    return false;
  });

  const handleModeChange = (mode: AppMode) => {
    setCurrentMode(mode);
    localStorage.setItem(APK_MODE_STORAGE_KEY, mode);
  };

  if (phonePreview && !isInApkFrame) {
    return (
      <div className="h-dvh w-full bg-[#050505] text-[#E5E5E5] font-sans flex flex-col items-center justify-center p-4 gap-3 overflow-hidden">
        <div className="w-full max-w-[412px] flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            <Smartphone className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={1.75} />
            <span className="font-mono text-[#FFFFFF] font-semibold">allspk · 412px Preview</span>
          </div>
          <button
            type="button"
            onClick={() => setPhonePreview(false)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-[#262626] hover:border-[#14B8A6] text-[#FFFFFF] bg-[#0A0A0A] rounded-[2px] cursor-pointer"
          >
            <Maximize2 className="w-3 h-3 text-[#14B8A6]" strokeWidth={1.75} />
            <span>Expand Fullscreen</span>
          </button>
        </div>

        <div className="w-[412px] max-w-full flex-1 max-h-[860px] border border-[#FFFFFF]/35 rounded-[22px] overflow-hidden bg-[#000000] ring-1 ring-[#FFFFFF]/10 shadow-[0_24px_80px_rgba(0,0,0,0.9)] flex flex-col">
          <div className="h-4 bg-[#000000] border-b border-[#262626] flex items-center justify-center shrink-0">
            <span className="w-14 h-1 rounded-full bg-[#333333]" />
          </div>
          <iframe
            title="Parsite Mobile APK Preview"
            src="/apk.html?apkFrame=1"
            className="w-full flex-1 border-0 bg-[#000000]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh w-full bg-[#000000] text-[#E5E5E5] font-sans flex flex-col overflow-hidden">
      <SupabaseBanner />

      <ApkTopBar
        currentMode={currentMode}
        onModeChange={handleModeChange}
        phonePreview={isInApkFrame}
        onTogglePhonePreview={() => setPhonePreview(true)}
      />

      <div className="flex-1 flex overflow-hidden min-h-0">
        {currentMode === 'efficiency' ? (
          <EfficiencyWorkspace apkLayout />
        ) : currentMode === 'parsave' ? (
          <ParsaveWorkspace />
        ) : currentMode === 'ideas' ? (
          <IdeasWorkspace />
        ) : currentMode === 'motivation' ? (
          <MotivationWorkspace />
        ) : currentMode === 'library' ? (
          <ApkPromptLibraryWorkspace />
        ) : (
          <TraceWorkspace />
        )}
      </div>

      <ApkBottomDock
        currentMode={currentMode}
        onModeChange={handleModeChange}
        phonePreview={isInApkFrame}
      />

      <Toast />
    </div>
  );
};

export default function ApkApp() {
  return (
    <PromptVaultProvider>
      <ApkLayout />
    </PromptVaultProvider>
  );
}
