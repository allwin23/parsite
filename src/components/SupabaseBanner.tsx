import React, { useState } from 'react';
import { Database, ArrowUpRight, X, Check } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';

export const SupabaseBanner: React.FC = () => {
  const { isConfigured } = usePromptVault();
  const [dismissed, setDismissed] = useState(false);
  const [showModal, setShowModal] = useState(false);

  if (isConfigured || dismissed) return null;

  return (
    <>
      <div className="bg-[#0A0A0A] border-b border-[#262626] text-[#E5E5E5] px-4 sm:px-6 py-2 text-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <span className="w-1.5 h-1.5 bg-[#FF5500] shrink-0" />
          <span className="truncate">
            <strong className="text-[#FFFFFF] font-semibold">Local Storage Mode:</strong>{' '}
            Connect Supabase to enable cloud persistence &amp; sync.
          </span>
          <button
            onClick={() => setShowModal(true)}
            className="hidden sm:inline-flex items-center gap-1 font-medium text-[#14B8A6] hover:underline cursor-pointer shrink-0"
          >
            <span>Setup Guide</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setShowModal(true)}
            className="sm:hidden text-xs text-[#14B8A6] underline cursor-pointer"
          >
            Setup
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] transition-colors duration-150 cursor-pointer"
            title="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
          <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] max-w-lg w-full p-6 sm:p-8 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 p-1.5 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] rounded-[2px] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#262626]">
              <Database className="w-5 h-5 text-[#FFFFFF]" strokeWidth={1.5} />
              <div>
                <h3 className="text-lg font-bold text-[#FFFFFF]">
                  Connect Supabase
                </h3>
                <p className="text-xs text-[#8C8C8C] mt-0.5">
                  3-step cloud database setup
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-[#E5E5E5]">
              <div className="flex items-start gap-3 p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px]">
                <span className="font-mono text-xs font-bold text-[#FF5500] shrink-0 mt-0.5">
                  01
                </span>
                <div>
                  <p className="font-semibold text-[#FFFFFF]">Create a Supabase Project</p>
                  <p className="text-xs text-[#8C8C8C] mt-1 leading-[1.65]">
                    Create a free project at <span className="font-mono text-[#14B8A6]">supabase.com</span>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px]">
                <span className="font-mono text-xs font-bold text-[#FF5500] shrink-0 mt-0.5">
                  02
                </span>
                <div>
                  <p className="font-semibold text-[#FFFFFF]">Run the SQL Migration</p>
                  <p className="text-xs text-[#8C8C8C] mt-1 leading-[1.65]">
                    Run the contents of{' '}
                    <span className="font-mono text-[#FFFFFF]">supabase/schema.sql</span> in the
                    Supabase SQL Editor.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-[#0A0A0A] border border-[#262626] rounded-[2px]">
                <span className="font-mono text-xs font-bold text-[#FF5500] shrink-0 mt-0.5">
                  03
                </span>
                <div>
                  <p className="font-semibold text-[#FFFFFF]">Add Environment Variables</p>
                  <p className="text-xs text-[#8C8C8C] mt-1 leading-[1.65]">
                    Copy <span className="font-mono text-[#FFFFFF]">.env.example</span> to{' '}
                    <span className="font-mono text-[#FFFFFF]">.env</span> and set{' '}
                    <span className="font-mono text-[#FFFFFF]">VITE_SUPABASE_URL</span> and{' '}
                    <span className="font-mono text-[#FFFFFF]">VITE_SUPABASE_ANON_KEY</span>.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#262626] flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs font-semibold bg-[#FFFFFF] text-[#000000] hover:bg-[#FF5500] hover:text-[#FFFFFF] rounded-[2px] flex items-center gap-1.5 transition-colors duration-150 ease-out cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Got it</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
