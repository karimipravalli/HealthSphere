import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, X, Check, Stethoscope } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, EmptyState, Modal } from '../components/ui';
import { Appointment, FamilyMember } from '../lib/types';

export function AppointmentsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ doctor_name: '', purpose: '', appt_date: '', appt_time: '', member_id: '' });

  const load = async () => {
    if (!user) return;
    const [a, m] = await Promise.all([
      supabase.from('appointments').select('*').eq('user_id', user.id).order('appt_date', { ascending: true }),
      supabase.from('family_members').select('*').eq('primary_user_id', user.id),
    ]);
    setAppts((a.data as Appointment[]) ?? []);
    setMembers((m.data as FamilyMember[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const add = async () => {
    if (!user || !form.doctor_name || !form.appt_date) return;
    await supabase.from('appointments').insert({
      user_id: user.id,
      member_id: form.member_id || null,
      doctor_name: form.doctor_name,
      purpose: form.purpose || null,
      appt_date: form.appt_date,
      appt_time: form.appt_time || null,
    });
    await supabase.from('notifications').insert({
      user_id: user.id,
      message: `Appointment scheduled with ${form.doctor_name} on ${form.appt_date}`,
      type: 'appointment',
    });
    setForm({ doctor_name: '', purpose: '', appt_date: '', appt_time: '', member_id: '' });
    setModalOpen(false);
    load();
  };

  const setStatus = async (a: Appointment, status: Appointment['status']) => {
    await supabase.from('appointments').update({ status }).eq('appt_id', a.appt_id);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from('appointments').delete().eq('appt_id', id);
    load();
  };

  if (loading) return <Spinner />;

  const memberName = (id: string | null) => id ? members.find((m) => m.member_id === id)?.name ?? 'Family' : 'Self';
  const upcoming = appts.filter((a) => a.status === 'upcoming');
  const past = appts.filter((a) => a.status !== 'upcoming');

  const statusColor: Record<Appointment['status'], string> = {
    upcoming: 'badge-low',
    completed: 'badge-moderate',
    cancelled: 'badge-high',
  };

  return (
    <div>
      <PageHeader
        title="Appointments"
        subtitle="Track doctor visits and screenings"
        action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Add Appointment</Button>}
      />

      <h3 className="font-semibold mb-3 text-sm text-[var(--text-muted)] uppercase tracking-wide">Upcoming</h3>
      {upcoming.length === 0 ? (
        <Card className="p-8 mb-6">
          <EmptyState icon={<CalendarDays size={32} />} title="No upcoming appointments" />
        </Card>
      ) : (
        <div className="space-y-3 mb-6">
          {upcoming.map((a) => (
            <Card key={a.appt_id} className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[var(--c-secondary-100)] text-[var(--c-secondary-700)] flex items-center justify-center">
                    <Stethoscope size={18} />
                  </div>
                  <div>
                    <p className="font-semibold">{a.doctor_name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {a.purpose ?? ''} · {memberName(a.member_id)} · {new Date(a.appt_date).toLocaleDateString()} {a.appt_time ? `at ${a.appt_time}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setStatus(a, 'completed')} className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--c-success-50)] text-[var(--c-success-700)] hover:bg-[var(--c-success-500)] hover:text-white transition-colors">
                    <Check size={14} className="inline" /> Complete
                  </button>
                  <button onClick={() => setStatus(a, 'cancelled')} className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--c-warning-50)] text-[var(--c-warning-600)]">
                    Cancel
                  </button>
                  <button onClick={() => remove(a.appt_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {past.length > 0 && (
        <>
          <h3 className="font-semibold mb-3 text-sm text-[var(--text-muted)] uppercase tracking-wide">History</h3>
          <div className="space-y-3">
            {past.map((a) => (
              <Card key={a.appt_id} className="p-4 opacity-75">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{a.doctor_name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{a.purpose ?? ''} · {new Date(a.appt_date).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${statusColor[a.status]}`}>{a.status}</span>
                    <button onClick={() => remove(a.appt_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Appointment">
        <div className="space-y-3">
          <div><Label>Doctor Name</Label><Input value={form.doctor_name} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} placeholder="Dr. Smith" /></div>
          <div><Label>Purpose</Label><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Annual check-up" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Date</Label><Input type="date" value={form.appt_date} onChange={(e) => setForm({ ...form, appt_date: e.target.value })} /></div>
            <div><Label>Time</Label><Input type="time" value={form.appt_time} onChange={(e) => setForm({ ...form, appt_time: e.target.value })} /></div>
          </div>
          <div><Label>For</Label>
            <Select value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
              <option value="">Self</option>
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.name}</option>)}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}><X size={16} /> Cancel</Button>
            <Button onClick={add}>Add</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
