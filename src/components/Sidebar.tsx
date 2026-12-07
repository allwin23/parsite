import React, { useState } from 'react';
import {
  Folder,
  Layers,
  Star,
  Plus,
  MoreVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';
import type { Project } from '../types/database';

export const Sidebar: React.FC = () => {
  const {
    projects,
    prompts,
    activeView,
    selectedProjectId,
    setActiveView,
    openProjectModal,
    setProjectToDelete,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
  } = usePromptVault();

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const totalPromptsCount = prompts.length;
  const favoritesCount = prompts.filter((p) => p.is_favorite).length;

  const handleProjectMenuToggle = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setActiveMenuId((curr) => (curr === id ? null : id));
  };

  const handleEditProject = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    setActiveMenuId(null);
    openProjectModal(project);
  };

  const handleDeleteClick = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    setActiveMenuId(null);
    setProjectToDelete(project);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#000000]/80 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#000000] border-r border-[#262626] flex flex-col transition-transform duration-150 ease-out lg:static lg:translate-x-0 shrink-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Directory Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-[#262626]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">01</span>
            <span className="text-xs font-semibold text-[#FFFFFF] tracking-tight">
              Library
            </span>
          </div>

          <button
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden p-1 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] rounded-[2px]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* New Project Action */}
        <div className="p-4 border-b border-[#262626]">
          <button
            onClick={() => openProjectModal('new')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-[2px] bg-[#000000] hover:bg-[#0A0A0A] text-[#FFFFFF] border border-[#262626] hover:border-[#14B8A6] transition-colors duration-150 ease-out cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>New Project Folder</span>
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-7">
          {/* Global Views */}
          <div className="space-y-1">
            <div className="px-2 pb-1.5">
              <span className="text-[11px] font-medium text-[#8C8C8C]">
                Views
              </span>
            </div>

            <button
              onClick={() => setActiveView('all')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-[2px] text-[13px] font-medium transition-colors duration-150 ease-out cursor-pointer border ${
                activeView === 'all'
                  ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                  : 'bg-transparent text-[#E5E5E5] border-transparent hover:bg-[#0A0A0A] hover:border-[#262626]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers
                  className={`w-4 h-4 ${activeView === 'all' ? 'text-[#000000]' : 'text-[#8C8C8C]'}`}
                  strokeWidth={1.5}
                />
                <span>All Prompts</span>
              </div>
              <span
                className={`text-xs font-mono ${
                  activeView === 'all' ? 'text-[#000000]' : 'text-[#8C8C8C]'
                }`}
              >
                {totalPromptsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveView('favorites')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-[2px] text-[13px] font-medium transition-colors duration-150 ease-out cursor-pointer border ${
                activeView === 'favorites'
                  ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                  : 'bg-transparent text-[#E5E5E5] border-transparent hover:bg-[#0A0A0A] hover:border-[#262626]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
                <span>Favorites</span>
              </div>
              <span
                className={`text-xs font-mono ${
                  activeView === 'favorites' ? 'text-[#000000]' : 'text-[#8C8C8C]'
                }`}
              >
                {favoritesCount}
              </span>
            </button>
          </div>

          {/* Project Folders */}
          <div>
            <div className="px-2 pb-2 flex items-center justify-between border-b border-[#262626] mb-2">
              <span className="text-[11px] font-medium text-[#8C8C8C]">
                Projects
              </span>
              <span className="text-[11px] font-mono text-[#8C8C8C]">
                {projects.length}
              </span>
            </div>

            <div className="space-y-1">
              {projects.length === 0 ? (
                <div className="px-2 py-4 text-xs text-[#8C8C8C]">
                  No project folders yet.
                </div>
              ) : (
                projects.map((project, idx) => {
                  const isActive = activeView === 'project' && selectedProjectId === project.id;
                  const isMenuOpen = activeMenuId === project.id;

                  return (
                    <div
                      key={project.id}
                      className="relative group"
                      onMouseLeave={() => {
                        if (isMenuOpen) setActiveMenuId(null);
                      }}
                    >
                      <button
                        onClick={() => setActiveView('project', project.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-[2px] text-[13px] font-medium transition-colors duration-150 ease-out text-left cursor-pointer border ${
                          isActive
                            ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                            : 'bg-transparent text-[#E5E5E5] border-transparent hover:bg-[#0A0A0A] hover:border-[#262626]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <span
                            className="w-1.5 h-1.5 shrink-0"
                            style={{ backgroundColor: project.color || '#14B8A6' }}
                          />
                          <Folder
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[#000000]' : 'text-[#8C8C8C]'
                            }`}
                            strokeWidth={1.5}
                          />
                          <span className="truncate">{project.name}</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-xs font-mono ${
                              isActive ? 'text-[#000000]' : 'text-[#8C8C8C]'
                            }`}
                          >
                            {project.prompt_count ?? 0}
                          </span>

                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => handleProjectMenuToggle(e, project.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleProjectMenuToggle(
                                  e as unknown as React.MouseEvent,
                                  project.id
                                );
                              }
                            }}
                            className={`opacity-0 group-hover:opacity-100 p-0.5 rounded-[2px] transition-opacity duration-150 ${
                              isActive
                                ? 'text-[#000000] hover:bg-[#000000]/10'
                                : 'text-[#8C8C8C] hover:text-[#FFFFFF]'
                            }`}
                            title={`Project ${idx + 1} options`}
                          >
                            <MoreVertical className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </span>
                        </div>
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div className="absolute right-2 top-8 z-30 w-36 bg-[#0A0A0A] border border-[#FFFFFF] rounded-[2px] py-1 text-xs">
                          <button
                            onClick={(e) => handleEditProject(e, project)}
                            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#000000] text-[#FFFFFF] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Edit Folder</span>
                          </button>
                          <button
                            onClick={(e) => handleDeleteClick(e, project)}
                            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#FF5500] hover:text-[#FFFFFF] text-[#FF5500] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer: Keyboard Shortcut */}
        <div className="px-5 py-3 border-t border-[#262626] flex items-center justify-between text-xs text-[#8C8C8C]">
          <span>Quick search</span>
          <span className="font-mono text-[11px]">⌘K</span>
        </div>
      </aside>
    </>
  );
};
