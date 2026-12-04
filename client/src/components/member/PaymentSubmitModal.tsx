/**
 * Member নিজে payment submit করার modal (মাসিক চাঁদা ও বিশেষ সংগ্রহ — দুটোই)।
 * Admin পরে verify করে approve করবে।
 */
import { useState } from 'react';
import { Smartphone, Building2, CheckCircle2, Copy, Gift } from 'lucide-react';
import { apiClient } from '@/api/client';
import { formatCurrency } from '@/lib/utils';
import { MONTH_NAMES } from '@/lib/constants';
import type { MemberContribution } from '@/types/dashboard.types';

// ── Payment info ──────────────────────────────────────────────────────────────
const PAYMENT_INFO = {
  bkash: {
    number: '01685099911',
    type:   'bKash (Send Money)',
    icon:   Smartphone,
    color:  'bg-pink-50 border-pink-200 text-pink-800',
    iconColor: 'text-pink-600',
  },
  bank: {
    name:    'Sonali Bank PLC',
    account: '1318502000796',
    holders: 'Md Salman Shahriar, Md Enzamamul Haque, Mahfuj Ahmed',
    branch:  'Kangshanagar Branch, Cumilla',
    icon:    Building2,
    color:   'bg-blue-50 border-blue-200 text-blue-800',
    iconColor: 'text-blue-600',
  },
};

interface Props {
  contribution: MemberContribution;
  onClose:      () => void;
  onSuccess:    () => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy}
      className="ml-2 rounded-md p-1 hover:bg-black/5 transition-colors"
      title="কপি">
      {copied
        ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        : <Copy className="h-3.5 w-3.5 opacity-50" />}
    </button>
  );
}

export function PaymentSubmitModal({ contribution, onClose, onSuccess }: Props) {
  const [step,   setStep]   = useState<1 | 2>(1);
  const [method, setMethod] = useState<'BKASH' | 'BANK'>('BKASH');
  const [form,   setForm]   = useState({
    amount:        contribution.amountDue - contribution.amountPaid,
    transactionId: '',
    date:          new Date().toISOString().split('T')[0],
    note:          '',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const isSpecial = contribution.type === 'SPECIAL';
  const period = isSpecial && contribution.title
    ? contribution.title
    : `${MONTH_NAMES[contribution.periodMonth - 1]} ${contribution.periodYear}`;
  const remaining = contribution.amountDue - contribution.amountPaid;

  const handleSubmit = async () => {
    if (!form.transactionId.trim()) {
      setError('ট্রানজেকশন আইডি / রেফারেন্স নম্বর দিতে হবে');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await apiClient.post(`/contributions/${contribution.id}/submit-payment`, {
        amount:        form.amount,
        paymentMethod: method === 'BKASH' ? 'MOBILE' : 'BANK',
        referenceNo:   form.transactionId,
        note:          `${method} payment on ${form.date}${form.note ? '. ' + form.note : ''}`,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      setError(msg ?? 'পেমেন্ট জমা ব্যর্থ হয়েছে');
    } finally { setLoading(false); }
  };

  const inputCls = "w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 sticky top-0 bg-card">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-1.5">
              পেমেন্ট জমা দিন
              {isSpecial && (
                <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-semibold">
                  <Gift className="h-3 w-3" />বিশেষ
                </span>
              )}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{period} · {formatCurrency(remaining)} বকেয়া</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>

        <div className="p-6 space-y-5">

          {step === 1 ? (
            <>
              {/* Step 1: Choose method + show payment info */}
              <p className="text-sm font-medium text-foreground">
                পেমেন্ট মাধ্যম বাছুন:
              </p>

              {/* Method selector */}
              <div className="grid grid-cols-2 gap-3">
                {(['BKASH', 'BANK'] as const).map(m => (
                  <button key={m} onClick={() => setMethod(m)}
                    className={`rounded-xl border-2 p-4 text-center transition-all ${
                      method === m
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40'
                    }`}>
                    {m === 'BKASH'
                      ? <><Smartphone className="h-6 w-6 mx-auto mb-2 text-pink-500" /><p className="text-sm font-semibold">বিকাশ</p></>
                      : <><Building2 className="h-6 w-6 mx-auto mb-2 text-blue-500" /><p className="text-sm font-semibold">ব্যাংক ট্রান্সফার</p></>
                    }
                  </button>
                ))}
              </div>

              {/* Payment details */}
              {method === 'BKASH' ? (
                <div className={`rounded-xl border p-4 space-y-3 ${PAYMENT_INFO.bkash.color}`}>
                  <div className="flex items-center gap-2">
                    <Smartphone className={`h-5 w-5 ${PAYMENT_INFO.bkash.iconColor}`} />
                    <p className="font-semibold text-sm">বিকাশ — Send Money</p>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between bg-white/60 rounded-lg px-3 py-2">
                      <span className="text-muted-foreground">নম্বর</span>
                      <div className="flex items-center font-mono font-bold text-base">
                        {PAYMENT_INFO.bkash.number}
                        <CopyButton text={PAYMENT_INFO.bkash.number} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-white/60 rounded-lg px-3 py-2">
                      <span className="text-muted-foreground">পরিমাণ</span>
                      <span className="font-bold">{formatCurrency(remaining)}</span>
                    </div>
                  </div>
                  <p className="text-xs opacity-75">
                    ⚠️ "Send Money" ব্যবহার করুন, "Payment" না।
                  </p>
                </div>
              ) : (
                <div className={`rounded-xl border p-4 space-y-2.5 ${PAYMENT_INFO.bank.color}`}>
                  <div className="flex items-center gap-2">
                    <Building2 className={`h-5 w-5 ${PAYMENT_INFO.bank.iconColor}`} />
                    <p className="font-semibold text-sm">ব্যাংক ট্রান্সফার</p>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    {[
                      { label: 'ব্যাংক',          value: PAYMENT_INFO.bank.name },
                      { label: 'অ্যাকাউন্ট নম্বর', value: PAYMENT_INFO.bank.account, mono: true, copy: true },
                      { label: 'অ্যাকাউন্টের নাম', value: PAYMENT_INFO.bank.holders },
                      { label: 'শাখা',            value: PAYMENT_INFO.bank.branch },
                      { label: 'পরিমাণ',          value: formatCurrency(remaining), bold: true },
                    ].map(row => (
                      <div key={row.label} className="flex items-start justify-between bg-white/60 rounded-lg px-3 py-2 gap-2">
                        <span className="text-muted-foreground shrink-0">{row.label}</span>
                        <div className="flex items-center text-right">
                          <span className={`${row.mono ? 'font-mono' : ''} ${row.bold ? 'font-bold' : ''}`}>
                            {row.value}
                          </span>
                          {row.copy && <CopyButton text={row.value} />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={() => setStep(2)}
                className="w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                টাকা পাঠিয়েছি → রেফারেন্স দিব
              </button>
            </>
          ) : (
            <>
              {/* Step 2: Enter reference */}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <button onClick={() => setStep(1)} className="hover:text-foreground">← পেছনে</button>
                <span>/</span>
                <span className="font-medium text-foreground">রেফারেন্স দিন</span>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  পরিমাণ (৳) *
                </label>
                <input type="number" className={inputCls} min="1" max={remaining}
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  ট্রানজেকশন আইডি / রেফারেন্স নম্বর *
                </label>
                <input className={inputCls}
                  placeholder={method === 'BKASH' ? 'bKash Transaction ID (e.g. AB12345678)' : 'Bank reference / slip number'}
                  value={form.transactionId}
                  onChange={e => setForm(f => ({ ...f, transactionId: e.target.value }))} />
                <p className="text-xs text-muted-foreground">
                  {method === 'BKASH'
                    ? 'bKash এ send করার পর SMS এ Transaction ID আসবে'
                    : 'Bank slip বা internet banking থেকে reference number দিন'}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  পেমেন্টের তারিখ *
                </label>
                <input type="date" className={inputCls}
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  নোট (ঐচ্ছিক)
                </label>
                <input className={inputCls} placeholder="অতিরিক্ত তথ্য"
                  value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
              </div>

              {/* Summary */}
              <div className="rounded-xl bg-muted/40 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{isSpecial ? 'সংগ্রহ' : 'মাস'}</span>
                  <span className="font-medium">{period}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">মাধ্যম</span>
                  <span className="font-medium">{method === 'BKASH' ? 'বিকাশ' : 'ব্যাংক ট্রান্সফার'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">পরিমাণ</span>
                  <span className="font-bold text-primary">{formatCurrency(form.amount)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                ⏳ Submit করার পর Admin verify করবে। Verified হলে "Paid" দেখাবে।
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(1)}
                  className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted transition-colors">
                  পেছনে
                </button>
                <button onClick={handleSubmit} disabled={loading}
                  className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors">
                  {loading ? 'জমা হচ্ছে…' : 'পেমেন্ট জমা দিন'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
