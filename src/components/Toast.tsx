import React from 'react';
import { Check, AlertCircle, Info } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';

export const Toast: React.FC = () => {
  const { toast } = usePromptVault();

  if (!toast) return null;

  const accentBorder =
    toast.type === 'error'
      ? 'border-l-4 border-l-[#FF5500]'
      : toast.type === 'info'
      ? 'border-l-4 border-l-[#14B8A6]'
      : 'border-l-4 border-l-[#FFFFFF]';

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div
        className={`flex items-center gap-3 px-4 py-3 bg-[#000000] border border-[#FFFFFF] ${accentBorder} rounded-[2px] text-[13px] font-medium text-[#FFFFFF]`}
      >
        {toast.type === 'error' && (
          <AlertCircle className="w-4 h-4 text-[#FF5500] shrink-0" strokeWidth={1.5} />
        )}
        {toast.type === 'info' && (
          <Info className="w-4 h-4 text-[#14B8A6] shrink-0" strokeWidth={1.5} />
        )}
        {toast.type === 'success' && (
          <Check className="w-4 h-4 text-[#FFFFFF] shrink-0" strokeWidth={2} />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
};
