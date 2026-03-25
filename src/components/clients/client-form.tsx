"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clientSchema, type ClientFormData } from "@/lib/validations/client";
import type { Client } from "@/types/database";
import { Search, Loader2, Building2 } from "lucide-react";

declare global {
  interface Window {
    daum: {
      Postcode: new (options: {
        oncomplete: (data: {
          zonecode: string;
          roadAddress: string;
          jibunAddress: string;
          buildingName: string;
        }) => void;
      }) => { open: () => void };
    };
  }
}

interface SearchResult {
  name: string;
  address: string;
  phone: string;
  category: string;
}

interface ClientFormProps {
  client?: Client;
  onClose: () => void;
}

export function ClientForm({ client, onClose }: ClientFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 회사 검색
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  // 폼 필드
  const [companyName, setCompanyName] = useState(client?.company_name ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [address, setAddress] = useState(client?.address ?? "");
  const [businessNumber, setBusinessNumber] = useState(client?.business_number ?? "");
  const [bizChecking, setBizChecking] = useState(false);
  const [bizResult, setBizResult] = useState<{ status: string; taxType: string } | null>(null);
  const addressDetailRef = useRef<HTMLInputElement>(null);

  // TODO: 네이버 검색 API 연동 후 회사명 자동검색 활성화 예정
  void searchQuery; void searchResults; void searching; void showResults; void searchRef; void debounceRef;

  // 사업자번호 조회
  async function handleBizSearch() {
    if (!businessNumber.replace(/[^0-9]/g, "")) {
      setErrors({ business_number: "사업자등록번호를 입력해주세요." });
      return;
    }

    setBizChecking(true);
    setBizResult(null);
    setErrors((prev) => ({ ...prev, business_number: "" }));

    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessNumber }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors((prev) => ({ ...prev, business_number: data.error }));
        return;
      }

      setBizResult({ status: data.status, taxType: data.taxType });
      if (data.companyName) setCompanyName(data.companyName);
    } catch {
      setErrors((prev) => ({ ...prev, business_number: "조회 중 오류가 발생했습니다." }));
    } finally {
      setBizChecking(false);
    }
  }

  function handleAddressSearch() {
    new window.daum.Postcode({
      oncomplete(data) {
        const addr = data.roadAddress || data.jibunAddress;
        const full = data.buildingName ? `${addr} (${data.buildingName})` : addr;
        setAddress(full);
        setTimeout(() => addressDetailRef.current?.focus(), 100);
      },
    }).open();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const detailAddr = formData.get("address_detail") as string;
    const fullAddress = detailAddr ? `${address} ${detailAddr}` : address;

    const raw = {
      company_name: companyName,
      contact_name: formData.get("contact_name") as string,
      email: formData.get("email") as string,
      phone,
      business_number: businessNumber,
      address: fullAddress,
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

          {/* 회사명 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              회사명 <span className="text-red-500">*</span>
            </label>
            <input
              name="company_name"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              placeholder="회사명을 입력하세요"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
            {errors.company_name && <p className="mt-1 text-sm text-red-600">{errors.company_name}</p>}
          </div>

          {/* 사업자등록번호 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">사업자등록번호</label>
            <div className="flex gap-2">
              <input
                name="business_number"
                type="text"
                value={businessNumber}
                onChange={(e) => setBusinessNumber(e.target.value)}
                placeholder="000-00-00000"
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
              />
              <button
                type="button"
                onClick={handleBizSearch}
                disabled={bizChecking}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-700 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {bizChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                조회
              </button>
            </div>
            {errors.business_number && <p className="mt-1 text-sm text-red-600">{errors.business_number}</p>}
            {bizResult && (
              <div className={`mt-2 p-3 rounded-lg text-sm ${
                bizResult.status === "계속사업자" ? "bg-green-50 text-green-700" :
                bizResult.status?.includes("폐업") ? "bg-red-50 text-red-700" :
                "bg-yellow-50 text-yellow-700"
              }`}>
                <span className="font-medium">{bizResult.status}</span>
                <span className="ml-2 text-xs opacity-75">({bizResult.taxType})</span>
              </div>
            )}
          </div>

          {/* 담당자명 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">담당자명</label>
            <input
              name="contact_name"
              type="text"
              defaultValue={client?.contact_name ?? ""}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          {/* 이메일 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              이메일 <span className="text-red-500">*</span>
            </label>
            <input
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
              required
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
          </div>

          {/* 전화번호 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">전화번호</label>
            <input
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          {/* 주소 (다음 우편번호 연동) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">주소</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={address}
                readOnly
                placeholder="주소 검색을 클릭하세요"
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-700"
              />
              <button
                type="button"
                onClick={handleAddressSearch}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-700 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4" /> 주소 검색
              </button>
            </div>
            <input
              ref={addressDetailRef}
              name="address_detail"
              type="text"
              placeholder="상세주소 (동/호수 등)"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          {/* 메모 */}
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
