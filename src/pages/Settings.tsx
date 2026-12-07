import { useState } from 'react';
import { Building2, Ruler, ClipboardList, MessageSquareText, Timer } from 'lucide-react';
import { useStore } from '../store';
import type { Param, TemplateKey } from '../types';
import { templateLabels } from '../data/templates';
import { Badge, Card, CardHeader, Field, inputCls, cx } from '../components/ui';

export default function SettingsPage() {
  const { state, act } = useStore();
  const [testId, setTestId] = useState(state.tests[0].id);
  const test = state.tests.find((t) => t.id === testId)!;

  const setParam = (key: string, field: keyof Param, raw: string) =>
    act((d) => {
      const p = d.tests.find((t) => t.id === testId)!.params.find((x) => x.key === key)!;
      const n = raw === '' ? undefined : Number(raw);
      if (field === 'critLow' || field === 'critHigh') (p as Param)[field] = n;
      else if (n !== undefined && !isNaN(n)) (p[field] as number) = n;
    });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Changes save automatically and are used for every new message and report.</p>
      </div>

      <Card>
        <CardHeader icon={<Building2 size={18} />} title="Lab and safety limits" />
        <div className="grid gap-4 px-5 py-4 sm:grid-cols-3">
          <Field label="Lab name">
            <input className={inputCls} value={state.settings.labName} onChange={(e) => act((d) => void (d.settings.labName = e.target.value))} />
          </Field>
          <Field label="Critical: doctor must reply within (minutes)" hint="After this, the report flashes red and staff call the doctor.">
            <input
              type="number"
              min={1}
              className={inputCls}
              value={state.settings.criticalMinutes}
              onChange={(e) => act((d) => void (d.settings.criticalMinutes = Math.max(1, Number(e.target.value) || 1)))}
            />
          </Field>
          <Field label="Borderline: doctor should reply within (hours)" hint="After this, staff follow up with the doctor.">
            <input
              type="number"
              min={1}
              className={inputCls}
              value={state.settings.borderlineHours}
              onChange={(e) => act((d) => void (d.settings.borderlineHours = Math.max(1, Number(e.target.value) || 1)))}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<Ruler size={18} />}
          title="Tests: prep rules and normal ranges"
          subtitle="Values outside the normal range are Borderline; beyond the critical limit they are Critical"
          right={
            <select aria-label="Choose test" className={cx(inputCls, 'w-auto')} value={testId} onChange={(e) => setTestId(e.target.value)}>
              {state.tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          }
        />
        <div className="space-y-4 px-5 py-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="accent-brand-700"
              checked={test.fasting}
              onChange={(e) => act((d) => void (d.tests.find((t) => t.id === testId)!.fasting = e.target.checked))}
            />
            Fasting test (sends the morning “still fasting?” check)
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Prep rule — English">
              <textarea
                rows={3}
                className={inputCls}
                value={test.prepEn}
                onChange={(e) => act((d) => void (d.tests.find((t) => t.id === testId)!.prepEn = e.target.value))}
              />
            </Field>
            <Field label="Prep rule — தமிழ்">
              <textarea
                rows={3}
                className={inputCls}
                value={test.prepTa}
                onChange={(e) => act((d) => void (d.tests.find((t) => t.id === testId)!.prepTa = e.target.value))}
              />
            </Field>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs text-slate-500">
                  <th className="px-3 py-2 font-medium">Value</th>
                  <th className="px-3 py-2 font-medium">Unit</th>
                  <th className="px-3 py-2 font-medium">Normal low</th>
                  <th className="px-3 py-2 font-medium">Normal high</th>
                  <th className="px-3 py-2 font-medium">Critical below</th>
                  <th className="px-3 py-2 font-medium">Critical above</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {test.params.map((p) => (
                  <tr key={p.key}>
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2 text-slate-500">{p.unit}</td>
                    {(['low', 'high', 'critLow', 'critHigh'] as const).map((f) => (
                      <td key={f} className="px-3 py-2">
                        <input
                          aria-label={`${p.name} ${f}`}
                          type="number"
                          className={cx(inputCls, 'w-28 py-1.5')}
                          value={p[f] ?? ''}
                          placeholder="—"
                          onChange={(e) => setParam(p.key, f, e.target.value)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            <ClipboardList size={12} className="mr-1 inline" />
            Demo ranges are typical adult values. Each lab should set its own ranges before real use.
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<MessageSquareText size={18} />}
          title="Patient message wording"
          subtitle="Words in {curly brackets} are filled in automatically: {name}, {tests}, {time}, {day}, {doctor}, {lab}, {prep}, {findings}"
        />
        <div className="divide-y divide-slate-100">
          {(Object.keys(state.templates) as TemplateKey[]).map((k) => (
            <div key={k} className="px-5 py-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                {templateLabels[k]}
                {(k === 'criticalRelease' || k === 'borderline') && (
                  <Badge tone="amber">
                    <Timer size={11} /> after doctor OK
                  </Badge>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <textarea
                  aria-label={`${templateLabels[k]} English`}
                  rows={3}
                  className={inputCls}
                  value={state.templates[k].en}
                  onChange={(e) => act((d) => void (d.templates[k].en = e.target.value))}
                />
                <textarea
                  aria-label={`${templateLabels[k]} Tamil`}
                  rows={3}
                  className={inputCls}
                  value={state.templates[k].ta}
                  onChange={(e) => act((d) => void (d.templates[k].ta = e.target.value))}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
