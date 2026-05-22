'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { History, Clock, CircleCheck as CheckCircle, Circle as XCircle, Loader as Loader2, Trophy } from 'lucide-react';

interface ExamResultWithSubject {
  id: string;
  subject_id: string;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  score_percentage: number;
  time_spent: number;
  weak_topics: string[];
  strong_topics: string[];
  created_at: string;
  subjects: { name: string; code: string } | null;
}

export default function HistoryPage() {
  const { user } = useAuth();
  const [results, setResults] = useState<ExamResultWithSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('exam_results')
        .select('*, subjects(name, code)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      setResults((data as ExamResultWithSubject[]) ?? []);
      setLoading(false);
    };
    load();
  }, [user]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  const getScoreBadge = (score: number) => {
    if (score >= 90) return { label: 'Excellent', class: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' };
    if (score >= 80) return { label: 'Good', class: 'bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' };
    if (score >= 70) return { label: 'Average', class: 'bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400' };
    return { label: 'Needs Work', class: 'bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400' };
  };

  return (
    <div>
      <Topbar title="Exam History" description="All your past exam attempts and results" />
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : results.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <History className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="font-semibold text-foreground mb-1">No exam history yet</h3>
              <p className="text-muted-foreground text-sm">Take your first exam to see results here.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-foreground">{results.length}</div>
                  <div className="text-xs text-muted-foreground">Total Exams</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-primary">
                    {(results.reduce((a, r) => a + Number(r.score_percentage), 0) / results.length).toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Average Score</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-emerald-600">
                    {Math.max(...results.map(r => Number(r.score_percentage))).toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Best Score</div>
                </CardContent>
              </Card>
            </div>

            {/* Results list */}
            <Card>
              <CardHeader><CardTitle className="text-base">All Results</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {results.map(result => {
                  const score = Number(result.score_percentage);
                  const badge = getScoreBadge(score);
                  return (
                    <div key={result.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-lg bg-accent/50 hover:bg-accent transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Trophy className="w-4 h-4 text-amber-500" />
                          <span className="text-sm font-semibold text-foreground">{result.subjects?.name ?? 'Unknown Subject'}</span>
                          <Badge variant="secondary" className="text-xs">{result.subjects?.code}</Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(result.created_at).toLocaleDateString()} at {new Date(result.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTime(result.time_spent)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="flex items-center gap-1 text-emerald-600">
                            <CheckCircle className="w-3.5 h-3.5" /> {result.correct_answers}
                          </span>
                          <span className="text-muted-foreground">/</span>
                          <span className="flex items-center gap-1 text-rose-600">
                            <XCircle className="w-3.5 h-3.5" /> {result.wrong_answers}
                          </span>
                          <span className="text-muted-foreground">of {result.total_questions}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-foreground">{score.toFixed(1)}%</div>
                          <Badge className={`${badge.class} border-0 text-xs`}>{badge.label}</Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
