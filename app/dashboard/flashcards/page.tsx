'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SimpleProgress as Progress } from '@/components/ui/simple-progress';
import { Badge } from '@/components/ui/badge';
import { Layers, Loader as Loader2, ChevronLeft, ChevronRight, RotateCw, Sparkles, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Module, Flashcard } from '@/lib/types/database';

function FlashcardsContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const supabase = createClient();

  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModule, setSelectedModule] = useState(searchParams.get('module') || '');
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('modules').select('*').eq('status', 'ready').order('title');
      setModules(data ?? []);
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedModule) return;
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from('flashcards').select('*').eq('module_id', selectedModule).order('created_at');
      setFlashcards(data ?? []);
      setCurrentIndex(0);
      setFlipped(false);
      setLoading(false);
    };
    load();
  }, [selectedModule]);

  const generate = async () => {
    if (!selectedModule || !user) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId: selectedModule, userId: user.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      setFlashcards(data.flashcards);
      setCurrentIndex(0);
      setFlipped(false);
      toast({ title: 'Flashcards generated!', description: `${data.flashcards.length} cards ready.` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: 'Failed', description: message, variant: 'destructive' });
    }
    setGenerating(false);
  };

  const shuffle = () => {
    setFlashcards(prev => [...prev].sort(() => Math.random() - 0.5));
    setCurrentIndex(0);
    setFlipped(false);
  };

  const card = flashcards[currentIndex];
  const progress = flashcards.length > 0 ? ((currentIndex + 1) / flashcards.length) * 100 : 0;

  return (
    <div>
      <Topbar title="Flashcards" description="AI-generated flashcards for active recall" />
      <div className="p-6 space-y-6">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Select value={selectedModule} onValueChange={setSelectedModule}>
            <SelectTrigger className="flex-1 max-w-xs">
              <SelectValue placeholder="Select a module" />
            </SelectTrigger>
            <SelectContent>
              {modules.map(m => <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={generate} disabled={!selectedModule || generating} className="gap-2">
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {flashcards.length > 0 ? 'Regenerate' : 'Generate Flashcards'}
          </Button>
          {flashcards.length > 0 && (
            <Button variant="outline" onClick={shuffle} className="gap-2">
              <RotateCw className="w-4 h-4" /> Shuffle
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : flashcards.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="text-center py-16">
              <Layers className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="font-semibold text-foreground mb-1">No flashcards yet</h3>
              <p className="text-muted-foreground text-sm">Select a module and generate flashcards to start studying.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Progress */}
            <div className="flex items-center gap-3">
              <Progress value={progress} className="flex-1 h-2" />
              <span className="text-sm text-muted-foreground font-medium">{currentIndex + 1}/{flashcards.length}</span>
            </div>

            {/* Flashcard */}
            <div className="flex justify-center">
              <div
                className="w-full max-w-2xl cursor-pointer select-none"
                onClick={() => setFlipped(f => !f)}
                style={{ perspective: '1000px' }}
              >
                <div
                  className="relative w-full transition-transform duration-500"
                  style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)', minHeight: '280px' }}
                >
                  {/* Front */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 shadow-xl"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    {card?.topic && <Badge className="mb-4 bg-white/20 text-white border-0">{card.topic}</Badge>}
                    <p className="text-white text-xl font-semibold text-center leading-relaxed">{card?.front}</p>
                    <div className="flex items-center gap-1.5 text-white/50 text-sm mt-6">
                      <Eye className="w-3.5 h-3.5" /> Click to reveal answer
                    </div>
                  </div>
                  {/* Back */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 shadow-xl"
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  >
                    {card?.topic && <Badge className="mb-4 bg-white/20 text-white border-0">{card.topic}</Badge>}
                    <p className="text-white text-lg text-center leading-relaxed">{card?.back}</p>
                    <div className="flex items-center gap-1.5 text-white/50 text-sm mt-6">
                      <RotateCw className="w-3.5 h-3.5" /> Click to flip back
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex justify-center items-center gap-4">
              <Button
                variant="outline"
                onClick={() => { setCurrentIndex(i => Math.max(0, i - 1)); setFlipped(false); }}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>
              <Button
                onClick={() => { setCurrentIndex(i => Math.min(flashcards.length - 1, i + 1)); setFlipped(false); }}
                disabled={currentIndex === flashcards.length - 1}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <FlashcardsContent />
    </Suspense>
  );
}
