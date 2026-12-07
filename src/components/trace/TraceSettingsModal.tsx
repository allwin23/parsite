import React, { useState, useEffect } from 'react';
import { X, Key, Check, ArrowUpRight, ShieldCheck, Sliders, RotateCcw } from 'lucide-react';
import { useTraceAssist } from '../../context/TraceAssistContext';
import {
  getStoredGeminiKey,
  setStoredGeminiKey,
  getSelectedModel,
  setSelectedModel,
  getGlobalSystemInstruction,
  setGlobalSystemInstruction,
  DEFAULT_TRACE_SYSTEM_INSTRUCTION,
  AVAILABLE_MODELS,
} from '../../lib/gemini';

export const TraceSettingsModal: React.FC = () => {
  const { isSettingsModalOpen, setIsSettingsModalOpen } = useTraceAssist();

  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-3.5-flash');
  const [systemInstruction, setSystemInstructionState] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isSettingsModalOpen) {
      setApiKey(getStoredGeminiKey());
      setModel(getSelectedModel());
      setSystemInstructionState(getGlobalSystemInstruction());
      setSaved(false);
    }
  }, [isSettingsModalOpen]);

  if (!isSettingsModalOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGeminiKey(apiKey);
    setSelectedModel(model);
    setGlobalSystemInstruction(systemInstruction);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setIsSettingsModalOpen(false);
    }, 1000);
  };

  const handleResetInstruction = () => {
    setSystemInstructionState(DEFAULT_TRACE_SYSTEM_INSTRUCTION);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262626] bg-[#0A0A0A] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Key className="w-4 h-4 text-[#FF5500]" strokeWidth={1.5} />
            <div>
              <h3 className="font-bold text-[#FFFFFF] text-base">
                Trace Assist Settings
              </h3>
              <p className="text-xs text-[#8C8C8C] mt-0.5">
                Configure API key, default model, and global instruction
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsSettingsModalOpen(false)}
            className="p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] hover:border-[#FFFFFF] rounded-[2px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#8C8C8C]">
                Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-[#14B8A6] hover:underline inline-flex items-center gap-0.5"
              >
                <span>Get Key</span>
                <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
              </a>
            </div>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF] placeholder:text-[#8C8C8C]"
            />
            <p className="text-xs text-[#8C8C8C] mt-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
              <span>Stored locally in browser localStorage or .env.</span>
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8C8C8C] mb-1.5">
              Default Model Selection
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#FFFFFF]"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#8C8C8C] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#14B8A6]" strokeWidth={1.5} />
                <span>Global Default System Instruction</span>
              </label>
              <button
                type="button"
                onClick={handleResetInstruction}
                className="text-xs text-[#14B8A6] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                <span>Reset to preset</span>
              </button>
            </div>
            <textarea
              rows={6}
              value={systemInstruction}
              onChange={(e) => setSystemInstructionState(e.target.value)}
              className="w-full px-3.5 py-2.5 text-[13px] bg-[#0A0A0A] border border-[#262626] rounded-[2px] focus:outline-none focus:border-[#14B8A6] text-[#E5E5E5] resize-none leading-[1.6]"
            />
            <p className="text-xs text-[#8C8C8C] mt-1.5">
              Applies globally unless overridden by a folder system prompt.
            </p>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-[#262626] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(false)}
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
                <span>Save Settings</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
