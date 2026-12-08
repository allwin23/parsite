import React from 'react';
import { Plus, Search, Terminal } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';

export const EmptyState: React.FC = () => {
  const {
    searchQuery,
    selectedTag,
    setSearchQuery,
    setSelectedTag,
    openPromptModal,
    activeView,
    activeProject,
  } = usePromptVault();

  const isFiltering = Boolean(searchQuery.trim() || selectedTag);

  if (isFiltering) {
    return (
      <div className="flex-1 flex items-center justify-center py-8 sm:py-16">
        <div className="w-full border border-[#262626] bg-[#000000] p-8 sm:p-10 max-w-xl">
          <div className="flex items-center gap-2 mb-3 text-xs font-medium text-[#FF5500]">
            <Search className="w-4 h-4" strokeWidth={1.5} />
            <span>No matching results</span>
          </div>
          <h3 className="text-xl font-bold text-[#FFFFFF] tracking-[-0.025em] mb-2">
            No matching prompts found
          </h3>
          <p className="text-sm text-[#E5E5E5] leading-[1.65] max-w-[65ch] mb-6">
            Nothing matched &ldquo;{searchQuery}&rdquo;
            {selectedTag ? ` with tag ${selectedTag}` : ''}.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedTag(null);
            }}
            className="px-4 py-2 text-xs font-semibold rounded-[2px] bg-[#FFFFFF] text-[#000000] hover:bg-[#FF5500] hover:text-[#FFFFFF] transition-colors duration-150 ease-out cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center py-8 sm:py-16">
      <div className="w-full border border-[#262626] bg-[#000000] p-8 sm:p-10 max-w-xl">
        <div className="flex items-center gap-2 mb-3 text-xs font-medium text-[#FF5500]">
          <Terminal className="w-4 h-4" strokeWidth={1.5} />
          <span>Empty view</span>
        </div>
        <h3 className="text-2xl font-bold text-[#FFFFFF] tracking-[-0.025em] mb-3">
          {activeView === 'favorites'
            ? 'No favorite prompts yet'
            : activeProject
            ? `No prompts in ${activeProject.name}`
            : 'Your prompt library is empty'}
        </h3>
        <p className="text-sm text-[#E5E5E5] leading-[1.65] max-w-[65ch] mb-6">
          {activeView === 'favorites'
            ? 'Click the star icon on any prompt card to keep it handy here.'
            : 'Save reusable system prompts, debugging checklists, and everyday templates organized by project.'}
        </p>
        {activeView !== 'favorites' && (
          <button
            onClick={() => openPromptModal('new')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold bg-[#FFFFFF] text-[#000000] hover:bg-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 ease-out cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Create First Prompt</span>
          </button>
        )}
      </div>
    </div>
  );
};
