import { useEffect, useState, useRef } from 'react';
import { Brain, Smile, Frown, Meh, Quote, Wind, Save, AlertCircle, BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Textarea, Spinner, EmptyState } from '../components/ui';
import { LineChart } from '../components/Charts';
import { randomQuote } from '../lib/data';
import { MoodEntry } from '../lib/types';

const MOODS = [
  { v: 1, label: 'Awful', icon: <Frown size={28} className="text-[var(--c-error-500)]" /> },
  { v: 2, label: 'Low', icon: <Frown size={28} className="text-[var(--c-warning-500)]" /> },
  { v: 3, label: 'Okay', icon: <Meh size={28} className="text-[var(--c-secondary-500)]" /> },
  { v: 4, label: 'Good', icon: <Smile size={28} className="text-[var(--c-primary-500)]" /> },
  { v: 5, label: 'Great', icon: <Smile size={28} className="text-[var(--c-success-500)]" /> },
];

export function MentalWellnessPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [moodValue, setMoodValue] = useState(3);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState(randomQuote());
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'exhale' | 'idle'>('idle');
  const [breathRunning, setBreathRunning] = useState(false);
  const breathTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [breathCount, setBreathCount] = useState(0);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('mood_tracker').select('*').eq('user_id', user.id).order('logged_at', { ascending: true }).limit(30);
    setMoods((data as MoodEntry[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  useEffect(() => () => { if (breathTimer.current) clearInterval(breathTimer.current); }, []);

  const saveMood = async () => {
    if (!user) return;
    setBusy(true);
    await supabase.from('mood_tracker').insert({
      user_id: user.id,
      mood_value: moodValue,
      note: note || null,
    });
    setBusy(false);
    setNote('');
    load();
  };

  const startBreathing = () => {
    if (breathRunning) {
      if (breathTimer.current) clearInterval(breathTimer.current);
      setBreathRunning(false);
      setBreathPhase('idle');
      return;
    }
    setBreathRunning(true);
    let phase: 'inhale' | 'exhale' = 'inhale';
    setBreathPhase(phase);
    setBreathCount(0);
    breathTimer.current = setInterval(() => {
      phase = phase === 'inhale' ? 'exhale' : 'inhale';
      setBreathPhase(phase);
      setBreathCount((c) => c + 1);
    }, 4000);
  };

  const lowStreak = (() => {
    const recent = moods.slice(-5);
    return recent.length >= 5 && recent.every((m) => m.mood_value <= 2);
  })();

  const moodSeries = moods.map((m) => ({ x: new Date(m.logged_at).toLocaleDateString(), y: m.mood_value }));
  const avg = moods.length ? (moods.reduce((s, m) => s + m.mood_value, 0) / moods.length).toFixed(1) : null;

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Mental Wellness" subtitle="Track your mood, journal, and find calm" />

      {lowStreak && (
        <Card className="p-4 mb-6 bg-[var(--c-warning-50)] border-[var(--c-warning-500)]">
          <div className="flex gap-3">
            <AlertCircle className="text-[var(--c-warning-600)] shrink-0" size={20} />
            <div className="text-sm text-[var(--c-warning-600)]">
              <p className="font-semibold">You've been feeling low for a few days.</p>
              <p className="mt-1">It's okay to reach out. If you're struggling, consider talking to someone you trust or a professional. In the US, you can call or text 988 to reach the Suicide & Crisis Lifeline. You're not alone.</p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Brain size={18} /> How are you feeling today?</h3>
          <div className="flex justify-between mb-5">
            {MOODS.map((m) => (
              <button
                key={m.v}
                onClick={() => setMoodValue(m.v)}
                className={`flex flex-col items-center gap-1 p-3 rounded-xl border transition-all ${moodValue === m.v ? 'border-[var(--c-primary-500)] bg-[var(--c-primary-50)] scale-105' : 'border-[var(--border)] hover:bg-[var(--neutral-100)]'}`}
              >
                {m.icon}
                <span className="text-xs font-medium">{m.label}</span>
              </button>
            ))}
          </div>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a journal note (optional)…" />
          <Button onClick={saveMood} disabled={busy} className="mt-3"><Save size={16} /> Log Mood</Button>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Quote size={18} /> Daily Inspiration</h3>
          <div className="bg-gradient-to-br from-[var(--c-primary-50)] to-[var(--c-secondary-50)] rounded-xl p-6 min-h-[140px] flex items-center">
            <p className="text-sm italic text-[var(--text-secondary)]">"{quote}"</p>
          </div>
          <Button variant="ghost" onClick={() => setQuote(randomQuote())} className="mt-3">New Quote</Button>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2"><BookOpen size={18} /> Mood Trend</h3>
            {avg && <span className="text-sm text-[var(--text-muted)]">Avg: <span className="font-bold text-[var(--text-primary)]">{avg}</span>/5</span>}
          </div>
          {moods.length === 0 ? (
            <EmptyState icon={<Brain size={28} />} title="No mood logs yet" />
          ) : (
            <LineChart data={moodSeries} color="var(--c-secondary-500)" label="mood" height={180} />
          )}
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Wind size={18} /> Breathing Exercise</h3>
          <div className="flex flex-col items-center justify-center py-6">
            <div
              className={`w-32 h-32 rounded-full bg-gradient-to-br from-[var(--c-primary-400)] to-[var(--c-secondary-500)] flex items-center justify-center text-white font-semibold transition-transform duration-[4000ms] ease-in-out ${breathPhase === 'inhale' ? 'scale-125' : breathPhase === 'exhale' ? 'scale-90' : 'scale-100'}`}
            >
              {breathPhase === 'idle' ? 'Ready' : breathPhase === 'inhale' ? 'Inhale' : 'Exhale'}
            </div>
            <p className="text-sm text-[var(--text-muted)] mt-4">
              {breathRunning ? `Cycles: ${breathCount}` : '4-second inhale, 4-second exhale'}
            </p>
            <Button variant={breathRunning ? 'danger' : 'primary'} onClick={startBreathing} className="mt-3">
              {breathRunning ? 'Stop' : 'Start Breathing'}
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-6 mt-6">
        <h3 className="font-semibold mb-3">Recent Journal Entries</h3>
        {moods.filter((m) => m.note).length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No journal entries yet.</p>
        ) : (
          <ul className="space-y-3">
            {moods.filter((m) => m.note).slice(-6).reverse().map((m) => (
              <li key={m.mood_id} className="border-l-2 pl-3" style={{ borderColor: m.mood_value >= 4 ? 'var(--c-success-500)' : m.mood_value >= 3 ? 'var(--c-secondary-500)' : 'var(--c-error-500)' }}>
                <p className="text-sm">{m.note}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{new Date(m.logged_at).toLocaleString()} · {MOODS[m.mood_value - 1].label}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
