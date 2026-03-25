import { z } from "zod";

export const clientSchema = z.object({
  company_name: z
    .string()
    .min(1, "회사명을 입력해주세요")
    .max(100, "회사명은 100자 이내로 입력해주세요"),
  contact_name: z
    .string()
    .max(50, "담당자명은 50자 이내로 입력해주세요")
    .default(""),
  email: z
    .string()
    .min(1, "이메일을 입력해주세요")
    .email("올바른 이메일 형식을 입력해주세요"),
  phone: z
    .string()
    .max(20, "전화번호는 20자 이내로 입력해주세요")
    .default(""),
  business_number: z
    .string()
    .max(12, "사업자번호는 12자 이내로 입력해주세요")
    .default(""),
  address: z
    .string()
    .max(200, "주소는 200자 이내로 입력해주세요")
    .default(""),
  memo: z
    .string()
    .max(500, "메모는 500자 이내로 입력해주세요")
    .default(""),
});

export type ClientFormData = z.infer<typeof clientSchema>;
