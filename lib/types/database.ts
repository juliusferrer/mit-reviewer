export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; email: string; full_name: string; avatar_url: string; role: 'admin' | 'student'; created_at: string; updated_at: string };
        Insert: { id: string; email: string; full_name?: string; avatar_url?: string; role?: 'admin' | 'student'; created_at?: string; updated_at?: string };
        Update: { id?: string; email?: string; full_name?: string; avatar_url?: string; role?: 'admin' | 'student'; created_at?: string; updated_at?: string };
      };
      subjects: {
        Row: { id: string; name: string; code: string; description: string; color: string; icon: string; created_by: string | null; is_active: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; code: string; description?: string; color?: string; icon?: string; created_by?: string | null; is_active?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; code?: string; description?: string; color?: string; icon?: string; created_by?: string | null; is_active?: boolean; created_at?: string; updated_at?: string };
      };
      modules: {
        Row: { id: string; subject_id: string; title: string; description: string; file_url: string; file_name: string; file_size: number; extracted_text: string; status: 'processing' | 'ready' | 'error'; uploaded_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; subject_id: string; title: string; description?: string; file_url: string; file_name: string; file_size?: number; extracted_text?: string; status?: 'processing' | 'ready' | 'error'; uploaded_by?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; subject_id?: string; title?: string; description?: string; file_url?: string; file_name?: string; file_size?: number; extracted_text?: string; status?: 'processing' | 'ready' | 'error'; uploaded_by?: string | null; created_at?: string; updated_at?: string };
      };
      reviewers: {
        Row: { id: string; module_id: string; subject_id: string; summary: string; key_concepts: Json; important_terms: Json; study_notes: string; generated_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; module_id: string; subject_id: string; summary?: string; key_concepts?: Json; important_terms?: Json; study_notes?: string; generated_by?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; module_id?: string; subject_id?: string; summary?: string; key_concepts?: Json; important_terms?: Json; study_notes?: string; generated_by?: string | null; created_at?: string; updated_at?: string };
      };
      questions: {
        Row: { id: string; module_id: string; subject_id: string; reviewer_id: string | null; type: 'mcq' | 'true_false' | 'identification'; question: string; options: Json; correct_answer: string; explanation: string; difficulty: 'easy' | 'medium' | 'hard'; topic: string; created_at: string };
        Insert: { id?: string; module_id: string; subject_id: string; reviewer_id?: string | null; type: 'mcq' | 'true_false' | 'identification'; question: string; options?: Json; correct_answer: string; explanation?: string; difficulty?: 'easy' | 'medium' | 'hard'; topic?: string; created_at?: string };
        Update: { id?: string; module_id?: string; subject_id?: string; reviewer_id?: string | null; type?: 'mcq' | 'true_false' | 'identification'; question?: string; options?: Json; correct_answer?: string; explanation?: string; difficulty?: 'easy' | 'medium' | 'hard'; topic?: string; created_at?: string };
      };
      exam_attempts: {
        Row: { id: string; user_id: string; subject_id: string; module_id: string | null; question_ids: Json; answers: Json; status: 'in_progress' | 'completed' | 'abandoned'; time_limit: number; time_spent: number; started_at: string; completed_at: string | null; created_at: string };
        Insert: { id?: string; user_id: string; subject_id: string; module_id?: string | null; question_ids?: Json; answers?: Json; status?: 'in_progress' | 'completed' | 'abandoned'; time_limit?: number; time_spent?: number; started_at?: string; completed_at?: string | null; created_at?: string };
        Update: { id?: string; user_id?: string; subject_id?: string; module_id?: string | null; question_ids?: Json; answers?: Json; status?: 'in_progress' | 'completed' | 'abandoned'; time_limit?: number; time_spent?: number; started_at?: string; completed_at?: string | null; created_at?: string };
      };
      exam_results: {
        Row: { id: string; attempt_id: string; user_id: string; subject_id: string; module_id: string | null; total_questions: number; correct_answers: number; wrong_answers: number; score_percentage: number; question_results: Json; weak_topics: Json; strong_topics: Json; time_spent: number; created_at: string };
        Insert: { id?: string; attempt_id: string; user_id: string; subject_id: string; module_id?: string | null; total_questions?: number; correct_answers?: number; wrong_answers?: number; score_percentage?: number; question_results?: Json; weak_topics?: Json; strong_topics?: Json; time_spent?: number; created_at?: string };
        Update: { id?: string; attempt_id?: string; user_id?: string; subject_id?: string; module_id?: string | null; total_questions?: number; correct_answers?: number; wrong_answers?: number; score_percentage?: number; question_results?: Json; weak_topics?: Json; strong_topics?: Json; time_spent?: number; created_at?: string };
      };
      flashcards: {
        Row: { id: string; module_id: string; subject_id: string; front: string; back: string; topic: string; created_at: string };
        Insert: { id?: string; module_id: string; subject_id: string; front: string; back: string; topic?: string; created_at?: string };
        Update: { id?: string; module_id?: string; subject_id?: string; front?: string; back?: string; topic?: string; created_at?: string };
      };
      study_sessions: {
        Row: { id: string; user_id: string; subject_id: string; module_id: string | null; session_type: 'review' | 'flashcard' | 'exam' | 'reading'; duration: number; created_at: string };
        Insert: { id?: string; user_id: string; subject_id: string; module_id?: string | null; session_type?: 'review' | 'flashcard' | 'exam' | 'reading'; duration?: number; created_at?: string };
        Update: { id?: string; user_id?: string; subject_id?: string; module_id?: string | null; session_type?: 'review' | 'flashcard' | 'exam' | 'reading'; duration?: number; created_at?: string };
      };
    };
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Subject = Database['public']['Tables']['subjects']['Row'];
export type Module = Database['public']['Tables']['modules']['Row'];
export type Reviewer = Database['public']['Tables']['reviewers']['Row'];
export type Question = Database['public']['Tables']['questions']['Row'];
export type ExamAttempt = Database['public']['Tables']['exam_attempts']['Row'];
export type ExamResult = Database['public']['Tables']['exam_results']['Row'];
export type Flashcard = Database['public']['Tables']['flashcards']['Row'];
export type StudySession = Database['public']['Tables']['study_sessions']['Row'];

export interface KeyConcept { title: string; description: string }
export interface ImportantTerm { term: string; definition: string }
export interface QuestionResult { question_id: string; question: string; user_answer: string; correct_answer: string; is_correct: boolean; topic: string; type: string }
