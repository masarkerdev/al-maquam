import { Link } from "react-router-dom";
import {
  Building2,
  Home,
  Sprout,
  Coins,
  Wallet,
  TrendingUp,
  ShieldCheck,
  Scale,
  Target,
  ArrowRight,
  LogIn,
  CheckCircle2,
  Users,
  HelpCircle,
} from "lucide-react";
import { APP_SHORT } from "@/lib/constants";

// বিনিয়োগ খাত
const INVEST = [
  {
    icon: Building2,
    title: "ব্যবসায় বিনিয়োগ",
    desc: "সম্মিলিত তহবিল হালাল ব্যবসায় খাটিয়ে মুনাফা অর্জন করা হয়।",
  },
  {
    icon: Sprout,
    title: "জমি ক্রয়",
    desc: "সমিতির নামে জমি কিনে স্থায়ী সম্পদ গড়ে তোলা হয়।",
  },
  {
    icon: Home,
    title: "আবাসিক ভবন নির্মাণ",
    desc: "জমিতে আবাসিক ভবন নির্মাণ করে সম্পদের মূল্য বাড়ানো হয়।",
  },
  {
    icon: Coins,
    title: "তহবিল ও মুনাফা",
    desc: "প্রতিটি টাকার হিসাব স্বচ্ছভাবে রাখা হয়, লাভ সবার।",
  },
];

// লক্ষ্য ও উদ্দেশ্য
const GOALS = [
  "সদস্যদের মধ্যে নিয়মিত সঞ্চয়ের অভ্যাস গড়ে তোলা",
  "ছোট ছোট সঞ্চয় একত্র করে বড় বিনিয়োগের সুযোগ তৈরি",
  "হালাল ব্যবসা, জমি ও সম্পদে বিনিয়োগ করে মুনাফা অর্জন",
  "সদস্যদের দীর্ঘমেয়াদি আর্থিক নিরাপত্তা নিশ্চিত করা",
  "সম্পূর্ণ স্বচ্ছ ও জবাবদিহিমূলক আর্থিক ব্যবস্থাপনা",
  "সম্মিলিত প্রচেষ্টায় সদস্যদের সমৃদ্ধি অর্জন",
];

// কীভাবে কাজ করে
const STEPS = [
  {
    n: "১",
    title: "সদস্য হোন",
    desc: "রেজিস্ট্রেশন করে সমিতির সদস্য হয়ে যান।",
  },
  {
    n: "২",
    title: "মাসিক চাঁদা দিন",
    desc: "প্রতি মাসে নির্ধারিত চাঁদা জমা দিন বিকাশ বা ব্যাংকে।",
  },
  {
    n: "৩",
    title: "তহবিল বিনিয়োগ হয়",
    desc: "জমা টাকা ব্যবসা, জমি ও ভবন নির্মাণে খাটানো হয়।",
  },
  {
    n: "৪",
    title: "অংশীদার হোন",
    desc: "অর্জিত সম্পদ ও মুনাফায় প্রত্যেক সদস্য অংশীদার।",
  },
];

// কেন সদস্য হবেন
const BENEFITS = [
  {
    icon: Wallet,
    title: "ছোট সঞ্চয়, বড় সুযোগ",
    desc: "একা যা সম্ভব নয়, সম্মিলিতভাবে তা সম্ভব — অল্প চাঁদায় বড় বিনিয়োগে অংশ।",
  },
  {
    icon: Scale,
    title: "সম্পূর্ণ স্বচ্ছতা",
    desc: "আয়, ব্যয় ও তহবিল — সব হিসাব অ্যাপে যেকোনো সময় নিজে দেখতে পারবেন।",
  },
  {
    icon: TrendingUp,
    title: "সম্পদ গঠন",
    desc: "জমি ও ভবনের মতো স্থায়ী সম্পদে বিনিয়োগ, যার মূল্য সময়ের সাথে বাড়ে।",
  },
  {
    icon: ShieldCheck,
    title: "নিরাপদ ব্যবস্থাপনা",
    desc: "প্রতিটি লেনদেন যাচাই করে অনুমোদন হয়, দায়িত্বশীল পরিচালনা।",
  },
];

// সাধারণ জিজ্ঞাসা
const FAQS = [
  {
    q: "কীভাবে সদস্য হব?",
    a: "রেজিস্ট্রেশন ফর্ম পূরণ করুন; অনুমোদনের পর লগইন করে চাঁদা দেওয়া শুরু করতে পারবেন।",
  },
  {
    q: "আমার জমা টাকা কি নিরাপদ?",
    a: "প্রতিটি লেনদেন যাচাই করে অনুমোদন হয় এবং পুরো হিসাব অ্যাপে উন্মুক্ত থাকে — তাই সবকিছু স্বচ্ছ।",
  },
  {
    q: "আমি কি আমার হিসাব নিজে দেখতে পারব?",
    a: "হ্যাঁ, লগইন করে যেকোনো সময় নিজের চাঁদা, বকেয়া ও ফাউন্ডেশনের তহবিল দেখতে পারবেন।",
  },
  {
    q: "বিনিয়োগ কি হালাল?",
    a: "সমিতির তহবিল শুধু হালাল ব্যবসা, জমি ক্রয় ও আবাসিক সম্পদে বিনিয়োগ করা হয়।",
  },
  {
    q: "মাসিক চাঁদা কত?",
    a: "সমিতির নিয়ম অনুযায়ী নির্ধারিত মাসিক চাঁদা রয়েছে; সদস্য হওয়ার সময় বিস্তারিত জানিয়ে দেওয়া হয়।",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white text-sm font-bold shadow-md">
              {APP_SHORT}
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold">আল মাক্বাম সমিতি</span>
              <span className="text-[11px] text-muted-foreground tracking-wide">
                আল মাক্বাম ফাউন্ডেশন
              </span>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <LogIn className="h-4 w-4" />
            লগইন
          </Link>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
          <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
        </div>

        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
            <Users className="h-3.5 w-3.5" />
            সম্মিলিত সঞ্চয় ও বিনিয়োগ সমিতি
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            একসাথে সঞ্চয়,
            <br className="hidden sm:block" /> একসাথে সমৃদ্ধি
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            আল মাক্বাম সমিতিতে সদস্যদের মাসিক চাঁদা একত্র করে হালাল{" "}
            <b className="text-foreground">ব্যবসা</b>,{" "}
            <b className="text-foreground">জমি ক্রয়</b> ও{" "}
            <b className="text-foreground">আবাসিক ভবন নির্মাণে</b> বিনিয়োগ করা
            হয় — অর্জিত সম্পদ ও মুনাফায় অংশীদার প্রত্যেক সদস্য।
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:shadow-lg"
            >
              সদস্য হোন <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold transition-colors hover:bg-muted"
            >
              <LogIn className="h-4 w-4" />
              লগইন
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            {[
              "হালাল বিনিয়োগ",
              "স্বচ্ছ হিসাব",
              "স্থায়ী সম্পদ",
              "সবার অংশীদারিত্ব",
            ].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── About ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
        <h2 className="text-2xl font-bold sm:text-3xl">আমাদের সম্পর্কে</h2>
        <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
          আল মাক্বাম সমিতি আল মাক্বাম ফাউন্ডেশনের একটি উদ্যোগ। এখানে সদস্যরা
          নিয়মিত মাসিক চাঁদা জমা দেন, আর সেই সম্মিলিত তহবিল সম্পূর্ণ স্বচ্ছতার
          সাথে ব্যবসা, জমি ক্রয় ও আবাসিক ভবন নির্মাণে বিনিয়োগ করা হয়। আমাদের
          বিশ্বাস — ছোট ছোট সঞ্চয় একত্র হলে তা বড় সম্পদে রূপ নেয়, যার সুফল
          ভাগ করে নেন প্রত্যেক সদস্য।
        </p>
      </section>

      {/* ── বিনিয়োগ খাত (Activities) ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">আমাদের কার্যক্রম</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            যেসব খাতে সদস্যদের তহবিল বিনিয়োগ করা হয়।
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INVEST.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── লক্ষ্য ও উদ্দেশ্য (Objectives) ──────────────────────────────────── */}
      <section className="bg-secondary/50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
              <Target className="h-3.5 w-3.5" />
              লক্ষ্য ও উদ্দেশ্য
            </span>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              আমরা যা অর্জন করতে চাই
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              সদস্যদের সঞ্চয়কে সঠিক ও হালাল পথে বিনিয়োগ করে সবার জন্য টেকসই
              সমৃদ্ধি গড়াই আমাদের মূল লক্ষ্য।
            </p>
          </div>
          <ul className="space-y-3">
            {GOALS.map((g) => (
              <li
                key={g}
                className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span className="text-sm leading-relaxed">{g}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── কীভাবে কাজ করে ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">কীভাবে কাজ করে</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            সদস্য হওয়া থেকে সম্পদে অংশীদারিত্ব — চারটি ধাপে।
          </p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-lg font-bold text-white shadow-md">
                {s.n}
              </div>
              <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── কেন সদস্য হবেন (Benefits) ───────────────────────────────────────── */}
      <section className="bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">কেন সদস্য হবেন</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              একা নয়, সবাই মিলে এগিয়ে যাওয়ার সুযোগ।
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{b.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {b.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
            <HelpCircle className="h-3.5 w-3.5" />
            সাধারণ জিজ্ঞাসা
          </span>
          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
            প্রশ্ন ও উত্তর
          </h2>
        </div>
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-border bg-card p-4"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold marker:content-none">
                {f.q}
                <span className="text-lg leading-none text-muted-foreground transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA band ───────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center shadow-xl sm:px-12">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-20 top-0 h-60 w-60 rounded-full bg-brand/20 blur-3xl" />
            <div className="absolute -right-10 bottom-0 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
          </div>
          <h2 className="relative text-2xl font-bold text-white sm:text-3xl">
            আজই সদস্য হয়ে যান
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-slate-300">
            আপনার সঞ্চয় হোক সম্পদ গড়ার হাতিয়ার। আল মাক্বাম সমিতিতে যুক্ত হয়ে
            সম্মিলিত বিনিয়োগের অংশীদার হোন।
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-brand-dark"
            >
              সদস্য হোন <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <LogIn className="h-4 w-4" />
              লগইন
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-[11px] font-bold text-white">
              {APP_SHORT}
            </div>
            <div className="leading-none">
              <p className="text-sm font-medium">আল মাক্বাম সমিতি</p>
              <p className="text-[11px] text-muted-foreground">
                আল মাক্বাম ফাউন্ডেশন
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} আল মাক্বাম ফাউন্ডেশন · সর্বস্বত্ব
            সংরক্ষিত
          </p>
        </div>
      </footer>
    </div>
  );
}
