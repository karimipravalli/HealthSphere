import { useEffect, useState } from 'react';
import { Users, Plus, Trash2, Syringe, Activity, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner, EmptyState, Modal } from '../components/ui';
import { FamilyMember, VaccinationRecord, HealthRecord } from '../lib/types';

export function FamilyPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [vaccines, setVaccines] = useState<Record<string, VaccinationRecord[]>>({});
  const [scores, setScores] = useState<Record<string, HealthRecord | null>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [vaccineModal, setVaccineModal] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', relation: '', dob: '', gender: 'male' as 'male' | 'female' | 'other', blood_group: '' });
  const [vaccineForm, setVaccineForm] = useState({ vaccine_name: '', date_given: '', next_due_date: '' });

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('family_members').select('*').eq('primary_user_id', user.id).order('created_at', { ascending: false });
    const list = (data as FamilyMember[]) ?? [];
    setMembers(list);
    const vacMap: Record<string, VaccinationRecord[]> = {};
    const scoreMap: Record<string, HealthRecord | null> = {};
    await Promise.all(list.map(async (m) => {
      const [v, h] = await Promise.all([
        supabase.from('vaccination_records').select('*').eq('member_id', m.member_id).order('date_given', { ascending: false }),
        supabase.from('health_records').select('*').eq('member_id', m.member_id).order('recorded_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      vacMap[m.member_id] = (v.data as VaccinationRecord[]) ?? [];
      scoreMap[m.member_id] = (h.data as HealthRecord) ?? null;
    }));
    setVaccines(vacMap);
    setScores(scoreMap);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const addMember = async () => {
    if (!user || !form.name) return;
    await supabase.from('family_members').insert({
      primary_user_id: user.id,
      name: form.name,
      relation: form.relation || null,
      dob: form.dob || null,
      gender: (form.gender || null) as 'male' | 'female' | 'other' | null,
      blood_group: form.blood_group || null,
    });
    setForm({ name: '', relation: '', dob: '', gender: 'male', blood_group: '' });
    setModalOpen(false);
    load();
  };

  const deleteMember = async (id: string) => {
    if (!confirm('Remove this family member and all their records?')) return;
    await supabase.from('family_members').delete().eq('member_id', id);
    load();
  };

  const addVaccine = async () => {
    if (!vaccineModal || !vaccineForm.vaccine_name) return;
    await supabase.from('vaccination_records').insert({
      member_id: vaccineModal,
      vaccine_name: vaccineForm.vaccine_name,
      date_given: vaccineForm.date_given || null,
      next_due_date: vaccineForm.next_due_date || null,
    });
    setVaccineForm({ vaccine_name: '', date_given: '', next_due_date: '' });
    setVaccineModal(null);
    load();
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Family Health Dashboard"
        subtitle="Manage dependents and their health records"
        action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Add Member</Button>}
      />

      {members.length === 0 ? (
        <Card className="p-8">
          <EmptyState icon={<Users size={32} />} title="No family members yet" subtitle="Add your first dependent to start tracking their health" />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {members.map((m) => (
            <Card key={m.member_id} className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[var(--c-primary-500)] to-[var(--c-secondary-600)] flex items-center justify-center text-white font-bold">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold">{m.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{m.relation ?? ''} {m.blood_group ? `· ${m.blood_group}` : ''}</p>
                  </div>
                </div>
                <button onClick={() => deleteMember(m.member_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                  <Trash2 size={16} />
                </button>
              </div>

              {scores[m.member_id] ? (
                <div className="flex items-center gap-3 bg-[var(--neutral-100)] rounded-lg p-3 mb-3">
                  <Activity size={18} className="text-[var(--c-primary-600)]" />
                  <div className="text-sm">
                    <span className="font-semibold">Score: {scores[m.member_id]!.health_score}</span>
                    <span className="text-[var(--text-muted)] ml-2">({scores[m.member_id]!.risk_level})</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] mb-3">No health assessment yet for this member.</p>
              )}

              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <Syringe size={14} /> Vaccinations
                </p>
                <button onClick={() => setVaccineModal(m.member_id)} className="text-xs text-[var(--c-primary-600)] font-medium">+ Add</button>
              </div>
              {(vaccines[m.member_id] ?? []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No vaccinations logged.</p>
              ) : (
                <ul className="space-y-1.5">
                  {(vaccines[m.member_id] ?? []).map((v) => (
                    <li key={v.vaccine_id} className="flex justify-between text-xs bg-[var(--neutral-100)] rounded p-2">
                      <span className="font-medium">{v.vaccine_name}</span>
                      <span className="text-[var(--text-muted)]">
                        {v.date_given ? new Date(v.date_given).toLocaleDateString() : ''}
                        {v.next_due_date ? ` · next: ${new Date(v.next_due_date).toLocaleDateString()}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Family Member">
        <div className="space-y-3">
          <div><Label>Full Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Relation</Label><Input value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="Son, Mother, etc." /></div>
          <div><Label>Date of Birth</Label><Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
          <div><Label>Gender</Label>
            <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'male' | 'female' | 'other' })}>
              <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
            </Select>
          </div>
          <div><Label>Blood Group</Label><Input value={form.blood_group} onChange={(e) => setForm({ ...form, blood_group: e.target.value })} placeholder="O+, A-, etc." /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}><X size={16} /> Cancel</Button>
            <Button onClick={addMember}>Add Member</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!vaccineModal} onClose={() => setVaccineModal(null)} title="Add Vaccination Record">
        <div className="space-y-3">
          <div><Label>Vaccine Name</Label><Input value={vaccineForm.vaccine_name} onChange={(e) => setVaccineForm({ ...vaccineForm, vaccine_name: e.target.value })} placeholder="MMR, Tetanus, etc." /></div>
          <div><Label>Date Given</Label><Input type="date" value={vaccineForm.date_given} onChange={(e) => setVaccineForm({ ...vaccineForm, date_given: e.target.value })} /></div>
          <div><Label>Next Due Date</Label><Input type="date" value={vaccineForm.next_due_date} onChange={(e) => setVaccineForm({ ...vaccineForm, next_due_date: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setVaccineModal(null)}><X size={16} /> Cancel</Button>
            <Button onClick={addVaccine}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
