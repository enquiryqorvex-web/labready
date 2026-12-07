import { useMemo, useState } from 'react';
import { UserPlus, Send, MoonStar, Sunrise, TestTube2, ListOrdered, MessageCircle, Phone, CheckCircle2, CalendarClock, Users } from 'lucide-react';
import { useStore } from '../store';
import type { Day, Lang, Visit } from '../types';
import { slotLabel, testsLabel } from '../lib/logic';
import { acceptOffer, addVisit, addWaitlist, markCollected, markReadyManually, sendAllChecks, sendAllPrep, sendFastingCheck, sendPrep } from '../lib/actions';
import { Badge, Button, Card, CardHeader, EmptyState, Field, LangTag, Modal, StatusBadge, inputCls, cx } from '../components/ui';

export default function PatientsPage({ openPhones, goReports }: { openPhones: (f: { patientId?: string }) => void; goReports: () => void }) {
  const { state, act } = useStore();
  const [day, setDay] = useState<Day>('today');
  const [adding, setAdding] = useState(false);
  const [addingWait, setAddingWait] = useState(false);

  const visits = useMemo(
    () => state.visits.filter((v) => v.day === day).sort((a, b) => a.time.localeCompare(b.time)),
    [state.visits, day],
  );
  const today = state.visits.filter((v) => v.day === 'today');
  const count = (f: (v: Visit) => boolean) => today.filter(f).length;
  const pendingPrep = visits.filter((v) => v.status === 'booked').length;
  const pendingChecks = state.visits.filter((v) => v.day === 'today' && v.status === 'prep_sent').length;

  const stats = [
    { label: 'Ready', value: count((v) => v.status === 'ready'), tone: 'text-emerald-600', dot: 'bg-emerald-500' },
    { label: 'No reply yet', value: count((v) => v.status === 'awaiting_reply'), tone: 'text-amber-600', dot: 'bg-amber-500' },
    { label: 'Not fasting — moved', value: count((v) => v.status === 'not_ready'), tone: 'text-red-600', dot: 'bg-red-500' },
    { label: 'Samples collected', value: count((v) => v.status === 'collected' || v.status === 'reported'), tone: 'text-violet-600', dot: 'bg-violet-500' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Patients</h1>
          <p className="mt-1 text-sm text-slate-500">Add patients, send prep on WhatsApp, and see who is ready for their test.</p>
        </div>
        <Button variant="primary" onClick={() => setAdding(true)}>
          <UserPlus size={16} /> Add patient
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className={cx('h-2 w-2 rounded-full', s.dot)} />
              {s.label}
            </div>
            <div className={cx('mt-1 font-display text-2xl font-bold tabular-nums', s.tone)}>{s.value}</div>
            <div className="text-[11px] text-slate-400">today</div>
          </Card>
        ))}
      </div>

      <Card className="border-brand-100 bg-gradient-to-r from-brand-50 to-white">
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="mr-auto">
            <p className="text-sm font-semibold text-brand-900">Automatic WhatsApp messages</p>
            <p className="text-xs text-brand-800">In real use these run on a timer. In the demo, press them to send now.</p>
          </div>
          <Button disabled={!pendingPrep} onClick={() => act((d, c) => sendAllPrep(d, c, day))}>
            <MoonStar size={16} /> Send prep reminders (8 PM){pendingPrep ? ` · ${pendingPrep}` : ''}
          </Button>
          <Button disabled={!pendingChecks} onClick={() => act((d, c) => sendAllChecks(d, c))}>
            <Sunrise size={16} /> Send fasting check (6:30 AM){pendingChecks ? ` · ${pendingChecks}` : ''}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<CalendarClock size={18} />}
          title="Appointments"
          subtitle="Status updates by itself when patients reply on WhatsApp"
          right={
            <div className="flex rounded-lg bg-slate-100 p-1 text-sm">
              {(['today', 'tomorrow'] as Day[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setDay(d)}
                  className={cx('rounded-md px-3 py-1 font-medium capitalize', day === d ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}
                >
                  {d} ({state.visits.filter((v) => v.day === d).length})
                </button>
              ))}
            </div>
          }
        />
        {visits.length === 0 ? (
          <EmptyState icon={<Users size={22} />} title={`No appointments ${day}`} text="Click Add patient to book one." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">Patient</th>
                  <th className="px-3 py-3 font-medium">Test</th>
                  <th className="px-3 py-3 font-medium">Referring doctor</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visits.map((v) => {
                  const p = state.patients.find((x) => x.id === v.patientId)!;
                  const doc = state.doctors.find((x) => x.id === v.doctorId);
                  const fasting = v.testIds.some((id) => state.tests.find((t) => t.id === id)?.fasting);
                  return (
                    <tr key={v.id} className={cx('align-top', v.status === 'not_ready' && 'bg-red-50/40')}>
                      <td className="whitespace-nowrap px-5 py-3 font-medium tabular-nums text-slate-700">{slotLabel(v.time)}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 font-medium text-slate-900">
                          {p.name} <LangTag lang={p.lang} />
                        </div>
                        <div className="text-xs text-slate-500">
                          {p.phone} · {p.age}
                          {p.gender}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-slate-800">{testsLabel(state, v.testIds)}</div>
                        {fasting && <Badge className="mt-1">Fasting</Badge>}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {doc?.name}
                        <div className="text-xs text-slate-500">{doc?.specialty}</div>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={v.status} />
                        {v.note && <div className="mt-1 max-w-[220px] text-xs text-slate-500">{v.note}</div>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {v.status === 'booked' && (
                            <Button size="sm" onClick={() => act((d, c) => sendPrep(d, c, v.id))}>
                              <Send size={13} /> Send prep
                            </Button>
                          )}
                          {v.status === 'prep_sent' && v.day === 'today' && (
                            <Button size="sm" onClick={() => act((d, c) => sendFastingCheck(d, c, v.id))}>
                              <Sunrise size={13} /> Fasting check
                            </Button>
                          )}
                          {v.status === 'awaiting_reply' && (
                            <Button size="sm" title="Use after calling the patient" onClick={() => act((d) => markReadyManually(d, v.id))}>
                              <Phone size={13} /> Called — ready
                            </Button>
                          )}
                          {(v.status === 'ready' || v.status === 'prep_sent' || v.status === 'awaiting_reply') && v.day === 'today' && (
                            <Button size="sm" variant="primary" onClick={() => act((d, c) => markCollected(d, c, v.id))}>
                              <TestTube2 size={13} /> Sample collected
                            </Button>
                          )}
                          {v.status === 'collected' && (
                            <Button size="sm" variant="primary" onClick={goReports}>
                              Add report →
                            </Button>
                          )}
                          {v.status === 'reported' && (
                            <Button size="sm" variant="ghost" onClick={goReports}>
                              <CheckCircle2 size={13} /> View report
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" title="See this patient's WhatsApp" onClick={() => openPhones({ patientId: p.id })}>
                            <MessageCircle size={13} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          icon={<ListOrdered size={18} />}
          title="Waitlist"
          subtitle="When a fasting patient replies 2, their slot is offered here automatically"
          right={
            <Button size="sm" onClick={() => setAddingWait(true)}>
              <UserPlus size={14} /> Add to waitlist
            </Button>
          }
        />
        {state.waitlist.length === 0 ? (
          <EmptyState icon={<ListOrdered size={22} />} title="Waitlist is empty" text="Add patients who want an earlier slot." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {state.waitlist.map((w, i) => {
              const p = state.patients.find((x) => x.id === w.patientId)!;
              return (
                <li key={w.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
                  <div className="mr-auto">
                    <div className="flex items-center gap-1.5 font-medium">
                      {p.name} <LangTag lang={p.lang} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {testsLabel(state, [w.testId])} · {p.phone}
                    </div>
                  </div>
                  {w.status === 'waiting' && <Badge>Waiting</Badge>}
                  {w.status === 'offered' && (
                    <>
                      <Badge tone="amber">Offered {w.offeredSlot && slotLabel(w.offeredSlot.time)} slot</Badge>
                      <Button size="sm" variant="success" title="Simulate the patient replying YES" onClick={() => act((d, c) => acceptOffer(d, c, w.id))}>
                        Simulate “YES”
                      </Button>
                    </>
                  )}
                  {w.status === 'booked' && <Badge tone="green">Booked today {w.offeredSlot && slotLabel(w.offeredSlot.time)}</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <AddPatientModal open={adding} onClose={() => setAdding(false)} />
      <AddWaitlistModal open={addingWait} onClose={() => setAddingWait(false)} />
    </div>
  );
}

function AddPatientModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, act } = useStore();
  const blank = { name: '', phone: '+91 ', age: '', gender: 'F' as 'M' | 'F', lang: 'ta' as Lang, testIds: [] as string[], doctorId: '', day: 'tomorrow' as Day, time: '08:00' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');

  const submit = () => {
    if (!f.name.trim()) return setErr('Enter the patient name.');
    if (f.phone.replace(/\D/g, '').length < 10) return setErr('Enter a valid WhatsApp number.');
    if (!f.testIds.length) return setErr('Choose at least one test.');
    if (!f.doctorId) return setErr('Choose the referring doctor.');
    act((d, c) => addVisit(d, c, { ...f, age: Number(f.age) || 0 }));
    setF(blank);
    setErr('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Add patient" wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Patient name">
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Selvi Murugesan" />
        </Field>
        <Field label="WhatsApp number">
          <input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Age">
            <input className={inputCls} inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Gender">
            <select className={inputCls} value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as 'M' | 'F' })}>
              <option value="F">F</option>
              <option value="M">M</option>
            </select>
          </Field>
          <Field label="Language">
            <select className={inputCls} value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value as Lang })}>
              <option value="ta">தமிழ்</option>
              <option value="en">English</option>
            </select>
          </Field>
        </div>
        <Field label="Referring doctor">
          <select className={inputCls} value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
            <option value="">Choose doctor…</option>
            {state.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.specialty}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-slate-700">Tests</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.tests.map((t) => {
              const on = f.testIds.includes(t.id);
              return (
                <label
                  key={t.id}
                  className={cx('flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm', on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50')}
                >
                  <input
                    type="checkbox"
                    className="accent-brand-700"
                    checked={on}
                    onChange={() => setF({ ...f, testIds: on ? f.testIds.filter((x) => x !== t.id) : [...f.testIds, t.id] })}
                  />
                  <span className="flex-1">{t.name}</span>
                  {t.fasting && <Badge>Fasting</Badge>}
                </label>
              );
            })}
          </div>
        </div>
        <Field label="Day">
          <select className={inputCls} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value as Day })}>
            <option value="today">Today</option>
            <option value="tomorrow">Tomorrow</option>
          </select>
        </Field>
        <Field label="Time">
          <input type="time" className={inputCls} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
        </Field>
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={submit}>
          Save patient
        </Button>
      </div>
    </Modal>
  );
}

function AddWaitlistModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, act } = useStore();
  const blank = { name: '', phone: '+91 ', lang: 'ta' as Lang, testId: state.tests[0].id, doctorId: state.doctors[0]?.id ?? '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const submit = () => {
    if (!f.name.trim()) return setErr('Enter the patient name.');
    if (f.phone.replace(/\D/g, '').length < 10) return setErr('Enter a valid WhatsApp number.');
    act((d) => addWaitlist(d, { ...f, age: 0, gender: 'F' }));
    setF(blank);
    setErr('');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Add to waitlist">
      <div className="space-y-4">
        <Field label="Patient name">
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="WhatsApp number">
          <input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Test">
            <select className={inputCls} value={f.testId} onChange={(e) => setF({ ...f, testId: e.target.value })}>
              {state.tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Language">
            <select className={inputCls} value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value as Lang })}>
              <option value="ta">தமிழ்</option>
              <option value="en">English</option>
            </select>
          </Field>
        </div>
        <Field label="Referring doctor">
          <select className={inputCls} value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
            {state.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={submit}>
          Add
        </Button>
      </div>
    </Modal>
  );
}
