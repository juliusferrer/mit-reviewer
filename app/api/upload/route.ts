import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const subjectId = formData.get('subjectId') as string;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const userId = formData.get('userId') as string;

    if (!file || !subjectId || !title || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 });
    }

    // 10MB limit
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll(), setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } }
    );

    // Store file as base64 text since we don't have Firebase Storage
    // In production, upload to Supabase Storage or Firebase Storage
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Extract text from PDF using basic text extraction
    let extractedText = '';
    try {
      // Simple text extraction from PDF buffer (look for text streams)
      const text = buffer.toString('latin1');
      const textMatches = text.match(/BT[\s\S]*?ET/g) ?? [];
      const tfMatches = text.match(/\(([^)]+)\)\s*Tj/g) ?? [];

      extractedText = tfMatches
        .map(m => m.replace(/^\(/, '').replace(/\)\s*Tj$/, ''))
        .join(' ')
        .replace(/\\n/g, '\n')
        .slice(0, 50000);

      // If simple extraction fails, use raw text
      if (!extractedText.trim()) {
        extractedText = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').slice(0, 50000);
      }
    } catch {
      extractedText = 'Text extraction failed. Please ensure this is a text-based PDF.';
    }

    // Store URL as placeholder (in production, upload to storage)
    const fileUrl = `pdf://${file.name}`;

    const { data: module, error } = await supabase.from('modules').insert({
      subject_id: subjectId,
      title,
      description: description || '',
      file_url: fileUrl,
      file_name: file.name,
      file_size: file.size,
      extracted_text: extractedText || 'No text could be extracted from this PDF.',
      status: extractedText ? 'ready' : 'error',
      uploaded_by: userId,
    }).select().maybeSingle();

    if (error) throw error;
    return NextResponse.json({ module });
  } catch (err: unknown) {
    console.error('Upload error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
