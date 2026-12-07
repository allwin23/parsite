import React from 'react';

export const SkeletonGrid: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#262626]">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div
          key={i}
          className="bg-[#000000] border-r border-b border-[#262626] p-6 sm:p-8 flex flex-col justify-between h-64"
        >
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="h-3 bg-[#0A0A0A] border border-[#262626] w-28" />
              <div className="w-5 h-5 bg-[#0A0A0A] border border-[#262626]" />
            </div>

            <div className="h-5 bg-[#0A0A0A] border border-[#262626] w-3/4 mb-4" />

            <div className="bg-[#0A0A0A] border border-[#262626] p-4 space-y-2">
              <div className="h-2.5 bg-[#262626] w-full" />
              <div className="h-2.5 bg-[#262626] w-5/6" />
              <div className="h-2.5 bg-[#262626] w-4/6" />
            </div>
          </div>

          <div className="pt-4 border-t border-[#262626] flex items-center justify-between">
            <div className="h-3 bg-[#0A0A0A] w-16" />
            <div className="h-7 bg-[#0A0A0A] border border-[#262626] w-20" />
          </div>
        </div>
      ))}
    </div>
  );
};
