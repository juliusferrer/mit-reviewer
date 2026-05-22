'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, BookOpen, FileText, ClipboardList, Shield, Loader as Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function AdminPage() {
  const [stats, setStats] = useState({ users: 0, subjects: 0, modules: 0, exams: 0 });
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const [uRes, sRes, mRes, eRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('subjects').select('id', { count: 'exact' }),
        supabase.from('modules').select('id', { count: 'exact' }),
        supabase.from('exam_results').select('id', { count: 'exact' }),
      ]);
      setStats({ users: uRes.count ?? 0, subjects: sRes.count ?? 0, modules: mRes.count ?? 0, exams: eRes.count ?? 0 });
      setLoading(false);
    };
    load();
  }, []);

  const cards = [
    { label: 'Total Users', value: stats.users, icon: Users, href: '/admin/users', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30' },
    { label: 'Subjects', value: stats.subjects, icon: BookOpen, href: '/admin/subjects', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
    { label: 'Modules', value: stats.modules, icon: FileText, href: '/admin/modules', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/30' },
    { label: 'Total Exams Taken', value: stats.exams, icon: ClipboardList, href: '#', color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-950/30' },
  ];

  return (
    <div>
      <Topbar title="Admin Panel" description="Manage your MIT Reviewer platform" />
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <Shield className="w-5 h-5 text-amber-600" />
          <span className="text-sm text-amber-700 dark:text-amber-400 font-medium">Admin access — manage the entire platform from here.</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(({ label, value, icon: Icon, href, color, bg }) => (
            <Card key={label} className="hover:shadow-md transition-all">
              <CardContent className="p-5">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div className="text-2xl font-bold text-foreground">{loading ? '—' : value}</div>
                <div className="text-sm text-muted-foreground mb-3">{label}</div>
                {href !== '#' && (
                  <Link href={href}>
                    <Button size="sm" variant="outline" className="text-xs w-full">Manage</Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            { href: '/admin/subjects', label: 'Manage Subjects', icon: BookOpen, desc: 'Create and edit subjects' },
            { href: '/admin/modules', label: 'Upload Modules', icon: FileText, desc: 'Upload PDF modules' },
            { href: '/admin/users', label: 'Manage Users', icon: Users, desc: 'View and edit user roles' },
          ].map(({ href, label, icon: Icon, desc }) => (
            <Link key={href} href={href}>
              <Card className="hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer">
                <CardContent className="p-5">
                  <Icon className="w-6 h-6 text-primary mb-2" />
                  <div className="font-semibold text-foreground">{label}</div>
                  <div className="text-sm text-muted-foreground">{desc}</div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
