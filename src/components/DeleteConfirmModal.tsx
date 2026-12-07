import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { usePromptVault } from '../context/PromptVaultContext';

export const DeleteConfirmModal: React.FC = () => {
  const { projectToDelete, setProjectToDelete, deleteProject } = usePromptVault();

  if (!projectToDelete) return null;

  const handleDelete = async () => {
    await deleteProject(projectToDelete.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#000000]/85">
      <div className="bg-[#000000] border border-[#FFFFFF] rounded-[2px] w-full max-w-md p-6">
        <div className="flex items-start gap-3.5">
          <div className="p-2 border border-[#FF5500] text-[#FF5500] rounded-[2px] shrink-0">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-[#FFFFFF]">
              Delete Project Folder?
            </h3>
            <p className="text-sm text-[#E5E5E5] mt-1.5 leading-[1.6]">
              Are you sure you want to delete{' '}
              <strong className="text-[#FFFFFF] font-semibold">{projectToDelete.name}</strong>? All
              prompts inside this folder will be permanently deleted.
            </p>
          </div>
          <button
            onClick={() => setProjectToDelete(null)}
            className="p-1 text-[#8C8C8C] hover:text-[#FFFFFF] border border-[#262626] rounded-[2px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-[#262626] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setProjectToDelete(null)}
            className="px-4 py-2 text-xs font-medium text-[#8C8C8C] hover:text-[#FFFFFF] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="px-4 py-2 text-xs font-semibold bg-[#FF5500] hover:bg-[#FFFFFF] text-[#FFFFFF] hover:text-[#000000] rounded-[2px] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Delete Permanently</span>
          </button>
        </div>
      </div>
    </div>
  );
};
