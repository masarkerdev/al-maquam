import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, LogIn, Loader2, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { APP_NAME } from "@/lib/constants";
import { cn, toBengaliDigits } from "@/lib/utils";

// ── Validation schema ─────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email("সঠিক ইমেইল ঠিকানা দিন"),
  password: z.string().min(1, "পাসওয়ার্ড দিন"),
});

type LoginForm = z.infer<typeof loginSchema>;

// ── Page ──────────────────────────────────────────────────────────────────────

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const from =
    (location.state as { from?: Location })?.from?.pathname ?? "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginForm) => {
    setServerError(null);
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { error?: { message?: string } } } }
      )?.response?.data?.error?.message;
      setServerError(
        msg ?? "লগইন ব্যর্থ হয়েছে। আপনার ইমেইল ও পাসওয়ার্ড যাচাই করুন।",
      );
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* ── Left panel: brand ─────────────────────────────────────────── */}
      <div className="auth-pattern hidden lg:flex lg:w-5/12 xl:w-1/2 flex-col justify-between p-10">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white font-bold text-sm shadow-lg">
            AMF
          </div>
          <span className="text-lg font-semibold text-white tracking-tight">
            আল মাকাম ফাউন্ডেশন
          </span>
        </div>

        {/* Hero text */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-white leading-tight">
            আপনার ফাউন্ডেশন পরিচালনা করুন
            <br />
            <span className="text-brand">আস্থার সাথে।</span>
          </h1>
          <p className="text-base text-slate-400 max-w-sm leading-relaxed">
            সদস্য, চাঁদা, খরচ ও কমিউনিটি পরিচালনার একটি সম্পূর্ণ ব্যবস্থাপনা
            সিস্টেম —{APP_NAME} এর জন্য তৈরি।
          </p>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 pt-4">
            {[
              { label: "সদস্য", value: "১০০+" },
              { label: "মডিউল", value: "১০" },
              { label: "আপটাইম", value: "৯৯.৯%" },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-lg bg-white/5 p-3 border border-white/10"
              >
                <p className="text-xl font-bold text-brand">{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <p className="text-xs text-slate-600">
          © {toBengaliDigits(new Date().getFullYear())} আল মাকাম ফাউন্ডেশন।
          সর্বস্বত্ব সংরক্ষিত।
        </p>
      </div>

      {/* ── Right panel: form ─────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-12">
        <div className="w-full max-w-[380px] space-y-8 animate-fade-in">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
              AMF
            </div>
            <span className="font-semibold text-foreground">
              আল মাকাম ফাউন্ডেশন
            </span>
          </div>

          {/* Heading */}
          <div>
            <h2 className="text-2xl font-bold text-foreground">লগইন</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              সিস্টেমে প্রবেশ করতে আপনার তথ্য দিন।
            </p>
          </div>

          {/* Server error */}
          {serverError && (
            <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 animate-fade-in">
              <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
          >
            {/* Email */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-foreground"
              >
                ইমেইল ঠিকানা
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@almaqam.org"
                {...register("email")}
                className={cn(
                  "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm",
                  "placeholder:text-muted-foreground",
                  "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  "transition-colors",
                  errors.email
                    ? "border-destructive focus:ring-destructive"
                    : "border-input",
                )}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-foreground"
                >
                  পাসওয়ার্ড
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                  className={cn(
                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm pr-10",
                    "placeholder:text-muted-foreground",
                    "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
                    "disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
                    errors.password
                      ? "border-destructive focus:ring-destructive"
                      : "border-input",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "flex h-10 w-full items-center justify-center gap-2 rounded-md",
                "bg-primary text-primary-foreground text-sm font-semibold",
                "hover:bg-primary/90 active:scale-[0.98]",
                "transition-all duration-150",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> লগইন হচ্ছে…
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" /> লগইন
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            নতুন সদস্য?{" "}
            <Link
              to="/register"
              className="font-medium text-primary hover:underline"
            >
              অ্যাকাউন্ট তৈরি করুন
            </Link>
          </p>

          {/* Demo credentials hint (remove in production) */}
          <div className="rounded-lg border border-dashed border-border bg-muted/40 p-4 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">ডেমো লগইন</p>
            <p>
              অ্যাডমিন: <code className="font-mono">admin@almaqam.org</code> /{" "}
              <code className="font-mono">Admin@123</code>
            </p>
            <p>
              সদস্য: <code className="font-mono">member@almaqam.org</code> /{" "}
              <code className="font-mono">Member@123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
