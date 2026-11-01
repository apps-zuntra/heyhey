import { useState } from 'react';
import { Search, ArrowUpRight, Users } from 'lucide-react';
import type { Employee, Department } from '../../types';
import Button from '../common/Button';

interface PeopleViewProps {
  employees: Employee[];
  departments: Department[];
  onEdit: (card: Employee) => void;
  onCreate: () => void;
}

export function PeopleView({
  employees,
  departments,
  onEdit,
  onCreate,
}: PeopleViewProps) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');

  const people = employees
    .filter((card) => (card.card_type ?? 'business') === 'business')
    .filter(
      (card) =>
        (department === 'all' || card.department_id === department) &&
        `${card.full_name ?? ''} ${card.email ?? ''} ${card.job_title ?? ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap justify-between gap-4 items-end">
        <div>
          <p className="eyebrow">Organization</p>
          <h1 className="text-3xl mt-2 font-normal text-ink">People</h1>
          <p className="text-slate mt-2 text-sm">
            A directory of the professional profiles represented by your cards.
          </p>
        </div>
        <Button onClick={onCreate}>Create a person's card</Button>
      </header>

      <p className="rounded-xl border border-hairline bg-white p-4 text-sm text-slate">
        Card profiles do not grant workspace access. Owners and admins can invite collaborators and assign roles from Access &amp; governance.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-3 text-steel" />
          <input
            aria-label="Search people"
            placeholder="Search name, role, or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10"
          />
        </label>
        <select
          aria-label="Filter department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="rounded-xl border border-hairline bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:border-brand-blue"
        >
          <option value="all">All departments</option>
          <option value="">Unassigned</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {people.map((person) => (
          <article key={person.id} className="card flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="initial-avatar">{(person.full_name ?? '?').charAt(0)}</span>
                <div className="min-w-0">
                  <h2 className="text-base font-medium truncate text-ink">
                    {person.full_name || 'Unnamed profile'}
                  </h2>
                  <p className="text-xs text-slate truncate">
                    {person.job_title || 'No role added'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate">
                {departments.find((d) => d.id === person.department_id)?.name || 'No department'}
              </p>
            </div>
            <Button variant="secondary" onClick={() => onEdit(person)}>
              Manage card <ArrowUpRight size={15} />
            </Button>
          </article>
        ))}
      </div>

      {people.length === 0 && (
        <div className="card py-12 text-center">
          <Users className="mx-auto text-steel" />
          <h2 className="text-xl mt-3 font-normal text-ink">
            {search || department !== 'all' ? 'No matching profiles' : 'Bring your people together'}
          </h2>
          <p className="text-sm text-slate mt-2">
            Create professional cards to build your directory.
          </p>
        </div>
      )}
    </div>
  );
}
