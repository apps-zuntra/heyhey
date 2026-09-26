import React, { useState } from 'react';
import { Plus, Trash2, Building2, Users, AlertCircle, Check } from 'lucide-react';
import { Department, Employee } from '../../types';
import Button from '../common/Button';

interface DepartmentsViewProps {
  departments: Department[];
  employees?: Employee[];
  onCreateDepartment: (name: string) => Promise<void>;
  onDeleteDepartment: (id: string) => Promise<void>;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  departments,
  employees = [],
  onCreateDepartment,
  onDeleteDepartment,
}) => {
  const [newDeptName, setNewDeptName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDeptName.trim();
    if (!trimmed) {
      setError('Please enter a department name');
      return;
    }
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await onCreateDepartment(trimmed);
      setNewDeptName('');
      setSuccess(`Department "${trimmed}" added successfully`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to add department');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="pb-4 border-b border-hairline">
        <span className="text-[11px] font-mono uppercase tracking-widest text-steel">
          Organization Structure
        </span>
        <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
          Departments
        </h1>
        <p className="text-xs sm:text-sm text-slate mt-1">
          Categorize employee cards by organizational division and team.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl text-xs text-[#15803D] flex items-center gap-2">
          <Check size={15} />
          <span>{success}</span>
        </div>
      )}

      {/* Add Department Form */}
      <form onSubmit={handleSubmit} className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <input
            type="text"
            value={newDeptName}
            onChange={(e) => {
              setNewDeptName(e.target.value);
              if (error) setError(null);
            }}
            aria-label="Department name"
            placeholder="e.g. Engineering, Sales & Growth, Design, Operations"
            className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
          />
        </div>
        <Button
          type="submit"
          disabled={submitting || !newDeptName.trim()}
          className="h-10 px-4 rounded-lg bg-ink text-surface hover:bg-charcoal transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Plus size={15} />
          <span>{submitting ? 'Adding...' : 'Add Department'}</span>
        </Button>
      </form>

      {/* Quick Suggestions */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[11px] font-mono text-steel uppercase tracking-wider">Suggestions:</span>
        {['Leadership & Exec', 'Sales & BD', 'Engineering', 'Marketing & Growth', 'Design & Product', 'Operations & HR'].map((preset) => {
          const alreadyExists = departments.some(d => d.name.toLowerCase() === preset.toLowerCase());
          if (alreadyExists) return null;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setNewDeptName(preset)}
              className="text-xs px-2.5 py-1 rounded-full bg-white border border-hairline hover:border-brand-blue hover:text-brand-blue text-slate transition-colors cursor-pointer"
            >
              + {preset}
            </button>
          );
        })}
      </div>

      {/* Department List Table */}
      <div className="bg-[#FFFFFF] border border-hairline rounded-xl shadow-2xs overflow-x-auto">
        <table className="min-w-[460px] w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface border-b border-hairline text-[11px] font-mono uppercase tracking-wider text-slate">
              <th className="py-3 px-4 font-medium">Department Name</th>
              <th className="py-3 px-4 font-medium text-center">Active Cards</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-xs sm:text-sm text-ink">
            {departments.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-xs text-slate">
                  No departments created yet. Enter a name above to create your first department.
                </td>
              </tr>
            ) : (
              departments.map((dept) => {
                const count = employees.filter(
                  (e) => e.department_id === dept.id || e.department_name?.toLowerCase() === dept.name.toLowerCase()
                ).length || dept.employee_count || 0;

                return (
                  <tr key={dept.id} className="hover:bg-surface transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded bg-surface-yellow border border-hairline flex items-center justify-center text-slate">
                          <Building2 size={14} />
                        </div>
                        <span className="font-medium text-ink">{dept.name}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-mono text-xs bg-surface border border-hairline px-2 py-0.5 rounded-full text-slate">
                        <Users size={12} />
                        <span>{count}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button variant="ghost"
                        onClick={() => onDeleteDepartment(dept.id)}
                        className="p-1.5 rounded-lg text-steel hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                        title="Delete Department"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
