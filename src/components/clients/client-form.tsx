"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clientSchema, type ClientFormData } from "@/lib/validations/client";
import type { Client } from "@/types/database";

interface ClientFormProps {
  client?: Client;
  onClose: () => void;
}

export function ClientForm({ client, onClose }: ClientFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const raw = {
      company_name: formData.get("company_name") as string,
      contact_name: formData.get("contact_name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      business_number: formData.get("business_number") as string,
      address: formData.get("address") as string,
      memo: formData.get("memo") as string,
    };

    const result = clientSchema.safeParse(raw);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[String(err.path[0])] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const payload: ClientFormData & { user_id: string } = {
      ...result.data,
      user_id: user.id,
    };

    if (client) {
      const { error } = await supabase
        .from("clients")
        .update(payload as Record<string, unknown>)
        .eq("id", client.id);
      if (error) {
        setErrors({ form: "수정에 실패했습니다." });
        setLoading(false);
        return;
      }
    } else {
      const { error } = await supabase.from("clients").insert(payload as Record<string, unknown>);
      if (error) {
        setErrors({ form: "등록에 실패했습니다." });
        setLoading(false);
        return;
      }
    }

    router.refresh();
    onClose();
  }

  const fields = [
    { name: "company_name", label: "회사명", required: true, type: "text" },
    { name: "contact_name", label: "담당자명", required: false, type: "text" },
    { name: "email", label: "이메일", required: true, type: "email" },
    { name: "phone", label: "전화번호", required: false, type: "tel" },
    { name: "business_number", label: "사업자등록번호", required: false, type: "text" },
    { name: "address", label: "주소", required: false, type: "text" },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {client ? "고객 수정" : "새 고객 등록"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errors.form && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {errors.form}
            </div>
          )}

          {fields.map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              <input
                name={field.name}
                type={field.type}
                defaultValue={client ? (client[field.name as keyof Client] as string) : ""}
                required={field.required}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
              {errors[field.name] && (
                <p className="mt-1 text-sm text-red-600">{errors[field.name]}</p>
              )}
            </div>
          ))}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">메모</label>
            <textarea
              name="memo"
              rows={3}
              defaultValue={client?.memo ?? ""}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          <div className="flex gap-3 pt-4">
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
              {loading ? "저장 중..." : client ? "수정" : "등록"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
