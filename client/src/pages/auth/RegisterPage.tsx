import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiClient } from '@/api/client';
import { cn } from '@/lib/utils';

const schema = z.object({
  fullName: z.string().min(2, 'নাম অন্তত ২ অক্ষরের হতে হবে'),
  phone:    z.string().min(10, 'সঠিক ফোন নম্বর দিন'),
  email:    z.string().email('সঠিক ইমেইল দিন'),
  password: z.string().min(8, 'পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে'),
  confirm:  z.string().min(1, 'পাসওয়ার্ড নিশ্চিত করুন'),
  address:  z.string().optional(),
}).refine(d => d.password === d.confirm, {
  message: 'পাসওয়ার্ড দুটো মিলছে না',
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
      setServerError(msg ?? 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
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
          <span className="text-lg font-semibold text-white tracking-tight">আল মাকাম ফাউন্ডেশন</span>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-white leading-tight">
            আমাদের ফাউন্ডেশন
            <br />
            <span className="text-brand">কমিউনিটিতে যোগ দিন।</span>
          </h1>
          <p className="text-base text-slate-400 max-w-sm leading-relaxed">
            রেজিস্টার করে আপনার চাঁদার ইতিহাস, ফাউন্ডেশনের নোটিশ ও সভার আপডেট দেখুন।
          </p>
          <div className="pt-4 space-y-3 text-sm text-slate-400">
            {['অ্যাকাউন্ট রেজিস্টার করুন', 'অ্যাডমিনের অনুমোদনের জন্য অপেক্ষা করুন', 'লগইন করে আপনার ড্যাশবোর্ড দেখুন'].map((step, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white text-xs font-bold shrink-0">
                  {i + 1}
                </div>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">© {new Date().getFullYear()} আল মাকাম ফাউন্ডেশন</p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-12">
        <div className="w-full max-w-[420px] space-y-6 animate-fade-in">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">AMF</div>
            <span className="font-semibold">আল মাকাম ফাউন্ডেশন</span>
          </div>

          {success ? (
            /* Success state */
            <div className="text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 mx-auto">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">রেজিস্ট্রেশন জমা হয়েছে!</h2>
                <p className="mt-2 text-muted-foreground">
                  স্বাগতম, <strong>{success.fullName}</strong>!
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  আপনার সদস্য নম্বর{' '}
                  <span className="font-mono font-bold text-primary">{success.membershipNo}</span>
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-4 text-sm text-amber-800 text-left">
                <p className="font-semibold mb-1">⏳ অনুমোদনের অপেক্ষায়</p>
                <p>আপনার অ্যাকাউন্টটি যাচাই করা হচ্ছে। অ্যাডমিন শীঘ্রই অনুমোদন করবেন। অনুমোদনের পর আপনি লগইন করতে পারবেন।</p>
              </div>
              <button onClick={() => navigate('/login')}
                className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                লগইনে যান
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-bold text-foreground">অ্যাকাউন্ট তৈরি করুন</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  আল মাকাম ফাউন্ডেশনের সদস্য হিসেবে রেজিস্টার করুন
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
                  <label className="text-sm font-medium">পূর্ণ নাম *</label>
                  <input {...register('fullName')} placeholder="আব্দুল্লাহ রহমান"
                    className={inputCls(!!errors.fullName)} />
                  {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">ফোন *</label>
                    <input {...register('phone')} placeholder="01XXXXXXXXX"
                      className={inputCls(!!errors.phone)} />
                    {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">ইমেইল *</label>
                    <input type="email" {...register('email')} placeholder="you@email.com"
                      className={inputCls(!!errors.email)} />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">ঠিকানা</label>
                  <input {...register('address')} placeholder="গ্রাম, উপজেলা, জেলা (ঐচ্ছিক)"
                    className={inputCls(false)} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">পাসওয়ার্ড *</label>
                  <div className="relative">
                    <input type={showPass ? 'text' : 'password'} {...register('password')}
                      placeholder="অন্তত ৮ অক্ষর"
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
                  <label className="text-sm font-medium">পাসওয়ার্ড নিশ্চিত করুন *</label>
                  <div className="relative">
                    <input type={showConfirm ? 'text' : 'password'} {...register('confirm')}
                      placeholder="পাসওয়ার্ড আবার দিন"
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
                    ? <><Loader2 className="h-4 w-4 animate-spin" />জমা হচ্ছে…</>
                    : <><UserPlus className="h-4 w-4" />রেজিস্টার</>
                  }
                </button>

                <p className="text-center text-sm text-muted-foreground">
                  ইতিমধ্যে অ্যাকাউন্ট আছে?{' '}
                  <Link to="/login" className="font-medium text-primary hover:underline">লগইন করুন</Link>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
