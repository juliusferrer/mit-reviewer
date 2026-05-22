'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Brain, ClipboardList, ChartBar as BarChart2, TrendingUp, Clock, Award, Layers } from 'lucide-react';
import Link from 'next/link';

interface Stats {
  totalSubjects: number;
  totalModules: number;
  totalExams: number;
  avgScore: number;
  recentExams: Array<{
    id: string;
    subject_id: string;
    score_percentage: number;
    total_questions: number;
    correct_answers: number;
    created_at: string;
    subjects?: { name: string; code: string } | null;
  }>;
}

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalSubjects: 0,
    totalModules: 0,
    totalExams: 0,
    avgScore: 0,
    recentExams: [],
  });
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [subjectsRes, modulesRes, resultsRes] = await Promise.all([
        supabase.from('subjects').select('id', { count: 'exact' }),
        supabase.from('modules').select('id', { count: 'exact' }),
        supabase.from('exam_results').select('*, subjects(name, code)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
      ]);

      const results = resultsRes.data ?? [];
      const avgScore = results.length
        ? results.reduce((acc: number, r: { score_percentage: number }) => acc + Number(r.score_percentage), 0) / results.length
        : 0;

      setStats({
        totalSubjects: subjectsRes.count ?? 0,
        totalModules: modulesRes.count ?? 0,
        totalExams: results.length,
        avgScore: Math.round(avgScore),
        recentExams: results,
      });
      setLoading(false);
    };
    load();
  }, [user]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const statCards = [
    { label: 'Subjects', value: stats.totalSubjects, icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30' },
    { label: 'Modules', value: stats.totalModules, icon: Brain, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
    { label: 'Exams Taken', value: stats.totalExams, icon: ClipboardList, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/30' },
    { label: 'Avg Score', value: `${stats.avgScore}%`, icon: Award, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-950/30' },
  ];

  const quickActions = [
    { href: '/dashboard/subjects', label: 'Browse Subjects', icon: BookOpen, desc: 'View all available subjects' },
    { href: '/dashboard/reviewer', label: 'Generate Review', icon: Brain, desc: 'AI reviewer from modules' },
    { href: '/dashboard/exam', label: 'Take Exam', icon: ClipboardList, desc: 'Test your knowledge' },
    { href: '/dashboard/flashcards', label: 'Flashcards', icon: Layers, desc: 'Active recall study mode' },
  ];

  return (
    <div>
      <Topbar title="Dashboard" description={`${greeting()}, ${profile?.full_name || 'Student'}!`} />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="border-border">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-foreground">{loading ? '—' : value}</div>
                    <div className="text-xs text-muted-foreground">{label}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {quickActions.map(({ href, label, icon: Icon, desc }) => (
                <Link key={href} href={href}>
                  <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors cursor-pointer group">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">{label}</div>
                      <div className="text-xs text-muted-foreground">{desc}</div>
                    </div>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Recent Exams */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Recent Exam Results</CardTitle>
              <Link href="/dashboard/history">
                <Button variant="ghost" size="sm" className="text-xs text-primary">View all</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              ) : stats.recentExams.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground text-sm">No exams taken yet.</p>
                  <Link href="/dashboard/exam">
                    <Button size="sm" className="mt-3">Take your first exam</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.recentExams.map(result => {
                    const score = Number(result.score_percentage);
                    const color = score >= 80 ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30' : score >= 60 ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/30' : 'text-rose-600 bg-rose-50 dark:bg-rose-950/30';
                    return (
                      <div key={result.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                        <div>
                          <div className="text-sm font-medium text-foreground">
                            {(result.subjects as { name: string; code: string } | null)?.name ?? 'Unknown Subject'}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(result.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={`${color} border-0 font-bold`}>
                            {score.toFixed(0)}%
                          </Badge>
                          <div className="text-xs text-muted-foreground mt-1">
                            {result.correct_answers}/{result.total_questions}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Study Tip */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">Study Tip</div>
              <div className="text-sm text-muted-foreground">
                Reviewing key concepts before an exam can improve retention by up to 50%. Try generating an AI review for your next module.
              </div>
            </div>
            <Link href="/dashboard/reviewer" className="ml-auto flex-shrink-0">
              <Button size="sm" className="text-xs">Generate Review</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
