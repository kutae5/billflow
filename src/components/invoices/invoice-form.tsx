"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { invoiceSchema } from "@/lib/validations/invoice";
import { generateInvoiceNumber } from "@/lib/utils";
import type { Client, InvoiceDetail } from "@/types/database";
import { Plus, Trash2 } from "lucide-react";

interface InvoiceFormProps {
  clients: Client[];
  invoice?: InvoiceDetail;
  onClose: () => void;
}

interface ItemRow {
  description: string;
  quantity: number;
  unit_price: number;
}

export function InvoiceForm({ clients, invoice, onClose }: InvoiceFormProps) {
  const isEditing = !!invoice;
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [clientId, setClientId] = useState(invoice?.client_id ?? "");
  const [issueDate, setIssueDate] = useState(
    invoice?.issue_date ?? new Date().toISOString().split("T")[0]
  );
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? "");
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [items, setItems] = useState<ItemRow[]>(
    invoice?.invoice_items?.length
      ? invoice.invoice_items
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((it) => ({
            description: it.description,
            quantity: it.quantity,
            unit_price: it.unit_price,
          }))
      : [{ description: "", quantity: 1, unit_price: 0 }]
  );

  function addItem() {
    setItems([...items, { description: "", quantity: 1, unit_price: 0 }]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof ItemRow, value: string | number) {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  }

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const taxAmount = Math.round(subtotal * 0.1);
  const totalAmount = subtotal + taxAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const raw = {
      client_id: clientId,
      issue_date: issueDate,
      due_date: dueDate,
      notes,
      items: items.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      })),
    };

    const result = invoiceSchema.safeParse(raw);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        fieldErrors[String(err.path.join("."))] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);

    if (isEditing) {
      // Update via API
      try {
        const res = await fetch(`/api/invoices/${invoice.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(result.data),
        });
        if (!res.ok) {
          const data = await res.json();
          setErrors({ form: data.error || "수정에 실패했습니다." });
          setLoading(false);
          return;
        }
      } catch {
        setErrors({ form: "수정 중 오류가 발생했습니다." });
        setLoading(false);
        return;
      }
    } else {
      // Create new invoice
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: inv, error: invoiceError } = await supabase
        .from("invoices")
        .insert({
          user_id: user.id,
          client_id: result.data.client_id,
          invoice_number: generateInvoiceNumber(),
          issue_date: result.data.issue_date,
          due_date: result.data.due_date,
          notes: result.data.notes,
          subtotal,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          status: "draft",
        } as Record<string, unknown>)
        .select("id")
        .single();

      if (invoiceError || !inv) {
        setErrors({ form: "청구서 생성에 실패했습니다." });
        setLoading(false);
        return;
      }

      const invData = inv as { id: string };
      const invoiceItems = result.data.items.map((item, index) => ({
        invoice_id: invData.id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.quantity * item.unit_price,
        sort_order: index,
      }));

      const { error: itemsError } = await supabase
        .from("invoice_items")
        .insert(invoiceItems as Record<string, unknown>[]);

      if (itemsError) {
        await supabase.from("invoices").delete().eq("id", invData.id);
        setErrors({ form: "항목 저장에 실패했습니다." });
        setLoading(false);
        return;
      }
    }

    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? "청구서 수정" : "새 청구서 작성"}
          </h2>
          {isEditing && (
            <p className="text-sm text-gray-500 mt-1">{invoice.invoice_number}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errors.form && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{errors.form}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                고객 <span className="text-red-500">*</span>
              </label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              >
                <option value="">고객을 선택하세요</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                발행일 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                마감일 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
          </div>

          {/* 항목 */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700">항목</label>
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700"
              >
                <Plus className="w-4 h-4" /> 항목 추가
              </button>
            </div>

            <div className="flex gap-3 items-center text-xs text-gray-500 font-medium mb-1 px-1">
              <span className="flex-1">설명</span>
              <span className="w-20 text-center">수량</span>
              <span className="w-32 text-center">단가</span>
              <span className="w-28 text-right">금액</span>
              <span className="w-8"></span>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="flex gap-3 items-start">
                  <input
                    placeholder="항목 설명"
                    value={item.description}
                    onChange={(e) => updateItem(index, "description", e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  />
                  <input
                    type="number"
                    placeholder="수량"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(index, "quantity", parseInt(e.target.value) || 0)}
                    className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  />
                  <input
                    type="number"
                    placeholder="단가"
                    min={0}
                    value={item.unit_price}
                    onChange={(e) => updateItem(index, "unit_price", parseInt(e.target.value) || 0)}
                    className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  />
                  <span className="w-28 py-2 text-sm text-gray-700 text-right">
                    {(item.quantity * item.unit_price).toLocaleString()}원
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={items.length <= 1}
                    className="p-2 text-gray-400 hover:text-red-500 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 합계 */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">공급가액</span>
              <span className="font-medium">{subtotal.toLocaleString()}원</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">부가세 (10%)</span>
              <span className="font-medium">{taxAmount.toLocaleString()}원</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-gray-200 pt-2">
              <span>합계</span>
              <span className="text-brand-600">{totalAmount.toLocaleString()}원</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">비고</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
            >
              {loading ? "저장 중..." : isEditing ? "수정 완료" : "청구서 생성"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
