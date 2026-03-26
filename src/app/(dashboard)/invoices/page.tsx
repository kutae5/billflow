"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { InvoiceList } from "@/components/invoices/invoice-list";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { createClient } from "@/lib/supabase/client";
import type { Client, InvoiceWithClient, InvoiceDetail } from "@/types/database";
import { Plus } from "lucide-react";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceWithClient[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    const supabase = createClient();
    const [invoicesRes, clientsRes] = await Promise.all([
      supabase
        .from("invoices")
        .select("*, clients(*)")
        .order("created_at", { ascending: false }),
      supabase.from("clients").select("*").order("company_name"),
    ]);

    setInvoices((invoicesRes.data as InvoiceWithClient[]) ?? []);
    setClients(clientsRes.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleEdit(invoiceId: string) {
    const supabase = createClient();
    const { data } = await supabase
      .from("invoices")
      .select("*, clients(*), invoice_items(*)")
      .eq("id", invoiceId)
      .single();

    if (data) {
      setEditingInvoice(data as unknown as InvoiceDetail);
    }
  }

  function handleClose() {
    setShowForm(false);
    setEditingInvoice(null);
    loadData();
  }

  return (
    <div>
      <Header
        title="청구서"
        description="청구서를 생성하고 관리하세요"
        action={
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 transition-colors"
          >
            <Plus className="w-4 h-4" />새 청구서
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-500">불러오는 중...</div>
        ) : (
          <InvoiceList
            invoices={invoices}
            onEdit={handleEdit}
            onRefresh={loadData}
          />
        )}
      </div>

      {showForm && <InvoiceForm clients={clients} onClose={handleClose} />}
      {editingInvoice && (
        <InvoiceForm
          clients={clients}
          invoice={editingInvoice}
          onClose={handleClose}
        />
      )}
    </div>
  );
}
