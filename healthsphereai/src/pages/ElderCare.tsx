import { useEffect, useState } from 'react';
import { Pill, CalendarDays, Activity, Siren, Volume2, Phone, Stethoscope } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { PageHeader } from '../components/Layout';
import { Card, Button, Spinner, RiskBadge, EmptyState } from '../components/ui';
import { GaugeChart } from '../components/Charts';
import { HealthRecord, MedicineReminder, Appointment, EmergencyContact } from '../lib/types';

export function ElderCarePage() {
  const { user, profile } = useAuth();
  const { navigate } = useRouter();
  const [loading, setLoading] = useState(true);
  const [latest, setLatest] = useState<HealthRecord | null>(null);
  const [meds, setMeds] = useState<MedicineReminder[]>([]);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [speaking, setSpeaking] = useState(false);

  const load = async () => {
    if (!user) return;
    const [hr, md, ap, ec] = await Promise.all([
      supabase.from('health_records').select('*').eq('user_id', user.id).is('member_id', null).order('recorded_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('medicine_reminders').select('*').eq('user_id', user.id).eq('active', true).order('created_at', { ascending: false }),
      supabase.from('appointments').select('*').eq('user_id', user.id).eq('status', 'upcoming').order('appt_date', { ascending: true }).limit(3),
      supabase.from('emergency_contacts').select('*').eq('user_id', user.id).order('is_primary', { ascending: false }),
    ]);
    setLatest((hr.data as HealthRecord) ?? null);
    setMeds((md.data as MedicineReminder[]) ?? []);
    setAppts((ap.data as Appointment[]) ?? []);
    setContacts((ec.data as EmergencyContact[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) {
      alert('Voice not supported in this browser');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const stopSpeak = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const readDashboard = () => {
    const lines: string[] = [];
    lines.push(`Hello ${profile?.name ?? 'there'}. Here is your elder care dashboard.`);
    if (latest) {
      lines.push(`Your latest health score is ${latest.health_score}, risk level ${latest.risk_level}.`);
      lines.push(`Blood pressure: ${latest.bp_systolic} over ${latest.bp_diastolic}.`);
      lines.push(`Blood sugar: ${latest.blood_sugar}.`);
    } else {
      lines.push('No health assessment on record yet.');
    }
    if (meds.length > 0) {
      lines.push(`You have ${meds.length} active medication${meds.length > 1 ? 's' : ''}.`);
      meds.slice(0, 3).forEach((m) => lines.push(`${m.medicine_name}, ${m.dosage ?? ''}, at ${m.time_of_day ?? ''}.`));
    }
    if (appts.length > 0) {
      lines.push(`Next appointment with ${appts[0].doctor_name} on ${new Date(appts[0].appt_date).toLocaleDateString()}.`);
    }
    speak(lines.join(' '));
  };

  if (loading) return <Spinner />;

  return (
    <div className="elder-scale">
      <PageHeader title="Elder Care" subtitle="A simplified, accessible view of your health" />

      <Card className="p-5 mb-6 bg-gradient-to-r from-[var(--c-primary-50)] to-[var(--c-secondary-50)]">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Volume2 size={24} className="text-[var(--c-primary-700)]" />
            <div>
              <p className="font-semibold">Voice Assistant</p>
              <p className="text-sm text-[var(--text-muted)]">Have your dashboard read aloud</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={readDashboard} disabled={speaking}><Volume2 size={16} /> Read Aloud</Button>
            {speaking && <Button variant="ghost" onClick={stopSpeak}>Stop</Button>}
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <Card className="p-6">
          <h3 className="font-semibold mb-2 flex items-center gap-2 text-lg"><Activity size={22} /> Health Score</h3>
          {latest ? (
            <>
              <GaugeChart value={latest.health_score ?? 0} />
              <div className="flex justify-center mt-2">
                <RiskBadge level={latest.risk_level ?? 'Low'} />
              </div>
            </>
          ) : (
            <EmptyState icon={<Activity size={28} />} title="No data" />
          )}
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-lg"><Pill size={22} /> Medicines</h3>
          {meds.length === 0 ? (
            <p className="text-[var(--text-muted)]">No active medicines.</p>
          ) : (
            <ul className="space-y-3">
              {meds.slice(0, 5).map((m) => (
                <li key={m.reminder_id} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[var(--c-primary-100)] text-[var(--c-primary-700)] flex items-center justify-center">
                    <Pill size={18} />
                  </div>
                  <div>
                    <p className="font-semibold">{m.medicine_name}</p>
                    <p className="text-sm text-[var(--text-muted)]">{m.dosage} · {m.time_of_day}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button variant="ghost" onClick={() => navigate('/medicine')} className="mt-3 w-full">Manage Medicines</Button>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-lg"><CalendarDays size={22} /> Next Appointment</h3>
          {appts.length === 0 ? (
            <EmptyState icon={<Stethoscope size={28} />} title="No upcoming visits" />
          ) : (
            <div>
              <p className="text-2xl font-bold text-[var(--c-secondary-700)]">{new Date(appts[0].appt_date).toLocaleDateString()}</p>
              <p className="text-lg">{appts[0].doctor_name}</p>
              <p className="text-sm text-[var(--text-muted)]">{appts[0].purpose}</p>
              {appts[0].appt_time && <p className="text-sm mt-1">Time: {appts[0].appt_time}</p>}
            </div>
          )}
          <Button variant="ghost" onClick={() => navigate('/appointments')} className="mt-3 w-full">All Appointments</Button>
        </Card>
      </div>

      <Card className="p-6 bg-gradient-to-br from-[var(--c-error-50)] to-[var(--c-error-500)]/10">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Siren size={28} className="text-[var(--c-error-600)]" />
            <div>
              <p className="font-bold text-lg">Emergency SOS</p>
              <p className="text-sm text-[var(--text-muted)]">Tap to alert your emergency contacts</p>
            </div>
          </div>
          <Button variant="danger" onClick={() => navigate('/emergency')} className="text-base px-6 py-3">
            <Siren size={20} /> SOS
          </Button>
        </div>
        {contacts.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--border)]">
            <p className="text-sm font-semibold mb-2">Quick Call:</p>
            <div className="flex flex-wrap gap-2">
              {contacts.slice(0, 3).map((c) => (
                <a key={c.contact_id} href={`tel:${c.phone}`} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:shadow-md transition-shadow">
                  <Phone size={16} className="text-[var(--c-primary-600)]" />
                  <span className="text-sm font-medium">{c.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </Card>

      <p className="text-sm text-[var(--text-muted)] mt-4">
        Tip: Toggle "Elder Mode" in the sidebar to enlarge text across the entire app.
      </p>
    </div>
  );
}
