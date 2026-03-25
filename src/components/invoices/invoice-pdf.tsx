"use client";

import type { InvoiceDetail, Profile } from "@/types/database";
import { formatCurrency } from "@/lib/utils";

interface InvoicePDFProps {
  invoice: InvoiceDetail;
  profile: Profile;
}

/**
 * HTML 기반 청구서 프리뷰 & 인쇄용 컴포넌트
 * window.print()로 PDF 저장 가능 (브라우저 기본 기능)
 */
export function InvoicePDFPreview({ invoice, profile }: InvoicePDFProps) {
  function handlePrint() {
    window.print();
  }

  return (
    <div>
      <div className="flex justify-end mb-4 print:hidden">
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700 transition-colors"
        >
          PDF로 저장 / 인쇄
        </button>
      </div>

      <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm print:shadow-none print:border-none max-w-3xl mx-auto">
        {/* 헤더 */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">청구서</h1>
            <p className="text-sm text-gray-500 mt-1">
              {invoice.invoice_number}
            </p>
          </div>
          <div className="text-right text-sm text-gray-600">
            <p className="font-semibold text-gray-900">
              {profile.business_name || "사업자명"}
            </p>
            <p>{profile.owner_name}</p>
            <p>{profile.phone}</p>
            {profile.business_number && (
              <p>사업자번호: {profile.business_number}</p>
            )}
            {profile.address && <p>{profile.address}</p>}
          </div>
        </div>

        {/* 청구 대상 & 날짜 */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              청구 대상
            </h3>
            <p className="font-semibold text-gray-900">
              {invoice.clients.company_name}
            </p>
            <p className="text-sm text-gray-600">
              {invoice.clients.contact_name}
            </p>
            <p className="text-sm text-gray-600">{invoice.clients.email}</p>
            {invoice.clients.phone && (
              <p className="text-sm text-gray-600">{invoice.clients.phone}</p>
            )}
          </div>
          <div className="text-right">
            <div className="text-sm space-y-1">
              <p>
                <span className="text-gray-500">발행일:</span>{" "}
                {invoice.issue_date}
              </p>
              <p>
                <span className="text-gray-500">마감일:</span>{" "}
                {invoice.due_date}
              </p>
            </div>
          </div>
        </div>

        {/* 항목 테이블 */}
        <table className="w-full mb-8">
          <thead>
            <tr className="border-b-2 border-gray-200 text-sm text-gray-500">
              <th className="text-left pb-2 font-medium">항목</th>
              <th className="text-right pb-2 font-medium w-20">수량</th>
              <th className="text-right pb-2 font-medium w-28">단가</th>
              <th className="text-right pb-2 font-medium w-28">금액</th>
            </tr>
          </thead>
          <tbody>
            {invoice.invoice_items
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((item) => (
                <tr key={item.id} className="border-b border-gray-100 text-sm">
                  <td className="py-3 text-gray-900">{item.description}</td>
                  <td className="py-3 text-right text-gray-700">
                    {item.quantity}
                  </td>
                  <td className="py-3 text-right text-gray-700">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="py-3 text-right text-gray-900 font-medium">
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* 합계 */}
        <div className="flex justify-end mb-8">
          <div className="w-64 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">공급가액</span>
              <span>{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">부가세</span>
              <span>{formatCurrency(invoice.tax_amount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-gray-200 pt-2">
              <span>합계</span>
              <span className="text-brand-600">
                {formatCurrency(invoice.total_amount)}
              </span>
            </div>
          </div>
        </div>

        {/* 입금 정보 */}
        {profile.bank_name && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">
              입금 계좌
            </h3>
            <p className="text-sm text-gray-600">
              {profile.bank_name} {profile.bank_account} (예금주:{" "}
              {profile.bank_holder})
            </p>
          </div>
        )}

        {/* 비고 */}
        {invoice.notes && (
          <div className="text-sm text-gray-500">
            <p className="font-medium text-gray-700 mb-1">비고</p>
            <p>{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
