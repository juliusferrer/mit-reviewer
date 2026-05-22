import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getOpenAI } from '@/lib/openai';

export async function POST(req: NextRequest) {
  try {
    const { moduleId, userId } = await req.json();
    if (!moduleId) return NextResponse.json({ error: 'Missing moduleId' }, { status: 400 });

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll(), setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } }
    );

    const { data: module } = await supabase.from('modules').select('*').eq('id', moduleId).maybeSingle();
    if (!module) return NextResponse.json({ error: 'Module not found' }, { status: 404 });
    if (!module.extracted_text) return NextResponse.json({ error: 'Module has no text content' }, { status: 400 });

    const openai = getOpenAI();
    const truncated = module.extracted_text.slice(0, 12000);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert educator creating flashcards for active recall study. Always respond with valid JSON.' },
        {
          role: 'user',
          content: `Create 20-30 flashcards from this module content for active recall studying.

Module: ${module.title}
Content: ${truncated}

Each flashcard should test a single important concept, term, or fact.
Front: A question or prompt
Back: The concise answer or explanation

Respond with JSON:
{
  "flashcards": [
    {
      "front": "Question or prompt",
      "back": "Answer or explanation",
      "topic": "Topic this card covers"
    }
  ]
}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    });

    const content = JSON.parse(completion.choices[0].message.content ?? '{}');
    const cards = content.flashcards ?? [];

    // Delete old and insert new
    await supabase.from('flashcards').delete().eq('module_id', moduleId);

    const toInsert = cards.map((c: { front: string; back: string; topic?: string }) => ({
      module_id: moduleId,
      subject_id: module.subject_id,
      front: c.front,
      back: c.back,
      topic: c.topic || '',
    }));

    const { data: saved } = await supabase.from('flashcards').insert(toInsert).select();
    return NextResponse.json({ flashcards: saved ?? [] });
  } catch (err: unknown) {
    console.error('Generate flashcards error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
