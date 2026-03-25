"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ClientForm } from "./client-form";
import type { Client } from "@/types/database";
import { Pencil, Trash2 } from "lucide-react";

interface ClientListProps {
  clients: Client[];
}

export function ClientList({ clients }: ClientListProps) {
  const router = useRouter();
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("이 고객을 삭제하시겠습니까?")) return;

    const supabase = createClient();
    const { error } = await supabase.from("clients").delete().eq("id", id);

    if (error) {
      alert("삭제에 실패했습니다. 이 고객에게 발행된 청구서가 있을 수 있습니다.");
      return;
    }

    router.refresh();
  }

  if (clients.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">등록된 고객이 없습니다.</p>
        <p className="text-gray-400 text-sm mt-1">
          위의 &quot;새 고객 등록&quot; 버튼으로 시작하세요.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-sm text-gray-500 border-b border-gray-200">
              <th className="pb-3 font-medium">회사명</th>
              <th className="pb-3 font-medium">담당자</th>
              <th className="pb-3 font-medium">이메일</th>
              <th className="pb-3 font-medium">전화번호</th>
              <th className="pb-3 font-medium w-24">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {clients.map((client) => (
              <tr key={client.id} className="text-sm">
                <td className="py-3 font-medium text-gray-900">
                  {client.company_name}
                </td>
                <td className="py-3 text-gray-700">{client.contact_name}</td>
                <td className="py-3 text-gray-700">{client.email}</td>
                <td className="py-3 text-gray-700">{client.phone}</td>
                <td className="py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingClient(client)}
                      className="p-1.5 text-gray-400 hover:text-brand-600 transition-colors"
                      title="수정"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(client.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                      title="삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingClient && (
        <ClientForm
          client={editingClient}
          onClose={() => setEditingClient(null)}
        />
      )}
    </>
  );
}
