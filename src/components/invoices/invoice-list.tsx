"use client";

import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";
import type { InvoiceWithClient } from "@/types/database";
import Link from "next/link";
import { Send, CheckCircle, Trash2, Loader2, Eye, Pencil } from "lucide-react";
import { useState } from "react";

interface InvoiceListProps {
  invoices: InvoiceWithClient[];
  onEdit?: (invoiceId: string) => void;
  onRefresh?: () => void;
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

export function InvoiceList({ invoices, onEdit, onRefresh }: InvoiceListProps) {
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleSendEmail(id: string) {
    if (!confirm("이 청구서를 고객 이메일로 발송하시겠습니까?")) return;

    setSendingId(id);
    try {
      const res = await fetch("/api/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: id }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(`발송 실패: ${data.error}`);
        return;
      }

      alert("청구서가 이메일로 발송되었습니다!");
      onRefresh?.();
    } catch {
      alert("발송 중 오류가 발생했습니다.");
    } finally {
      setSendingId(null);
    }
  }

  async function handleMarkPaid(id: string) {
    if (!confirm("수금 완료 처리하시겠습니까?")) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("invoices")
      .update({ status: "paid", paid_at: new Date().toISOString() } as Record<string, unknown>)
      .eq("id", id);

    if (error) {
      alert("처리에 실패했습니다.");
      return;
    }
    onRefresh?.();
  }

  async function handleDelete(id: string) {
    if (!confirm("이 청구서를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.")) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        alert(`삭제 실패: ${data.error}`);
        return;
      }
      onRefresh?.();
    } catch {
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setDeletingId(null);
    }
  }

  if (invoices.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">아직 청구서가 없습니다.</p>
        <p className="text-gray-400 text-sm mt-1">
          위의 &quot;새 청구서&quot; 버튼으로 시작하세요.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left text-sm text-gray-500 border-b border-gray-200">
            <th className="pb-3 font-medium">번호</th>
            <th className="pb-3 font-medium">고객</th>
            <th className="pb-3 font-medium">상태</th>
            <th className="pb-3 font-medium">금액</th>
            <th className="pb-3 font-medium">발행일</th>
            <th className="pb-3 font-medium">마감일</th>
            <th className="pb-3 font-medium w-36">관리</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {invoices.map((inv) => (
            <tr key={inv.id} className="text-sm">
              <td className="py-3 font-medium text-gray-900">{inv.invoice_number}</td>
              <td className="py-3 text-gray-700">{inv.clients.company_name}</td>
              <td className="py-3">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[inv.status]}`}
                >
                  {statusLabels[inv.status]}
                </span>
              </td>
              <td className="py-3 text-gray-700">{formatCurrency(inv.total_amount)}</td>
              <td className="py-3 text-gray-500">{inv.issue_date}</td>
              <td className="py-3 text-gray-500">{inv.due_date}</td>
              <td className="py-3">
                <div className="flex gap-1">
                  <Link
                    href={`/invoices/${inv.id}`}
                    className="p-1.5 text-gray-400 hover:text-brand-600 transition-colors"
                    title="상세보기"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                  {inv.status === "draft" && (
                    <button
                      onClick={() => onEdit?.(inv.id)}
                      className="p-1.5 text-gray-400 hover:text-brand-600 transition-colors"
                      title="수정"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  {inv.status === "draft" && (
                    <button
                      onClick={() => handleSendEmail(inv.id)}
                      disabled={sendingId === inv.id}
                      className="p-1.5 text-gray-400 hover:text-blue-600 disabled:opacity-50 transition-colors"
                      title="이메일로 발송"
                    >
                      {sendingId === inv.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  {(inv.status === "sent" || inv.status === "overdue") && (
                    <button
                      onClick={() => handleMarkPaid(inv.id)}
                      className="p-1.5 text-gray-400 hover:text-green-600 transition-colors"
                      title="수금 완료"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(inv.id)}
                    disabled={deletingId === inv.id}
                    className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-50 transition-colors"
                    title="삭제"
                  >
                    {deletingId === inv.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
