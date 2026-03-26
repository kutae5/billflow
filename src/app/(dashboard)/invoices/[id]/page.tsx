"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Header } from "@/components/layout/header";
import { InvoicePDFPreview } from "@/components/invoices/invoice-pdf";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { InvoiceDetail, Profile, Client } from "@/types/database";
import { ArrowLeft, Send, CheckCircle, Loader2, Pencil, Trash2 } from "lucide-react";

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);

  async function loadData() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [invoiceRes, profileRes, clientsRes] = await Promise.all([
      supabase
        .from("invoices")
        .select("*, clients(*), invoice_items(*)")
        .eq("id", params.id as string)
        .single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("clients").select("*").order("company_name"),
    ]);

    setInvoice(invoiceRes.data as unknown as InvoiceDetail);
    setProfile(profileRes.data as unknown as Profile);
    setClients(clientsRes.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, [params.id]);

  async function handleSend() {
    if (!invoice) return;
    if (!confirm(`${invoice.clients.email}(으)로 청구서를 발송하시겠습니까?`)) return;

    setSending(true);
    try {
      const res = await fetch("/api/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(`발송 실패: ${data.error}`);
        return;
      }
      alert("청구서가 이메일로 발송되었습니다!");
      loadData();
    } catch {
      alert("발송 중 오류가 발생했습니다.");
    } finally {
      setSending(false);
    }
  }

  async function handleMarkPaid() {
    if (!invoice) return;
    if (!confirm("수금 완료 처리하시겠습니까?")) return;

    const supabase = createClient();
    await supabase
      .from("invoices")
      .update({ status: "paid", paid_at: new Date().toISOString() } as Record<string, unknown>)
      .eq("id", invoice.id);
    loadData();
  }

  async function handleDelete() {
    if (!invoice) return;
    if (!confirm("이 청구서를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        alert(`삭제 실패: ${data.error}`);
        setDeleting(false);
        return;
      }
      router.push("/invoices");
    } catch {
      alert("삭제 중 오류가 발생했습니다.");
      setDeleting(false);
    }
  }

  function handleEditClose() {
    setShowEditForm(false);
    loadData();
  }

  if (loading) {
    return (
      <div>
        <Header title="청구서 상세" />
        <div className="text-center py-12 text-gray-500">불러오는 중...</div>
      </div>
    );
  }

  if (!invoice || !profile) {
    return (
      <div>
        <Header title="청구서 상세" />
        <div className="text-center py-12 text-gray-500">청구서를 찾을 수 없습니다.</div>
      </div>
    );
  }

  const statusStyles: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    sent: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    overdue: "bg-red-100 text-red-700",
    cancelled: "bg-gray-100 text-gray-500",
  };
  const statusLabels: Record<string, string> = {
    draft: "초안",
    sent: "발송됨",
    paid: "수금완료",
    overdue: "연체",
    cancelled: "취소",
  };

  return (
    <div>
      <div className="mb-6">
        <button
          onClick={() => router.push("/invoices")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> 청구서 목록으로
        </button>
      </div>

      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">{invoice.invoice_number}</h1>
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusStyles[invoice.status]}`}>
            {statusLabels[invoice.status]}
          </span>
        </div>
        <div className="flex gap-3">
          {invoice.status === "draft" && (
            <>
              <button
                onClick={() => setShowEditForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Pencil className="w-4 h-4" /> 수정
              </button>
              <button
                onClick={handleSend}
                disabled={sending}
                className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                이메일 발송
              </button>
            </>
          )}
          {(invoice.status === "sent" || invoice.status === "overdue") && (
            <button
              onClick={handleMarkPaid}
              className="flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="w-4 h-4" /> 수금 완료
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-2 px-4 py-2.5 border border-red-300 text-red-600 rounded-lg font-medium hover:bg-red-50 disabled:opacity-50 transition-colors"
            title="삭제"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            삭제
          </button>
        </div>
      </div>

      {/* 요약 정보 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">고객</p>
          <p className="font-medium text-gray-900">{invoice.clients.company_name}</p>
          <p className="text-sm text-gray-500">{invoice.clients.email}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">합계 금액</p>
          <p className="text-xl font-bold text-brand-600">{formatCurrency(invoice.total_amount)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">발행일</p>
          <p className="font-medium text-gray-900">{formatDate(invoice.issue_date)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">마감일</p>
          <p className="font-medium text-gray-900">{formatDate(invoice.due_date)}</p>
        </div>
      </div>

      {invoice.sent_at && (
        <p className="text-sm text-gray-500 mb-4">발송 시각: {formatDate(invoice.sent_at)}</p>
      )}
      {invoice.paid_at && (
        <p className="text-sm text-green-600 mb-4">수금 시각: {formatDate(invoice.paid_at)}</p>
      )}

      <InvoicePDFPreview invoice={invoice} profile={profile} />

      {showEditForm && (
        <InvoiceForm
          clients={clients}
          invoice={invoice}
          onClose={handleEditClose}
        />
      )}
    </div>
  );
}
