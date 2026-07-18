import { useEffect, useState } from 'react';
import { User as UserIcon, Save, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Select, Label, Spinner } from '../components/ui';

export function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | ''>('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setDob(profile.dob || '');
      setGender(profile.gender || '');
      setLoading(false);
    }
  }, [profile]);

  const save = async () => {
    setBusy(true);
    setSaved(false);
    await supabase
      .from('profiles')
      .update({
        name,
        phone: phone || null,
        dob: dob || null,
        gender: (gender || null) as 'male' | 'female' | 'other' | null,
      })
      .eq('id', user!.id);
    await refreshProfile();
    setBusy(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Your Profile" subtitle="Manage your personal information" />
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6 md:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[var(--c-primary-500)] to-[var(--c-secondary-600)] flex items-center justify-center text-white mb-3">
              <UserIcon size={32} />
            </div>
            <p className="font-bold text-lg">{profile?.name || 'User'}</p>
            <p className="text-sm text-[var(--text-muted)]">{profile?.email}</p>
            <span className={`badge mt-2 ${profile?.role === 'admin' ? 'badge-moderate' : 'badge-low'}`}>
              {profile?.role === 'admin' ? 'Administrator' : 'Standard User'}
            </span>
          </div>
        </Card>

        <Card className="p-6 md:col-span-2">
          <h3 className="font-semibold mb-4">Edit Details</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Full Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 0100" />
            </div>
            <div>
              <Label>Date of Birth</Label>
              <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            </div>
            <div>
              <Label>Gender</Label>
              <Select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other' | '')}>
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-5">
            <Button onClick={save} disabled={busy}>
              <Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}
            </Button>
            {saved && (
              <span className="flex items-center gap-1 text-sm text-[var(--c-success-700)]">
                <CheckCircle2 size={16} /> Saved
              </span>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
