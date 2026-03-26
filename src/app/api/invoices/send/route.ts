import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";
import type { InvoiceDetail, Profile } from "@/types/database";
import { formatCurrency } from "@/lib/utils";

const resend = new Resend(process.env.RESEND_API_KEY || "re_placeholder");

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { invoiceId } = await request.json();
  if (!invoiceId) {
    return NextResponse.json({ error: "invoiceId required" }, { status: 400 });
  }

  // 청구서 + 고객 + 항목 조회
  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, clients(*), invoice_items(*)")
    .eq("id", invoiceId)
    .eq("user_id", user.id)
    .single();

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const inv = invoice as unknown as InvoiceDetail;

  // 사업자 프로필 조회
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const prof = (profile as unknown as Profile) ?? {
    business_name: "BillFlow 사용자",
    owner_name: "",
    phone: "",
    business_number: "",
    address: "",
    bank_name: "",
    bank_account: "",
    bank_holder: "",
    email: user.email ?? "",
  };

  // 이메일 HTML 생성
  const itemsHtml = inv.invoice_items
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;">${item.description}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">${item.quantity}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(item.unit_price)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">${formatCurrency(item.amount)}</td>
      </tr>`
    )
    .join("");

  const bankInfo = prof.bank_name
    ? `<div style="background:#f8f9fa;padding:16px;border-radius:8px;margin:24px 0;">
        <p style="font-weight:600;margin:0 0 8px;">입금 계좌</p>
        <p style="margin:0;color:#555;">${prof.bank_name} ${prof.bank_account} (예금주: ${prof.bank_holder})</p>
      </div>`
    : "";

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;color:#333;">
      <div style="padding:24px 0;border-bottom:2px solid #2563eb;">
        <h1 style="margin:0;font-size:24px;">청구서</h1>
        <p style="margin:4px 0 0;color:#888;">${inv.invoice_number}</p>
      </div>

      <div style="display:flex;justify-content:space-between;padding:24px 0;">
        <div>
          <p style="font-size:12px;color:#888;margin:0 0 4px;">발신</p>
          <p style="font-weight:600;margin:0;">${prof.business_name || prof.email}</p>
          ${prof.phone ? `<p style="margin:2px 0;color:#555;">${prof.phone}</p>` : ""}
        </div>
        <div style="text-align:right;">
          <p style="margin:2px 0;color:#555;">발행일: ${inv.issue_date}</p>
          <p style="margin:2px 0;color:#555;">마감일: ${inv.due_date}</p>
        </div>
      </div>

      <div style="margin-bottom:16px;">
        <p style="font-size:12px;color:#888;margin:0 0 4px;">수신</p>
        <p style="font-weight:600;margin:0;">${inv.clients.company_name}</p>
        <p style="margin:2px 0;color:#555;">${inv.clients.contact_name}</p>
      </div>

      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr style="background:#f8f9fa;">
            <th style="padding:10px 12px;text-align:left;font-size:13px;color:#666;">항목</th>
            <th style="padding:10px 12px;text-align:right;font-size:13px;color:#666;">수량</th>
            <th style="padding:10px 12px;text-align:right;font-size:13px;color:#666;">단가</th>
            <th style="padding:10px 12px;text-align:right;font-size:13px;color:#666;">금액</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>

      <div style="text-align:right;padding:16px 0;border-top:2px solid #eee;">
        <p style="margin:4px 0;color:#666;">공급가액: ${formatCurrency(inv.subtotal)}</p>
        <p style="margin:4px 0;color:#666;">부가세: ${formatCurrency(inv.tax_amount)}</p>
        <p style="margin:8px 0 0;font-size:20px;font-weight:700;color:#2563eb;">합계: ${formatCurrency(inv.total_amount)}</p>
      </div>

      ${bankInfo}

      ${inv.notes ? `<p style="color:#666;font-size:14px;">비고: ${inv.notes}</p>` : ""}

      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #eee;color:#999;font-size:12px;">
        <p>본 청구서는 BillFlow에서 발송되었습니다.</p>
      </div>
    </div>
  `;

  // Resend로 이메일 발송
  const fromEmail = "onboarding@resend.dev";
  const { error: sendError } = await resend.emails.send({
    from: `${prof.business_name || "BillFlow"} <${fromEmail}>`,
    to: inv.clients.email,
    subject: `[청구서] ${inv.invoice_number} - ${formatCurrency(inv.total_amount)}`,
    html,
  });

  if (sendError) {
    return NextResponse.json(
      { error: sendError.message },
      { status: 500 }
    );
  }

  // 상태를 sent로 업데이트
  await supabase
    .from("invoices")
    .update({
      status: "sent",
      sent_at: new Date().toISOString(),
    } as Record<string, unknown>)
    .eq("id", invoiceId);

  return NextResponse.json({ success: true });
}
