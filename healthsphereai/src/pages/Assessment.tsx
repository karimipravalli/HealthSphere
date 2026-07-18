import { useEffect, useState } from 'react';
import { Activity, Save, History, Lightbulb, TrendingDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { computeHealthScore, bmiCategory } from '../lib/healthEngine';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, RiskBadge, EmptyState } from '../components/ui';
import { GaugeChart } from '../components/Charts';
import { HealthRecord } from '../lib/types';

interface FormState {
  height: string;
  weight: string;
  bp_systolic: string;
  bp_diastolic: string;
  blood_sugar: string;
  sleep_hours: string;
  exercise_minutes: string;
  stress_level: 'low' | 'moderate' | 'high';
  water_intake_ml: string;
  smoking: boolean;
  alcohol: boolean;
}

const EMPTY: FormState = {
  height: '', weight: '', bp_systolic: '', bp_diastolic: '',
  blood_sugar: '', sleep_hours: '', exercise_minutes: '',
  stress_level: 'moderate', water_intake_ml: '', smoking: false, alcohol: false,
};

export function AssessmentPage() {
  const { user, profile } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ReturnType<typeof computeHealthScore> | null>(null);

  const loadHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('health_records')
      .select('*')
      .eq('user_id', user.id)
      .is('member_id', null)
      .order('recorded_at', { ascending: false })
      .limit(10);
    setHistory((data as HealthRecord[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const set = (k: keyof FormState, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const num = (s: string) => (s.trim() === '' ? 0 : Number(s));
    const r = computeHealthScore({
      height: num(form.height),
      weight: num(form.weight),
      bp_systolic: num(form.bp_systolic),
      bp_diastolic: num(form.bp_diastolic),
      blood_sugar: num(form.blood_sugar),
      sleep_hours: num(form.sleep_hours),
      exercise_minutes: num(form.exercise_minutes),
      stress_level: form.stress_level,
      water_intake_ml: num(form.water_intake_ml),
      smoking: form.smoking,
      alcohol: form.alcohol,
    });
    setResult(r);
    setBusy(true);
    await supabase.from('health_records').insert({
      user_id: user.id,
      member_id: null,
      age: profile?.dob ? new Date().getFullYear() - new Date(profile.dob).getFullYear() : null,
      gender: profile?.gender ?? null,
      height: num(form.height) || null,
      weight: num(form.weight) || null,
      bmi: r.bmi,
      bp_systolic: num(form.bp_systolic) || null,
      bp_diastolic: num(form.bp_diastolic) || null,
      blood_sugar: num(form.blood_sugar) || null,
      sleep_hours: num(form.sleep_hours) || null,
      exercise_minutes: num(form.exercise_minutes) || null,
      stress_level: form.stress_level,
      water_intake_ml: num(form.water_intake_ml) || null,
      smoking: form.smoking,
      alcohol: form.alcohol,
      health_score: r.score,
      risk_level: r.risk_level,
    });
    setBusy(false);
    loadHistory();
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="AI Health Assessment" subtitle="Answer a few questions to get your personalized health score and risk level" />
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <form onSubmit={submit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Height (cm)</Label>
                <Input type="number" value={form.height} onChange={(e) => set('height', e.target.value)} required placeholder="170" />
              </div>
              <div>
                <Label>Weight (kg)</Label>
                <Input type="number" value={form.weight} onChange={(e) => set('weight', e.target.value)} required placeholder="65" />
              </div>
              <div>
                <Label>Blood Pressure (Systolic)</Label>
                <Input type="number" value={form.bp_systolic} onChange={(e) => set('bp_systolic', e.target.value)} placeholder="120" />
              </div>
              <div>
                <Label>Blood Pressure (Diastolic)</Label>
                <Input type="number" value={form.bp_diastolic} onChange={(e) => set('bp_diastolic', e.target.value)} placeholder="80" />
              </div>
              <div>
                <Label>Blood Sugar (mg/dL)</Label>
                <Input type="number" value={form.blood_sugar} onChange={(e) => set('blood_sugar', e.target.value)} placeholder="100" />
              </div>
              <div>
                <Label>Sleep (hours)</Label>
                <Input type="number" step="0.1" value={form.sleep_hours} onChange={(e) => set('sleep_hours', e.target.value)} placeholder="7.5" />
              </div>
              <div>
                <Label>Exercise (min/day)</Label>
                <Input type="number" value={form.exercise_minutes} onChange={(e) => set('exercise_minutes', e.target.value)} placeholder="30" />
              </div>
              <div>
                <Label>Water Intake (ml)</Label>
                <Input type="number" value={form.water_intake_ml} onChange={(e) => set('water_intake_ml', e.target.value)} placeholder="2000" />
              </div>
              <div>
                <Label>Stress Level</Label>
                <Select value={form.stress_level} onChange={(e) => set('stress_level', e.target.value as 'low' | 'moderate' | 'high')}>
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </Select>
              </div>
              <div className="flex items-end gap-4">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={form.smoking} onChange={(e) => set('smoking', e.target.checked)} className="w-4 h-4 accent-[var(--c-primary-600)]" />
                  Smoking
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={form.alcohol} onChange={(e) => set('alcohol', e.target.checked)} className="w-4 h-4 accent-[var(--c-primary-600)]" />
                  Alcohol
                </label>
              </div>
            </div>
            <Button type="submit" disabled={busy}>
              <Save size={16} /> {busy ? 'Saving…' : 'Compute & Save'}
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          {result ? (
            <div className="fade-in">
              <GaugeChart value={result.score} />
              <div className="flex justify-center mb-4">
                <RiskBadge level={result.risk_level} />
              </div>
              <div className="text-center mb-3">
                <p className="text-sm text-[var(--text-muted)]">BMI</p>
                <p className="text-xl font-bold">{result.bmi} <span className="text-sm font-normal text-[var(--text-muted)]">({bmiCategory(result.bmi)})</span></p>
              </div>
              {result.deductions.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold mb-2">
                    <TrendingDown size={14} /> Areas to Improve
                  </p>
                  <ul className="space-y-2">
                    {result.deductions.map((d, i) => (
                      <li key={i} className="text-xs bg-[var(--neutral-100)] rounded-lg p-2.5">
                        <div className="flex justify-between mb-0.5">
                          <span className="font-medium">{d.factor}</span>
                          <span className="text-[var(--c-error-600)]">-{d.points}</span>
                        </div>
                        {d.tip && <p className="text-[var(--text-secondary)]">{d.tip}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.deductions.length === 0 && (
                <div className="flex items-center gap-2 text-sm text-[var(--c-success-700)] bg-[var(--c-success-50)] p-3 rounded-lg mt-4">
                  <Lightbulb size={16} /> Excellent! All vitals are in healthy ranges. Keep it up!
                </div>
              )}
            </div>
          ) : (
            <EmptyState icon={<Activity size={32} />} title="Fill the form to see your score" subtitle="Your personalized health assessment will appear here" />
          )}
        </Card>
      </div>

      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 mb-4">
          <History size={18} />
          <h3 className="font-semibold">Assessment History</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState icon={<Activity size={28} />} title="No past assessments" subtitle="Your saved assessments will show here" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--text-muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 pr-4 font-medium">BMI</th>
                  <th className="py-2 pr-4 font-medium">Risk</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.record_id} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2 pr-4">{new Date(h.recorded_at).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 font-semibold">{h.health_score}</td>
                    <td className="py-2 pr-4">{h.bmi ?? '-'}</td>
                    <td className="py-2 pr-4">{h.risk_level && <RiskBadge level={h.risk_level} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
