import type { Category, Lang, Param, State, Test, Visit } from '../types';

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);
}

export function fmtNum(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString('en-IN') : String(n);
}

export function fmtRange(p: Param): string {
  return p.low === 0 ? `below ${fmtNum(p.high)}` : `${fmtNum(p.low)}–${fmtNum(p.high)}`;
}

export function fmtRangeTa(p: Param): string {
  return p.low === 0 ? `${fmtNum(p.high)}-க்கு கீழ்` : `${fmtNum(p.low)}–${fmtNum(p.high)}`;
}

export function categorizeValue(p: Param, v: number): Category {
  if ((p.critLow !== undefined && v < p.critLow) || (p.critHigh !== undefined && v > p.critHigh)) return 'critical';
  if (v < p.low || v > p.high) return 'borderline';
  return 'normal';
}

const rank: Record<Category, number> = { normal: 0, borderline: 1, critical: 2 };

export function worst(cats: Category[]): Category {
  return cats.reduce<Category>((a, c) => (rank[c] > rank[a] ? c : a), 'normal');
}

export function paramsFor(state: State, visit: Visit): Param[] {
  return visit.testIds.flatMap((id) => state.tests.find((t) => t.id === id)?.params ?? []);
}

export function categorizeReport(params: Param[], values: Record<string, number>): Category {
  return worst(params.filter((p) => values[p.key] !== undefined).map((p) => categorizeValue(p, values[p.key])));
}

export function testsLabel(state: State, ids: string[], lang: Lang = 'en'): string {
  return ids
    .map((id) => state.tests.find((t) => t.id === id))
    .filter((t): t is Test => !!t)
    .map((t) => (lang === 'ta' ? t.nameTa : t.name))
    .join(' + ');
}

/** Lines describing out-of-range values, for patient (simple) or doctor (clinical) messages. */
export function findings(params: Param[], values: Record<string, number>, audience: 'patient' | 'doctor', lang: Lang = 'en'): string {
  const out = params.filter((p) => values[p.key] !== undefined && categorizeValue(p, values[p.key]) !== 'normal');
  return out
    .map((p) => {
      const v = values[p.key];
      const cat = categorizeValue(p, v);
      const high = v > p.high;
      if (audience === 'doctor') {
        return `${p.name} ${fmtNum(v)} ${p.unit} (${cat === 'critical' ? 'CRITICAL' : high ? 'high' : 'low'}, normal ${fmtRange(p)})`;
      }
      if (lang === 'ta') {
        return `உங்கள் ${p.nameTa} சற்று ${high ? 'அதிகமாக' : 'குறைவாக'} உள்ளது (${fmtNum(v)} ${p.unit}, சாதாரண அளவு ${fmtRangeTa(p)}).`;
      }
      return `Your ${p.name} is a little ${high ? 'high' : 'low'} (${fmtNum(v)} ${p.unit}, normal ${fmtRange(p)}).`;
    })
    .join('\n');
}

export function clockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function slotLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return clockTime(d.getTime());
}

export function minutesLeft(deadline: number, now: number): number {
  return Math.round((deadline - now) / 60000);
}

export function durationLabel(mins: number): string {
  const m = Math.abs(mins);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** Sample values used by the "fill sample" buttons in the report form. */
export function sampleValues(params: Param[], kind: Category): Record<string, number> {
  const vals: Record<string, number> = {};
  params.forEach((p, i) => {
    const mid = p.low === 0 ? Math.round(p.high * 0.75) : +(((p.low + p.high) / 2).toFixed(p.high < 20 ? 1 : 0));
    let v = mid;
    if (kind === 'borderline' && i === 0) {
      v = p.low === 0 || p.critHigh !== undefined ? +(p.high * 1.35).toFixed(p.high < 20 ? 1 : 0) : +(p.low * 0.7).toFixed(1);
      if (p.critHigh !== undefined && v > p.critHigh) v = +(p.high * 1.1).toFixed(1);
      if (p.critLow !== undefined && v < p.critLow) v = +(p.low * 0.9).toFixed(1);
    }
    if (kind === 'critical' && i === 0) {
      if (p.critLow !== undefined) v = +(p.critLow * 0.75).toFixed(p.critLow < 20 ? 1 : 0);
      else if (p.critHigh !== undefined) v = +(p.critHigh * 1.2).toFixed(p.critHigh < 20 ? 1 : 0);
    }
    vals[p.key] = v;
  });
  // Nicer, realistic examples for the main demo tests
  const keys = params.map((p) => p.key).join(',');
  if (kind === 'borderline' && keys.startsWith('fbs')) Object.assign(vals, { fbs: 118, hba1c: 7.9 });
  if (kind === 'critical' && keys.startsWith('hb')) Object.assign(vals, { hb: 11.2, plt: 38000, wbc: 3600 });
  if (kind === 'critical' && keys.startsWith('fbs')) Object.assign(vals, { fbs: 452, hba1c: 11.8 });
  if (kind === 'borderline' && keys.startsWith('hb')) Object.assign(vals, { hb: 10.8, plt: 210000, wbc: 7200 });
  return vals;
}
