import React, { useState } from 'react';
import { Plus, Trash2, Building2, Users, AlertCircle } from 'lucide-react';
import { Department } from '../../types';
import Button from '../common/Button';

interface DepartmentsViewProps {
  departments: Department[];
  onCreateDepartment: (name: string) => Promise<void>;
  onDeleteDepartment: (id: string) => Promise<void>;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  departments,
  onCreateDepartment,
  onDeleteDepartment,
}) => {
  const [newDeptName, setNewDeptName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await onCreateDepartment(newDeptName.trim());
      setNewDeptName('');
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to add department');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="pb-4 border-b border-[#E6DFD8]">
        <span className="text-[11px] font-mono uppercase tracking-widest text-[#8E8B82]">
          Organization Structure
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
          Departments
        </h1>
        <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
          Categorize employee cards by organizational division and team.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {/* Add Department Form */}
      <form onSubmit={handleSubmit} className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <input
            type="text"
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
            placeholder="e.g. Artificial Intelligence Research"
            className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
          />
        </div>
        <Button
          type="submit"
          disabled={submitting || !newDeptName.trim()}
          className="h-10 px-4 rounded-lg bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Plus size={15} />
          <span>{submitting ? 'Adding...' : 'Add Department'}</span>
        </Button>
      </form>

      {/* Department List Table */}
      <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF9F5] border-b border-[#E6DFD8] text-[11px] font-mono uppercase tracking-wider text-[#6C6A64]">
              <th className="py-3 px-4 font-medium">Department Name</th>
              <th className="py-3 px-4 font-medium text-center">Active Cards</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DFD8] text-xs sm:text-sm text-[#141413]">
            {departments.map((dept) => (
              <tr key={dept.id} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded bg-[#F5F0E8] border border-[#E6DFD8] flex items-center justify-center text-[#6C6A64]">
                      <Building2 size={14} />
                    </div>
                    <span className="font-medium text-[#141413]">{dept.name}</span>
                  </div>
                </td>

                <td className="py-3 px-4 text-center">
                  <span className="inline-flex items-center gap-1 font-mono text-xs bg-[#FAF9F5] border border-[#E6DFD8] px-2 py-0.5 rounded-full text-[#6C6A64]">
                    <Users size={12} />
                    <span>{dept.employee_count || 0}</span>
                  </span>
                </td>

                <td className="py-3 px-4 text-right">
                  <Button
                    onClick={() => onDeleteDepartment(dept.id)}
                    className="p-1.5 rounded-lg text-[#8E8B82] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    title="Delete Department"
                  >
                    <Trash2 size={15} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
