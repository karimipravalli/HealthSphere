import { useEffect, useState } from 'react';
import { UserSquare, Users, FileText, BarChart3, Plus, Trash2, X, Save, BookOpen, Megaphone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { PageHeader } from '../components/Layout';
import { Card, Button, Input, Label, Textarea, Spinner, EmptyState, Modal, Badge } from '../components/ui';
import { Profile, HealthArticle } from '../lib/types';

export function AdminPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<Profile[]>([]);
  const [articles, setArticles] = useState<HealthArticle[]>([]);
  const [stats, setStats] = useState({ users: 0, assessments: 0, avgScore: 0, articles: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [articleForm, setArticleForm] = useState({ title: '', content: '', category: '' });
  const [broadcast, setBroadcast] = useState('');

  const load = async () => {
    const [u, a, c, hr, ar] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('health_articles').select('*').order('published_at', { ascending: false }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('health_records').select('health_score'),
      supabase.from('health_articles').select('article_id', { count: 'exact', head: true }),
    ]);
    setUsers((u.data as Profile[]) ?? []);
    setArticles((a.data as HealthArticle[]) ?? []);
    const scores = ((hr.data as { health_score: number }[]) ?? []).map((r) => r.health_score).filter((s) => s != null);
    setStats({
      users: c.count ?? 0,
      assessments: scores.length,
      avgScore: scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : 0,
      articles: ar.count ?? 0,
    });
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const publishArticle = async () => {
    if (!profile || !articleForm.title || !articleForm.content) return;
    await supabase.from('health_articles').insert({
      title: articleForm.title,
      content: articleForm.content,
      category: articleForm.category || null,
      author_admin_id: profile.id,
    });
    setArticleForm({ title: '', content: '', category: '' });
    setModalOpen(false);
    load();
  };

  const deleteArticle = async (id: string) => {
    if (!confirm('Delete this article?')) return;
    await supabase.from('health_articles').delete().eq('article_id', id);
    load();
  };

  const toggleRole = async (u: Profile) => {
    const newRole = u.role === 'admin' ? 'user' : 'admin';
    await supabase.from('profiles').update({ role: newRole }).eq('id', u.id);
    load();
  };

  const sendBroadcast = async () => {
    if (!profile || !broadcast) return;
    const promises = users.map((u) =>
      supabase.from('notifications').insert({
        user_id: u.id,
        message: broadcast,
        type: 'broadcast',
      })
    );
    await Promise.all(promises);
    setBroadcast('');
    alert('Broadcast sent to all users');
  };

  if (loading) return <Spinner />;

  if (profile?.role !== 'admin') {
    return (
      <div>
        <PageHeader title="Admin Panel" />
        <Card className="p-8">
          <EmptyState icon={<UserSquare size={32} />} title="Access denied" subtitle="You need admin privileges to view this page" />
        </Card>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Users', value: stats.users, icon: <Users size={20} />, color: 'var(--c-primary-600)' },
    { label: 'Assessments', value: stats.assessments, icon: <BarChart3 size={20} />, color: 'var(--c-secondary-600)' },
    { label: 'Avg Health Score', value: stats.avgScore, icon: <BarChart3 size={20} />, color: 'var(--c-success-500)' },
    { label: 'Articles Published', value: stats.articles, icon: <FileText size={20} />, color: 'var(--c-accent-500)' },
  ];

  return (
    <div>
      <PageHeader title="Admin Panel" subtitle="Manage users, articles, and platform-wide notifications" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3" style={{ background: s.color, color: 'white' }}>
              {s.icon}
            </div>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-[var(--text-muted)]">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <Card className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><Megaphone size={18} /> Broadcast Notification</h3>
          <Textarea rows={3} value={broadcast} onChange={(e) => setBroadcast(e.target.value)} placeholder="Message to send to all users…" />
          <Button onClick={sendBroadcast} disabled={!broadcast} className="mt-3"><Megaphone size={16} /> Send to All Users</Button>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2"><FileText size={18} /> Health Articles</h3>
            <Button onClick={() => setModalOpen(true)}><Plus size={16} /> New</Button>
          </div>
          {articles.length === 0 ? (
            <EmptyState icon={<BookOpen size={28} />} title="No articles yet" />
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {articles.map((a) => (
                <li key={a.article_id} className="flex items-start justify-between gap-2 p-2 rounded-lg bg-[var(--neutral-100)]">
                  <div>
                    <p className="font-medium text-sm">{a.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">{a.category ?? 'Uncategorized'} · {new Date(a.published_at).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => deleteArticle(a.article_id)} className="text-[var(--text-muted)] hover:text-[var(--c-error-600)] shrink-0">
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="font-semibold mb-3 flex items-center gap-2"><Users size={18} /> User Management</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--text-muted)] border-b border-[var(--border)]">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Joined</th>
                <th className="py-2 pr-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="py-2 pr-4 font-medium">{u.name || '—'}</td>
                  <td className="py-2 pr-4 text-[var(--text-muted)]">{u.email}</td>
                  <td className="py-2 pr-4">
                    <Badge level={u.role === 'admin' ? 'moderate' : 'low'}>{u.role}</Badge>
                  </td>
                  <td className="py-2 pr-4 text-[var(--text-muted)]">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-2 pr-4">
                    <Button variant="ghost" onClick={() => toggleRole(u)} className="text-xs px-2 py-1">
                      Make {u.role === 'admin' ? 'User' : 'Admin'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Health Article">
        <div className="space-y-3">
          <div><Label>Title</Label><Input value={articleForm.title} onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })} /></div>
          <div><Label>Category</Label><Input value={articleForm.category} onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })} placeholder="Nutrition, Fitness, etc." /></div>
          <div><Label>Content</Label><Textarea rows={6} value={articleForm.content} onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}><X size={16} /> Cancel</Button>
            <Button onClick={publishArticle}><Save size={16} /> Publish</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
