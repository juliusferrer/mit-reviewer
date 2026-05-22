'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, FileText, ChevronRight, Loader as Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { Subject } from '@/lib/types/database';

interface SubjectWithCount extends Subject {
  module_count: number;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const { data: subjectsData } = await supabase
        .from('subjects')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (!subjectsData) { setLoading(false); return; }

      const withCounts = await Promise.all(
        subjectsData.map(async (s: Subject) => {
          const { count } = await supabase.from('modules').select('id', { count: 'exact' }).eq('subject_id', s.id);
          return { ...s, module_count: count ?? 0 };
        })
      );
      setSubjects(withCounts);
      setLoading(false);
    };
    load();
  }, []);

  const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-violet-500'];

  return (
    <div>
      <Topbar title="Subjects" description="Browse all available subjects and modules" />
      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : subjects.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-foreground mb-1">No subjects yet</h3>
            <p className="text-muted-foreground text-sm">Ask your admin to add subjects and upload modules.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {subjects.map((subject, i) => (
              <Card key={subject.id} className="hover:shadow-md transition-all hover:-translate-y-0.5 border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-11 h-11 rounded-xl ${colors[i % colors.length]} flex items-center justify-center`}>
                      <BookOpen className="w-5 h-5 text-white" />
                    </div>
                    <Badge variant="secondary" className="text-xs">{subject.code}</Badge>
                  </div>
                  <CardTitle className="text-base leading-tight">{subject.name}</CardTitle>
                  {subject.description && (
                    <CardDescription className="text-xs line-clamp-2">{subject.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <FileText className="w-4 h-4" />
                      <span>{subject.module_count} module{subject.module_count !== 1 ? 's' : ''}</span>
                    </div>
                    <Link href={`/dashboard/subjects/${subject.id}`}>
                      <Button size="sm" variant="ghost" className="gap-1 text-primary hover:text-primary">
                        View
                        <ChevronRight className="w-3 h-3" />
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
  );
}
