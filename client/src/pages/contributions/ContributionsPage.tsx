import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────
interface Contribution {
  id: string;
  periodYear: number;
  periodMonth: number;
  amountDue: number;
  amountPaid: number;
  status: "PENDING" | "PARTIAL" | "PAID" | "WAIVED";
  paidAt?: string;
  paymentMethod?: string;
  referenceNo?: string;
  note?: string;
  member: {
    id: string;
    membershipNo: string;
    fullName: string;
    phone: string;
  };
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  PAID: {
    cls: "bg-emerald-100 text-emerald-700",
    icon: CheckCircle2,
    label: "Paid",
  },
  PARTIAL: {
    cls: "bg-amber-100 text-amber-700",
    icon: Clock,
    label: "Partial",
  },
  PENDING: {
    cls: "bg-slate-100 text-slate-600",
    icon: Clock,
    label: "Pending",
  },
  WAIVED: {
    cls: "bg-purple-100 text-purple-700",
    icon: CheckCircle2,
    label: "Waived",
  },
};

// ── Pay Modal ─────────────────────────────────────────────────────────────────
function PayModal({
  contribution,
  onClose,
  onSuccess,
}: {
  contribution: Contribution;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const remaining = contribution.amountDue - contribution.amountPaid;
  const [amount, setAmount] = useState(remaining);
  const [method, setMethod] = useState("CASH");
  const [refNo, setRefNo] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePay = async () => {
    setError("");
    setLoading(true);
    try {
      await apiClient.post(`/contributions/${contribution.id}/pay`, {
        amount,
        paymentMethod: method,
        referenceNo: refNo || undefined,
        note: note || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { error?: { message?: string } } } }
      )?.response?.data?.error?.message;
      setError(msg ?? "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "w-full h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Record Payment</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-xl"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Member info */}
          <div className="rounded-xl bg-muted/30 p-4 space-y-1">
            <p className="font-semibold">{contribution.member.fullName}</p>
            <p className="text-sm text-muted-foreground">
              {contribution.member.membershipNo}
            </p>
            <p className="text-sm text-muted-foreground">
              {MONTH_NAMES[contribution.periodMonth - 1]}{" "}
              {contribution.periodYear}
            </p>
            <div className="flex justify-between text-sm pt-1">
              <span className="text-muted-foreground">Remaining</span>
              <span className="font-bold text-amber-700">
                {formatCurrency(remaining)}
              </span>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Amount (BDT) *
            </label>
            <input
              className={inputCls}
              type="number"
              min="1"
              max={remaining}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Payment Method
            </label>
            <select
              className={inputCls}
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="CASH">Cash</option>
              <option value="BANK">Bank Transfer</option>
              <option value="MOBILE">Mobile Banking</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Reference No
            </label>
            <input
              className={inputCls}
              placeholder="Optional"
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Note
            </label>
            <input
              className={inputCls}
              placeholder="Optional"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handlePay}
              disabled={loading || amount <= 0}
              className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {loading ? "Processing…" : `Pay ${formatCurrency(amount)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Generate Modal ────────────────────────────────────────────────────────────
function GenerateModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    created: number;
    skipped: number;
  } | null>(null);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await apiClient.post("/contributions/generate", {
        year,
        month,
      });
      setResult(data.data);
      onSuccess();
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { error?: { message?: string } } } }
      )?.response?.data?.error?.message;
      setError(msg ?? "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const selectCls =
    "h-9 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Generate Contributions</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-xl"
          >
            ✕
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Creates ৳5,000 contribution for every active member for the selected
            month.
          </p>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {result ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-semibold text-emerald-800">Generated!</p>
              <p className="text-sm text-emerald-700">
                {result.created} created · {result.skipped} already existed
              </p>
              <button
                onClick={onClose}
                className="mt-3 w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-semibold hover:bg-emerald-700"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Year
                  </label>
                  <select
                    className={selectCls + " w-full"}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    {[now.getFullYear(), now.getFullYear() - 1].map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Month
                  </label>
                  <select
                    className={selectCls + " w-full"}
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                  >
                    {MONTH_NAMES.map((n, i) => (
                      <option key={i + 1} value={i + 1}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex-1 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 disabled:opacity-60"
                >
                  {loading ? "Generating…" : "Generate"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Payment Detail Modal (shows member submitted reference) ──────────────────
function PaymentDetailModal({
  contribution,
  onClose,
  onPay,
}: {
  contribution: Contribution;
  onClose: () => void;
  onPay: () => void;
}) {
  const isPending = contribution.note?.includes("Member submitted payment");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Contribution Details</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-xl"
          >
            ✕
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2 rounded-xl bg-muted/30 p-4">
            {[
              { label: "Member", value: contribution.member.fullName },
              {
                label: "Period",
                value: `${MONTH_NAMES[contribution.periodMonth - 1]} ${contribution.periodYear}`,
              },
              { label: "Due", value: formatCurrency(contribution.amountDue) },
              { label: "Paid", value: formatCurrency(contribution.amountPaid) },
              { label: "Status", value: contribution.status },
              { label: "Method", value: contribution.paymentMethod || "—" },
              { label: "Ref No", value: contribution.referenceNo || "—" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>

          {/* Member submitted note */}
          {contribution.note && (
            <div
              className={cn(
                "rounded-xl border p-4 text-sm",
                isPending
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-muted/30 border-border text-foreground",
              )}
            >
              <p className="font-semibold mb-1 text-xs uppercase tracking-wide">
                {isPending ? "⏳ Payment Submitted by Member" : "Note"}
              </p>
              <p className="leading-relaxed">{contribution.note}</p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border py-2.5 text-sm font-medium hover:bg-muted"
            >
              Close
            </button>
            {(contribution.status === "PENDING" ||
              contribution.status === "PARTIAL") && (
              <button
                onClick={() => {
                  onClose();
                  onPay();
                }}
                className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90"
              >
                ✓ Verify & Pay
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function ContributionsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showGen, setShowGen] = useState(false);
  const [payItem, setPayItem] = useState<Contribution | null>(null);
  const [detailItem, setDetailItem] = useState<Contribution | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["contributions", year, month, status, search, page],
    queryFn: async () => {
      const params: Record<string, string> = {
        page: String(page),
        limit: "15",
        year: String(year),
        month: String(month),
      };
      if (status) params.status = status;
      if (search) params.memberId = search;
      const { data } = await apiClient.get("/contributions", { params });
      return data;
    },
    staleTime: 1000 * 60,
  });

  const contributions: Contribution[] = data?.data ?? [];
  const meta = data?.meta;

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["contributions"] });

  // Summary counts
  const paid = contributions.filter((c) => c.status === "PAID").length;
  const partial = contributions.filter((c) => c.status === "PARTIAL").length;
  const pending = contributions.filter((c) => c.status === "PENDING").length;

  const selectCls =
    "h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Contributions</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {MONTH_NAMES[month - 1]} {year} · Monthly rate: ৳5,000
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowGen(true)}
            className="flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 shadow-sm"
          >
            <RefreshCw className="h-4 w-4" />
            Generate
          </button>
        </div>
      </div>

      {/* Status summary pills */}
      {contributions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {[
            {
              label: "Paid",
              count: paid,
              cls: "bg-emerald-100 text-emerald-700",
            },
            {
              label: "Partial",
              count: partial,
              cls: "bg-amber-100 text-amber-700",
            },
            {
              label: "Pending",
              count: pending,
              cls: "bg-slate-100 text-slate-600",
            },
          ].map((p) => (
            <span
              key={p.label}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                p.cls,
              )}
            >
              {p.label}: {p.count}
            </span>
          ))}
          <span className="ml-auto text-xs text-muted-foreground italic">
            💡 Members can submit payments from their dashboard
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          className={selectCls}
          value={year}
          onChange={(e) => {
            setYear(Number(e.target.value));
            setPage(1);
          }}
        >
          {[
            now.getFullYear(),
            now.getFullYear() - 1,
            now.getFullYear() - 2,
          ].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select
          className={selectCls}
          value={month}
          onChange={(e) => {
            setMonth(Number(e.target.value));
            setPage(1);
          }}
        >
          {MONTH_NAMES.map((n, i) => (
            <option key={i + 1} value={i + 1}>
              {n}
            </option>
          ))}
        </select>
        <select
          className={selectCls}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="PENDING">Pending</option>
          <option value="WAIVED">Waived</option>
        </select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-xl border bg-muted animate-pulse"
            />
          ))}
        </div>
      ) : contributions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CreditCard className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="font-semibold">No contributions found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Click "Generate" to create contributions for{" "}
            {MONTH_NAMES[month - 1]} {year}
          </p>
          <button
            onClick={() => setShowGen(true)}
            className="mt-4 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90"
          >
            Generate Now
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Member
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                    Period
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">
                    Due
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">
                    Paid
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {contributions.map((c, i) => {
                  const cfg = STATUS_CONFIG[c.status];
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={c.id}
                      className={cn(
                        "transition-colors hover:bg-muted/30",
                        i % 2 === 0 ? "bg-background" : "bg-slate-50/50",
                      )}
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium">{c.member.fullName}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {c.member.membershipNo}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {MONTH_NAMES[c.periodMonth - 1]} {c.periodYear}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">
                        {formatCurrency(c.amountDue)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={
                            c.amountPaid > 0
                              ? "text-emerald-700 font-semibold"
                              : "text-muted-foreground"
                          }
                        >
                          {formatCurrency(c.amountPaid)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                            cfg.cls,
                          )}
                        >
                          <Icon className="h-3 w-3" />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {(c.status === "PENDING" || c.status === "PARTIAL") && (
                          <button
                            onClick={() => setPayItem(c)}
                            className="rounded-lg bg-primary/10 text-primary px-3 py-1 text-xs font-semibold hover:bg-primary/20 transition-colors"
                          >
                            Pay
                          </button>
                        )}
                        {c.status === "PAID" && c.paidAt && (
                          <span className="text-xs text-muted-foreground">
                            {formatDate(c.paidAt)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted"
              >
                ← Prev
              </button>
              <span className="text-sm text-muted-foreground">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                disabled={page === meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-muted"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {showGen && (
        <GenerateModal onClose={() => setShowGen(false)} onSuccess={refresh} />
      )}
      {payItem && (
        <PayModal
          contribution={payItem}
          onClose={() => setPayItem(null)}
          onSuccess={refresh}
        />
      )}
      {detailItem && (
        <PaymentDetailModal
          contribution={detailItem}
          onClose={() => setDetailItem(null)}
          onPay={() => {
            setPayItem(detailItem);
            setDetailItem(null);
          }}
        />
      )}
    </div>
  );
}
