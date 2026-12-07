import React, { useState, useEffect } from 'react';
import { X, Folder, Check } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';
import type { Project } from '../types/database';

const PRESET_COLORS = [
  '#14B8A6',
  '#FF5500',
  '#FFFFFF',
  '#8C8C8C',
  '#0D9488',
  '#F97316',
];

export const ProjectModal: React.FC = () => {
  const {
    editingProject,
    closeProjectModal,
    createProject,
    updateProject,
  } = usePromptVault();

  const isEditing = editingProject && editingProject !== 'new';
  const projectData = isEditing ? (editingProject as Project) : null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [color, setColor] = useState('#14B8A6');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (projectData) {
      setName(projectData.name);
      setDescription(projectData.description || '');
      setColor(projectData.color || '#14B8A6');
      setSystemPrompt(projectData.system_prompt || '');
    } else {
      setName('');
      setDescription('');
      setColor('#14B8A6');
      setSystemPrompt('');
    }
  }, [editingProject, projectData]);

  if (!editingProject) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      if (isEditing && projectData) {
        await updateProject(projectData.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          color,
          system_prompt: systemPrompt.trim() ? systemPrompt.trim() : null,
        });
      } else {
        await createProject({
          name: name.trim(),
          description: description.trim() || undefined,
          color,
          system_prompt: systemPrompt.trim() ? systemPrompt.trim() : null,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 border border-[#262626] flex items-center justify-center">
              <Folder className="w-4 h-4" strokeWidth={1.5} style={{ color }} />
            </div>
            <div>
              <h3 className="font-bold text-[#FFFFFF] text-base">
                {isEditing ? 'Edit Project Folder' : 'New Project Folder'}
              </h3>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Organize prompts by project or topic
              </p>
            </div>
          </div>

          <button
            onClick={closeProjectModal}
            className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
              Project Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Frontend Architecture, Data Pipeline"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="Brief summary of prompts in this folder..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
              Project System Prompt (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Custom instructions or steering rules..."
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full px-3.5 py-2 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#E5E5E5] placeholder:text-[#8C8C8C] leading-[1.6]"
            />
          </div>

          {/* Index Marker Color */}
          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-2">
              Folder Marker Color
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_COLORS.map((preset) => {
                const selected = color.toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setColor(preset)}
                    className={`w-7 h-7 rounded-[2px] flex items-center justify-center border transition-colors duration-150 cursor-pointer ${
                      selected ? 'border-[#FFFFFF]' : 'border-[#262626]'
                    }`}
                    style={{ backgroundColor: preset }}
                  >
                    {selected && (
                      <Check
                        className={`w-3.5 h-3.5 ${
                          preset === '#FFFFFF' ? 'text-[#000000]' : 'text-[#FFFFFF]'
                        }`}
                        strokeWidth={2.5}
                      />
                    )}
                  </button>
                );
              })}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-7 h-7 rounded-[2px] p-0 border border-[#262626] bg-[#0A0A0A] cursor-pointer"
                title="Custom marker color"
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-[#262626] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeProjectModal}
              className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-4 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] disabled:opacity-40 rounded-[2px] transition-colors duration-150 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
