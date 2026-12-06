/**
 * Client-side PDF export using jsPDF + jspdf-autotable.
 * Generated in the browser — no server round-trip needed.
 */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";
import { formatCurrency } from "@/lib/utils";

const C_HEADER: [number, number, number] = [30, 41, 59]; // slate-800
const C_WHITE: [number, number, number] = [255, 255, 255];
const C_BLUE: [number, number, number] = [29, 78, 216]; // blue-700
const C_EVEN: [number, number, number] = [248, 250, 252]; // slate-50
const C_FOOT_B: [number, number, number] = [239, 246, 255]; // blue-50
const C_FOOT_T: [number, number, number] = [29, 78, 216];
const C_MUTED: [number, number, number] = [100, 116, 139]; // slate-500

export interface PdfColumn {
  header: string;
  dataKey: string;
  width?: number;
  align?: "left" | "center" | "right";
  currency?: boolean;
}

export interface PdfSummaryRow {
  label: string;
  value: string | number;
}

export interface PdfExportOptions {
  title: string;
  subtitle?: string;
  columns: PdfColumn[];
  rows: Record<string, unknown>[];
  summaryRows?: PdfSummaryRow[];
  filename: string;
  landscape?: boolean;
}

export function exportToPdf(opts: PdfExportOptions) {
  const doc = new jsPDF({
    orientation: opts.landscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });
  const pw = doc.internal.pageSize.getWidth();
  const mg = 14;
  let y = mg;

  // Header banner
  doc.setFillColor(...C_HEADER);
  doc.rect(0, 0, pw, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...C_WHITE);
  doc.text("Al Maqam Foundation Management System", pw / 2, 10, {
    align: "center",
  });
  y = 22;

  // Title
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(opts.title, pw / 2, y, { align: "center" });
  y += 7;

  // Subtitle + date
  const sub = [
    opts.subtitle,
    `Generated: ${new Date().toLocaleDateString("en-BD", { year: "numeric", month: "long", day: "numeric" })}`,
  ]
    .filter(Boolean)
    .join("  |  ");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C_MUTED);
  doc.text(sub, pw / 2, y, { align: "center" });
  y += 8;

  // Format rows
  const bodyRows = opts.rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const col of opts.columns) {
      const v = row[col.dataKey];
      out[col.dataKey] =
        col.currency && typeof v === "number" ? formatCurrency(v) : (v ?? "");
    }
    return out;
  });

  autoTable(doc, {
    startY: y,
    margin: { left: mg, right: mg },
    columns: opts.columns.map((c) => ({
      header: c.header,
      dataKey: c.dataKey,
    })),
    body: bodyRows,
    styles: { fontSize: 8.5, cellPadding: 2.5, overflow: "linebreak" },
    headStyles: {
      fillColor: C_BLUE,
      textColor: C_WHITE,
      fontStyle: "bold",
      halign: "center",
      fontSize: 9,
    },
    alternateRowStyles: { fillColor: C_EVEN },
    didParseCell: (data) => {
      const col = opts.columns[data.column.index];
      if (
        data.section === "body" &&
        (col?.align === "right" || col?.currency)
      ) {
        data.cell.styles.halign = "right";
      }
    },
  });

  // Summary rows
  if (opts.summaryRows?.length) {
    const fy =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 5;
    opts.summaryRows.forEach((s, i) => {
      const yy = fy + i * 7;
      doc.setFillColor(...C_FOOT_B);
      doc.rect(mg, yy - 4, pw - mg * 2, 6, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...C_FOOT_T);
      doc.text(s.label, mg + 2, yy);
      const val =
        typeof s.value === "number" ? formatCurrency(s.value) : String(s.value);
      doc.text(val, pw - mg - 2, yy, { align: "right" });
    });
  }

  // Page numbers
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...C_MUTED);
    doc.text(
      `Page ${i} of ${total}`,
      pw - mg,
      doc.internal.pageSize.getHeight() - 8,
      { align: "right" },
    );
    doc.text("Al Maqam Foundation", mg, doc.internal.pageSize.getHeight() - 8);
  }

  doc.save(`${opts.filename}.pdf`);
}

// ── Payment Receipt (বাংলা) ────────────────────────────────────────────────────

export interface ReceiptData {
  receiptNo: string;
  date: string;
  memberName: string;
  membershipNo: string;
  period: string;
  amount: number;
  paymentMethod: string;
  referenceNo?: string;
  note?: string;
}

/**
 * তিনজন স্বাক্ষরকারীর তথ্য।
 * ────────────────────────────────────────────────────────────
 *  • নাম  : এখানে প্রতিটি কোষাধ্যক্ষের নাম বসান।
 *  • ছবি  : স্বাক্ষরের ছবি (স্বচ্ছ/সাদা ব্যাকগ্রাউন্ড PNG) রাখুন —
 *           client/public/signatures/ ফোল্ডারে sign1.png, sign2.png, sign3.png নামে।
 *           (ছবি না থাকলে শুধু ফাঁকা স্বাক্ষরের লাইন দেখাবে, রশিদ তবুও কাজ করবে।)
 */
export interface Signatory {
  name: string;
  label: string;
  image?: string;
}

export const RECEIPT_SIGNATORIES: Signatory[] = [
  {
    name: "মাহফুজ আহমেদ সরকার",
    label: "কোষাধ্যক্ষ - ১",
    image: "/signatures/sign1.png",
  },
  {
    name: "সালমান শাহরিয়ার",
    label: "কোষাধ্যক্ষ - ২",
    image: "/signatures/sign2.png",
  },
  {
    name: "ইনজামামুল হক",
    label: "কোষাধ্যক্ষ - ৩",
    image: "/signatures/sign3.png",
  },
];

function receiptHtml(data: ReceiptData): string {
  const FONT = "'Hind Siliguri', system-ui, sans-serif";

  const detailRow = (label: string, value: string) => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid #f1f5f9;">
      <span style="font-size:12px; color:#64748b;">${label}</span>
      <span style="font-size:12px; font-weight:600; color:#0f172a; text-align:right;">${value}</span>
    </div>`;

  const rows =
    detailRow("সময়কাল", data.period) +
    detailRow("পরিশোধের মাধ্যম", data.paymentMethod) +
    detailRow("রেফারেন্স নং", data.referenceNo ?? "—") +
    (data.note ? detailRow("নোট", data.note) : "");

  const signatures = RECEIPT_SIGNATORIES.map(
    (s) => `
    <div style="flex:1; text-align:center;">
      <div style="height:34px; display:flex; align-items:flex-end; justify-content:center;">
        ${s.image ? `<img src="${s.image}" style="max-height:32px; max-width:100%; object-fit:contain;" />` : ""}
      </div>
      <div style="border-top:1px solid #cbd5e1; margin:0 4px; padding-top:4px;">
        <div style="font-size:11px; font-weight:700; color:#0f172a; min-height:15px;">${s.name || ""}</div>
        <div style="font-size:10px; color:#94a3b8;">${s.label}</div>
      </div>
    </div>`,
  ).join("");

  return `
  <div style="font-family:${FONT}; width:560px; background:#fff; color:#0f172a; box-sizing:border-box; border:1px solid #e9eef5; border-radius:14px; overflow:hidden;">
    <div style="background:#0f172a; color:#fff; padding:16px 22px; display:flex; align-items:center; justify-content:space-between;">
      <div>
        <div style="font-size:18px; font-weight:700; line-height:1.15;">আল মাক্বাম সমিতি</div>
        <div style="font-size:10px; opacity:.65; margin-top:3px;">অলুয়া, ব্রাহ্মণপাড়া, কুমিল্লা</div>
      </div>
      <div style="text-align:right; line-height:1.25;">
        <div style="font-size:10px; font-weight:700; letter-spacing:2px; color:#fbbf24;">RECEIPT</div>
        <div style="font-size:10px; opacity:.65; margin-top:2px;">পেমেন্ট রশিদ</div>
      </div>
    </div>
    <div style="height:3px; background:linear-gradient(90deg,#d97706,#1d4ed8);"></div>

    <div style="padding:16px 22px;">
      <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; margin-bottom:12px;">
        <span>রশিদ নং <b style="color:#0f172a;">#${data.receiptNo}</b></span>
        <span>তারিখ <b style="color:#0f172a;">${data.date}</b></span>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; background:#f8fafc; border:1px solid #eef2f7; border-radius:10px; padding:10px 14px;">
        <div style="min-width:0;">
          <div style="font-size:10px; color:#94a3b8; letter-spacing:.3px;">সদস্য</div>
          <div style="font-size:15px; font-weight:700; margin-top:1px;">${data.memberName || "—"}</div>
        </div>
        <div style="text-align:right; white-space:nowrap;">
          <div style="font-size:10px; color:#94a3b8;">সদস্য নং</div>
          <div style="font-size:13px; font-weight:600; margin-top:1px;">${data.membershipNo || "—"}</div>
        </div>
      </div>

      <div style="margin-top:12px;">${rows}</div>

      <div style="display:flex; align-items:center; justify-content:space-between; background:#1d4ed8; color:#fff; border-radius:10px; padding:11px 16px; margin-top:14px;">
        <div style="line-height:1.3;">
          <div style="font-size:11px; opacity:.85;">পরিশোধিত পরিমাণ</div>
          <div style="font-size:10px; opacity:.8; margin-top:2px;">✓ পরিশোধ নিশ্চিত</div>
        </div>
        <div style="font-size:23px; font-weight:700;">${formatCurrency(data.amount)}</div>
      </div>

      <div style="display:flex; justify-content:space-between; gap:10px; margin-top:28px;">
        ${signatures}
      </div>

      <div style="text-align:center; margin-top:16px; padding-top:9px; border-top:1px solid #eef2f7;">
        <div style="font-size:9px; color:#94a3b8;">কম্পিউটারে তৈরি রশিদ · আল মাক্বাম ফাউন্ডেশন</div>
        <div style="font-size:9px; color:#94a3b8;">© 2026 আল মাক্বাম ফাউন্ডেশন · সর্বস্বত্ব সংরক্ষিত</div>
      </div>
    </div>
  </div>`;
}

export async function generateReceipt(data: ReceiptData): Promise<void> {
  // অফ-স্ক্রিন কন্টেইনারে রশিদ রেন্ডার → html2canvas → PDF (বাংলা ফন্ট ঠিকভাবে আসে)
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "560px";
  host.style.background = "#ffffff";
  host.innerHTML = receiptHtml(data);
  document.body.appendChild(host);

  try {
    // Hind Siliguri-র প্রতিটি ওজন নিশ্চিতভাবে লোড করি, নইলে html2canvas ফলব্যাক ফন্ট বসায়
    try {
      if (document.fonts?.load) {
        await Promise.all([
          document.fonts.load("400 13px 'Hind Siliguri'"),
          document.fonts.load("600 14px 'Hind Siliguri'"),
          document.fonts.load("700 18px 'Hind Siliguri'"),
          document.fonts.load("700 23px 'Hind Siliguri'"),
        ]);
      }
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {
      /* ignore */
    }

    // স্বাক্ষরের ছবি লোড হওয়া পর্যন্ত অপেক্ষা
    await Promise.all(
      Array.from(host.querySelectorAll("img")).map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) return resolve();
            img.onload = () => resolve();
            img.onerror = () => {
              img.style.display = "none";
              resolve();
            };
          }),
      ),
    );

    // লেআউট সেটল হতে এক ফ্রেম অপেক্ষা
    await new Promise((r) => requestAnimationFrame(() => r(null)));

    const canvas = await html2canvas(host, {
      scale: 3,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
    });

    // পেজ কনটেন্টের মাপেই — কম্প্যাক্ট, নিচে খালি জায়গা থাকবে না
    const pdfW = 148; // mm (A5 প্রস্থ)
    const pdfH = pdfW * (canvas.height / canvas.width);
    const pdf = new jsPDF({
      orientation: pdfH >= pdfW ? "portrait" : "landscape",
      unit: "mm",
      format: [pdfW, pdfH],
    });

    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, pdfW, pdfH);
    pdf.save(`rashid-${data.receiptNo}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}
