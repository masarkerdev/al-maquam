import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn } from '@/lib/utils';

const schema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  phone:    z.string().min(10, 'Enter a valid phone number'),
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm:  z.string().min(1, 'Please confirm your password'),
  address:  z.string().optional(),
}).refine(d => d.password === d.confirm, {
  message: 'Passwords do not match',
  path:    ['confirm'],
});

type FormData = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success,     setSuccess]     = useState<{ membershipNo: string; fullName: string } | null>(null);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setServerError('');
    try {
      const res = await apiClient.post('/auth/register', {
        fullName: data.fullName,
        phone:    data.phone,
        email:    data.email,
        password: data.password,
        address:  data.address || undefined,
      });
      setSuccess(res.data.data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setServerError(msg ?? 'Registration failed. Please try again.');
    }
  };

  const inputCls = (hasError: boolean) => cn(
    'flex h-10 w-full rounded-xl border bg-background px-3 py-2 text-sm',
    'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-colors',
    hasError ? 'border-destructive focus:ring-destructive' : 'border-input',
  );

  return (
    <div className="flex min-h-screen">

      {/* Left panel */}
      <div className="auth-pattern hidden lg:flex lg:w-5/12 xl:w-1/2 flex-col justify-between p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white font-bold text-sm shadow-lg">
            AMF
          </div>
          <span className="text-lg font-semibold text-white tracking-tight">Al Maqam Foundation</span>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Join our foundation
            <br />
            <span className="text-brand">community.</span>
          </h1>
          <p className="text-base text-slate-400 max-w-sm leading-relaxed">
            Register to access your contribution history, foundation notices, and meeting updates.
          </p>
          <div className="pt-4 space-y-3 text-sm text-slate-400">
            {['Register your account', 'Wait for admin approval', 'Login and view your dashboard'].map((step, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white text-xs font-bold shrink-0">
                  {i + 1}
                </div>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">© {new Date().getFullYear()} Al Maqam Foundation</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-12">
        <div className="w-full max-w-[420px] space-y-6 animate-fade-in">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">AMF</div>
            <span className="font-semibold">Al Maqam Foundation</span>
          </div>

          {success ? (
            /* Success state */
            <div className="text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 mx-auto">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Registration Submitted!</h2>
                <p className="mt-2 text-muted-foreground">
                  Welcome, <strong>{success.fullName}</strong>!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Your membership number is{' '}
                  <span className="font-mono font-bold text-primary">{success.membershipNo}</span>
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-4 text-sm text-amber-800 text-left">
                <p className="font-semibold mb-1">⏳ Pending Approval</p>
                <p>Your account is under review. The administrator will approve it shortly. You will be able to login after approval.</p>
              </div>
              <button onClick={() => navigate('/login')}
                className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                Go to Login
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Create Account</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Register as a member of Al Maqam Foundation
                </p>
              </div>

              {serverError && (
                <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{serverError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Full Name *</label>
                  <input {...register('fullName')} placeholder="Abdullah Rahman"
                    className={inputCls(!!errors.fullName)} />
                  {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Phone *</label>
                    <input {...register('phone')} placeholder="01XXXXXXXXX"
                      className={inputCls(!!errors.phone)} />
                    {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Email *</label>
                    <input type="email" {...register('email')} placeholder="you@email.com"
                      className={inputCls(!!errors.email)} />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Address</label>
                  <input {...register('address')} placeholder="Village, Upazila, District (optional)"
                    className={inputCls(false)} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Password *</label>
                  <div className="relative">
                    <input type={showPass ? 'text' : 'password'} {...register('password')}
                      placeholder="Min. 8 characters"
                      className={cn(inputCls(!!errors.password), 'pr-10')} />
                    <button type="button" tabIndex={-1}
                      onClick={() => setShowPass(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Confirm Password *</label>
                  <div className="relative">
                    <input type={showConfirm ? 'text' : 'password'} {...register('confirm')}
                      placeholder="Repeat password"
                      className={cn(inputCls(!!errors.confirm), 'pr-10')} />
                    <button type="button" tabIndex={-1}
                      onClick={() => setShowConfirm(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}
                </div>

                <button type="submit" disabled={isSubmitting}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
                  {isSubmitting
                    ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</>
                    : <><UserPlus className="h-4 w-4" />Register</>
                  }
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
