'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, ClipboardList, Layers, FileText, Loader as Loader2, CircleCheck as CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';
import type { Subject, Module } from '@/lib/types/database';

export default function SubjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const [subjectRes, modulesRes] = await Promise.all([
        supabase.from('subjects').select('*').eq('id', id).maybeSingle(),
        supabase.from('modules').select('*').eq('subject_id', id).eq('status', 'ready').order('created_at', { ascending: false }),
      ]);
      setSubject(subjectRes.data);
      setModules(modulesRes.data ?? []);
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!subject) return <div className="p-6 text-muted-foreground">Subject not found.</div>;

  return (
    <div>
      <Topbar title={subject.name} description={subject.code} />
      <div className="p-6 space-y-6">
        {/* Subject info */}
        <Card>
          <CardContent className="p-5">
            <p className="text-muted-foreground text-sm">{subject.description || 'No description available.'}</p>
            <div className="flex gap-2 mt-3">
              <Badge variant="secondary">{subject.code}</Badge>
              <Badge variant="outline">{modules.length} modules</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Modules */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Available Modules</h2>
          {modules.length === 0 ? (
            <Card>
              <CardContent className="text-center py-10">
                <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground text-sm">No modules available yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {modules.map(module => (
                <Card key={module.id} className="hover:shadow-md transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className="text-base">{module.title}</CardTitle>
                        {module.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{module.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-emerald-600">
                        <CheckCircle className="w-3 h-3" />
                        Ready
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(module.created_at).toLocaleDateString()}
                      {module.file_size > 0 && (
                        <span className="ml-2">&bull; {(module.file_size / 1024 / 1024).toFixed(1)} MB</span>
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Link href={`/dashboard/reviewer?module=${module.id}`}>
                        <Button size="sm" variant="outline" className="gap-1 text-xs">
                          <Brain className="w-3 h-3" />
                          Generate Review
                        </Button>
                      </Link>
                      <Link href={`/dashboard/exam?module=${module.id}&subject=${subject.id}`}>
                        <Button size="sm" className="gap-1 text-xs">
                          <ClipboardList className="w-3 h-3" />
                          Take Exam
                        </Button>
                      </Link>
                      <Link href={`/dashboard/flashcards?module=${module.id}`}>
                        <Button size="sm" variant="ghost" className="gap-1 text-xs">
                          <Layers className="w-3 h-3" />
                          Flashcards
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
