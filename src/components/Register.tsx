import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2, Github } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle, loginWithGithub } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || sessionStorage.getItem('authRedirect') || '/';

  useEffect(() => {
    const fromState = (location.state as any)?.from;
    if (fromState) {
      sessionStorage.setItem('authRedirect', fromState);
    } else {
      // If we landed here without a target (e.g. sidebar login), clear any stale target
      sessionStorage.removeItem('authRedirect');
    }
  }, [location.state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      sessionStorage.removeItem('authRedirect');
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      setLoading(true);
      loginWithGithub(code)
        .then(() => {
          sessionStorage.removeItem('authRedirect');
          navigate(from, { replace: true });
        })
        .catch(err => {
          setError(err.message);
          setLoading(false);
        });
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [loginWithGithub, navigate, from]);

  const handleGithubLogin = () => {
    const clientId = import.meta.env.VITE_GITHUB_CLIENT_ID;
    if (!clientId) {
      setError('GitHub login is not configured');
      return;
    }
    const redirectUri = `${window.location.origin  }/register`;
    window.location.href = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email`;
  };

  return (
    <div className="flex min-h-[calc(100vh-200px)] items-center justify-center px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-7 rounded-xl border border-black/10 bg-white p-6 shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)] sm:p-8">
        <div className="text-center">
          <span aria-hidden="true" className="mx-auto mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">
            <img src="/mascot/cat.svg" alt="" width={56} height={56} className="h-full w-full object-contain p-1 [image-rendering:pixelated]" />
          </span>
          <p className="pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950" />
            Collective index
          </p>
          <h2 className="text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Or{' '}
            <Link to="/login" className="font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200">
              sign in to existing account
            </Link>
          </p>
          {from === '/submit' && (
            <p className="mx-auto mt-4 max-w-sm rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-left text-sm leading-relaxed text-zinc-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-zinc-200">
              <span className="font-bold text-zinc-950 dark:text-zinc-50">Almost there.</span>{' '}
              Create your account to finish submitting — your draft is saved in this tab
              and links to your dashboard for review tracking.
            </p>
          )}
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex flex-col items-center gap-3">
            <div className="w-full max-w-[320px] overflow-hidden rounded-[4px] [&>div]:flex [&>div]:justify-center">
              <GoogleLogin
                theme="outline"
                shape="rectangular"
                text="continue_with"
                size="large"
                width="320"
                onSuccess={async (credentialResponse) => {
                  if (credentialResponse.credential) {
                    setError('');
                    try {
                      await loginWithGoogle(credentialResponse.credential);
                      sessionStorage.removeItem('authRedirect');
                      navigate(from, { replace: true });
                    } catch (err: any) {
                      setError(err.message);
                    }
                  }
                }}
                onError={() => setError('Google Signup failed')}
              />
            </div>
            
            <button
              onClick={handleGithubLogin}
              disabled={loading}
              className="flex h-[40px] w-full max-w-[320px] items-center justify-center gap-3 rounded-md border border-black/15 bg-white px-4 py-2 text-sm font-bold text-zinc-800 transition-colors hover:border-amber-500 hover:bg-amber-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50 dark:border-white/15 dark:bg-zinc-950/50 dark:text-zinc-100 dark:hover:bg-amber-400/10"
            >
              <Github className="h-5 w-5" />
              Sign up with GitHub
            </button>
          </div>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-black/10 dark:border-white/10" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-zinc-500 dark:bg-[#14120e] dark:text-zinc-400">
                  Or sign up with email
                </span>
              </div>
            </div>
          </div>
        </div>

        <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-center text-sm font-medium text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300">
              {error}
            </div>
          )}
          <div className="rounded-md shadow-xs -space-y-px">
            <div>
              <label htmlFor="auth-name" className="sr-only">Full name</label>
              <input
                id="auth-name"
                autoComplete="name"
                type="text"
                required
                className="relative block w-full appearance-none border border-black/15 bg-white px-3.5 py-2.5 text-base text-zinc-950 placeholder-zinc-400 focus:z-10 focus:border-amber-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500 dark:border-white/15 dark:bg-zinc-950/50 dark:text-zinc-50 dark:placeholder-zinc-500 sm:text-sm rounded-t-md"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="auth-email" className="sr-only">Email address</label>
              <input
                id="auth-email"
                autoComplete="email"
                type="email"
                required
                className="relative block w-full appearance-none border border-black/15 bg-white px-3.5 py-2.5 text-base text-zinc-950 placeholder-zinc-400 focus:z-10 focus:border-amber-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500 dark:border-white/15 dark:bg-zinc-950/50 dark:text-zinc-50 dark:placeholder-zinc-500 sm:text-sm"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="auth-password" className="sr-only">Password</label>
              <input
                id="auth-password"
                autoComplete="new-password"
                type="password"
                required
                className="relative block w-full appearance-none border border-black/15 bg-white px-3.5 py-2.5 text-base text-zinc-950 placeholder-zinc-400 focus:z-10 focus:border-amber-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500 dark:border-white/15 dark:bg-zinc-950/50 dark:text-zinc-50 dark:placeholder-zinc-500 sm:text-sm rounded-b-md"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="relative flex w-full justify-center rounded-md px-4 py-2.5 text-sm font-bold transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50 bg-zinc-950 text-amber-300 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]"
            >
              {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Sign up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
