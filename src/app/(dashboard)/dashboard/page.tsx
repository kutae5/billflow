import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/header";
import { formatCurrency } from "@/lib/utils";
import type { Invoice } from "@/types/database";
import { FileText, Users, AlertTriangle, CheckCircle } from "lucide-react";

async function getDashboardData() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [clientsRes, invoicesRes] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact" }),
    supabase.from("invoices").select("*"),
  ]);

  const invoices = (invoicesRes.data as Invoice[] | null) ?? [];
  const totalClients = clientsRes.count ?? 0;
  const totalInvoices = invoices.length;
  const overdueInvoices = invoices.filter((i) => i.status === "overdue").length;
  const paidAmount = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.total_amount, 0);
  const unpaidAmount = invoices
    .filter((i) => i.status === "sent" || i.status === "overdue")
    .reduce((sum, i) => sum + i.total_amount, 0);

  const recentInvoices = invoices
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  return {
    totalClients,
    totalInvoices,
    overdueInvoices,
    paidAmount,
    unpaidAmount,
    recentInvoices,
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  const stats = [
    {
      label: "총 고객",
      value: `${data?.totalClients ?? 0}명`,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "총 청구서",
      value: `${data?.totalInvoices ?? 0}건`,
      icon: FileText,
      color: "text-green-600 bg-green-50",
    },
    {
      label: "미수금",
      value: formatCurrency(data?.unpaidAmount ?? 0),
      icon: AlertTriangle,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "수금 완료",
      value: formatCurrency(data?.paidAmount ?? 0),
      icon: CheckCircle,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  return (
    <div>
      <Header title="대시보드" description="청구 현황을 한눈에 확인하세요" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">최근 청구서</h2>
        </div>
        <div className="p-6">
          {!data?.recentInvoices?.length ? (
            <p className="text-gray-500 text-center py-8">
              아직 청구서가 없습니다. 첫 청구서를 만들어보세요!
            </p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 border-b">
                  <th className="pb-3 font-medium">청구서 번호</th>
                  <th className="pb-3 font-medium">상태</th>
                  <th className="pb-3 font-medium">금액</th>
                  <th className="pb-3 font-medium">마감일</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.recentInvoices.map((invoice) => (
                  <tr key={invoice.id} className="text-sm">
                    <td className="py-3 font-medium text-gray-900">
                      {invoice.invoice_number}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="py-3 text-gray-700">
                      {formatCurrency(invoice.total_amount)}
                    </td>
                    <td className="py-3 text-gray-500">{invoice.due_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700",
    sent: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    overdue: "bg-red-100 text-red-700",
    cancelled: "bg-gray-100 text-gray-500",
  };
  const labels: Record<string, string> = {
    draft: "초안",
    sent: "발송됨",
    paid: "수금완료",
    overdue: "연체",
    cancelled: "취소",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? styles.draft}`}
    >
      {labels[status] ?? status}
    </span>
  );
}
