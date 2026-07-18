import { useEffect, useState, useMemo } from 'react';
import { BarChart3, TrendingUp, Activity, Brain, Droplet, HeartPulse } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Spinner, EmptyState } from '../components/ui';
import { LineChart, BarChart, GaugeChart } from '../components/Charts';
import { HealthRecord, MoodEntry } from '../lib/types';

interface Pt { x: string; y: number; }

export function AnalyticsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const [hr, mo] = await Promise.all([
        supabase.from('health_records').select('*').eq('user_id', user.id).is('member_id', null).order('recorded_at', { ascending: true }),
        supabase.from('mood_tracker').select('*').eq('user_id', user.id).order('logged_at', { ascending: true }).limit(60),
      ]);
      setRecords((hr.data as HealthRecord[]) ?? []);
      setMoods((mo.data as MoodEntry[]) ?? []);
      setLoading(false);
    })();
  }, [user]);

  const weightSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.weight ?? 0 })), [records]);
  const bmiSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.bmi ?? 0 })), [records]);
  const scoreSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.health_score ?? 0 })), [records]);
  const sleepSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.sleep_hours ?? 0 })), [records]);
  const exerciseSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.exercise_minutes ?? 0 })), [records]);
  const waterSeries = useMemo<Pt[]>(() => records.map((r) => ({ x: new Date(r.recorded_at).toLocaleDateString(), y: r.water_intake_ml ?? 0 })), [records]);
  const moodSeries = useMemo<Pt[]>(() => moods.map((m) => ({ x: new Date(m.logged_at).toLocaleDateString(), y: m.mood_value })), [moods]);
  const latest = records[records.length - 1];

  if (loading) return <Spinner />;

  const hasData = records.length > 0;

  return (
    <div>
      <PageHeader title="Health Analytics" subtitle="Visualize your trends across all modules" />

      {!hasData ? (
        <Card className="p-8">
          <EmptyState icon={<BarChart3 size={32} />} title="No data to analyze yet" subtitle="Complete a health assessment to start seeing your trends here" />
        </Card>
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-6 mb-6">
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Activity size={16} className="text-[var(--c-primary-600)]" />
                <h3 className="font-semibold text-sm">Current Health Score</h3>
              </div>
              <GaugeChart value={latest?.health_score ?? 0} />
            </Card>
            <Card className="p-5 lg:col-span-2">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={16} className="text-[var(--c-primary-600)]" />
                <h3 className="font-semibold text-sm">Health Score Trend</h3>
              </div>
              <LineChart data={scoreSeries} color="var(--c-primary-600)" label="score" />
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <HeartPulse size={16} className="text-[var(--c-secondary-600)]" />
                <h3 className="font-semibold text-sm">Weight Trend (kg)</h3>
              </div>
              <LineChart data={weightSeries} color="var(--c-secondary-600)" label="weight" />
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Activity size={16} className="text-[var(--c-accent-500)]" />
                <h3 className="font-semibold text-sm">BMI Trend</h3>
              </div>
              <LineChart data={bmiSeries} color="var(--c-accent-500)" label="bmi" />
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Brain size={16} className="text-[var(--c-secondary-500)]" />
                <h3 className="font-semibold text-sm">Mood Trend (1-5)</h3>
              </div>
              <LineChart data={moodSeries} color="var(--c-secondary-500)" label="mood" />
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Droplet size={16} className="text-[var(--c-secondary-400)]" />
                <h3 className="font-semibold text-sm">Water Intake (ml)</h3>
              </div>
              <BarChart data={waterSeries} color="var(--c-secondary-400)" />
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Activity size={16} className="text-[var(--c-primary-500)]" />
                <h3 className="font-semibold text-sm">Sleep vs Exercise</h3>
              </div>
              <LineChart data={sleepSeries} color="var(--c-primary-500)" label="sleep" />
              <p className="text-xs text-[var(--text-muted)] mt-2">Sleep hours shown above. Exercise minutes (recent: {exerciseSeries[exerciseSeries.length - 1]?.y ?? 0}m) plotted separately.</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={16} className="text-[var(--c-accent-500)]" />
                <h3 className="font-semibold text-sm">Exercise Minutes</h3>
              </div>
              <BarChart data={exerciseSeries} color="var(--c-accent-500)" />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
