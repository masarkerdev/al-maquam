import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { authApi } from '@/api/auth.api';
import { cn } from '@/lib/utils';

const schema = z.object({
  email: z.string().email('সঠিক ইমেইল ঠিকানা দিন'),
});

type FormData = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [sent,        setSent]        = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      await authApi.forgotPassword(data.email);
      setSent(true);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setServerError(msg ?? 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-[400px] animate-fade-in">

        {/* Back link */}
        <Link
          to="/login"
          className="mb-8 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          লগইনে ফিরে যান
        </Link>

        {/* Card */}
        <div className="rounded-xl border bg-card shadow-sm p-8 space-y-6">

          {/* Icon */}
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Mail className="h-5 w-5 text-primary" />
          </div>

          {/* Heading */}
          <div>
            <h1 className="text-xl font-bold text-foreground">পাসওয়ার্ড ভুলে গেছেন?</h1>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
              আপনার রেজিস্টার করা ইমেইল ঠিকানা দিন, আমরা পাসওয়ার্ড রিসেট করার একটি লিংক
              পাঠাব। লিংকটি ১৫ মিনিট পর মেয়াদ শেষ হয়ে যাবে।
            </p>
          </div>

          {/* Success state */}
          {sent ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                <div className="text-sm text-green-800">
                  <p className="font-medium">রিসেট লিংক পাঠানো হয়েছে!</p>
                  <p className="mt-0.5">
                    <strong>{getValues('email')}</strong> যদি রেজিস্টার করা থাকে, তাহলে শীঘ্রই
                    একটি ইমেইল পাবেন। আপনার inbox (এবং spam ফোল্ডার) দেখুন।
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSent(false); setServerError(null); }}
                className="w-full rounded-md border border-input py-2 text-sm font-medium hover:bg-muted transition-colors"
              >
                অন্য ইমেইলে পাঠান
              </button>
            </div>
          ) : (
            /* Form */
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

              {serverError && (
                <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{serverError}</p>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium text-foreground">
                  ইমেইল ঠিকানা
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@almaqam.org"
                  {...register('email')}
                  className={cn(
                    'flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm',
                    'placeholder:text-muted-foreground',
                    'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors',
                    errors.email ? 'border-destructive' : 'border-input',
                  )}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  'flex h-10 w-full items-center justify-center gap-2 rounded-md',
                  'bg-primary text-primary-foreground text-sm font-semibold',
                  'hover:bg-primary/90 active:scale-[0.98] transition-all duration-150',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                {isSubmitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> পাঠানো হচ্ছে…</>
                ) : (
                  'রিসেট লিংক পাঠান'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
