"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { ClientList } from "@/components/clients/client-list";
import { ClientForm } from "@/components/clients/client-form";
import { createClient } from "@/lib/supabase/client";
import type { Client } from "@/types/database";
import { Plus } from "lucide-react";

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadClients() {
    const supabase = createClient();
    const { data } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });
    setClients(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadClients();
  }, []);

  function handleClose() {
    setShowForm(false);
    loadClients();
  }

  return (
    <div>
      <Header
        title="고객 관리"
        description="청구서를 발행할 고객을 관리하세요"
        action={
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 transition-colors"
          >
            <Plus className="w-4 h-4" />새 고객 등록
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        {loading ? (
          <div className="text-center py-12 text-gray-500">불러오는 중...</div>
        ) : (
          <ClientList clients={clients} onRefresh={loadClients} />
        )}
      </div>

      {showForm && <ClientForm onClose={handleClose} />}
    </div>
  );
}
