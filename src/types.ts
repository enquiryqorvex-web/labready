export type Lang = 'en' | 'ta';
export type Category = 'normal' | 'borderline' | 'critical';
export type Day = 'today' | 'tomorrow';

export interface Param {
  key: string;
  name: string;
  nameTa: string;
  unit: string;
  low: number;
  high: number;
  critLow?: number;
  critHigh?: number;
}

export interface Test {
  id: string;
  name: string;
  nameTa: string;
  fasting: boolean;
  prepEn: string;
  prepTa: string;
  params: Param[];
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  clinic: string;
  phone: string;
}

export interface Patient {
  id: string;
  name: string;
  phone: string;
  lang: Lang;
  age: number;
  gender: 'M' | 'F';
}

export type VisitStatus =
  | 'booked'
  | 'prep_sent'
  | 'awaiting_reply'
  | 'ready'
  | 'not_ready'
  | 'collected'
  | 'reported';

export interface Report {
  fileName: string;
  values: Record<string, number>;
  category: Category;
  createdAt: number;
  doctorDeadline?: number;
  doctorConfirmedAt?: number;
  confirmedBy?: 'whatsapp' | 'phone';
  patientReleasedAt?: number;
}

export interface Visit {
  id: string;
  patientId: string;
  doctorId: string;
  testIds: string[];
  day: Day;
  time: string;
  status: VisitStatus;
  note?: string;
  report?: Report;
  createdAt: number;
}

export interface WaitlistEntry {
  id: string;
  patientId: string;
  testId: string;
  doctorId: string;
  status: 'waiting' | 'offered' | 'booked';
  offeredSlot?: { time: string; fromVisitId: string };
}

export interface Message {
  id: string;
  party: 'patient' | 'doctor';
  partyId: string;
  direction: 'out' | 'in';
  text: string;
  at: number;
  attachment?: string;
  urgent?: boolean;
  read?: boolean;
}

export type TemplateKey =
  | 'prep'
  | 'fastingCheck'
  | 'ready'
  | 'notFasting'
  | 'waitlistOffer'
  | 'waitlistBooked'
  | 'criticalNotice'
  | 'criticalRelease'
  | 'borderline'
  | 'normal'
  | 'fallback';

export interface Settings {
  labName: string;
  criticalMinutes: number;
  borderlineHours: number;
}

export interface State {
  settings: Settings;
  tests: Test[];
  doctors: Doctor[];
  patients: Patient[];
  visits: Visit[];
  waitlist: WaitlistEntry[];
  messages: Message[];
  templates: Record<TemplateKey, { en: string; ta: string }>;
  clockOffset: number;
}
