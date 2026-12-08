import React, { useState } from 'react';
import { Folder, FolderPlus, Plus, Check, Trash2, Compass } from 'lucide-react';
import type { SideQuestFolder } from '../../lib/parsaveStorage';

interface SideQuestProps {
  folders: SideQuestFolder[];
  onChange: (nextFolders: SideQuestFolder[]) => void;
}

export const SideQuest: React.FC<SideQuestProps> = ({ folders, onChange }) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(() =>
    folders.length > 0 ? folders[0].id : null
  );
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [newTaskTitle, setNewTaskTitle] = useState<string>('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  const activeFolder =
    folders.find((f) => f.id === selectedFolderId) || (folders.length > 0 ? folders[0] : null);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;

    const folder: SideQuestFolder = {
      id: `sqf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      tasks: [],
      createdAt: new Date().toISOString(),
    };

    const next = [...folders, folder];
    onChange(next);
    setSelectedFolderId(folder.id);
    setNewFolderName('');
  };

  const handleDeleteFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDeleteFolderId !== folderId) {
      setConfirmDeleteFolderId(folderId);
      return;
    }

    const next = folders.filter((f) => f.id !== folderId);
    onChange(next);
    setConfirmDeleteFolderId(null);
    if (activeFolder?.id === folderId) {
      setSelectedFolderId(next.length > 0 ? next[0].id : null);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFolder || !newTaskTitle.trim()) return;

    const task = {
      id: `sqt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTaskTitle.trim(),
      done: false,
    };

    onChange(
      folders.map((f) =>
        f.id === activeFolder.id ? { ...f, tasks: [task, ...f.tasks] } : f
      )
    );
    setNewTaskTitle('');
  };

  const handleToggleTask = (taskId: string) => {
    if (!activeFolder) return;
    onChange(
      folders.map((f) =>
        f.id === activeFolder.id
          ? {
              ...f,
              tasks: f.tasks.map((t) =>
                t.id === taskId ? { ...t, done: !t.done } : t
              ),
            }
          : f
      )
    );
  };

  const handleDeleteTask = (taskId: string) => {
    if (!activeFolder) return;
    onChange(
      folders.map((f) =>
        f.id === activeFolder.id
          ? { ...f, tasks: f.tasks.filter((t) => t.id !== taskId) }
          : f
      )
    );
  };

  const totalTasks = folders.reduce((sum, f) => sum + f.tasks.length, 0);
  const totalDone = folders.reduce(
    (sum, f) => sum + f.tasks.filter((t) => t.done).length,
    0
  );

  return (
    <section className="border-b sm:border border-[#262626] bg-[#000000]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#FF5500]">04</span>
            <h2 className="text-base sm:text-lg font-bold text-[#FFFFFF] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#14B8A6]" strokeWidth={1.5} />
              <span>Side Quest</span>
            </h2>
          </div>
          <p className="text-xs text-[#8C8C8C] mt-0.5">
            Simple folders for things you want to do — no dates, no deadlines, separate from Work Efficiency.
          </p>
        </div>

        <div className="font-mono text-xs text-[#8C8C8C]">
          {folders.length} {folders.length === 1 ? 'folder' : 'folders'} · {totalDone}/{totalTasks} ticked
        </div>
      </div>

      {/* Body Grid: Folders (left) + Tasks (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#262626]">
        {/* Folders Column */}
        <div className="lg:col-span-4 p-5 space-y-4">
          <form onSubmit={handleCreateFolder} className="flex items-center gap-2">
            <input
              type="text"
              required
              placeholder="New folder name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="flex-1 min-w-0 min-h-[40px] px-3 text-xs bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
            />
            <button
              type="submit"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
              title="Create folder"
            >
              <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Add</span>
            </button>
          </form>

          {folders.length === 0 ? (
            <div className="p-4 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
              Create a folder above (e.g. Weekend Ideas, Books, Learning) to start listing side quests.
            </div>
          ) : (
            <div className="space-y-1.5">
              {folders.map((folder) => {
                const isActive = activeFolder?.id === folder.id;
                const doneCount = folder.tasks.filter((t) => t.done).length;
                const isConfirming = confirmDeleteFolderId === folder.id;

                return (
                  <div
                    key={folder.id}
                    onClick={() => {
                      setSelectedFolderId(folder.id);
                      setConfirmDeleteFolderId(null);
                    }}
                    onMouseLeave={() => {
                      if (isConfirming) setConfirmDeleteFolderId(null);
                    }}
                    className={`min-h-[42px] px-3 py-2 rounded-[2px] border flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#000000] border-[#FFFFFF] font-semibold'
                        : 'bg-[#000000] text-[#E5E5E5] border-[#262626] hover:bg-[#0A0A0A] hover:border-[#14B8A6]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Folder
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#000000]' : 'text-[#14B8A6]'
                        }`}
                        strokeWidth={1.5}
                      />
                      <span className="text-[13px] truncate">{folder.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-[11px] ${
                          isActive ? 'text-[#000000]/70' : 'text-[#8C8C8C]'
                        }`}
                      >
                        {doneCount}/{folder.tasks.length}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteFolder(folder.id, e)}
                        className={`p-1 rounded-[2px] cursor-pointer transition-colors ${
                          isConfirming
                            ? 'bg-[#FF5500] text-[#FFFFFF] text-[10px] px-1.5 font-semibold'
                            : isActive
                            ? 'text-[#000000]/60 hover:text-[#FF5500]'
                            : 'text-[#8C8C8C] hover:text-[#FF5500]'
                        }`}
                        title={isConfirming ? 'Click again to delete folder' : 'Delete folder'}
                      >
                        {isConfirming ? (
                          <span>Sure?</span>
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Folder Tasks Column */}
        <div className="lg:col-span-8 p-5 flex flex-col">
          {!activeFolder ? (
            <div className="flex-1 flex items-center justify-center p-8 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
              Select or create a folder to list your side quest tasks.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
                <div className="flex items-center gap-2 min-w-0">
                  <Folder className="w-4 h-4 text-[#FF5500] shrink-0" strokeWidth={1.5} />
                  <h3 className="text-sm sm:text-base font-bold text-[#FFFFFF] truncate">
                    {activeFolder.name}
                  </h3>
                </div>
                <span className="font-mono text-xs text-[#14B8A6] shrink-0">
                  {activeFolder.tasks.filter((t) => t.done).length}/{activeFolder.tasks.length} done
                </span>
              </div>

              <form onSubmit={handleAddTask} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  placeholder={`Add task to "${activeFolder.name}"...`}
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="flex-1 min-h-[42px] px-3.5 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#FFFFFF] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] text-xs font-semibold rounded-[2px] transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  <span>Add</span>
                </button>
              </form>

              {activeFolder.tasks.length === 0 ? (
                <div className="p-5 border border-[#262626] bg-[#0A0A0A] text-xs text-[#8C8C8C]">
                  No tasks in this folder yet. Add anything you want to do above.
                </div>
              ) : (
                <div className="divide-y divide-[#262626] border border-[#262626] max-h-80 overflow-y-auto">
                  {activeFolder.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="px-3 py-2 bg-[#000000] hover:bg-[#0A0A0A] flex items-center justify-between gap-2 transition-colors duration-150"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-1"
                      >
                        <span
                          className={`w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                            task.done
                              ? 'bg-[#14B8A6] border-[#14B8A6] text-[#000000]'
                              : 'border-[#8C8C8C] bg-transparent'
                          }`}
                        >
                          {task.done && <Check className="w-3 h-3" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`text-[13px] sm:text-sm truncate ${
                            task.done ? 'line-through text-[#8C8C8C]' : 'text-[#FFFFFF]'
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#8C8C8C] hover:text-[#FF5500] cursor-pointer shrink-0"
                        title="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
