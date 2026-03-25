"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      setProfile(data);
      setLoading(false);
    }
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const formData = new FormData(e.currentTarget);
    const updates = {
      business_name: formData.get("business_name") as string,
      owner_name: formData.get("owner_name") as string,
      phone: formData.get("phone") as string,
      business_number: formData.get("business_number") as string,
      address: formData.get("address") as string,
      bank_name: formData.get("bank_name") as string,
      bank_account: formData.get("bank_account") as string,
      bank_holder: formData.get("bank_holder") as string,
    };

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update(updates as Record<string, unknown>)
      .eq("id", profile!.id);

    setSaving(false);
    setMessage(error ? "저장에 실패했습니다." : "저장되었습니다.");
  }

  if (loading) {
    return (
      <div>
        <Header title="설정" />
        <div className="text-center py-12 text-gray-500">불러오는 중...</div>
      </div>
    );
  }

  const fields = [
    { name: "business_name", label: "상호명", section: "business" },
    { name: "owner_name", label: "대표자명", section: "business" },
    { name: "phone", label: "전화번호", section: "business" },
    { name: "business_number", label: "사업자등록번호", section: "business" },
    { name: "address", label: "주소", section: "business" },
    { name: "bank_name", label: "은행명", section: "bank" },
    { name: "bank_account", label: "계좌번호", section: "bank" },
    { name: "bank_holder", label: "예금주", section: "bank" },
  ];

  return (
    <div>
      <Header title="설정" description="사업자 정보와 입금 계좌를 설정하세요" />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        {message && (
          <div
            className={`p-3 rounded-lg text-sm ${
              message.includes("실패") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
            }`}
          >
            {message}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">사업자 정보</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields
              .filter((f) => f.section === "business")
              .map((field) => (
                <div key={field.name} className={field.name === "address" ? "md:col-span-2" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {field.label}
                  </label>
                  <input
                    name={field.name}
                    defaultValue={(profile?.[field.name as keyof Profile] as string) ?? ""}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  />
                </div>
              ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">입금 계좌</h2>
          <p className="text-sm text-gray-500 mb-4">
            청구서에 표시될 입금 계좌 정보입니다.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {fields
              .filter((f) => f.section === "bank")
              .map((field) => (
                <div key={field.name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {field.label}
                  </label>
                  <input
                    name={field.name}
                    defaultValue={(profile?.[field.name as keyof Profile] as string) ?? ""}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                  />
                </div>
              ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "저장"}
        </button>
      </form>
    </div>
  );
}
