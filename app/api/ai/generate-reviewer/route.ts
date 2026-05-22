import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getOpenAI } from '@/lib/openai';

export async function POST(req: NextRequest) {
  try {
    const { moduleId, userId } = await req.json();
    if (!moduleId || !userId) return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll(), setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } }
    );

    const { data: module } = await supabase.from('modules').select('*, subjects(name, code)').eq('id', moduleId).maybeSingle();
    if (!module) return NextResponse.json({ error: 'Module not found' }, { status: 404 });
    if (!module.extracted_text) return NextResponse.json({ error: 'Module has no extracted text' }, { status: 400 });

    const openai = getOpenAI();
    const truncated = module.extracted_text.slice(0, 12000);

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert educational content creator. Generate comprehensive study reviewers from academic module content. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: `Analyze this module content and generate a comprehensive study reviewer.

Module: ${module.title}
Subject: ${(module.subjects as { name: string } | null)?.name ?? 'Unknown'}

Content:
${truncated}

Respond with JSON in this exact format:
{
  "summary": "A comprehensive 3-4 paragraph summary of the entire module",
  "key_concepts": [
    {"title": "Concept Title", "description": "Detailed explanation of the concept"},
    ... (10-15 concepts)
  ],
  "important_terms": [
    {"term": "Term Name", "definition": "Clear definition"},
    ... (15-25 terms)
  ],
  "study_notes": "Important study tips, exam pointers, and things to memorize"
}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const content = JSON.parse(completion.choices[0].message.content ?? '{}');

    const { data: existing } = await supabase.from('reviewers').select('id').eq('module_id', moduleId).maybeSingle();

    let reviewer;
    if (existing) {
      const { data } = await supabase.from('reviewers').update({
        summary: content.summary,
        key_concepts: content.key_concepts,
        important_terms: content.important_terms,
        study_notes: content.study_notes,
        updated_at: new Date().toISOString(),
      }).eq('id', existing.id).select().maybeSingle();
      reviewer = data;
    } else {
      const { data } = await supabase.from('reviewers').insert({
        module_id: moduleId,
        subject_id: module.subject_id,
        summary: content.summary,
        key_concepts: content.key_concepts,
        important_terms: content.important_terms,
        study_notes: content.study_notes,
        generated_by: userId,
      }).select().maybeSingle();
      reviewer = data;
    }

    return NextResponse.json({ reviewer });
  } catch (err: unknown) {
    console.error('Generate reviewer error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
