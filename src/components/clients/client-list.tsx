"use client";

import { useState } from "react";
import { ClientForm } from "./client-form";
import type { Client } from "@/types/database";
import { Pencil, Trash2, Loader2 } from "lucide-react";

interface ClientListProps {
  clients: Client[];
  onRefresh?: () => void;
}

export function ClientList({ clients, onRefresh }: ClientListProps) {
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string, companyName: string) {
    if (!confirm(`"${companyName}" 고객을 삭제하시겠습니까?`)) return;

    setDeletingId(id);
    try {
      const res = await fetch("/api/clients", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "삭제에 실패했습니다.");
        return;
      }
      onRefresh?.();
    } catch {
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleEditClose() {
    setEditingClient(null);
    onRefresh?.();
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
                      onClick={() => handleDelete(client.id, client.company_name)}
                      disabled={deletingId === client.id}
                      className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-50 transition-colors"
                      title="삭제"
                    >
                      {deletingId === client.id ? (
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

      {editingClient && (
        <ClientForm
          client={editingClient}
          onClose={handleEditClose}
        />
      )}
    </>
  );
}
