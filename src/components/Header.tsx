import React, { useRef, useEffect } from 'react';
import { Search, Plus, Menu, X } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';

export const Header: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    availableTags,
    selectedTag,
    setSelectedTag,
    openPromptModal,
    setIsMobileSidebarOpen,
    activeView,
    activeProject,
    filteredPrompts,
  } = usePromptVault();

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getHeaderTitle = () => {
    if (activeView === 'favorites') return 'Favorite Prompts';
    if (activeView === 'project' && activeProject) return activeProject.name;
    return 'All Prompts';
  };

  const getHeaderSubtitle = () => {
    if (activeView === 'favorites') return 'Starred prompts pinned for quick access.';
    if (activeView === 'project' && activeProject) {
      return activeProject.description || 'Prompts organized in this project folder.';
    }
    return 'Browse, filter, and copy your prompts across all project folders.';
  };

  return (
    <header className="sticky top-0 z-30 bg-[#000000] border-b border-[#262626]">
      <div className="px-4 sm:px-8 lg:px-12 py-4 sm:py-5 space-y-4">
        {/* Top Control Row */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden min-h-[38px] px-2.5 text-[#FFFFFF] border border-[#262626] hover:border-[#14B8A6] rounded-[2px] shrink-0 cursor-pointer flex items-center justify-center"
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>

            {/* Quick search input */}
            <div className="relative flex-1 min-w-0 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#8C8C8C]">
                <Search className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search prompts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-9 pr-10 sm:pr-14 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C] transition-colors duration-150 ease-out"
              />
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center">
                {searchQuery ? (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-[#8C8C8C] border border-[#262626] rounded-[2px]">
                    ⌘K
                  </kbd>
                )}
              </div>
            </div>
          </div>

          {/* Primary CTA: New Prompt */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => openPromptModal('new')}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-[13px] font-semibold rounded-[2px] transition-colors duration-150 ease-out cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">New Prompt</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* Editorial Title & Filter Axis */}
        <div className="pt-3.5 sm:pt-5 border-t border-[#262626] flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-3">
              {activeProject && (
                <span
                  className="w-2.5 h-2.5 shrink-0"
                  style={{ backgroundColor: activeProject.color || '#14B8A6' }}
                />
              )}
              <h1 className="text-2xl sm:text-3xl font-bold text-[#FFFFFF] tracking-[-0.025em] leading-[1.15] truncate">
                {getHeaderTitle()}
              </h1>
              <span className="text-xs font-mono font-medium text-[#FF5500] shrink-0">
                {filteredPrompts.length}
              </span>
            </div>
            <p className="text-sm text-[#8C8C8C] max-w-[65ch] leading-[1.5]">
              {getHeaderSubtitle()}
            </p>
          </div>

          {/* Tag Filter Strip */}
          {availableTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              <span className="text-xs text-[#8C8C8C] mr-1.5 shrink-0">
                Tags:
              </span>
              <button
                onClick={() => setSelectedTag(null)}
                className={`text-xs font-medium px-3 py-1 rounded-[2px] border transition-colors duration-150 ease-out cursor-pointer shrink-0 ${
                  selectedTag === null
                    ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                    : 'bg-transparent text-[#8C8C8C] border-[#262626] hover:text-[#FFFFFF] hover:border-[#14B8A6]'
                }`}
              >
                All
              </button>
              {availableTags.map((tag) => {
                const isSelected = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(isSelected ? null : tag)}
                    className={`text-xs font-medium px-3 py-1 rounded-[2px] border transition-colors duration-150 ease-out cursor-pointer shrink-0 flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                        : 'bg-transparent text-[#E5E5E5] border-[#262626] hover:border-[#14B8A6] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 bg-[#14B8A6]" />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
