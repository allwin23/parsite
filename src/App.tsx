import React, { useState } from 'react';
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
import { TopNav, MobileBottomNav, type AppMode } from './components/TopNav';
import { TraceWorkspace } from './components/trace/TraceWorkspace';
import { ParsaveWorkspace } from './components/parsave/ParsaveWorkspace';
import { EfficiencyWorkspace } from './components/efficiency/EfficiencyWorkspace';
import { MotivationWorkspace } from './components/motivation/MotivationWorkspace';
import { IdeasWorkspace } from './components/ideas/IdeasWorkspace';

const MODE_STORAGE_KEY = 'promptvault_app_mode';

const PromptLibraryWorkspace: React.FC = () => {
  const { isLoading, filteredPrompts } = usePromptVault();

  return (
    <div className="flex-1 flex overflow-hidden min-h-0 bg-[#000000]">
      {/* Left Project Directory */}
      <Sidebar />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-[#000000]">
        <Header />

        <main className="flex-1 flex flex-col px-6 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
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

      {/* Library Modals */}
      <PromptEditorModal />
      <ProjectModal />
      <DeleteConfirmModal />
    </div>
  );
};

const MainLayout: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(MODE_STORAGE_KEY) as AppMode | null;
      if (
        stored === 'library' ||
        stored === 'trace' ||
        stored === 'parsave' ||
        stored === 'efficiency' ||
        stored === 'motivation' ||
        stored === 'ideas'
      ) {
        return stored;
      }
    }
    return 'library';
  });

  const handleModeChange = (mode: AppMode) => {
    setCurrentMode(mode);
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[#000000] text-[#E5E5E5] font-sans">
      {/* Supabase connection notice */}
      <SupabaseBanner />

      {/* Top Navigation Bar */}
      <TopNav currentMode={currentMode} onModeChange={handleModeChange} />

      {/* Dynamic Workspace */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {currentMode === 'library' ? (
          <PromptLibraryWorkspace />
        ) : currentMode === 'trace' ? (
          <TraceWorkspace />
        ) : currentMode === 'parsave' ? (
          <ParsaveWorkspace />
        ) : currentMode === 'efficiency' ? (
          <EfficiencyWorkspace />
        ) : currentMode === 'motivation' ? (
          <MotivationWorkspace />
        ) : (
          <IdeasWorkspace />
        )}
      </div>

      {/* Mobile / APK Bottom Navigation Bar */}
      <MobileBottomNav currentMode={currentMode} onModeChange={handleModeChange} />

      {/* Global Notifications */}
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <PromptVaultProvider>
      <MainLayout />
    </PromptVaultProvider>
  );
}
