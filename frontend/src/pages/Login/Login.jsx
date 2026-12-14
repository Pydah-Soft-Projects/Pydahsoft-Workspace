import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { API_BASE_URL } from '../../config/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme-toggle';
import { ArrowLeftIcon, ArrowRightIcon, CodeXmlIcon, LockKeyholeIcon } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'PydahSoft | Sign In';
  }, []);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (data.data.token) {
          sessionStorage.setItem('pydahsoft_token', data.data.token);
          sessionStorage.setItem('pydahsoft_user', JSON.stringify(data.data));
          localStorage.setItem('pydahsoft_token', data.data.token);
          localStorage.setItem('pydahsoft_user', JSON.stringify(data.data));
        }
        const pendingMeetingId = localStorage.getItem('pydahsoft_pending_meeting_id');
        if (pendingMeetingId) {
          localStorage.removeItem('pydahsoft_pending_meeting_id');
          if (onLoginSuccess) onLoginSuccess(data.data);
          window.location.replace(`/#/meetings/${pendingMeetingId}`);
        } else {
          localStorage.setItem('pydahsoft_active_tab', 'overview');
          if (onLoginSuccess) onLoginSuccess(data.data);
          navigate('/dashboard', { replace: true });
        }
      } else {
        const errorMsg = data.error?.message || data.message || 'Invalid credentials';
        setError(errorMsg);
        setLoading(false);
      }
    } catch {
      setError('Unable to reach server. Verify the backend service is running.');
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-svh flex-col justify-between bg-background text-foreground overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[420px] rounded-full bg-[#00c5b5]/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-0 h-[420px] w-[420px] rounded-full bg-[#071c46]/10 dark:bg-[#00c5b5]/8 blur-[120px]"
      />

      <header className="relative z-10 flex w-full items-center justify-between px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#00c5b5] text-[#061638] shadow-xs transition-transform group-hover:scale-105">
            <CodeXmlIcon className="size-4 stroke-[2.5]" />
          </span>
          <span className="text-base font-bold tracking-tight">PydahSoft</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="h-8 gap-1.5 text-xs"
          >
            <ArrowLeftIcon className="size-3.5" />
            Home
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-6">
        <Card className="border-border/80 shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-[#00c5b5]/15 text-[#009e91] dark:text-[#19d6c6]">
              <LockKeyholeIcon className="size-5" />
            </div>
            <CardTitle className="text-xl font-bold tracking-tight">
              Sign in to Workspace
            </CardTitle>
            <CardDescription className="text-xs">
              Enter your account credentials to continue
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-xs font-medium">
                  Username
                </Label>
                <Input
                  id="username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-medium">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-9 font-semibold gap-1.5 mt-1"
              >
                {loading ? (
                  'Signing in...'
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRightIcon className="size-3.5" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs text-muted-foreground">
        © 2026 PydahSoft. All rights reserved.
      </footer>
    </div>
  );
}
