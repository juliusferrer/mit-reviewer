import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Brain, FileText, ChartBar as BarChart2, Layers, Zap, Award, Shield } from 'lucide-react';

export default function LandingPage() {
  const features = [
    { icon: Brain, title: 'AI Reviewer Generator', desc: 'Get instant summaries, key concepts, and important terms from any module.' },
    { icon: FileText, title: 'Smart Questionnaires', desc: 'Auto-generate MCQs, True/False, and Identification questions with answer keys.' },
    { icon: Zap, title: 'Online Exam System', desc: 'Timed exams with randomized questions, auto-checking, and instant scoring.' },
    { icon: BarChart2, title: 'Result Analytics', desc: 'Track weak topics, exam history, and progress over time.' },
    { icon: Layers, title: 'Flashcard Mode', desc: 'AI-powered flashcards for efficient active recall study sessions.' },
    { icon: Shield, title: 'Secure & Role-Based', desc: 'Admin and student roles with full authentication and data security.' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Nav */}
      <nav className="border-b border-white/10 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-xl">MIT Reviewer</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" className="text-white/80 hover:text-white hover:bg-white/10">Sign In</Button>
            </Link>
            <Link href="/auth/register">
              <Button className="bg-blue-500 hover:bg-blue-600 text-white">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <Badge className="mb-6 bg-blue-500/20 text-blue-300 border-blue-500/30 text-sm px-4 py-1">
          AI-Powered Educational Platform
        </Badge>
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
          Study Smarter with<br />
          <span className="text-blue-400">AI-Generated</span> Reviews
        </h1>
        <p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto leading-relaxed">
          Upload your modules, let AI create comprehensive reviewers and questionnaires,
          then test yourself with timed online exams. Built for MIT students.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/auth/register">
            <Button size="lg" className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-6 text-lg rounded-xl">
              Start Studying Free
            </Button>
          </Link>
          <Link href="/auth/login">
            <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10 px-8 py-6 text-lg rounded-xl">
              Sign In
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 mt-20 max-w-lg mx-auto">
          {[['AI-Powered', 'Reviews'], ['3 Types', 'Questions'], ['Real-time', 'Analytics']].map(([val, label]) => (
            <div key={label} className="text-center">
              <div className="text-2xl font-bold text-white">{val}</div>
              <div className="text-sm text-white/50">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Everything You Need to Ace Your Exams</h2>
        <p className="text-white/50 text-center mb-12 max-w-xl mx-auto">
          From PDF upload to AI-generated exams — a complete study ecosystem.
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all hover:-translate-y-1">
              <div className="w-11 h-11 rounded-xl bg-blue-500/20 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">{title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-12 text-center">
          <Award className="w-12 h-12 text-white mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Transform Your Study Sessions?</h2>
          <p className="text-blue-100 mb-8 max-w-md mx-auto">Join MIT students using AI to study smarter, not harder.</p>
          <Link href="/auth/register">
            <Button size="lg" className="bg-white text-blue-700 hover:bg-blue-50 px-10 py-6 text-lg rounded-xl font-semibold">
              Get Started Today
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-white/40 text-sm">
        <p>MIT Reviewer &copy; 2026 &mdash; AI-Powered Educational Platform</p>
      </footer>
    </div>
  );
}

