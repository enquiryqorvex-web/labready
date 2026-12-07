import { useState } from 'react';
import { MessageCircle, Plus, Stethoscope } from 'lucide-react';
import { useStore } from '../store';
import { addDoctor } from '../lib/actions';
import { Badge, Button, Card, CardHeader, Field, Modal, inputCls } from '../components/ui';

export default function DoctorsPage({ openPhones }: { openPhones: (f: { doctorId?: string }) => void }) {
  const { state, act } = useStore();
  const [open, setOpen] = useState(false);
  const blank = { name: 'Dr. ', specialty: '', clinic: '', phone: '+91 ' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');

  const save = () => {
    if (f.name.trim().length < 5) return setErr("Enter the doctor's name.");
    if (f.phone.replace(/\D/g, '').length < 10) return setErr('Enter a valid WhatsApp number.');
    act((d) => addDoctor(d, f));
    setF(blank);
    setErr('');
    setOpen(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Doctors</h1>
          <p className="mt-1 text-sm text-slate-500">Referring doctors receive results on WhatsApp. They don't need to log in.</p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> Add doctor
        </Button>
      </div>

      <Card>
        <CardHeader icon={<Stethoscope size={18} />} title="Referring doctors" subtitle={`${state.doctors.length} doctors`} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-medium">Doctor</th>
                <th className="px-3 py-3 font-medium">Clinic</th>
                <th className="px-3 py-3 font-medium">WhatsApp</th>
                <th className="px-3 py-3 font-medium">Waiting for OK</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.doctors.map((d) => {
                const waiting = state.visits.filter((v) => v.doctorId === d.id && v.report && v.report.category !== 'normal' && !v.report.doctorConfirmedAt).length;
                const patients = new Set(state.visits.filter((v) => v.doctorId === d.id).map((v) => v.patientId)).size;
                return (
                  <tr key={d.id}>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{d.name}</div>
                      <div className="text-xs text-slate-500">
                        {d.specialty} · {patients} patient{patients === 1 ? '' : 's'}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{d.clinic}</td>
                    <td className="px-3 py-3 tabular-nums text-slate-700">{d.phone}</td>
                    <td className="px-3 py-3">{waiting ? <Badge tone="amber">{waiting} report{waiting > 1 ? 's' : ''}</Badge> : <span className="text-xs text-slate-400">—</span>}</td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => openPhones({ doctorId: d.id })}>
                        <MessageCircle size={13} /> WhatsApp
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add doctor">
        <div className="space-y-4">
          <Field label="Name">
            <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="Specialty">
            <input className={inputCls} value={f.specialty} onChange={(e) => setF({ ...f, specialty: e.target.value })} placeholder="e.g. General Medicine" />
          </Field>
          <Field label="Clinic and area">
            <input className={inputCls} value={f.clinic} onChange={(e) => setF({ ...f, clinic: e.target.value })} placeholder="e.g. Sri Clinic, Peelamedu" />
          </Field>
          <Field label="WhatsApp number">
            <input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save doctor
          </Button>
        </div>
      </Modal>
    </div>
  );
}
