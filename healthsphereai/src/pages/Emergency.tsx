import { useEffect, useState } from 'react';
import { Siren, Plus, Trash2, Phone, X, Heart, Brain, Flame, Wind, Droplet, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Label, Spinner, EmptyState, Modal } from '../components/ui';
import { FIRST_AID_GUIDES, FirstAidGuide } from '../lib/data';
import { EmergencyContact } from '../lib/types';

const ICONS: Record<string, React.ReactNode> = {
  heart: <Heart size={22} />,
  brain: <Brain size={22} />,
  flame: <Flame size={22} />,
  wind: <Wind size={22} />,
  droplet: <Droplet size={22} />,
};

export function EmergencyPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', relation: '', phone: '', is_primary: false });
  const [sosModal, setSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [activeGuide, setActiveGuide] = useState<FirstAidGuide | null>(null);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('emergency_contacts').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setContacts((data as EmergencyContact[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const add = async () => {
    if (!user || !form.name || !form.phone) return;
    await supabase.from('emergency_contacts').insert({
      user_id: user.id,
      name: form.name,
      relation: form.relation || null,
      phone: form.phone,
      is_primary: form.is_primary,
    });
    setForm({ name: '', relation: '', phone: '', is_primary: false });
    setModalOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from('emergency_contacts').delete().eq('contact_id', id);
    load();
  };

  const triggerSOS = async () => {
    if (!user) return;
    await supabase.from('sos_events').insert({ user_id: user.id });
    await supabase.from('notifications').insert({
      user_id: user.id,
      message: 'SOS alert triggered. Emergency contacts have been notified.',
      type: 'sos',
    });
    setSosSent(true);
    setTimeout(() => { setSosSent(false); setSosModal(false); }, 3000);
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Emergency Assistance" subtitle="SOS alerts, emergency contacts, and first-aid guides" />

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <Card className="p-6 lg:col-span-1 bg-gradient-to-br from-[var(--c-error-50)] to-[var(--c-error-500)]/10">
          <h3 className="font-semibold mb-2 flex items-center gap-2 text-[var(--c-error-600)]"><Siren size={20} /> SOS Alert</h3>
          <p className="text-sm text-[var(--text-secondary)] mb-4">Trigger an emergency alert. Your emergency contacts will be displayed for immediate contact.</p>
          <button
            onClick={() => setSosModal(true)}
            className="w-full py-4 rounded-xl bg-[var(--c-error-600)] text-white font-bold text-lg pulse-ring hover:bg-[var(--c-error-500)] transition-colors"
          >
            Send SOS
          </button>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2"><Phone size={18} /> Emergency Contacts</h3>
            <Button onClick={() => setModalOpen(true)}><Plus size={16} /> Add</Button>
          </div>
          {contacts.length === 0 ? (
            <EmptyState icon={<Phone size={28} />} title="No contacts saved" subtitle="Add trusted people to notify in an emergency" />
          ) : (
            <ul className="space-y-2">
              {contacts.map((c) => (
                <li key={c.contact_id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--neutral-100)]">
                  <div>
                    <p className="font-semibold text-sm flex items-center gap-2">
                      {c.name}
                      {c.is_primary && <span className="badge badge-low">Primary</span>}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{c.relation ?? ''} · {c.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={`tel:${c.phone}`} className="w-8 h-8 rounded-full bg-[var(--c-primary-100)] text-[var(--c-primary-700)] flex items-center justify-center">
                      <Phone size={14} />
                    </a>
                    <button onClick={() => remove(c.contact_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)]">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <h3 className="font-semibold mb-3 flex items-center gap-2"><AlertTriangle size={18} /> First-Aid Guides</h3>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FIRST_AID_GUIDES.map((g) => (
          <button key={g.id} onClick={() => setActiveGuide(g)} className="card p-5 text-left card-hover">
            <div className="w-11 h-11 rounded-lg bg-[var(--c-error-50)] text-[var(--c-error-600)] flex items-center justify-center mb-3">
              {ICONS[g.icon] ?? <Heart size={22} />}
            </div>
            <p className="font-semibold">{g.title}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">{g.summary}</p>
          </button>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Emergency Contact">
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Relation</Label><Input value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="Spouse, Parent, etc." /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 0100" /></div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_primary} onChange={(e) => setForm({ ...form, is_primary: e.target.checked })} className="w-4 h-4 accent-[var(--c-primary-600)]" />
            Mark as primary contact
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}><X size={16} /> Cancel</Button>
            <Button onClick={add}>Add</Button>
          </div>
        </div>
      </Modal>

      <Modal open={sosModal} onClose={() => setSosModal(false)} title="Confirm SOS Alert">
        {sosSent ? (
          <div className="text-center py-4">
            <CheckCircle2 size={48} className="mx-auto text-[var(--c-success-500)] mb-3" />
            <p className="font-semibold">SOS sent successfully</p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Your emergency contacts have been notified.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Are you sure you want to trigger an SOS alert? This will log an emergency event and display your contacts for immediate notification.
            </p>
            {contacts.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">WILL NOTIFY:</p>
                <ul className="space-y-1">
                  {contacts.map((c) => (
                    <li key={c.contact_id} className="text-sm flex justify-between bg-[var(--neutral-100)] p-2 rounded">
                      <span>{c.name} {c.relation ? `(${c.relation})` : ''}</span>
                      <span className="font-medium">{c.phone}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSosModal(false)}>Cancel</Button>
              <Button variant="danger" onClick={triggerSOS}><Siren size={16} /> Confirm SOS</Button>
            </div>
          </>
        )}
      </Modal>

      {activeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setActiveGuide(null)}>
          <div className="card w-full max-w-lg p-6 fade-in max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-[var(--c-error-50)] text-[var(--c-error-600)] flex items-center justify-center">
                  {ICONS[activeGuide.icon] ?? <Heart size={22} />}
                </div>
                <h3 className="text-lg font-bold">{activeGuide.title}</h3>
              </div>
              <button onClick={() => setActiveGuide(null)}><X size={20} /></button>
            </div>
            <p className="text-sm text-[var(--text-muted)] mb-4">{activeGuide.summary}</p>
            <ol className="space-y-2 mb-4">
              {activeGuide.steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--c-primary-100)] text-[var(--c-primary-700)] flex items-center justify-center text-xs font-bold">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <div className="bg-[var(--c-error-50)] border border-[var(--c-error-500)] rounded-lg p-3 text-sm text-[var(--c-error-600)]">
              <strong>Warning:</strong> {activeGuide.warning}
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)] mt-6 italic">
        Note: Actual SMS/call dispatch requires a third-party gateway (e.g. Twilio). This demo logs the SOS event and displays contacts for manual calling.
      </p>
    </div>
  );
}
