import { useEffect, useState } from 'react';
import { Carrot, Sparkles, History, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { generatePlan, NutritionInput } from '../lib/nutritionRules';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, EmptyState } from '../components/ui';
import { NutritionPlan, HealthRecord } from '../lib/types';

export function NutritionPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [latestBmi, setLatestBmi] = useState<number | null>(null);
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [generated, setGenerated] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    dietType: 'veg' as 'veg' | 'non-veg',
    budget: 'medium' as 'low' | 'medium' | 'high',
    condition: 'none',
    age: '30',
  });

  const load = async () => {
    if (!user) return;
    const [hr, pl] = await Promise.all([
      supabase.from('health_records').select('bmi').eq('user_id', user.id).is('member_id', null).order('recorded_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('nutrition_plans').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
    ]);
    if (hr.data) setLatestBmi((hr.data as HealthRecord).bmi ?? null);
    setPlans((pl.data as NutritionPlan[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const generate = async () => {
    if (!user) return;
    setBusy(true);
    const bmi = latestBmi ?? 22; // fallback to normal BMI if no assessment yet
    const input: NutritionInput = {
      bmi,
      age: Number(form.age) || 30,
      dietType: form.dietType,
      budget: form.budget,
      condition: form.condition,
    };
    const planText = generatePlan(input);
    setGenerated(planText);
    await supabase.from('nutrition_plans').insert({
      user_id: user.id,
      diet_type: form.dietType,
      budget_level: form.budget,
      health_condition: form.condition,
      bmi,
      generated_plan: planText,
    });
    setBusy(false);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from('nutrition_plans').delete().eq('plan_id', id);
    load();
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Nutrition Planner" subtitle="Rule-based meal suggestions tailored to your health profile" />

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Sparkles size={18} /> Your Preferences</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Diet Type</Label>
                <Select value={form.dietType} onChange={(e) => setForm({ ...form, dietType: e.target.value as 'veg' | 'non-veg' })}>
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-Vegetarian</option>
                </Select>
              </div>
              <div>
                <Label>Budget</Label>
                <Select value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value as 'low' | 'medium' | 'high' })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </Select>
              </div>
              <div>
                <Label>Age</Label>
                <Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
              </div>
              <div>
                <Label>Health Condition</Label>
                <Select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                  <option value="none">None</option>
                  <option value="diabetic">Diabetic</option>
                  <option value="hypertension">Hypertension</option>
                  <option value="pcos">PCOS</option>
                  <option value="anemia">Anemia</option>
                </Select>
              </div>
            </div>

            <div className="bg-[var(--c-primary-50)] rounded-lg p-3 text-sm">
              <p className="text-xs text-[var(--text-muted)]">Your latest BMI</p>
              <p className="text-xl font-bold text-[var(--c-primary-700)]">{latestBmi ?? '—'}</p>
              {!latestBmi && <p className="text-xs text-[var(--text-muted)] mt-1">Complete a health assessment for personalized plans. Using default BMI 22 for now.</p>}
            </div>

            <Button onClick={generate} disabled={busy} className="w-full">
              <Sparkles size={16} /> {busy ? 'Generating…' : 'Generate Plan'}
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Carrot size={18} /> Your Plan</h3>
          {generated ? (
            <pre className="text-sm whitespace-pre-wrap font-sans text-[var(--text-secondary)] fade-in">{generated}</pre>
          ) : plans[0]?.generated_plan ? (
            <pre className="text-sm whitespace-pre-wrap font-sans text-[var(--text-secondary)]">{plans[0].generated_plan}</pre>
          ) : (
            <EmptyState icon={<Carrot size={28} />} title="No plan yet" subtitle="Set your preferences and generate a plan" />
          )}
        </Card>
      </div>

      {plans.length > 0 && (
        <Card className="p-6 mt-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><History size={18} /> Saved Plans</h3>
          <ul className="space-y-2">
            {plans.map((p) => (
              <li key={p.plan_id} className="flex items-center justify-between text-sm border-b border-[var(--border)] pb-2 last:border-0">
                <span>
                  {p.diet_type} · {p.budget_level} · BMI {p.bmi} · {new Date(p.created_at).toLocaleDateString()}
                </span>
                <button onClick={() => remove(p.plan_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
