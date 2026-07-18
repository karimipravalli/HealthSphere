import { useEffect, useState } from 'react';
import { Pill, Plus, Trash2, Bell, X, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, EmptyState, Modal } from '../components/ui';
import { MedicineReminder, Notification, FamilyMember } from '../lib/types';

export function MedicinePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState<MedicineReminder[]>([]);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    medicine_name: '', dosage: '', frequency: 'Daily',
    time_of_day: '08:00', start_date: '', end_date: '', member_id: '',
  });

  const load = async () => {
    if (!user) return;
    const [r, n, m] = await Promise.all([
      supabase.from('medicine_reminders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('family_members').select('*').eq('primary_user_id', user.id),
    ]);
    setReminders((r.data as MedicineReminder[]) ?? []);
    setNotifs((n.data as Notification[]) ?? []);
    setMembers((m.data as FamilyMember[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const add = async () => {
    if (!user || !form.medicine_name) return;
    await supabase.from('medicine_reminders').insert({
      user_id: user.id,
      member_id: form.member_id || null,
      medicine_name: form.medicine_name,
      dosage: form.dosage || null,
      frequency: form.frequency || null,
      time_of_day: form.time_of_day || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    });
    await supabase.from('notifications').insert({
      user_id: user.id,
      message: `New reminder: ${form.medicine_name} ${form.frequency ?? ''} at ${form.time_of_day ?? ''}`,
      type: 'medicine',
    });
    setForm({ medicine_name: '', dosage: '', frequency: 'Daily', time_of_day: '08:00', start_date: '', end_date: '', member_id: '' });
    setModalOpen(false);
    load();
  };

  const toggle = async (r: MedicineReminder) => {
    await supabase.from('medicine_reminders').update({ active: !r.active }).eq('reminder_id', r.reminder_id);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from('medicine_reminders').delete().eq('reminder_id', id);
    load();
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('notif_id', id);
    load();
  };

  if (loading) return <Spinner />;

  const memberName = (id: string | null) => id ? members.find((m) => m.member_id === id)?.name ?? 'Family' : 'Self';

  return (
    <div>
      <PageHeader
        title="Medicine Reminders"
        subtitle="Track medications for yourself and family"
        action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Add Reminder</Button>}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {reminders.length === 0 ? (
            <Card className="p-8">
              <EmptyState icon={<Pill size={32} />} title="No reminders yet" subtitle="Add your first medication reminder" />
            </Card>
          ) : (
            reminders.map((r) => (
              <Card key={r.reminder_id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${r.active ? 'bg-[var(--c-primary-100)] text-[var(--c-primary-700)]' : 'bg-[var(--neutral-100)] text-[var(--text-muted)]'}`}>
                      <Pill size={18} />
                    </div>
                    <div>
                      <p className="font-semibold">{r.medicine_name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {memberName(r.member_id)} · {r.dosage ?? ''} · {r.frequency ?? ''} · {r.time_of_day ?? ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggle(r)} className={`px-2.5 py-1 rounded-md text-xs font-medium ${r.active ? 'bg-[var(--c-success-50)] text-[var(--c-success-700)]' : 'bg-[var(--neutral-100)] text-[var(--text-muted)]'}`}>
                      {r.active ? 'Active' : 'Paused'}
                    </button>
                    <button onClick={() => remove(r.reminder_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        <Card className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Bell size={16} /> Notifications</h3>
          {notifs.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No notifications.</p>
          ) : (
            <ul className="space-y-2">
              {notifs.map((n) => (
                <li key={n.notif_id} className={`flex items-start gap-2 text-xs p-2 rounded-lg ${n.is_read ? 'bg-[var(--neutral-100)] text-[var(--text-muted)]' : 'bg-[var(--c-primary-50)] text-[var(--text-primary)]'}`}>
                  <span className="flex-1">{n.message}</span>
                  {!n.is_read && (
                    <button onClick={() => markRead(n.notif_id)} className="text-[var(--c-primary-600)]">
                      <Check size={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Medicine Reminder">
        <div className="space-y-3">
          <div><Label>Medicine Name</Label><Input value={form.medicine_name} onChange={(e) => setForm({ ...form, medicine_name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Dosage</Label><Input value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="500mg" /></div>
            <div><Label>For</Label>
              <Select value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
                <option value="">Self</option>
                {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.name}</option>)}
              </Select>
            </div>
            <div><Label>Frequency</Label>
              <Select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                <option>Daily</option><option>Twice daily</option><option>Weekly</option><option>As needed</option>
              </Select>
            </div>
            <div><Label>Time</Label><Input type="time" value={form.time_of_day} onChange={(e) => setForm({ ...form, time_of_day: e.target.value })} /></div>
            <div><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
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
