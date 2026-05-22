'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Loader as Loader2, BookOpen, Lightbulb, Tag, FileText, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Module, Reviewer, KeyConcept, ImportantTerm } from '@/lib/types/database';

function ReviewerContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const supabase = createClient();

  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState(searchParams.get('module') || '');
  const [reviewer, setReviewer] = useState<Reviewer | null>(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('modules').select('*').eq('status', 'ready').order('title');
      setModules(data ?? []);
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedModuleId) return;
    const load = async () => {
      const { data } = await supabase.from('reviewers').select('*').eq('module_id', selectedModuleId).maybeSingle();
      setReviewer(data);
    };
    load();
  }, [selectedModuleId]);

  const generate = async () => {
    if (!selectedModuleId || !user) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-reviewer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId: selectedModuleId, userId: user.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      setReviewer(data.reviewer);
      toast({ title: 'Reviewer generated!', description: 'Your AI reviewer is ready.' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Failed to generate', description: message, variant: 'destructive' });
    }
    setGenerating(false);
  };

  const keyConcepts: KeyConcept[] = reviewer && Array.isArray(reviewer.key_concepts) ? (reviewer.key_concepts as unknown as KeyConcept[]) : [];
  const importantTerms: ImportantTerm[] = reviewer && Array.isArray(reviewer.important_terms) ? (reviewer.important_terms as unknown as ImportantTerm[]) : [];

  return (
    <div>
      <Topbar title="AI Reviewer" description="Generate AI-powered study reviewers from your modules" />
      <div className="p-6 space-y-6">
        {/* Module selector */}
        <Card>
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium text-foreground">Select Module</label>
                {loading ? (
                  <div className="h-10 bg-muted rounded-md animate-pulse" />
                ) : (
                  <Select value={selectedModuleId} onValueChange={setSelectedModuleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a module to review" />
                    </SelectTrigger>
                    <SelectContent>
                      {modules.map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <Button
                onClick={generate}
                disabled={!selectedModuleId || generating}
                className="gap-2 shrink-0"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {reviewer ? 'Regenerate' : 'Generate Reviewer'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {generating && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-6 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">AI is analyzing your module...</p>
              <p className="text-xs text-muted-foreground mt-1">This may take 15-30 seconds</p>
            </CardContent>
          </Card>
        )}

        {!generating && reviewer && (
          <Tabs defaultValue="summary" className="space-y-4">
            <TabsList className="grid grid-cols-3 w-full max-w-md">
              <TabsTrigger value="summary" className="gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Summary
              </TabsTrigger>
              <TabsTrigger value="concepts" className="gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" /> Key Concepts
              </TabsTrigger>
              <TabsTrigger value="terms" className="gap-1.5">
                <Tag className="w-3.5 h-3.5" /> Terms
              </TabsTrigger>
            </TabsList>

            <TabsContent value="summary">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpen className="w-5 h-5 text-primary" />
                    Module Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-foreground leading-relaxed whitespace-pre-wrap">{reviewer.summary}</p>
                  </div>
                  {reviewer.study_notes && (
                    <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="flex items-center gap-2 mb-2">
                        <Brain className="w-4 h-4 text-amber-600" />
                        <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">Study Notes</span>
                      </div>
                      <p className="text-sm text-amber-800 dark:text-amber-300 whitespace-pre-wrap">{reviewer.study_notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="concepts">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Lightbulb className="w-5 h-5 text-primary" />
                    Key Concepts
                    <Badge variant="secondary">{keyConcepts.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {keyConcepts.map((concept, i) => (
                      <div key={i} className="p-4 bg-accent rounded-lg">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-xs text-primary-foreground font-bold">{i + 1}</span>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-foreground">{concept.title}</div>
                            <div className="text-sm text-muted-foreground mt-1">{concept.description}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="terms">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Tag className="w-5 h-5 text-primary" />
                    Important Terms
                    <Badge variant="secondary">{importantTerms.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {importantTerms.map((item, i) => (
                      <div key={i} className="p-4 border border-border rounded-lg bg-card">
                        <div className="text-sm font-semibold text-primary mb-1">{item.term}</div>
                        <div className="text-sm text-muted-foreground">{item.definition}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {!reviewer && selectedModuleId && !generating && (
          <Card className="border-dashed">
            <CardContent className="text-center py-12">
              <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="font-semibold text-foreground mb-1">No reviewer yet</h3>
              <p className="text-muted-foreground text-sm mb-4">Click &quot;Generate Reviewer&quot; to create an AI-powered study guide.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function ReviewerPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <ReviewerContent />
    </Suspense>
  );
}
