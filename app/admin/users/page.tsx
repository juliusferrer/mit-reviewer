'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Topbar } from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Shield, Loader as Loader2, UserCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Profile } from '@/lib/types/database';

export default function AdminUsersPage() {
  const { toast } = useToast();
  const supabase = createClient();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleRole = async (user: Profile) => {
    const newRole = user.role === 'admin' ? 'student' : 'admin';
    if (!confirm(`Change ${user.full_name || user.email}'s role to ${newRole}?`)) return;
    await supabase.from('profiles').update({ role: newRole }).eq('id', user.id);
    toast({ title: `Role updated to ${newRole}` });
    load();
  };

  const initials = (p: Profile) => {
    if (p.full_name) return p.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return p.email?.[0]?.toUpperCase() ?? 'U';
  };

  return (
    <div>
      <Topbar title="Manage Users" description="View and manage user roles" />
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                All Users ({users.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {users.map(u => (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors">
                    <Avatar className="w-9 h-9 flex-shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{initials(u)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{u.full_name || 'No name'}</div>
                      <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                    </div>
                    <div className="text-xs text-muted-foreground hidden sm:block">
                      {new Date(u.created_at).toLocaleDateString()}
                    </div>
                    <Badge
                      className={u.role === 'admin'
                        ? 'bg-amber-100 text-amber-700 border-0 gap-1 dark:bg-amber-950/30 dark:text-amber-400'
                        : 'bg-blue-100 text-blue-700 border-0 gap-1 dark:bg-blue-950/30 dark:text-blue-400'}
                    >
                      {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      {u.role}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleRole(u)}
                      className="text-xs flex-shrink-0"
                    >
                      {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
