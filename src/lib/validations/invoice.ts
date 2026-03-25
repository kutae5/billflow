import { z } from "zod";

export const invoiceItemSchema = z.object({
  description: z
    .string()
    .min(1, "항목 설명을 입력해주세요")
    .max(200, "항목 설명은 200자 이내로 입력해주세요"),
  quantity: z
    .number()
    .min(1, "수량은 1 이상이어야 합니다")
    .max(999999, "수량이 너무 큽니다"),
  unit_price: z
    .number()
    .min(0, "단가는 0 이상이어야 합니다")
    .max(999999999, "단가가 너무 큽니다"),
});

export const invoiceSchema = z.object({
  client_id: z.string().uuid("고객을 선택해주세요"),
  issue_date: z.string().min(1, "발행일을 입력해주세요"),
  due_date: z.string().min(1, "마감일을 입력해주세요"),
  notes: z
    .string()
    .max(1000, "비고는 1000자 이내로 입력해주세요")
    .default(""),
  items: z
    .array(invoiceItemSchema)
    .min(1, "최소 1개 이상의 항목이 필요합니다"),
});

export type InvoiceFormData = z.infer<typeof invoiceSchema>;
export type InvoiceItemFormData = z.infer<typeof invoiceItemSchema>;
