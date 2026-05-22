'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SimpleProgress as Progress } from '@/components/ui/simple-progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ClipboardList, Loader as Loader2, Clock, ChevronLeft, ChevronRight, CircleCheck as CheckCircle, CircleAlert as AlertCircle, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Question, Subject, Module } from '@/lib/types/database';

function ExamContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const supabase = createClient();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedSubject, setSelectedSubject] = useState(searchParams.get('subject') || '');
  const [selectedModule, setSelectedModule] = useState(searchParams.get('module') || '');
  const [questionCount, setQuestionCount] = useState('20');
  const [examType, setExamType] = useState<'all' | 'mcq' | 'true_false' | 'identification'>('all');

  const [phase, setPhase] = useState<'setup' | 'exam' | 'results'>('setup');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examResult, setExamResult] = useState<Record<string, unknown> | null>(null);
  const [attemptId, setAttemptId] = useState<string>('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const load = async () => {
      const [sRes, mRes] = await Promise.all([
        supabase.from('subjects').select('*').eq('is_active', true).order('name'),
        supabase.from('modules').select('*').eq('status', 'ready').order('title'),
      ]);
      setSubjects(sRes.data ?? []);
      setModules(mRes.data ?? []);
    };
    load();
  }, []);

  const filteredModules = selectedSubject ? modules.filter(m => m.subject_id === selectedSubject) : modules;

  useEffect(() => {
    if (phase === 'exam' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            clearInterval(timerRef.current!);
            handleSubmit();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  const startExam = async () => {
    if (!selectedModule || !user) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: selectedModule,
          subjectId: selectedSubject,
          count: parseInt(questionCount),
          type: examType,
          userId: user.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate questions');

      const shuffled = [...data.questions].sort(() => Math.random() - 0.5);
      const timeLimit = shuffled.length * 60;

      const { data: attempt } = await supabase.from('exam_attempts').insert({
        user_id: user.id,
        subject_id: selectedSubject || shuffled[0]?.subject_id,
        module_id: selectedModule,
        question_ids: shuffled.map(q => q.id),
        answers: {},
        status: 'in_progress',
        time_limit: timeLimit,
        time_spent: 0,
      }).select().maybeSingle();

      setAttemptId(attempt?.id ?? '');
      setQuestions(shuffled);
      setTimeLeft(timeLimit);
      setCurrentIndex(0);
      setAnswers({});
      setPhase('exam');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Failed to start exam', description: message, variant: 'destructive' });
    }
    setGenerating(false);
  };

  const handleSubmit = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const questionResults = questions.map(q => {
        const userAnswer = answers[q.id] ?? '';
        let isCorrect = false;
        if (q.type === 'identification') {
          isCorrect = userAnswer.toLowerCase().trim() === q.correct_answer.toLowerCase().trim();
        } else {
          isCorrect = userAnswer === q.correct_answer;
        }
        return { question_id: q.id, question: q.question, user_answer: userAnswer, correct_answer: q.correct_answer, is_correct: isCorrect, topic: q.topic, type: q.type };
      });

      const correct = questionResults.filter(r => r.is_correct).length;
      const wrong = questionResults.length - correct;
      const scorePercentage = (correct / questionResults.length) * 100;

      const topicMap: Record<string, { correct: number; total: number }> = {};
      questionResults.forEach(r => {
        if (!topicMap[r.topic]) topicMap[r.topic] = { correct: 0, total: 0 };
        topicMap[r.topic].total++;
        if (r.is_correct) topicMap[r.topic].correct++;
      });

      const weakTopics = Object.entries(topicMap).filter(([, v]) => v.correct / v.total < 0.6).map(([t]) => t);
      const strongTopics = Object.entries(topicMap).filter(([, v]) => v.correct / v.total >= 0.8).map(([t]) => t);

      const subjectId = selectedSubject || questions[0]?.subject_id;
      const timeSpent = questions.length * 60 - timeLeft;

      const { data: result } = await supabase.from('exam_results').insert({
        attempt_id: attemptId,
        user_id: user!.id,
        subject_id: subjectId,
        module_id: selectedModule,
        total_questions: questionResults.length,
        correct_answers: correct,
        wrong_answers: wrong,
        score_percentage: scorePercentage,
        question_results: questionResults,
        weak_topics: weakTopics,
        strong_topics: strongTopics,
        time_spent: timeSpent,
      }).select().maybeSingle();

      if (attemptId) {
        await supabase.from('exam_attempts').update({ status: 'completed', answers, completed_at: new Date().toISOString(), time_spent: timeSpent }).eq('id', attemptId);
      }

      setExamResult({ ...result, questionResults, correct, wrong, scorePercentage });
      setPhase('results');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Failed to submit', description: message, variant: 'destructive' });
    }
    setSubmitting(false);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  if (phase === 'results' && examResult) {
    const score = Number((examResult as { scorePercentage: number }).scorePercentage);
    const color = score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-amber-600' : 'text-rose-600';
    const qResults = (examResult as { questionResults: Array<{ question: string; user_answer: string; correct_answer: string; is_correct: boolean; type: string }> }).questionResults;
    return (
      <div>
        <Topbar title="Exam Results" />
        <div className="p-6 space-y-6 max-w-3xl mx-auto">
          <Card className="text-center">
            <CardContent className="p-8">
              <div className={`text-6xl font-bold ${color} mb-2`}>{score.toFixed(1)}%</div>
              <div className="text-muted-foreground text-sm mb-4">Your Score</div>
              <div className="flex justify-center gap-8">
                <div><div className="text-2xl font-bold text-emerald-600">{(examResult as { correct: number }).correct}</div><div className="text-xs text-muted-foreground">Correct</div></div>
                <div><div className="text-2xl font-bold text-rose-600">{(examResult as { wrong: number }).wrong}</div><div className="text-xs text-muted-foreground">Wrong</div></div>
                <div><div className="text-2xl font-bold text-foreground">{questions.length}</div><div className="text-xs text-muted-foreground">Total</div></div>
              </div>
              <div className="flex gap-3 justify-center mt-6">
                <Button onClick={() => setPhase('setup')} variant="outline">Take Another Exam</Button>
                <Button onClick={() => router.push('/dashboard/analytics')}>View Analytics</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Review Answers</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {qResults.map((r, i) => (
                <div key={i} className={`p-4 rounded-lg border ${r.is_correct ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20' : 'border-rose-200 bg-rose-50 dark:bg-rose-950/20'}`}>
                  <div className="flex items-start gap-2">
                    {r.is_correct
                      ? <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      : <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />}
                    <div className="flex-1">
                      <p className="text-sm text-foreground font-medium">{r.question}</p>
                      {!r.is_correct && (
                        <div className="mt-1 text-xs space-y-0.5">
                          <span className="text-rose-600">Your answer: {r.user_answer || 'No answer'}</span>
                          <br />
                          <span className="text-emerald-600">Correct: {r.correct_answer}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (phase === 'exam' && currentQ) {
    const options = Array.isArray(currentQ.options) ? currentQ.options as string[] : [];
    return (
      <div>
        <Topbar title={`Question ${currentIndex + 1} of ${questions.length}`} />
        <div className="p-6 max-w-3xl mx-auto space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Progress value={progress} className="flex-1 mr-4 h-2" />
            <div className={`flex items-center gap-1.5 text-sm font-mono font-bold ${timeLeft < 60 ? 'text-rose-600' : 'text-foreground'}`}>
              <Clock className="w-4 h-4" />
              {formatTime(timeLeft)}
            </div>
          </div>

          {/* Question */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="capitalize text-xs">{currentQ.type.replace('_', ' ')}</Badge>
                <Badge variant="secondary" className="text-xs capitalize">{currentQ.difficulty}</Badge>
                {currentQ.topic && <Badge variant="outline" className="text-xs">{currentQ.topic}</Badge>}
              </div>
              <CardTitle className="text-base leading-relaxed">{currentQ.question}</CardTitle>
            </CardHeader>
            <CardContent>
              {currentQ.type === 'identification' ? (
                <Input
                  placeholder="Type your answer here..."
                  value={answers[currentQ.id] ?? ''}
                  onChange={e => setAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                  className="max-w-md"
                />
              ) : (
                <RadioGroup
                  value={answers[currentQ.id] ?? ''}
                  onValueChange={val => setAnswers(prev => ({ ...prev, [currentQ.id]: val }))}
                  className="space-y-2"
                >
                  {currentQ.type === 'true_false'
                    ? ['True', 'False'].map(opt => (
                        <div key={opt} className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:bg-accent cursor-pointer">
                          <RadioGroupItem value={opt} id={opt} />
                          <Label htmlFor={opt} className="cursor-pointer flex-1">{opt}</Label>
                        </div>
                      ))
                    : options.map((opt, i) => (
                        <div key={i} className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:bg-accent cursor-pointer">
                          <RadioGroupItem value={opt} id={`opt-${i}`} />
                          <Label htmlFor={`opt-${i}`} className="cursor-pointer flex-1">{opt}</Label>
                        </div>
                      ))}
                </RadioGroup>
              )}
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={() => setCurrentIndex(i => Math.max(0, i - 1))} disabled={currentIndex === 0}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <span className="text-sm text-muted-foreground">{answeredCount}/{questions.length} answered</span>
            {currentIndex < questions.length - 1 ? (
              <Button onClick={() => setCurrentIndex(i => i + 1)}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                Submit Exam
              </Button>
            )}
          </div>

          {/* Question dots */}
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(i)}
                className={`w-7 h-7 rounded text-xs font-medium transition-colors ${i === currentIndex ? 'bg-primary text-primary-foreground' : answers[q.id] ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Topbar title="Take Exam" description="Configure and start your AI-generated exam" />
      <div className="p-6 space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-primary" />
              Exam Configuration
            </CardTitle>
            <CardDescription>Set up your exam parameters before starting</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger><SelectValue placeholder="Select a subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Module</Label>
              <Select value={selectedModule} onValueChange={setSelectedModule}>
                <SelectTrigger><SelectValue placeholder="Select a module" /></SelectTrigger>
                <SelectContent>
                  {filteredModules.map(m => <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Number of Questions</Label>
                <Select value={questionCount} onValueChange={setQuestionCount}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['10', '15', '20', '30', '40', '50'].map(n => (
                      <SelectItem key={n} value={n}>{n} questions</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Question Type</Label>
                <Select value={examType} onValueChange={v => setExamType(v as typeof examType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="mcq">Multiple Choice</SelectItem>
                    <SelectItem value="true_false">True or False</SelectItem>
                    <SelectItem value="identification">Identification</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground space-y-1">
              <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Time limit: {parseInt(questionCount)} minutes</div>
              <div className="flex items-center gap-1.5"><ClipboardList className="w-3.5 h-3.5" /> Questions will be randomized</div>
              <div className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5" /> Auto-graded with instant results</div>
            </div>

            <Button onClick={startExam} disabled={!selectedModule || generating} className="w-full gap-2">
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Generating Questions...' : 'Start Exam'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ExamPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <ExamContent />
    </Suspense>
  );
}
