import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye, EyeOff, ArrowLeft, Loader2,
  CheckCircle2, AlertCircle, ShieldCheck,
} from 'lucide-react';
import { authApi } from '@/api/auth.api';
import { cn } from '@/lib/utils';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

// ── Password strength indicator ────────────────────────────────────────────────

function StrengthBar({ password }: { password: string }) {
  const checks = [
    { label: '8+ characters', ok: password.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /[0-9]/.test(password) },
    { label: 'Special character', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const color  = passed <= 1 ? 'bg-destructive' : passed <= 2 ? 'bg-amber-500' : passed <= 3 ? 'bg-yellow-400' : 'bg-green-500';

  if (!password) return null;

  return (
    <div className="space-y-2 animate-fade-in">
      {/* Bar */}
      <div className="flex gap-1">
        {[0,1,2,3].map((i) => (
          <div key={i} className={cn('h-1 flex-1 rounded-full transition-all duration-300', i < passed ? color : 'bg-muted')} />
        ))}
      </div>
      {/* Requirements */}
      <div className="grid grid-cols-2 gap-1">
        {checks.map((c) => (
          <div key={c.label} className="flex items-center gap-1.5 text-xs">
            <div className={cn('h-1.5 w-1.5 rounded-full', c.ok ? 'bg-green-500' : 'bg-muted-foreground/40')} />
            <span className={c.ok ? 'text-green-700' : 'text-muted-foreground'}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function ResetPasswordPage() {
  const [searchParams]   = useSearchParams();
  const navigate         = useNavigate();
  const token            = searchParams.get('token') ?? '';

  const [showNew,      setShowNew]      = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [done,         setDone]         = useState(false);
  const [serverError,  setServerError]  = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const newPassword = watch('newPassword', '');

  const onSubmit = async (data: FormData) => {
    if (!token) { setServerError('Reset token is missing. Please use the link from your email.'); return; }
    setServerError(null);
    try {
      await authApi.resetPassword(token, data.newPassword, data.confirmPassword);
      setDone(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setServerError(msg ?? 'Reset failed. The link may have expired.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-[420px] animate-fade-in">

        <Link
          to="/login"
          className="mb-8 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>

        <div className="rounded-xl border bg-card shadow-sm p-8 space-y-6">

          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-foreground">Set new password</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Create a strong password for your account. You&apos;ll be redirected to sign in after.
            </p>
          </div>

          {/* No token warning */}
          {!token && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800">
                Reset token not found. Please use the link sent to your email.
              </p>
            </div>
          )}

          {/* Success */}
          {done ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                <div className="text-sm text-green-800">
                  <p className="font-medium">Password updated!</p>
                  <p className="mt-0.5">You can now sign in with your new password.</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/login')}
                className="flex h-10 w-full items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
              >
                Go to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

              {serverError && (
                <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{serverError}</p>
                </div>
              )}

              {/* New password */}
              <div className="space-y-1.5">
                <label htmlFor="newPassword" className="text-sm font-medium text-foreground">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="newPassword"
                    type={showNew ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    {...register('newPassword')}
                    className={cn(
                      'flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm pr-10',
                      'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors',
                      errors.newPassword ? 'border-destructive' : 'border-input',
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="text-xs text-destructive">{errors.newPassword.message}</p>
                )}
                <StrengthBar password={newPassword} />
              </div>

              {/* Confirm */}
              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Repeat password"
                    {...register('confirmPassword')}
                    className={cn(
                      'flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm pr-10',
                      'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors',
                      errors.confirmPassword ? 'border-destructive' : 'border-input',
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !token}
                className={cn(
                  'flex h-10 w-full items-center justify-center gap-2 rounded-md',
                  'bg-primary text-primary-foreground text-sm font-semibold',
                  'hover:bg-primary/90 active:scale-[0.98] transition-all duration-150',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                {isSubmitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Updating…</>
                ) : (
                  'Set new password'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
