'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Plus, Pencil, Trash2, Loader as Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Subject } from '@/lib/types/database';

export default function AdminSubjectsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const supabase = createClient();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', color: '#3B82F6' });

  const load = async () => {
    const { data } = await supabase.from('subjects').select('*').order('name');
    setSubjects(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      if (editId) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('subjects') as any).update({ name: form.name, code: form.code, description: form.description, color: form.color }).eq('id', editId);
        toast({ title: 'Subject updated' });
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('subjects') as any).insert({ name: form.name, code: form.code, description: form.description, color: form.color, created_by: user.id, is_active: true });
        toast({ title: 'Subject created' });
      }
      setOpen(false);
      setEditId(null);
      setForm({ name: '', code: '', description: '', color: '#3B82F6' });
      load();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this subject? All related modules will also be deleted.')) return;
    await supabase.from('subjects').update({ is_active: false }).eq('id', id);
    toast({ title: 'Subject deactivated' });
    load();
  };

  const openEdit = (s: Subject) => {
    setEditId(s.id);
    setForm({ name: s.name, code: s.code, description: s.description || '', color: s.color || '#3B82F6' });
    setOpen(true);
  };

  return (
    <div>
      <Topbar title="Manage Subjects" description="Create and edit academic subjects" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) { setEditId(null); setForm({ name: '', code: '', description: '', color: '#3B82F6' }); } }}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="w-4 h-4" /> Add Subject</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editId ? 'Edit Subject' : 'New Subject'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label>Subject Name</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Computer Science" />
                </div>
                <div className="space-y-2">
                  <Label>Subject Code</Label>
                  <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} required placeholder="e.g. CS101" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description..." rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-9 w-16 rounded border border-input cursor-pointer" />
                    <Input value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="max-w-32" />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    {editId ? 'Save Changes' : 'Create Subject'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : subjects.length === 0 ? (
          <Card><CardContent className="text-center py-12">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">No subjects yet. Create your first one!</p>
          </CardContent></Card>
        ) : (
          <Card>
            <CardHeader><CardTitle className="text-base">All Subjects ({subjects.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {subjects.map(s => (
                  <div key={s.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: s.color || '#3B82F6' }}>
                      <BookOpen className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-foreground">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.description || 'No description'}</div>
                    </div>
                    <Badge variant="secondary" className="text-xs">{s.code}</Badge>
                    {!s.is_active && <Badge variant="destructive" className="text-xs">Inactive</Badge>}
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(s)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(s.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
