import { useEffect, useState } from 'react';
import { HeartPulse, Save, Calendar, Baby, AlertTriangle, Droplet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, EmptyState } from '../components/ui';
import { WomensHealthRecord } from '../lib/types';

type Tab = 'period' | 'pregnancy' | 'pcos';

export function WomensWellnessPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('period');
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<WomensHealthRecord[]>([]);
  const [busy, setBusy] = useState(false);

  // Period form
  const [lastPeriod, setLastPeriod] = useState('');
  const [cycleLen, setCycleLen] = useState('28');
  const [flow, setFlow] = useState<'light' | 'medium' | 'heavy'>('medium');

  // Pregnancy
  const [pregWeek, setPregWeek] = useState('');

  // PCOS
  const [pcosSymptoms, setPcosSymptoms] = useState({
    irregular: false,
    weightGain: false,
    acne: false,
    hairThinning: false,
    excessHair: false,
  });
  const [ironLevel, setIronLevel] = useState('');

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('womens_health').select('*').eq('user_id', user.id).order('logged_at', { ascending: false });
    setHistory((data as WomensHealthRecord[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const savePeriod = async () => {
    if (!user || !lastPeriod) return;
    setBusy(true);
    await supabase.from('womens_health').insert({
      user_id: user.id,
      last_period_date: lastPeriod,
      cycle_length: Number(cycleLen) || null,
      flow_intensity: flow,
    });
    setBusy(false);
    setLastPeriod('');
    load();
  };

  const savePregnancy = async () => {
    if (!user || !pregWeek) return;
    setBusy(true);
    await supabase.from('womens_health').insert({
      user_id: user.id,
      pregnancy_week: Number(pregWeek) || null,
    });
    setBusy(false);
    setPregWeek('');
    load();
  };

  const screenPCOS = async () => {
    if (!user) return;
    setBusy(true);
    const score = Object.values(pcosSymptoms).filter(Boolean).length;
    const flag = score >= 3;
    await supabase.from('womens_health').insert({
      user_id: user.id,
      pcos_flag: flag,
      symptoms: `Screening: ${score}/5 symptoms present`,
      iron_level: ironLevel || null,
    });
    setBusy(false);
    load();
  };

  const nextPeriod = () => {
    const recent = history.filter((h) => h.last_period_date && h.cycle_length).slice(0, 3);
    if (recent.length === 0) return null;
    const avgCycle = recent.reduce((s, h) => s + (h.cycle_length ?? 28), 0) / recent.length;
    const last = new Date(recent[0].last_period_date!);
    const next = new Date(last.getTime() + avgCycle * 86400000);
    return next.toLocaleDateString();
  };

  if (loading) return <Spinner />;

  const pcosScore = Object.values(pcosSymptoms).filter(Boolean).length;

  return (
    <div>
      <PageHeader title="Women's Wellness" subtitle="Cycle tracking, pregnancy, and PCOS/anemia screening" />

      <div className="flex bg-[var(--neutral-100)] rounded-lg p-1 mb-6 max-w-md">
        {([['period', 'Period', Calendar], ['pregnancy', 'Pregnancy', Baby], ['pcos', 'PCOS / Iron', AlertTriangle]] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-md transition-colors ${tab === key ? 'bg-[var(--bg-card)] text-[var(--c-primary-700)] shadow-sm' : 'text-[var(--text-muted)]'}`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === 'period' && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Calendar size={18} /> Log Period</h3>
            <div className="space-y-3">
              <div><Label>Last Period Start Date</Label><Input type="date" value={lastPeriod} onChange={(e) => setLastPeriod(e.target.value)} /></div>
              <div><Label>Cycle Length (days)</Label><Input type="number" value={cycleLen} onChange={(e) => setCycleLen(e.target.value)} /></div>
              <div><Label>Flow Intensity</Label>
                <Select value={flow} onChange={(e) => setFlow(e.target.value as 'light' | 'medium' | 'heavy')}>
                  <option value="light">Light</option><option value="medium">Medium</option><option value="heavy">Heavy</option>
                </Select>
              </div>
              <Button onClick={savePeriod} disabled={busy}><Save size={16} /> Save Log</Button>
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><HeartPulse size={18} /> Next Period Prediction</h3>
            {nextPeriod() ? (
              <div className="text-center py-6">
                <p className="text-sm text-[var(--text-muted)]">Predicted next period</p>
                <p className="text-2xl font-bold text-[var(--c-primary-700)] mt-1">{nextPeriod()}</p>
              </div>
            ) : (
              <EmptyState icon={<Calendar size={28} />} title="Not enough data" subtitle="Log at least one period to see predictions" />
            )}
            <p className="text-xs text-[var(--text-muted)] mt-4">Predictions are estimates based on your average cycle. Actual dates may vary.</p>
          </Card>
        </div>
      )}

      {tab === 'pregnancy' && (
        <Card className="p-6 max-w-xl">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Baby size={18} /> Pregnancy Tracking</h3>
          <div className="space-y-3">
            <div><Label>Current Pregnancy Week</Label><Input type="number" min="1" max="42" value={pregWeek} onChange={(e) => setPregWeek(e.target.value)} placeholder="e.g. 16" /></div>
            <Button onClick={savePregnancy} disabled={busy}><Save size={16} /> Update</Button>
          </div>
          <div className="mt-6 bg-[var(--c-primary-50)] rounded-lg p-4 text-sm text-[var(--text-secondary)]">
            <p className="font-semibold mb-1">Tips for a healthy pregnancy:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Attend all prenatal check-ups</li>
              <li>Take folic acid and prenatal vitamins</li>
              <li>Stay active with doctor-approved exercise</li>
              <li>Eat a balanced, nutrient-rich diet</li>
            </ul>
          </div>
        </Card>
      )}

      {tab === 'pcos' && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-2 flex items-center gap-2"><AlertTriangle size={18} /> PCOS Symptom Screener</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">Check any symptoms you've experienced. This is a screening tool, not a diagnosis.</p>
            <div className="space-y-2">
              {(Object.entries(pcosSymptoms) as [string, boolean][]).map(([key, val]) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => setPcosSymptoms({ ...pcosSymptoms, [key]: e.target.checked })}
                    className="w-4 h-4 accent-[var(--c-primary-600)]"
                  />
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                </label>
              ))}
            </div>
            <div className="mt-4">
              <Label>Iron Level (if known)</Label>
              <Input value={ironLevel} onChange={(e) => setIronLevel(e.target.value)} placeholder="e.g. Low, Normal, 12.5 g/dL" />
            </div>
            <Button onClick={screenPCOS} disabled={busy} className="mt-4"><Save size={16} /> Save Screening</Button>
            <div className={`mt-4 p-3 rounded-lg text-sm ${pcosScore >= 3 ? 'bg-[var(--c-warning-50)] text-[var(--c-warning-600)]' : 'bg-[var(--c-success-50)] text-[var(--c-success-700)]'}`}>
              {pcosScore >= 3 ? `${pcosScore}/5 symptoms — consider consulting a doctor for proper evaluation.` : `${pcosScore}/5 symptoms — low risk based on screening.`}
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Droplet size={18} /> Iron Deficiency Check</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-3">Common signs of low iron include fatigue, pale skin, and dizziness. If you experience these, ask your doctor for a ferritin test.</p>
            <div className="bg-[var(--c-accent-50)] rounded-lg p-4 text-xs text-[var(--text-secondary)]">
              <p className="font-semibold mb-1">Iron-rich foods:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Leafy greens (spinach, kale)</li>
                <li>Lentils, beans, tofu</li>
                <li>Lean red meat, poultry, fish</li>
                <li>Fortified cereals and grains</li>
              </ul>
              <p className="mt-2">Pair with vitamin C (citrus, peppers) for better absorption.</p>
            </div>
          </Card>
        </div>
      )}

      <Card className="p-6 mt-6">
        <h3 className="font-semibold mb-3">Recent Logs</h3>
        {history.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No entries yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {history.slice(0, 8).map((h) => (
              <li key={h.record_id} className="flex justify-between border-b border-[var(--border)] pb-2 last:border-0">
                <span>
                  {h.last_period_date ? `Period: ${new Date(h.last_period_date).toLocaleDateString()}` : ''}
                  {h.pregnancy_week ? `Pregnancy week ${h.pregnancy_week}` : ''}
                  {h.pcos_flag !== null && h.pcos_flag && h.last_period_date === null && h.pregnancy_week === null ? `PCOS screening: ${h.symptoms ?? ''}` : ''}
                </span>
                <span className="text-[var(--text-muted)] text-xs">{new Date(h.logged_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="text-xs text-[var(--text-muted)] mt-4 italic">
        Disclaimer: This module provides general information only and is not a medical diagnosis. Always consult a qualified healthcare provider.
      </p>
    </div>
  );
}
