import { useEffect, useState } from 'react';
import { Activity, Pill, CalendarDays, Brain, TrendingUp, Siren, Carrot, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { PageHeader } from '../components/Layout';
import { Card, Spinner, RiskBadge } from '../components/ui';
import { GaugeChart } from '../components/Charts';
import { quoteOfDay } from '../lib/data';
import { HealthRecord, Appointment, MedicineReminder, MoodEntry } from '../lib/types';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { navigate } = useRouter();
  const [loading, setLoading] = useState(true);
  const [latest, setLatest] = useState<HealthRecord | null>(null);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [meds, setMeds] = useState<MedicineReminder[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const [hr, ap, md, mo] = await Promise.all([
        supabase.from('health_records').select('*').eq('user_id', user.id).order('recorded_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('appointments').select('*').eq('user_id', user.id).eq('status', 'upcoming').order('appt_date', { ascending: true }).limit(3),
        supabase.from('medicine_reminders').select('*').eq('user_id', user.id).eq('active', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('mood_tracker').select('*').eq('user_id', user.id).order('logged_at', { ascending: false }).limit(7),
      ]);
      if (hr.data) setLatest(hr.data as HealthRecord);
      if (ap.data) setAppts(ap.data as Appointment[]);
      if (md.data) setMeds(md.data as MedicineReminder[]);
      if (mo.data) setMoods(mo.data as MoodEntry[]);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Spinner />;

  const firstName = (profile?.name || 'there').split(' ')[0];

  const quickActions = [
    { label: 'New Assessment', icon: <Activity size={20} />, path: '/assessment', color: 'var(--c-primary-600)' },
    { label: 'Nutrition Plan', icon: <Carrot size={20} />, path: '/nutrition', color: 'var(--c-accent-500)' },
    { label: 'Mood Check-in', icon: <Brain size={20} />, path: '/mental', color: 'var(--c-secondary-600)' },
    { label: 'Family', icon: <Users size={20} />, path: '/family', color: 'var(--c-primary-700)' },
    { label: 'Emergency', icon: <Siren size={20} />, path: '/emergency', color: 'var(--c-error-600)' },
    { label: 'Analytics', icon: <TrendingUp size={20} />, path: '/analytics', color: 'var(--c-secondary-500)' },
  ];

  return (
    <div>
      <PageHeader title={`Welcome back, ${firstName}`} subtitle="Here's your health snapshot for today" />

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold">Health Score</h3>
            {latest?.risk_level && <RiskBadge level={latest.risk_level} />}
          </div>
          {latest ? (
            <>
              <GaugeChart value={latest.health_score ?? 0} />
              <p className="text-sm text-[var(--text-muted)] text-center -mt-2">
                Last assessed {new Date(latest.recorded_at).toLocaleDateString()}
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-[var(--text-muted)] mb-3">No assessment yet</p>
              <button onClick={() => navigate('/assessment')} className="btn btn-primary">Take Assessment</button>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {quickActions.map((a) => (
              <button
                key={a.label}
                onClick={() => navigate(a.path)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-[var(--border)] hover:shadow-md transition-all hover:-translate-y-0.5"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: a.color, color: 'white' }}>
                  {a.icon}
                </div>
                <span className="text-sm font-medium">{a.label}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Pill size={18} className="text-[var(--c-primary-600)]" />
            <h3 className="font-semibold">Active Medications</h3>
          </div>
          {meds.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No active reminders.</p>
          ) : (
            <ul className="space-y-2">
              {meds.map((m) => (
                <li key={m.reminder_id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{m.medicine_name}</span>
                  <span className="text-[var(--text-muted)]">{m.time_of_day ?? m.frequency ?? ''}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays size={18} className="text-[var(--c-secondary-600)]" />
            <h3 className="font-semibold">Upcoming Appointments</h3>
          </div>
          {appts.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Nothing scheduled.</p>
          ) : (
            <ul className="space-y-2">
              {appts.map((a) => (
                <li key={a.appt_id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{a.doctor_name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{a.purpose ?? ''}</p>
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {new Date(a.appt_date).toLocaleDateString()}
                    {a.appt_time ? ` · ${a.appt_time}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Brain size={18} className="text-[var(--c-secondary-600)]" />
            <h3 className="font-semibold">Mood This Week</h3>
          </div>
          {moods.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No mood logs yet.</p>
          ) : (
            <div className="flex items-end gap-1.5 h-16">
              {moods.slice().reverse().map((m) => (
                <div
                  key={m.mood_id}
                  className="flex-1 rounded-t-md"
                  style={{
                    height: `${(m.mood_value / 5) * 100}%`,
                    background: m.mood_value >= 4 ? 'var(--c-success-500)' : m.mood_value >= 3 ? 'var(--c-warning-500)' : 'var(--c-error-500)',
                  }}
                  title={`${m.mood_value}/5`}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5 mt-6 bg-gradient-to-r from-[var(--c-primary-50)] to-[var(--c-secondary-50)]">
        <p className="text-sm italic text-[var(--text-secondary)]">"{quoteOfDay()}"</p>
      </Card>
    </div>
  );
}
