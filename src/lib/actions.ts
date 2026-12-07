import type { Day, Lang, Patient, State, TemplateKey, Visit } from '../types';
import { categorizeReport, fill, findings, paramsFor, slotLabel, testsLabel, uid } from './logic';

// Every function here mutates a draft copy of the state (see store.tsx).

type Ctx = { now: number };

function patientOf(d: State, id: string): Patient {
  return d.patients.find((p) => p.id === id)!;
}

function doctorName(d: State, id: string): string {
  return d.doctors.find((x) => x.id === id)?.name ?? 'your doctor';
}

function tpl(d: State, key: TemplateKey, lang: Lang, vars: Record<string, string>): string {
  return fill(d.templates[key][lang], { lab: d.settings.labName, ...vars });
}

export function send(
  d: State,
  c: Ctx,
  party: 'patient' | 'doctor',
  partyId: string,
  direction: 'out' | 'in',
  text: string,
  extra: { attachment?: string; urgent?: boolean } = {},
) {
  d.messages.push({ id: uid('m'), party, partyId, direction, text, at: c.now, read: direction === 'in', ...extra });
}

function visitVars(d: State, v: Visit) {
  const p = patientOf(d, v.patientId);
  return {
    name: p.name,
    tests: testsLabel(d, v.testIds, p.lang),
    time: slotLabel(v.time),
    doctor: doctorName(d, v.doctorId),
    day: p.lang === 'ta' ? (v.day === 'today' ? 'இன்று' : 'நாளை') : v.day,
  };
}

const isFasting = (d: State, v: Visit) => v.testIds.some((id) => d.tests.find((t) => t.id === id)?.fasting);

/* ---------- Before the test ---------- */

export function sendPrep(d: State, c: Ctx, visitId: string) {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v || v.status !== 'booked') return;
  const p = patientOf(d, v.patientId);
  const prep = v.testIds
    .map((id) => d.tests.find((t) => t.id === id))
    .map((t) => (t ? (p.lang === 'ta' ? t.prepTa : t.prepEn) : ''))
    .filter((s, i, a) => s && a.indexOf(s) === i)
    .join('\n');
  send(d, c, 'patient', p.id, 'out', tpl(d, 'prep', p.lang, { ...visitVars(d, v), prep }));
  v.status = isFasting(d, v) ? 'prep_sent' : 'ready';
  v.note = isFasting(d, v) ? 'Prep rules sent; fasting check due in the morning' : 'Prep reminder sent (no fasting needed)';
}

export function sendFastingCheck(d: State, c: Ctx, visitId: string) {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v || v.status !== 'prep_sent' || v.day !== 'today') return;
  const p = patientOf(d, v.patientId);
  send(d, c, 'patient', p.id, 'out', tpl(d, 'fastingCheck', p.lang, visitVars(d, v)));
  v.status = 'awaiting_reply';
  v.note = 'Fasting check sent — waiting for reply';
}

export function sendAllPrep(d: State, c: Ctx, day: Day) {
  d.visits.filter((v) => v.day === day && v.status === 'booked').forEach((v) => sendPrep(d, c, v.id));
}

export function sendAllChecks(d: State, c: Ctx) {
  d.visits.filter((v) => v.day === 'today' && v.status === 'prep_sent').forEach((v) => sendFastingCheck(d, c, v.id));
}

export function markReadyManually(d: State, visitId: string) {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v) return;
  v.status = 'ready';
  v.note = 'Confirmed fasting by phone call';
}

function offerSlot(d: State, c: Ctx, freed: Visit) {
  const entry = d.waitlist.find((w) => w.status === 'waiting' && freed.testIds.includes(w.testId));
  if (!entry) {
    freed.note = `Moved to tomorrow. Slot freed — nobody on the waitlist for this test.`;
    return;
  }
  const p = patientOf(d, entry.patientId);
  entry.status = 'offered';
  entry.offeredSlot = { time: freed.time, fromVisitId: freed.id };
  send(
    d,
    c,
    'patient',
    p.id,
    'out',
    tpl(d, 'waitlistOffer', p.lang, { name: p.name, time: slotLabel(freed.time), tests: testsLabel(d, [entry.testId], p.lang) }),
  );
  freed.note = `Moved to tomorrow. ${slotLabel(freed.time)} slot offered to ${p.name} (waitlist).`;
}

export function acceptOffer(d: State, c: Ctx, entryId: string) {
  const e = d.waitlist.find((w) => w.id === entryId);
  if (!e || e.status !== 'offered' || !e.offeredSlot) return;
  const p = patientOf(d, e.patientId);
  const visit: Visit = {
    id: uid('v'),
    patientId: e.patientId,
    doctorId: e.doctorId,
    testIds: [e.testId],
    day: 'today',
    time: e.offeredSlot.time,
    status: 'ready',
    note: 'Filled from waitlist',
    createdAt: c.now,
  };
  d.visits.push(visit);
  e.status = 'booked';
  const freed = d.visits.find((v) => v.id === e.offeredSlot!.fromVisitId);
  if (freed) freed.note = `Moved to tomorrow. Slot filled by ${p.name} from the waitlist.`;
  send(d, c, 'patient', p.id, 'out', tpl(d, 'waitlistBooked', p.lang, visitVars(d, visit)));
}

/** A WhatsApp message typed by a patient (in the phone preview). */
export function patientReply(d: State, c: Ctx, patientId: string, raw: string) {
  const text = raw.trim();
  if (!text) return;
  send(d, c, 'patient', patientId, 'in', text);
  const p = patientOf(d, patientId);
  const t = text.toLowerCase();

  const offer = d.waitlist.find((w) => w.patientId === patientId && w.status === 'offered');
  if (offer && /^(yes|y|ஆம்)\b/.test(t)) {
    acceptOffer(d, c, offer.id);
    return;
  }

  const v = d.visits.find((x) => x.patientId === patientId && x.status === 'awaiting_reply');
  if (v && /^1\b|^ஆம்/.test(t)) {
    v.status = 'ready';
    v.note = 'Patient replied 1 — still fasting';
    send(d, c, 'patient', p.id, 'out', tpl(d, 'ready', p.lang, visitVars(d, v)));
    return;
  }
  if (v && /^2\b|^இல்லை/.test(t)) {
    v.status = 'not_ready';
    const moved: Visit = {
      id: uid('v'),
      patientId: v.patientId,
      doctorId: v.doctorId,
      testIds: [...v.testIds],
      day: 'tomorrow',
      time: v.time,
      status: 'booked',
      note: 'Moved from today (patient was not fasting)',
      createdAt: c.now,
    };
    d.visits.push(moved);
    send(d, c, 'patient', p.id, 'out', tpl(d, 'notFasting', p.lang, visitVars(d, v)));
    offerSlot(d, c, v);
    return;
  }
  send(d, c, 'patient', p.id, 'out', tpl(d, 'fallback', p.lang, { name: p.name }));
}

/* ---------- The test and the report ---------- */

export function markCollected(d: State, c: Ctx, visitId: string) {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v) return;
  v.status = 'collected';
  v.note = `Sample collected at ${new Date(c.now).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
}

export function submitReport(d: State, c: Ctx, visitId: string, values: Record<string, number>, fileName: string) {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v) return;
  const p = patientOf(d, v.patientId);
  const params = paramsFor(d, v);
  const category = categorizeReport(params, values);
  const tests = testsLabel(d, v.testIds);
  const who = `${p.name} (${p.age}${p.gender})`;
  const lab = d.settings.labName;

  v.status = 'reported';
  v.report = { fileName, values, category, createdAt: c.now };

  if (category === 'critical') {
    v.report.doctorDeadline = c.now + d.settings.criticalMinutes * 60000;
    send(
      d,
      c,
      'doctor',
      v.doctorId,
      'out',
      `URGENT — ${lab}\n${who}, ${tests}\n${findings(params, values, 'doctor')}\nReport attached. Reply OK to confirm you have seen this.`,
      { attachment: fileName, urgent: true },
    );
    send(d, c, 'patient', p.id, 'out', tpl(d, 'criticalNotice', p.lang, visitVars(d, v)));
  } else if (category === 'borderline') {
    v.report.doctorDeadline = c.now + d.settings.borderlineHours * 3600000;
    send(
      d,
      c,
      'doctor',
      v.doctorId,
      'out',
      `${lab}: Report for ${who}, ${tests}\nOut of range: ${findings(params, values, 'doctor')}\nReport attached. Reply OK to release the report to the patient.`,
      { attachment: fileName },
    );
  } else {
    send(d, c, 'doctor', v.doctorId, 'out', `${lab}: Normal report for ${who}, ${tests}. All values within range. Report attached.`, {
      attachment: fileName,
    });
    send(d, c, 'patient', p.id, 'out', tpl(d, 'normal', p.lang, visitVars(d, v)), { attachment: fileName });
    v.report.patientReleasedAt = c.now;
  }
}

export function confirmReport(d: State, c: Ctx, visitId: string, via: 'whatsapp' | 'phone') {
  const v = d.visits.find((x) => x.id === visitId);
  if (!v?.report || v.report.doctorConfirmedAt || v.report.category === 'normal') return;
  const p = patientOf(d, v.patientId);
  v.report.doctorConfirmedAt = c.now;
  v.report.confirmedBy = via;
  const params = paramsFor(d, v);
  const key: TemplateKey = v.report.category === 'critical' ? 'criticalRelease' : 'borderline';
  send(
    d,
    c,
    'patient',
    p.id,
    'out',
    tpl(d, key, p.lang, { ...visitVars(d, v), findings: findings(params, v.report.values, 'patient', p.lang) }),
    { attachment: v.report.fileName },
  );
  v.report.patientReleasedAt = c.now;
}

/** A WhatsApp message typed by a doctor (in the phone preview). */
export function doctorReply(d: State, c: Ctx, doctorId: string, raw: string) {
  const text = raw.trim();
  if (!text) return;
  send(d, c, 'doctor', doctorId, 'in', text);
  if (!/^ok\b/i.test(text)) {
    send(d, c, 'doctor', doctorId, 'out', `${d.settings.labName}: Thank you, doctor. Our team will call you if needed. Reply OK to confirm a pending report.`);
    return;
  }
  const pending = d.visits
    .filter((v) => v.doctorId === doctorId && v.report && v.report.category !== 'normal' && !v.report.doctorConfirmedAt)
    .sort((a, b) => (b.report!.category === 'critical' ? 1 : 0) - (a.report!.category === 'critical' ? 1 : 0) || a.report!.createdAt - b.report!.createdAt);
  const v = pending[0];
  if (!v) {
    send(d, c, 'doctor', doctorId, 'out', `${d.settings.labName}: Thank you, doctor. There are no reports waiting for you.`);
    return;
  }
  confirmReport(d, c, v.id, 'whatsapp');
  const p = patientOf(d, v.patientId);
  send(
    d,
    c,
    'doctor',
    doctorId,
    'out',
    `${d.settings.labName}: Thank you, doctor. Confirmed for ${p.name}. The report has been sent to the patient.${
      pending.length > 1 ? ` ${pending.length - 1} more report(s) waiting — reply OK again.` : ''
    }`,
  );
}

/* ---------- Adding people ---------- */

export interface NewVisitForm {
  name: string;
  phone: string;
  age: number;
  gender: 'M' | 'F';
  lang: Lang;
  testIds: string[];
  doctorId: string;
  day: Day;
  time: string;
}

function findOrCreatePatient(d: State, f: { name: string; phone: string; age: number; gender: 'M' | 'F'; lang: Lang }): Patient {
  const existing = d.patients.find((p) => p.phone.replace(/\s/g, '') === f.phone.replace(/\s/g, ''));
  if (existing) return existing;
  const p: Patient = { id: uid('p'), name: f.name.trim(), phone: f.phone.trim(), age: f.age, gender: f.gender, lang: f.lang };
  d.patients.push(p);
  return p;
}

export function addVisit(d: State, c: Ctx, f: NewVisitForm) {
  const p = findOrCreatePatient(d, f);
  d.visits.push({
    id: uid('v'),
    patientId: p.id,
    doctorId: f.doctorId,
    testIds: f.testIds,
    day: f.day,
    time: f.time,
    status: 'booked',
    note: 'Booked by reception',
    createdAt: c.now,
  });
}

export function addWaitlist(d: State, f: { name: string; phone: string; lang: Lang; age: number; gender: 'M' | 'F'; testId: string; doctorId: string }) {
  const p = findOrCreatePatient(d, f);
  d.waitlist.push({ id: uid('w'), patientId: p.id, testId: f.testId, doctorId: f.doctorId, status: 'waiting' });
}

export function addDoctor(d: State, f: { name: string; specialty: string; clinic: string; phone: string }) {
  d.doctors.push({ id: uid('d'), ...f });
}

export function markRead(d: State, party: 'patient' | 'doctor', partyId: string) {
  d.messages.forEach((m) => {
    if (m.party === party && m.partyId === partyId) m.read = true;
  });
}
