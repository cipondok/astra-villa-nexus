import { z } from 'zod';
export const supportIntakeSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(30).refine(v => !v || /^\+?[\d\s().-]{8,30}$/.test(v)),
  subject: z.string().trim().min(3).max(200).refine(v => !/[\r\n]/.test(v)),
  message: z.string().trim().min(10).max(5000),
  category: z.enum(['general_inquiry', 'technical_support', 'account_issue', 'payment_issue', 'complaint', 'suggestion', 'other']),
});
export function supportEmailDraft(input: z.infer<typeof supportIntakeSchema>): string {
  return `mailto:cs@astravilla.com?subject=${encodeURIComponent(input.subject)}&body=${encodeURIComponent(`${input.message}\n\nName: ${input.name}\nEmail: ${input.email}\nPhone: ${input.phone}`)}`;
}
