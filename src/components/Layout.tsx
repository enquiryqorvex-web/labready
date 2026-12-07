import { useState, type ReactNode } from 'react';
import { Users, FileText, Stethoscope, Smartphone, Settings, Clock, RotateCcw, FastForward, AlertTriangle, Menu, X, FlaskConical } from 'lucide-react';
import { useStore } from '../store';
import { clockTime } from '../lib/logic';
import { Button, cx } from './ui';

export type Page = 'patients' | 'reports' | 'doctors' | 'phones' | 'settings';

const nav: { id: Page; label: string; icon: ReactNode; hint: string }[] = [
  { id: 'patients', label: 'Patients', icon: <Users size={18} />, hint: 'Add patients, prep status' },
  { id: 'reports', label: 'Reports', icon: <FileText size={18} />, hint: 'Upload and send results' },
  { id: 'doctors', label: 'Doctors', icon: <Stethoscope size={18} />, hint: 'Referring doctors' },
  { id: 'phones', label: 'Phone preview', icon: <Smartphone size={18} />, hint: 'Simulated WhatsApp' },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} />, hint: 'Rules, ranges, messages' },
];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
        <FlaskConical size={19} />
      </div>
      <div className="leading-tight">
        <div className="font-display text-[17px] font-bold text-slate-900">
          Lab<span className="text-brand-700">Ready</span>
        </div>
        <div className="text-[11px] text-slate-500">Prep & report alerts</div>
      </div>
    </div>
  );
}

export function Layout({ page, setPage, children }: { page: Page; setPage: (p: Page) => void; children: ReactNode }) {
  const { state, now, act, reset } = useStore();
  const [menu, setMenu] = useState(false);

  const waiting = state.visits.filter((v) => v.report && v.report.category !== 'normal' && !v.report.doctorConfirmedAt);
  const overdue = waiting.filter((v) => v.report!.doctorDeadline && v.report!.doctorDeadline < now);

  const go = (p: Page) => {
    setPage(p);
    setMenu(false);
  };

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <div className="mb-6 px-2">
        <Logo />
      </div>
      {nav.map((n) => {
        const badge = n.id === 'reports' && waiting.length > 0 ? waiting.length : 0;
        return (
          <button
            key={n.id}
            onClick={() => go(n.id)}
            aria-current={page === n.id ? 'page' : undefined}
            className={cx(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors',
              page === n.id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            {n.icon}
            <span className="flex-1">
              {n.label}
              <span className={cx('block text-[11px] font-normal', page === n.id ? 'text-brand-100' : 'text-slate-400')}>{n.hint}</span>
            </span>
            {badge > 0 && (
              <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', overdue.length ? 'bg-red-600 text-white' : 'bg-amber-100 text-amber-800')}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
      <div className="mt-auto rounded-xl border border-brand-100 bg-brand-50 p-3 text-xs text-brand-900">
        <p className="font-semibold">Demo mode</p>
        <p className="mt-1 text-brand-800">WhatsApp messages are simulated. Open Phone preview to see what patients and doctors receive.</p>
      </div>
    </nav>
  );

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>

      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-slate-900/30" />
          <aside className="absolute left-0 top-0 h-full w-72 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <button aria-label="Close menu" onClick={() => setMenu(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
              <X size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <button aria-label="Open menu" onClick={() => setMenu(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <div className="truncate font-display text-base font-semibold text-slate-900">{state.settings.labName}</div>
            <div className="text-xs text-slate-500">Coimbatore · Reception desk</div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {overdue.length > 0 && (
              <button onClick={() => go('reports')} className="flash-red flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-800">
                <AlertTriangle size={14} /> {overdue.length} doctor{overdue.length > 1 ? 's' : ''} not responded — call now
              </button>
            )}
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600" title="Demo clock">
              <Clock size={14} />
              <span className="font-medium tabular-nums">{clockTime(now)}</span>
              {state.clockOffset > 0 && <span className="text-slate-400">(+{Math.round(state.clockOffset / 60000)} min)</span>}
            </div>
            <Button
              size="sm"
              title="Move the demo clock forward to show what happens when a doctor doesn't reply"
              onClick={() =>
                act((d) => {
                  d.clockOffset += 30 * 60000;
                })
              }
            >
              <FastForward size={14} /> Skip 30 min
            </Button>
            <Button
              size="sm"
              variant="ghost"
              title="Reset all demo data"
              onClick={() => {
                if (confirm('Reset all demo data to the starting point?')) reset();
              }}
            >
              <RotateCcw size={14} /> Reset demo
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
