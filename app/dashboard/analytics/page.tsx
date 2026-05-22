'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, ResponsiveContainer } from 'recharts';
import { ChartBar as BarChart2, TrendingUp, TriangleAlert as AlertTriangle, CircleCheck as CheckCircle2, Loader as Loader2 } from 'lucide-react';

interface AnalyticsData {
  scoreHistory: Array<{ date: string; score: number; subject: string }>;
  topicPerformance: Array<{ topic: string; correct: number; total: number; percentage: number }>;
  weakTopics: string[];
  strongTopics: string[];
  totalExams: number;
  avgScore: number;
  improvementRate: number;
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: results } = await supabase
        .from('exam_results')
        .select('*, subjects(name, code)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (!results || results.length === 0) { setLoading(false); return; }

      type ResultRow = { created_at: string; score_percentage: number; subjects: { name: string } | null; question_results: Array<{ topic: string; is_correct: boolean }>; weak_topics: string[]; strong_topics: string[] };
      const rows = results as unknown as ResultRow[];

      const scoreHistory = rows.map((r: ResultRow) => ({
        date: new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: Math.round(Number(r.score_percentage)),
        subject: r.subjects?.name ?? 'Unknown',
      }));

      const topicMap: Record<string, { correct: number; total: number }> = {};
      rows.forEach((r: ResultRow) => {
        const qResults = r.question_results ?? [];
        qResults.forEach((qr: { topic: string; is_correct: boolean }) => {
          const topic = qr.topic || 'General';
          if (!topicMap[topic]) topicMap[topic] = { correct: 0, total: 0 };
          topicMap[topic].total++;
          if (qr.is_correct) topicMap[topic].correct++;
        });
      });

      const topicPerformance = Object.entries(topicMap).map(([topic, v]) => ({
        topic: topic.length > 20 ? topic.slice(0, 20) + '...' : topic,
        correct: v.correct,
        total: v.total,
        percentage: Math.round((v.correct / v.total) * 100),
      })).sort((a, b) => b.total - a.total).slice(0, 10);

      const allWeakTopics = rows.flatMap((r: ResultRow) => r.weak_topics ?? []);
      const allStrongTopics = rows.flatMap((r: ResultRow) => r.strong_topics ?? []);
      const weakTopics = Array.from(new Set(allWeakTopics)).slice(0, 5);
      const strongTopics = Array.from(new Set(allStrongTopics)).slice(0, 5);

      const avgScore = rows.reduce((a: number, r: ResultRow) => a + Number(r.score_percentage), 0) / rows.length;

      const firstHalf = rows.slice(0, Math.floor(rows.length / 2));
      const secondHalf = rows.slice(Math.floor(rows.length / 2));
      const firstAvg = firstHalf.length ? firstHalf.reduce((a: number, r: ResultRow) => a + Number(r.score_percentage), 0) / firstHalf.length : avgScore;
      const secondAvg = secondHalf.length ? secondHalf.reduce((a: number, r: ResultRow) => a + Number(r.score_percentage), 0) / secondHalf.length : avgScore;
      const improvementRate = Math.round(secondAvg - firstAvg);

      setData({ scoreHistory, topicPerformance, weakTopics, strongTopics, totalExams: results.length, avgScore: Math.round(avgScore), improvementRate });
      setLoading(false);
    };
    load();
  }, [user]);

  const chartConfig = {
    score: { label: 'Score', color: 'hsl(var(--primary))' },
    percentage: { label: 'Score %', color: 'hsl(var(--primary))' },
  };

  return (
    <div>
      <Topbar title="Analytics" description="Track your study progress and performance" />
      <div className="p-6 space-y-6">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : !data ? (
          <Card>
            <CardContent className="text-center py-16">
              <BarChart2 className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="font-semibold text-foreground mb-1">No analytics data yet</h3>
              <p className="text-muted-foreground text-sm">Take some exams to see your analytics here.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Exams', value: data.totalExams, icon: BarChart2, color: 'text-blue-500' },
                { label: 'Average Score', value: `${data.avgScore}%`, icon: CheckCircle2, color: 'text-emerald-500' },
                { label: 'Topics Studied', value: data.topicPerformance.length, icon: TrendingUp, color: 'text-amber-500' },
                { label: 'Improvement', value: `${data.improvementRate > 0 ? '+' : ''}${data.improvementRate}%`, icon: TrendingUp, color: data.improvementRate >= 0 ? 'text-emerald-500' : 'text-rose-500' },
              ].map(({ label, value, icon: Icon, color }) => (
                <Card key={label}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${color}`} />
                      <div>
                        <div className="text-xl font-bold text-foreground">{value}</div>
                        <div className="text-xs text-muted-foreground">{label}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Score history */}
            <Card>
              <CardHeader><CardTitle className="text-base">Score History</CardTitle></CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-64">
                  <LineChart data={data.scoreHistory}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Topic performance */}
              <Card>
                <CardHeader><CardTitle className="text-base">Topic Performance</CardTitle></CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-48">
                    <BarChart data={data.topicPerformance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <YAxis dataKey="topic" type="category" width={100} tick={{ fontSize: 10 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              {/* Weak / Strong topics */}
              <div className="space-y-4">
                <Card className="border-rose-200 bg-rose-50 dark:bg-rose-950/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2 text-rose-700 dark:text-rose-400">
                      <AlertTriangle className="w-4 h-4" /> Weak Topics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.weakTopics.length === 0
                      ? <p className="text-sm text-muted-foreground">No weak topics identified!</p>
                      : <div className="flex flex-wrap gap-2">
                          {data.weakTopics.map(t => (
                            <Badge key={t} className="bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border-0">{t}</Badge>
                          ))}
                        </div>}
                  </CardContent>
                </Card>

                <Card className="border-emerald-200 bg-emerald-50 dark:bg-emerald-950/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Strong Topics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.strongTopics.length === 0
                      ? <p className="text-sm text-muted-foreground">Keep studying to identify strong topics.</p>
                      : <div className="flex flex-wrap gap-2">
                          {data.strongTopics.map(t => (
                            <Badge key={t} className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-0">{t}</Badge>
                          ))}
                        </div>}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
