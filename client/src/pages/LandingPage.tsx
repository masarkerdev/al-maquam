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

/* ────────────────────────────────────────────────────────────────────────────
   কাস্টম SVG ইলাস্ট্রেশন — কোনো বাইরের ছবি/নির্ভরতা নেই, কখনো ভাঙবে না
──────────────────────────────────────────────────────────────────────────── */

// হিরো সেকশনের মূল চিত্র: সঞ্চয় → ব্যবসা, জমি, ভবন, সম্পদ
function HeroArt() {
  return (
    <svg
      viewBox="0 0 460 380"
      className="mx-auto w-full max-w-md"
      role="img"
      aria-label="সম্মিলিত সঞ্চয় ও বিনিয়োগের চিত্র"
    >
      <defs>
        <linearGradient id="ha-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ha-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="ha-amber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="ha-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22c55e" />
          <stop offset="1" stopColor="#16a34a" />
        </linearGradient>
      </defs>

      {/* নরম ব্যাকড্রপ */}
      <circle cx="230" cy="186" r="172" fill="url(#ha-bg)" />

      {/* সূর্য + রশ্মি */}
      <circle cx="376" cy="74" r="24" fill="#fbbf24" />
      {[...Array(8)].map((_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={376 + Math.cos(a) * 32}
            y1={74 + Math.sin(a) * 32}
            x2={376 + Math.cos(a) * 42}
            y2={74 + Math.sin(a) * 42}
            stroke="#fbbf24"
            strokeWidth="4"
            strokeLinecap="round"
          />
        );
      })}

      {/* মাটি */}
      <rect x="34" y="304" width="392" height="16" rx="8" fill="#e2e8f0" />

      {/* নির্মাণাধীন ভবন + ক্রেন (পেছনে) */}
      <rect x="60" y="214" width="78" height="90" rx="4" fill="#cbd5e1" />
      {[0, 1, 2].map((r) => (
        <line
          key={r}
          x1="60"
          y1={238 + r * 24}
          x2="138"
          y2={238 + r * 24}
          stroke="#94a3b8"
          strokeWidth="3"
        />
      ))}
      <rect x="66" y="150" width="7" height="68" rx="2" fill="#64748b" />
      <rect x="66" y="150" width="86" height="7" rx="2" fill="#64748b" />
      <line
        x1="138"
        y1="157"
        x2="138"
        y2="180"
        stroke="#64748b"
        strokeWidth="2.5"
      />
      <rect x="130" y="180" width="16" height="12" rx="2" fill="#f59e0b" />

      {/* আবাসিক ভবন (নীল) */}
      <rect
        x="152"
        y="166"
        width="94"
        height="138"
        rx="6"
        fill="url(#ha-blue)"
      />
      <rect x="152" y="166" width="94" height="16" rx="6" fill="#1d4ed8" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={168 + c * 40}
            y={196 + r * 26}
            width="24"
            height="17"
            rx="3"
            fill="#dbeafe"
            opacity="0.9"
          />
        )),
      )}
      <rect x="188" y="286" width="22" height="18" rx="2" fill="#1e3a8a" />

      {/* ব্যবসা / দোকান (অ্যাম্বার) */}
      <rect
        x="262"
        y="218"
        width="88"
        height="86"
        rx="6"
        fill="url(#ha-amber)"
      />
      {/* শামিয়ানা */}
      <path d="M256 218 h100 v12 h-100 z" fill="#b45309" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={256 + i * 20}
          y="218"
          width="10"
          height="12"
          fill="#fcd34d"
        />
      ))}
      <rect x="296" y="258" width="22" height="46" rx="2" fill="#7c2d12" />
      <rect x="270" y="244" width="18" height="16" rx="2" fill="#fef3c7" />
      <rect x="324" y="244" width="18" height="16" rx="2" fill="#fef3c7" />

      {/* চারা / জমি (সামনে বাঁয়ে) */}
      <path
        d="M44 304 q18 -6 36 0"
        stroke="#16a34a"
        strokeWidth="0"
        fill="none"
      />
      <rect x="58" y="276" width="4" height="28" rx="2" fill="#15803d" />
      <path d="M60 282 q-18 -4 -24 -20 q20 2 24 20z" fill="url(#ha-green)" />
      <path d="M60 288 q18 -4 24 -20 q-20 2 -24 20z" fill="url(#ha-green)" />

      {/* কয়েন স্ট্যাক (সামনে ডানে) */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse cx="392" cy={298 - i * 14} rx="26" ry="8" fill="#f59e0b" />
          <ellipse cx="392" cy={295 - i * 14} rx="26" ry="8" fill="#fbbf24" />
        </g>
      ))}
      <text
        x="392"
        y="252"
        textAnchor="middle"
        fontSize="15"
        fontWeight="bold"
        fill="#92400e"
      >
        ৳
      </text>

      {/* বৃদ্ধির তীর */}
      <path
        d="M150 128 L210 104 L250 118 L320 80"
        fill="none"
        stroke="#16a34a"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M320 80 l-16 2 l6 -15 z" fill="#16a34a" />
      {[
        [150, 128],
        [210, 104],
        [250, 118],
        [320, 80],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="4.5"
          fill="#16a34a"
          stroke="#fff"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}

// হালকা গ্রিড প্যাটার্ন (সেকশন ব্যাকগ্রাউন্ড)
function GridPattern({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="almf-grid"
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M36 0 H0 V36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#almf-grid)" />
    </svg>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */

// বিনিয়োগ খাত
const INVEST = [
  {
    icon: Building2,
    title: "ব্যবসায় বিনিয়োগ",
    desc: "সম্মিলিত তহবিল হালাল ব্যবসায় খাটিয়ে মুনাফা অর্জন করা হয়।",
    tint: "amber",
  },
  {
    icon: Sprout,
    title: "জমি ক্রয়",
    desc: "সমিতির নামে জমি কিনে স্থায়ী সম্পদ গড়ে তোলা হয়।",
    tint: "green",
  },
  {
    icon: Home,
    title: "আবাসিক ভবন নির্মাণ",
    desc: "জমিতে আবাসিক ভবন নির্মাণ করে সম্পদের মূল্য বাড়ানো হয়।",
    tint: "blue",
  },
  {
    icon: Coins,
    title: "তহবিল ও মুনাফা",
    desc: "প্রতিটি টাকার হিসাব স্বচ্ছভাবে রাখা হয়, লাভ সবার।",
    tint: "amber",
  },
] as const;

const TINT: Record<string, { tile: string; bar: string }> = {
  amber: {
    tile: "bg-amber-100 text-amber-700",
    bar: "from-amber-400 to-amber-600",
  },
  green: {
    tile: "bg-emerald-100 text-emerald-700",
    bar: "from-emerald-400 to-emerald-600",
  },
  blue: { tile: "bg-blue-100 text-blue-700", bar: "from-blue-400 to-blue-600" },
};

// লক্ষ্য ও উদ্দেশ্য
const GOALS = [
  "পারিবারিক বন্ধনকে আরো মজবুত ও দীর্ঘস্থায়ী করা",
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
      <section className="relative overflow-hidden border-b border-border/60">
        <GridPattern className="pointer-events-none absolute inset-0 h-full w-full text-border/40" />
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
          <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            {/* বাঁ পাশ: লেখা */}
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
                <Users className="h-3.5 w-3.5" />
                সম্মিলিত সঞ্চয় ও বিনিয়োগ সমিতি
              </span>

              <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl">
                একসাথে সঞ্চয়,
                <br className="hidden sm:block" /> একসাথে সমৃদ্ধি
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg lg:mx-0">
                আল মাক্বাম সমিতিতে সদস্যদের মাসিক চাঁদা একত্র করে হালাল{" "}
                <b className="text-foreground">ব্যবসা</b>,{" "}
                <b className="text-foreground">জমি ক্রয়</b> ও{" "}
                <b className="text-foreground">আবাসিক ভবন নির্মাণে</b> বিনিয়োগ
                করা হয় — অর্জিত সম্পদ ও মুনাফায় অংশীদার প্রত্যেক সদস্য।
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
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

              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-s text-muted-foreground lg:justify-start">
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

            {/* ডান পাশ: চিত্র */}
            <div className="relative">
              <HeroArt />
            </div>
          </div>
        </div>
      </section>

      {/* ── About ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">আমাদের সম্পর্কে</h2>
          <h3>আল মাক্বাম সমিতি</h3>
          <p className="mt-2 text-sm font-semibold text-brand-dark">
            আল মাক্বাম ফাউন্ডেশনের একটি মহৎ উদ্যোগ
          </p>
        </div>

        {/* প্রতিষ্ঠা তথ্য */}
        <div className="mx-auto mt-7 grid max-w-3xl gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4 text-center shadow-sm">
            <p className="text-lg font-bold text-brand-dark">
              ১ জানুয়ারি ২০২৬
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">প্রতিষ্ঠা</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center shadow-sm">
            <p className="text-lg font-bold text-brand-dark">৮ জন</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              প্রতিষ্ঠাতা নির্বাহী সদস্য
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center shadow-sm">
            <p className="text-lg font-bold text-brand-dark">
              অলুয়া সরকার বাড়ি
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">পরিচালনায়</p>
          </div>
        </div>

        {/* বিস্তারিত */}
        <div className="mx-auto mt-10 max-w-3xl space-y-4 text-base leading-relaxed text-muted-foreground">
          <p>
            আল মাক্বাম সমিতি হলো আল মাক্বাম ফাউন্ডেশনের একটি সম্মিলিত সঞ্চয় ও
            বিনিয়োগমূলক উদ্যোগ। ১লা জানুয়ারি ২০২৬ সালে ৮ জন প্রতিষ্ঠাকালীন
            নির্বাহী সদস্যের হাত ধরে আল মাক্বাম ফাউন্ডেশনের যাত্রা শুরু হয়।
          </p>
          <p>
            অলুয়া সরকার বাড়ির সদস্যদের দ্বারা পরিচালিত এই সংগঠনের মূল লক্ষ্য
            হলো পারস্পরিক সহযোগিতা, নিয়মিত সঞ্চয় এবং পরিকল্পিত বিনিয়োগের
            মাধ্যমে সদস্যদের সম্মিলিত আর্থিক সমৃদ্ধি নিশ্চিত করা।
          </p>
          <p>
            এই উদ্যোগের আওতায় প্রত্যেক সদস্য নিয়মিত মাসিক চাঁদা জমা করেন।
            সদস্যদের ক্ষুদ্র ক্ষুদ্র সঞ্চয়ে গড়ে ওঠা সম্মিলিত তহবিল সম্পূর্ণ
            স্বচ্ছতা ও জবাবদিহিতার ভিত্তিতে ব্যবসা পরিচালনা, জমি ক্রয় এবং
            আবাসিক ভবন নির্মাণসহ বিভিন্ন লাভজনক খাতে বিনিয়োগ করা হয়।
          </p>
          <p>
            আমাদের মূল দর্শন হলো— একতার শক্তি ও নিয়মিত সঞ্চয়ই পারে একটি সমৃদ্ধ
            ভবিষ্যৎ গড়তে। আমরা বিশ্বাস করি, ছোট ছোট সঞ্চয় একত্রিত হলে তা
            একসময় বড় সম্পদে পরিণত হয়। আর সেই সম্পদের সুফল ভোগ করেন সংগঠনের
            প্রতিটি সদস্য।
          </p>
        </div>

        {/* অঙ্গীকার */}
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border-l-4 border-brand bg-brand-light/60 p-5 text-center">
          <p className="text-base font-semibold text-brand-dark">
            আমাদের অঙ্গীকার — ঐক্য, সঞ্চয়, স্বচ্ছতা ও সম্মিলিত সমৃদ্ধি।
          </p>
        </div>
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
            const t = TINT[f.tint];
            return (
              <div
                key={f.title}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${t.bar}`} />
                <div className="p-6">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${t.tile}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── লক্ষ্য ও উদ্দেশ্য (Objectives) ──────────────────────────────────── */}
      <section className="bg-slate-200/50 dark:bg-slate-800/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
              <Target className="h-3.5 w-3.5" />
              লক্ষ্য ও উদ্দেশ্য
            </span>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              আমরা যা অর্জন করতে চাই
            </h2>
            <p className="mt-3 text-l leading-relaxed text-muted-foreground">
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
                <span className="text-l leading-relaxed">{g}</span>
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
        <div className="relative mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* সংযোগ রেখা (ডেস্কটপ) */}
          <div className="pointer-events-none absolute left-0 right-0 top-6 hidden border-t-2 border-dashed border-border lg:block" />
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="relative rounded-2xl border border-border bg-card p-6 text-center shadow-sm"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-lg font-bold text-white shadow-md ring-4 ring-background">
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
      <section className="bg-slate-200/50 dark:bg-slate-800/40">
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
                  className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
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
              <p className="mt-2.5 text-lg leading-relaxed text-muted-foreground">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA band ───────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center shadow-xl sm:px-12">
          <GridPattern className="pointer-events-none absolute inset-0 h-full w-full text-white/10" />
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
