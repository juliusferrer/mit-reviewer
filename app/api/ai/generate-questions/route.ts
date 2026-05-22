import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getOpenAI } from '@/lib/openai';

export async function POST(req: NextRequest) {
  try {
    const { moduleId, subjectId, count = 20, type = 'all', userId } = await req.json();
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

    const finalSubjectId = subjectId || module.subject_id;

    // Check for existing questions first (for efficiency)
    const questionQuery = supabase.from('questions').select('*').eq('module_id', moduleId);
    if (type !== 'all') questionQuery.eq('type', type);
    const { data: existing } = await questionQuery;

    if (existing && existing.length >= count) {
      const shuffled = [...existing].sort(() => Math.random() - 0.5).slice(0, count);
      return NextResponse.json({ questions: shuffled });
    }

    const openai = getOpenAI();
    const truncated = module.extracted_text.slice(0, 12000);

    const typeInstruction = type === 'all'
      ? `Generate a mix: ${Math.ceil(count * 0.5)} multiple choice, ${Math.ceil(count * 0.25)} true/false, ${Math.floor(count * 0.25)} identification`
      : type === 'mcq' ? `Generate ${count} multiple choice questions`
      : type === 'true_false' ? `Generate ${count} true/false questions`
      : `Generate ${count} identification questions`;

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert exam question creator for academic subjects. Generate high-quality exam questions. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: `Generate exam questions from this module content.

Module: ${module.title}
Content: ${truncated}

${typeInstruction}

For multiple choice: provide 4 options labeled as the full text (no A/B/C/D prefix).
For true/false: correct_answer must be exactly "True" or "False".
For identification: correct_answer is the exact term/word/phrase.

Respond with JSON:
{
  "questions": [
    {
      "type": "mcq" | "true_false" | "identification",
      "question": "Question text",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"] (only for mcq, empty array for others),
      "correct_answer": "Exact correct answer",
      "explanation": "Brief explanation of the correct answer",
      "difficulty": "easy" | "medium" | "hard",
      "topic": "Topic/subtopic this question covers"
    }
  ]
}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
    });

    const content = JSON.parse(completion.choices[0].message.content ?? '{}');
    const generatedQuestions = content.questions ?? [];

    // Save to DB
    const toInsert = generatedQuestions.map((q: Record<string, unknown>) => ({
      module_id: moduleId,
      subject_id: finalSubjectId,
      type: q.type as string,
      question: q.question as string,
      options: q.options ?? [],
      correct_answer: q.correct_answer as string,
      explanation: q.explanation as string || '',
      difficulty: q.difficulty as string || 'medium',
      topic: q.topic as string || '',
    }));

    const { data: saved } = await supabase.from('questions').insert(toInsert).select();

    return NextResponse.json({ questions: saved ?? [] });
  } catch (err: unknown) {
    console.error('Generate questions error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
