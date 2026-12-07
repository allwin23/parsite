import React, { useState, useEffect } from 'react';
import { X, Check, RotateCcw, Sliders } from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import {
  SYSTEM_PROMPT_PRESETS,
  getGlobalSystemInstruction,
} from '../../lib/gemini';

export const ProjectSystemPromptModal: React.FC = () => {
  const {
    activeDay,
    updateDay,
    isProjectPromptModalOpen,
    setIsProjectPromptModalOpen,
  } = useTraceAssist();

  const [promptText, setPromptText] = useState('');
  const [saved, setSaved] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  useEffect(() => {
    if (isProjectPromptModalOpen && activeDay) {
      setPromptText(activeDay.system_prompt || '');
      setSelectedPresetId(null);
      setSaved(false);
    }
  }, [isProjectPromptModalOpen, activeDay]);

  if (!isProjectPromptModalOpen || !activeDay) return null;

  const isCustom = Boolean(promptText.trim());
  const globalDefault = getGlobalSystemInstruction();

  const handleApplyPreset = (presetId: string, instruction: string) => {
    setPromptText(instruction);
    setSelectedPresetId(presetId);
  };

  const handleResetToDefault = () => {
    setPromptText('');
    setSelectedPresetId('default');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalValue = promptText.trim() ? promptText.trim() : null;
    await updateDay(activeDay.id, { system_prompt: finalValue });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setIsProjectPromptModalOpen(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="font-bold text-[#FFFFFF] text-base truncate">
              Project System Instruction
            </h3>
            <p className="text-xs text-[#8C8C8C] truncate flex items-center gap-2 mt-0.5">
              <span>Folder:</span>
              <span className="text-[#FFFFFF] font-medium">{activeDay.day_label}</span>
              <span>·</span>
              <span className={isCustom ? 'text-[#FF5500] font-medium' : 'text-[#14B8A6] font-medium'}>
                {isCustom ? 'Custom System Prompt' : 'Inheriting Global Default'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsProjectPromptModalOpen(false)}
            className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Quick Presets */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[#8C8C8C]">
                Steering Presets
              </span>
              <button
                type="button"
                onClick={handleResetToDefault}
                className="text-xs text-[#8C8C8C] hover:text-[#FFFFFF] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                <span>Reset to global default</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[#262626]">
              {SYSTEM_PROMPT_PRESETS.map((p) => {
                const isSelected = selectedPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPreset(p.id, p.instruction)}
                    className={`text-left p-3.5 border-r border-b border-[#262626] text-xs transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#000000]'
                        : 'bg-[#000000] hover:bg-[#0A0A0A] text-[#E5E5E5]'
                    }`}
                  >
                    <div className="font-semibold text-xs mb-1 flex items-center justify-between">
                      <span>{p.title}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#FF5500]" strokeWidth={2} />}
                    </div>
                    <p
                      className={`text-xs leading-snug ${
                        isSelected ? 'text-[#000000]/75' : 'text-[#8C8C8C]'
                      }`}
                    >
                      {p.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Instruction Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>System Instruction for this Project</span>
              </label>
              <span className="text-xs text-[#8C8C8C] font-mono">
                {promptText.trim()
                  ? `${promptText.length} chars`
                  : 'Blank = global default'}
              </span>
            </div>

            <textarea
              rows={8}
              placeholder={globalDefault}
              value={promptText}
              onChange={(e) => {
                setPromptText(e.target.value);
                setSelectedPresetId(null);
              }}
              className="w-full p-4 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] text-[#E5E5E5] placeholder:text-[#8C8C8C] focus:outline-none focus:border-[#14B8A6] resize-none leading-[1.6]"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-[#262626] flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
            >
              Clear &amp; Use Default
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsProjectPromptModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#FF5500] text-[#000000] hover:text-[#FFFFFF] rounded-[2px] transition-colors duration-150 cursor-pointer"
              >
                {saved ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save Prompt</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
