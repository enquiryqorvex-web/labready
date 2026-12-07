import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCheck, FileText, Send, User, Stethoscope } from 'lucide-react';
import { useStore } from '../store';
import type { Message } from '../types';
import { clockTime } from '../lib/logic';
import { doctorReply, markRead, patientReply } from '../lib/actions';
import { cx, LangTag } from '../components/ui';

export default function PhonesPage({ focus }: { focus: { patientId?: string; doctorId?: string } }) {
  const { state } = useStore();

  // People with messages first (most recent on top), then everyone else.
  const lastAt = (party: 'patient' | 'doctor', id: string) =>
    Math.max(0, ...state.messages.filter((m) => m.party === party && m.partyId === id).map((m) => m.at));
  const patients = useMemo(() => [...state.patients].sort((a, b) => lastAt('patient', b.id) - lastAt('patient', a.id)), [state]);
  const doctors = useMemo(() => [...state.doctors].sort((a, b) => lastAt('doctor', b.id) - lastAt('doctor', a.id)), [state]);

  const [pid, setPid] = useState(focus.patientId ?? patients[0]?.id);
  const [did, setDid] = useState(focus.doctorId ?? doctors[0]?.id);

  useEffect(() => {
    if (focus.patientId) setPid(focus.patientId);
    if (focus.doctorId) setDid(focus.doctorId);
  }, [focus]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Phone preview</h1>
        <p className="mt-1 text-sm text-slate-500">
          What the patient and the doctor see on WhatsApp. Reply as them to show the automation working — patients reply <b>1</b>, <b>2</b> or <b>YES</b>, doctors reply <b>OK</b>.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <PhonePanel
          kind="patient"
          title="Patient's phone"
          icon={<User size={16} />}
          options={patients.map((p) => ({ id: p.id, label: `${p.name} ${p.lang === 'ta' ? '(தமிழ்)' : ''}`, unread: unread(state.messages, 'patient', p.id) }))}
          selected={pid}
          onSelect={setPid}
          chatName={state.settings.labName}
          quick={['1', '2', 'YES']}
          lang={state.patients.find((p) => p.id === pid)?.lang}
        />
        <PhonePanel
          kind="doctor"
          title="Doctor's phone"
          icon={<Stethoscope size={16} />}
          options={doctors.map((d) => ({ id: d.id, label: d.name, unread: unread(state.messages, 'doctor', d.id) }))}
          selected={did}
          onSelect={setDid}
          chatName={`${state.settings.labName} (Reports)`}
          quick={['OK']}
        />
      </div>
    </div>
  );
}

function unread(messages: Message[], party: 'patient' | 'doctor', id: string) {
  return messages.filter((m) => m.party === party && m.partyId === id && m.direction === 'out' && !m.read).length;
}

function PhonePanel({
  kind,
  title,
  icon,
  options,
  selected,
  onSelect,
  chatName,
  quick,
  lang,
}: {
  kind: 'patient' | 'doctor';
  title: string;
  icon: React.ReactNode;
  options: { id: string; label: string; unread: number }[];
  selected?: string;
  onSelect: (id: string) => void;
  chatName: string;
  quick: string[];
  lang?: 'en' | 'ta';
}) {
  const { state, act, files } = useStore();
  const [text, setText] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const thread = state.messages.filter((m) => m.party === kind && m.partyId === selected);
  const unreadHere = thread.some((m) => m.direction === 'out' && !m.read);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [thread.length, selected]);

  useEffect(() => {
    if (!selected || !unreadHere) return;
    const t = setTimeout(() => act((d) => markRead(d, kind, selected)), 1200);
    return () => clearTimeout(t);
  }, [selected, unreadHere, kind, act]);

  const sendText = (t: string) => {
    if (!selected || !t.trim()) return;
    act((d, c) => (kind === 'patient' ? patientReply(d, c, selected, t) : doctorReply(d, c, selected, t)));
    setText('');
  };

  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-lg bg-brand-50 p-1.5 text-brand-700">{icon}</span>
        <h2 className="font-display font-semibold">{title}</h2>
        {lang && <LangTag lang={lang} />}
        <select aria-label={`Choose ${kind}`} className="ml-auto max-w-[60%] rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" value={selected} onChange={(e) => onSelect(e.target.value)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
              {o.unread ? ` • ${o.unread} new` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="mx-auto w-full max-w-[380px] rounded-[2.6rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
        <div className="relative overflow-hidden rounded-[2rem] bg-white">
          <div className="flex items-center justify-between bg-[#075e54] px-5 pb-1 pt-2 text-[11px] text-white/80">
            <span>9:41</span>
            <span className="h-4 w-20 rounded-full bg-slate-900" />
            <span>5G ▮▮▮</span>
          </div>
          <div className="flex items-center gap-3 bg-[#075e54] px-4 pb-3 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-bold">{chatName.slice(0, 1)}</div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{chatName}</div>
              <div className="text-[11px] text-white/70">Business account</div>
            </div>
          </div>

          <div ref={scroller} className="wa-bg h-[440px] space-y-2 overflow-y-auto px-3 py-3">
            {thread.length === 0 && (
              <div className="mx-auto mt-16 max-w-[240px] rounded-lg bg-[#fff5c4] px-3 py-2 text-center text-xs text-slate-600 shadow-sm">
                No messages yet. Messages from the lab will appear here.
              </div>
            )}
            {thread.map((m) => (
              <Bubble key={m.id} m={m} fileUrl={m.attachment ? files[m.attachment] : undefined} />
            ))}
          </div>

          <div className="border-t border-slate-200 bg-[#f0f0f0] px-2 py-2">
            <div className="mb-2 flex flex-wrap gap-1.5 px-1">
              {quick.map((q) => (
                <button key={q} onClick={() => sendText(q)} className="rounded-full border border-[#25d366]/40 bg-white px-3 py-1 text-xs font-semibold text-[#075e54] hover:bg-[#dcf8c6]">
                  Reply “{q}”
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendText(text);
              }}
            >
              <input
                aria-label="Type a message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message"
                className="flex-1 rounded-full border-0 bg-white px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#25d366]/40"
              />
              <button aria-label="Send" type="submit" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72]">
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

function Bubble({ m, fileUrl }: { m: Message; fileUrl?: string }) {
  const fromLab = m.direction === 'out';
  return (
    <div className={cx('flex', fromLab ? 'justify-start' : 'justify-end')}>
      <div
        className={cx(
          'max-w-[85%] rounded-lg px-2.5 pb-1 pt-1.5 text-[13px] leading-snug shadow-sm',
          fromLab ? 'rounded-tl-none bg-white' : 'rounded-tr-none bg-[#d9fdd3]',
          m.urgent && 'border-l-4 border-red-500',
        )}
      >
        {m.attachment && (
          <a
            href={fileUrl}
            target={fileUrl ? '_blank' : undefined}
            rel="noreferrer"
            onClick={(e) => !fileUrl && e.preventDefault()}
            className="mb-1.5 flex items-center gap-2 rounded-md bg-slate-100 px-2 py-2 text-xs text-slate-700 hover:bg-slate-200"
          >
            <span className="rounded bg-red-500 px-1 py-0.5 text-[9px] font-bold text-white">PDF</span>
            <FileText size={14} className="text-slate-500" />
            <span className="truncate">{m.attachment}</span>
          </a>
        )}
        <p className="whitespace-pre-line text-slate-800">{m.text}</p>
        <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-slate-500">
          {clockTime(m.at)}
          {fromLab && <CheckCheck size={13} className={m.read ? 'text-sky-500' : 'text-slate-400'} />}
        </div>
      </div>
    </div>
  );
}
