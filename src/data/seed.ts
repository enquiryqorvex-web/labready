import type { State, Test, Doctor, Patient, Visit, WaitlistEntry, Message } from '../types';
import { defaultTemplates } from './templates';

// All people, phone numbers and the lab are fictional demo data.

export const seedTests: Test[] = [
  {
    id: 'fbs',
    name: 'Fasting Blood Sugar + HbA1c',
    nameTa: 'வெறும் வயிற்று சர்க்கரை + HbA1c',
    fasting: true,
    prepEn: 'Please do not eat or drink anything except plain water after 10 PM tonight. No tea, coffee or milk in the morning.',
    prepTa: 'இன்று இரவு 10 மணிக்குப் பிறகு தண்ணீர் தவிர எதுவும் உண்ணவோ குடிக்கவோ வேண்டாம். காலையில் டீ, காபி, பால் வேண்டாம்.',
    params: [
      { key: 'fbs', name: 'Fasting glucose', nameTa: 'வெறும் வயிற்று சர்க்கரை', unit: 'mg/dL', low: 70, high: 99, critLow: 50, critHigh: 400 },
      { key: 'hba1c', name: 'HbA1c', nameTa: 'HbA1c', unit: '%', low: 4, high: 5.6, critHigh: 14 },
    ],
  },
  {
    id: 'lipid',
    name: 'Lipid Profile',
    nameTa: 'கொழுப்பு பரிசோதனை',
    fasting: true,
    prepEn: 'Please fast for 12 hours before the test (only plain water). Avoid oily food and alcohol tonight.',
    prepTa: 'பரிசோதனைக்கு முன் 12 மணி நேரம் தண்ணீர் தவிர எதுவும் உண்ண வேண்டாம். இன்று இரவு எண்ணெய் உணவு மற்றும் மது தவிர்க்கவும்.',
    params: [
      { key: 'chol', name: 'Total cholesterol', nameTa: 'மொத்த கொழுப்பு', unit: 'mg/dL', low: 0, high: 200 },
      { key: 'ldl', name: 'LDL cholesterol', nameTa: 'LDL கொழுப்பு', unit: 'mg/dL', low: 0, high: 130 },
      { key: 'tg', name: 'Triglycerides', nameTa: 'ட்ரைகிளிசரைடு', unit: 'mg/dL', low: 0, high: 150, critHigh: 1000 },
    ],
  },
  {
    id: 'cbc',
    name: 'Complete Blood Count',
    nameTa: 'முழு இரத்த பரிசோதனை',
    fasting: false,
    prepEn: 'No fasting needed. Please drink water and bring any old reports.',
    prepTa: 'வெறும் வயிறு தேவையில்லை. தண்ணீர் குடித்து, பழைய அறிக்கைகளைக் கொண்டு வரவும்.',
    params: [
      { key: 'hb', name: 'Haemoglobin', nameTa: 'ஹீமோகுளோபின்', unit: 'g/dL', low: 12, high: 16, critLow: 7, critHigh: 20 },
      { key: 'plt', name: 'Platelets', nameTa: 'பிளேட்லெட்', unit: '/µL', low: 150000, high: 450000, critLow: 50000, critHigh: 1000000 },
      { key: 'wbc', name: 'WBC count', nameTa: 'வெள்ளை அணுக்கள்', unit: '/µL', low: 4000, high: 11000, critLow: 2000, critHigh: 30000 },
    ],
  },
  {
    id: 'vitd',
    name: 'Vitamin D',
    nameTa: 'வைட்டமின் D',
    fasting: false,
    prepEn: 'No fasting needed.',
    prepTa: 'வெறும் வயிறு தேவையில்லை.',
    params: [{ key: 'vitd', name: 'Vitamin D (25-OH)', nameTa: 'வைட்டமின் D', unit: 'ng/mL', low: 30, high: 100, critHigh: 150 }],
  },
  {
    id: 'tsh',
    name: 'Thyroid (TSH)',
    nameTa: 'தைராய்டு (TSH)',
    fasting: false,
    prepEn: 'No fasting needed. If you take thyroid tablets, take them after the blood test.',
    prepTa: 'வெறும் வயிறு தேவையில்லை. தைராய்டு மாத்திரை சாப்பிடுபவர்கள் இரத்த பரிசோதனைக்குப் பிறகு சாப்பிடவும்.',
    params: [{ key: 'tsh', name: 'TSH', nameTa: 'TSH', unit: 'mIU/L', low: 0.4, high: 4.2, critHigh: 50 }],
  },
];

export const seedDoctors: Doctor[] = [
  { id: 'd1', name: 'Dr. R. Senthil Kumar', specialty: 'Diabetology', clinic: 'Senthil Diabetes Care, RS Puram', phone: '+91 98940 10001' },
  { id: 'd2', name: 'Dr. Kavitha Ramesh', specialty: 'General Medicine', clinic: 'Kavitha Clinic, Saibaba Colony', phone: '+91 98940 10002' },
  { id: 'd3', name: 'Dr. K. Arun Prakash', specialty: 'Cardiology', clinic: 'Heartline Clinic, Gandhipuram', phone: '+91 98940 10003' },
];

export const seedPatients: Patient[] = [
  { id: 'p1', name: 'Priya Ramasamy', phone: '+91 90030 20001', lang: 'ta', age: 52, gender: 'F' },
  { id: 'p2', name: 'Karthik Subramanian', phone: '+91 90030 20002', lang: 'en', age: 45, gender: 'M' },
  { id: 'p3', name: 'Lakshmi Narayanan', phone: '+91 90030 20003', lang: 'ta', age: 61, gender: 'F' },
  { id: 'p4', name: 'Meena Krishnan', phone: '+91 90030 20004', lang: 'en', age: 38, gender: 'F' },
  { id: 'p5', name: 'Sneha Venkatesh', phone: '+91 90030 20005', lang: 'en', age: 29, gender: 'F' },
  { id: 'p6', name: 'Ravi Chandran', phone: '+91 90030 20006', lang: 'ta', age: 56, gender: 'M' },
  { id: 'p7', name: 'Anitha Murugan', phone: '+91 90030 20007', lang: 'en', age: 34, gender: 'F' },
  { id: 'p8', name: 'Gokul Raj', phone: '+91 90030 20008', lang: 'ta', age: 47, gender: 'M' },
  { id: 'p9', name: 'Divya Sundar', phone: '+91 90030 20009', lang: 'en', age: 41, gender: 'F' },
];

export function makeSeed(): State {
  const now = Date.now();
  const visits: Visit[] = [
    { id: 'v1', patientId: 'p1', doctorId: 'd1', testIds: ['fbs'], day: 'today', time: '07:30', status: 'booked', createdAt: now },
    { id: 'v2', patientId: 'p2', doctorId: 'd3', testIds: ['lipid'], day: 'today', time: '07:45', status: 'booked', createdAt: now },
    { id: 'v3', patientId: 'p3', doctorId: 'd2', testIds: ['cbc'], day: 'today', time: '08:00', status: 'booked', createdAt: now },
    { id: 'v4', patientId: 'p4', doctorId: 'd2', testIds: ['vitd', 'tsh'], day: 'today', time: '08:30', status: 'booked', createdAt: now },
    { id: 'v5', patientId: 'p5', doctorId: 'd3', testIds: ['cbc'], day: 'today', time: '07:00', status: 'collected', note: 'Sample collected at 07:05', createdAt: now },
    { id: 'v6', patientId: 'p6', doctorId: 'd1', testIds: ['fbs'], day: 'today', time: '07:15', status: 'collected', note: 'Sample collected at 07:20', createdAt: now },
    {
      id: 'v7',
      patientId: 'p7',
      doctorId: 'd2',
      testIds: ['tsh'],
      day: 'today',
      time: '06:45',
      status: 'reported',
      createdAt: now,
      report: {
        fileName: 'Report_Anitha_Murugan.pdf',
        values: { tsh: 2.1 },
        category: 'normal',
        createdAt: now - 40 * 60000,
        patientReleasedAt: now - 40 * 60000,
      },
    },
  ];

  const waitlist: WaitlistEntry[] = [
    { id: 'w1', patientId: 'p8', testId: 'fbs', doctorId: 'd1', status: 'waiting' },
    { id: 'w2', patientId: 'p9', testId: 'lipid', doctorId: 'd3', status: 'waiting' },
  ];

  const messages: Message[] = [
    {
      id: 'm-seed-1',
      party: 'doctor',
      partyId: 'd2',
      direction: 'out',
      text: 'Sunrise Diagnostics: Normal report for Anitha Murugan (34F), Thyroid (TSH). All values within range. Report attached.',
      attachment: 'Report_Anitha_Murugan.pdf',
      at: now - 40 * 60000,
      read: true,
    },
    {
      id: 'm-seed-2',
      party: 'patient',
      partyId: 'p7',
      direction: 'out',
      text: 'Hi Anitha Murugan, your report from Sunrise Diagnostics is ready. All values are within the normal range. Report attached.',
      attachment: 'Report_Anitha_Murugan.pdf',
      at: now - 40 * 60000,
      read: true,
    },
  ];

  return {
    settings: { labName: 'Sunrise Diagnostics', criticalMinutes: 30, borderlineHours: 4 },
    tests: seedTests,
    doctors: seedDoctors,
    patients: seedPatients,
    visits,
    waitlist,
    messages,
    templates: structuredClone(defaultTemplates),
    clockOffset: 0,
  };
}
