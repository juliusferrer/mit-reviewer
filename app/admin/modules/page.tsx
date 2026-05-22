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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FileText, Plus, Trash2, Loader as Loader2, Upload, CircleCheck as CheckCircle, CircleAlert as AlertCircle, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Subject, Module } from '@/lib/types/database';

export default function AdminModulesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const supabase = createClient();
  const [modules, setModules] = useState<(Module & { subjects: { name: string } | null })[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({ title: '', description: '', subjectId: '' });
  const [uploadProgress, setUploadProgress] = useState(0);

  const load = async () => {
    const [mRes, sRes] = await Promise.all([
      supabase.from('modules').select('*, subjects(name)').order('created_at', { ascending: false }),
      supabase.from('subjects').select('*').eq('is_active', true).order('name'),
    ]);
    setModules((mRes.data ?? []) as (Module & { subjects: { name: string } | null })[]);
    setSubjects(sRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user || !form.subjectId) return;
    setUploading(true);
    setUploadProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('subjectId', form.subjectId);
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('userId', user.id);

      setUploadProgress(40);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      setUploadProgress(80);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setUploadProgress(100);
      toast({ title: 'Module uploaded!', description: 'Text extraction complete. Ready for AI generation.' });
      setOpen(false);
      setFile(null);
      setForm({ title: '', description: '', subjectId: '' });
      load();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Upload failed', description: message, variant: 'destructive' });
    }
    setUploading(false);
    setUploadProgress(0);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this module? Associated questions and reviewers will also be removed.')) return;
    await supabase.from('modules').delete().eq('id', id);
    toast({ title: 'Module deleted' });
    load();
  };

  const statusBadge = (status: string) => {
    if (status === 'ready') return <Badge className="bg-emerald-100 text-emerald-700 border-0 gap-1"><CheckCircle className="w-3 h-3" />Ready</Badge>;
    if (status === 'error') return <Badge className="bg-rose-100 text-rose-700 border-0 gap-1"><AlertCircle className="w-3 h-3" />Error</Badge>;
    return <Badge className="bg-amber-100 text-amber-700 border-0 gap-1"><Clock className="w-3 h-3" />Processing</Badge>;
  };

  return (
    <div>
      <Topbar title="Manage Modules" description="Upload and manage PDF modules for each subject" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) { setFile(null); setForm({ title: '', description: '', subjectId: '' }); } }}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="w-4 h-4" /> Upload Module</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Upload PDF Module</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select value={form.subjectId} onValueChange={v => setForm(f => ({ ...f, subjectId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select a subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Module Title</Label>
                  <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="e.g. Chapter 1: Introduction" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description..." rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>PDF File</Label>
                  <div
                    className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    onClick={() => document.getElementById('file-input')?.click()}
                  >
                    {file ? (
                      <div>
                        <FileText className="w-8 h-8 text-primary mx-auto mb-1" />
                        <div className="text-sm font-medium text-foreground">{file.name}</div>
                        <div className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-1" />
                        <div className="text-sm text-muted-foreground">Click to select PDF (max 10MB)</div>
                      </div>
                    )}
                  </div>
                  <input
                    id="file-input"
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={e => setFile(e.target.files?.[0] ?? null)}
                  />
                </div>

                {uploading && uploadProgress > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Uploading and extracting text...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300 rounded-full"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={uploading || !file || !form.subjectId}>
                    {uploading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Upload Module
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : modules.length === 0 ? (
          <Card><CardContent className="text-center py-12">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">No modules yet. Upload your first PDF!</p>
          </CardContent></Card>
        ) : (
          <Card>
            <CardHeader><CardTitle className="text-base">All Modules ({modules.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {modules.map(m => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{m.title}</div>
                      <div className="text-xs text-muted-foreground">{m.subjects?.name ?? 'Unknown'} &bull; {m.file_name}</div>
                    </div>
                    {statusBadge(m.status)}
                    <Badge variant="outline" className="text-xs">{(m.file_size / 1024 / 1024).toFixed(1)} MB</Badge>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive flex-shrink-0" onClick={() => handleDelete(m.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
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
