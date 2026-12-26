import React, { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { AlertCircle, Loader2, Lock, Mail, Store } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const THEME_KEY = 'mcd_stockchef_theme';

interface AuthGateRenderProps {
  userEmail: string | null;
  onSignOut: (() => void) | null;
}

interface AuthGateProps {
  children: (props: AuthGateRenderProps) => React.ReactNode;
}

function applyStoredTheme(): void {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    const shouldDark =
      stored === 'dark' ||
      (stored !== 'light' &&
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    const root = document.documentElement;
    if (shouldDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  } catch {
    // Ignore storage errors
  }
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(isSupabaseConfigured);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    applyStoredTheme();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setChecking(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setChecking(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        setChecking(false);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured || !supabase) {
    return <>{children({ userEmail: null, onSignOut: null })}</>;
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Introduza o email e a palavra-passe.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('invalid login credentials')) {
          setErrorMsg('Email ou palavra-passe incorretos.');
        } else if (msg.includes('email not confirmed')) {
          setErrorMsg('Conta ainda não confirmada pelo administrador.');
        } else {
          setErrorMsg('Não foi possível iniciar sessão. Tente novamente.');
        }
      }
    } catch {
      setErrorMsg('Erro de ligação. Verifique a sua rede e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setPassword('');
    setErrorMsg(null);
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
          <span>A verificar sessão...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="app-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-slate-900 dark:text-slate-100">
        {/* Ambient glow accents */}
        <div className="pointer-events-none fixed -left-24 -top-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl dark:bg-amber-500/12" />
        <div className="pointer-events-none fixed -bottom-24 -right-24 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl dark:bg-indigo-500/15" />

        <div className="animate-panel-in relative w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-md sm:p-8 dark:border-slate-800/90 dark:bg-slate-900/90 dark:shadow-black/40">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3.5 flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30 ring-1 ring-amber-300/60 dark:ring-amber-400/40">
              <Store className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Centro de Operações
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Acesso reservado a gerentes autenticados
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                StockChef
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                LV
              </span>
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30">
                Formações
              </span>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800 ring-1 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
                Planta
              </span>
            </div>
          </div>

          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="gerente@loja.pt"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Palavra-passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-amber-500 dark:focus:bg-slate-800"
                />
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>A entrar...</span>
                </>
              ) : (
                <span>Iniciar Sessão</span>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] text-slate-400 dark:text-slate-500">
            Contas geridas pelo administrador da loja.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {children({
        userEmail: session.user?.email ?? null,
        onSignOut: handleSignOut,
      })}
    </>
  );
};
