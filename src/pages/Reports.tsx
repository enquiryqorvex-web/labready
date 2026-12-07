import { useMemo, useState } from 'react';
import { FileUp, FileText, AlertTriangle, Hourglass, CheckCheck, PhoneCall, MessageCircle, ChevronDown, ChevronUp, Upload, Inbox } from 'lucide-react';
import { useStore } from '../store';
import type { Category, Visit } from '../types';
import { categorizeReport, categorizeValue, durationLabel, fmtNum, fmtRange, minutesLeft, paramsFor, sampleValues, slotLabel, testsLabel, clockTime } from '../lib/logic';
import { confirmReport, submitReport } from '../lib/actions';
import { Badge, Button, Card, CardHeader, CategoryBadge, EmptyState, Modal, inputCls, cx, categoryInfo } from '../components/ui';

export default function ReportsPage({ openPhones }: { openPhones: (f: { patientId?: string; doctorId?: string }) => void }) {
  const { state, now } = useStore();
  const [editing, setEditing] = useState<Visit | null>(null);

  const awaiting = state.visits.filter((v) => v.status === 'collected');
  const reported = state.visits.filter((v) => v.report);
  const needsDoctor = reported
    .filter((v) => v.report!.category !== 'normal' && !v.report!.doctorConfirmedAt)
    .sort((a, b) => (a.report!.doctorDeadline ?? 0) - (b.report!.doctorDeadline ?? 0));
  const done = reported.filter((v) => !needsDoctor.includes(v)).sort((a, b) => b.report!.createdAt - a.report!.createdAt);

  const counts = useMemo(() => {
    const c: Record<Category, number> = { critical: 0, borderline: 0, normal: 0 };
    reported.forEach((v) => c[v.report!.category]++);
    return c;
  }, [reported]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">Upload the report and enter values. LabReady sorts it and messages the doctor first.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {(['critical', 'borderline', 'normal'] as Category[]).map((c) => (
          <Card key={c} className="px-4 py-3">
            <div className="text-xs font-medium text-slate-500">{categoryInfo[c].label}</div>
            <div
              className={cx(
                'mt-1 font-display text-2xl font-bold tabular-nums',
                c === 'critical' ? 'text-red-600' : c === 'borderline' ? 'text-amber-600' : 'text-emerald-600',
              )}
            >
              {counts[c]}
            </div>
            <div className="text-[11px] text-slate-400">reports today</div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader icon={<FileUp size={18} />} title="Waiting for report" subtitle="Samples collected — upload the report when it is ready" />
        {awaiting.length === 0 ? (
          <EmptyState icon={<Inbox size={22} />} title="Nothing waiting" text="When a sample is marked collected on the Patients page, it appears here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {awaiting.map((v) => {
              const p = state.patients.find((x) => x.id === v.patientId)!;
              const doc = state.doctors.find((x) => x.id === v.doctorId);
              return (
                <li key={v.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="mr-auto">
                    <div className="font-medium text-slate-900">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {testsLabel(state, v.testIds)} · {doc?.name} · {v.note ?? slotLabel(v.time)}
                    </div>
                  </div>
                  <Button variant="primary" size="sm" onClick={() => setEditing(v)}>
                    <Upload size={14} /> Add report
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className={cx(needsDoctor.length > 0 && 'border-amber-200')}>
        <CardHeader
          icon={<Hourglass size={18} />}
          title="Waiting for doctor"
          subtitle="Critical and borderline reports — the patient gets the full report only after the doctor replies OK"
        />
        {needsDoctor.length === 0 ? (
          <EmptyState icon={<CheckCheck size={22} />} title="All clear" text="No reports are waiting for a doctor." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {needsDoctor.map((v) => (
              <ReportRow key={v.id} visit={v} now={now} openPhones={openPhones} />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader icon={<FileText size={18} />} title="Sent" subtitle="Reports delivered to doctor and patient" />
        {done.length === 0 ? (
          <EmptyState icon={<FileText size={22} />} title="No reports sent yet" text="Completed reports will be listed here." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {done.map((v) => (
              <ReportRow key={v.id} visit={v} now={now} openPhones={openPhones} />
            ))}
          </ul>
        )}
      </Card>

      {editing && <ReportModal visit={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ReportRow({ visit: v, now, openPhones }: { visit: Visit; now: number; openPhones: (f: { patientId?: string; doctorId?: string }) => void }) {
  const { state, act, files } = useStore();
  const [open, setOpen] = useState(false);
  const r = v.report!;
  const p = state.patients.find((x) => x.id === v.patientId)!;
  const doc = state.doctors.find((x) => x.id === v.doctorId);
  const params = paramsFor(state, v);
  const pending = r.category !== 'normal' && !r.doctorConfirmedAt;
  const msLeft = r.doctorDeadline ? r.doctorDeadline - now : 0;
  const overdue = pending && msLeft < 0;
  const minsLeft = Math.max(1, minutesLeft(r.doctorDeadline ?? now, now + 59999));
  const minsOver = Math.floor(-msLeft / 60000);

  return (
    <li className={cx('px-5 py-4 text-sm', overdue && r.category === 'critical' && 'flash-red', overdue && r.category === 'borderline' && 'bg-amber-50')}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-900">{p.name}</span>
            <CategoryBadge category={r.category} />
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {testsLabel(state, v.testIds)} · uploaded {clockTime(r.createdAt)}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="text-slate-600">
              <span className="text-slate-400">Doctor:</span>{' '}
              {r.category === 'normal'
                ? 'Sent ✓'
                : r.doctorConfirmedAt
                  ? `Confirmed ${r.confirmedBy === 'phone' ? 'by phone' : 'on WhatsApp'} at ${clockTime(r.doctorConfirmedAt)}`
                  : 'Sent — waiting for OK'}
            </span>
            <span className="text-slate-600">
              <span className="text-slate-400">Patient:</span>{' '}
              {r.patientReleasedAt
                ? `Report sent at ${clockTime(r.patientReleasedAt)}`
                : r.category === 'critical'
                  ? '"Clinic will contact you" sent; report held'
                  : 'Report held until doctor confirms'}
            </span>
          </div>
        </div>

        {pending && (
          <div className="text-right">
            {overdue ? (
              <div className={cx('flex items-center justify-end gap-1.5 text-xs font-semibold', r.category === 'critical' ? 'text-red-700' : 'text-amber-700')}>
                <AlertTriangle size={14} />
                Time limit passed{minsOver >= 1 ? ` ${durationLabel(minsOver)} ago` : ''} —{' '}
                {r.category === 'critical' ? `call ${doc?.name} now` : `follow up with ${doc?.name}`}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Doctor has <span className="font-semibold text-slate-700">{durationLabel(minsLeft)}</span> to reply
              </div>
            )}
            {overdue && <div className="mt-0.5 text-xs font-medium text-slate-700">{doc?.phone}</div>}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {pending && (
          <Button size="sm" variant={overdue ? 'danger' : 'secondary'} onClick={() => act((d, c) => confirmReport(d, c, v.id, 'phone'))}>
            <PhoneCall size={13} /> Doctor confirmed by phone
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setOpen((o) => !o)}>
          {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />} Values
        </Button>
        {files[r.fileName] ? (
          <a href={files[r.fileName]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50">
            <FileText size={13} /> {r.fileName}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500">
            <FileText size={13} /> {r.fileName}
          </span>
        )}
        <Button size="sm" variant="ghost" onClick={() => openPhones({ patientId: p.id, doctorId: v.doctorId })}>
          <MessageCircle size={13} /> See WhatsApp
        </Button>
      </div>

      {open && (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-left text-slate-500">
                <th className="px-3 py-2 font-medium">Test value</th>
                <th className="px-3 py-2 font-medium">Result</th>
                <th className="px-3 py-2 font-medium">Normal range</th>
                <th className="px-3 py-2 font-medium">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {params
                .filter((pm) => r.values[pm.key] !== undefined)
                .map((pm) => (
                  <tr key={pm.key}>
                    <td className="px-3 py-2">{pm.name}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums">
                      {fmtNum(r.values[pm.key])} {pm.unit}
                    </td>
                    <td className="px-3 py-2 text-slate-500">
                      {fmtRange(pm)} {pm.unit}
                    </td>
                    <td className="px-3 py-2">
                      <CategoryBadge category={categorizeValue(pm, r.values[pm.key])} />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </li>
  );
}

function ReportModal({ visit, onClose }: { visit: Visit; onClose: () => void }) {
  const { state, act, addFile } = useStore();
  const p = state.patients.find((x) => x.id === visit.patientId)!;
  const doc = state.doctors.find((x) => x.id === visit.doctorId);
  const params = paramsFor(state, visit);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');

  const numeric: Record<string, number> = {};
  Object.entries(vals).forEach(([k, v]) => {
    if (v !== '' && !isNaN(Number(v))) numeric[k] = Number(v);
  });
  const complete = params.every((pm) => numeric[pm.key] !== undefined);
  const category = Object.keys(numeric).length ? categorizeReport(params, numeric) : null;

  const fillSample = (kind: Category) => {
    const s = sampleValues(params, kind);
    setVals(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])));
    setErr('');
  };

  const submit = () => {
    if (!complete) return setErr('Enter every value before sending.');
    const name = file?.name ?? `Report_${p.name.replace(/\s+/g, '_')}.pdf`;
    if (file) addFile(name, URL.createObjectURL(file));
    act((d, c) => submitReport(d, c, visit.id, numeric, name));
    onClose();
  };

  const what: Record<Category, string> = {
    critical: `${doc?.name} gets an URGENT WhatsApp and must reply OK within ${state.settings.criticalMinutes} min. ${p.name} only hears "the clinic will contact you".`,
    borderline: `${doc?.name} gets the report first. ${p.name} gets a simple message and the PDF after the doctor replies OK.`,
    normal: `${doc?.name} and ${p.name} both get the report straight away.`,
  };

  return (
    <Modal open onClose={onClose} title={`Report — ${p.name}`} wide>
      <div className="mb-4 text-sm text-slate-500">
        {testsLabel(state, visit.testIds)} · Referred by {doc?.name}
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-200 px-4 py-4 text-sm hover:border-brand-500 hover:bg-brand-50/40">
        <FileUp className="text-brand-700" size={22} />
        <span className="flex-1">
          <span className="font-medium text-slate-800">{file ? file.name : 'Upload report PDF'}</span>
          <span className="block text-xs text-slate-500">{file ? `${Math.round(file.size / 1024)} KB` : 'Optional in the demo — a placeholder name is used if you skip it'}</span>
        </span>
        <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500">Demo: fill sample values</span>
        <Button size="sm" onClick={() => fillSample('normal')}>
          Normal
        </Button>
        <Button size="sm" onClick={() => fillSample('borderline')}>
          Borderline
        </Button>
        <Button size="sm" onClick={() => fillSample('critical')}>
          Critical
        </Button>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs text-slate-500">
              <th className="px-3 py-2 font-medium">Test value</th>
              <th className="px-3 py-2 font-medium">Result</th>
              <th className="px-3 py-2 font-medium">Normal range</th>
              <th className="px-3 py-2 font-medium">Flag</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {params.map((pm) => {
              const n = numeric[pm.key];
              return (
                <tr key={pm.key}>
                  <td className="px-3 py-2 font-medium text-slate-700">{pm.name}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        aria-label={pm.name}
                        inputMode="decimal"
                        className={cx(inputCls, 'w-28 py-1.5')}
                        value={vals[pm.key] ?? ''}
                        onChange={(e) => {
                          setVals({ ...vals, [pm.key]: e.target.value.replace(/[^\d.]/g, '') });
                          setErr('');
                        }}
                      />
                      <span className="text-xs text-slate-500">{pm.unit}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-500">
                    {fmtRange(pm)} {pm.unit}
                  </td>
                  <td className="px-3 py-2">{n !== undefined && <CategoryBadge category={categorizeValue(pm, n)} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {category && (
        <div
          className={cx(
            'mt-4 rounded-xl border px-4 py-3 text-sm',
            category === 'critical' && 'border-red-200 bg-red-50 text-red-900',
            category === 'borderline' && 'border-amber-200 bg-amber-50 text-amber-900',
            category === 'normal' && 'border-emerald-200 bg-emerald-50 text-emerald-900',
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            This report is <CategoryBadge category={category} />
            {!complete && <Badge>incomplete</Badge>}
          </div>
          <p className="mt-1">{what[category]}</p>
        </div>
      )}

      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={submit} disabled={!complete}>
          Save and send
        </Button>
      </div>
    </Modal>
  );
}
