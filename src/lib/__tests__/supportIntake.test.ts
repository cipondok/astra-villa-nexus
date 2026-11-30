import { describe, expect, it } from 'vitest';
import { supportEmailDraft, supportIntakeSchema } from '../supportIntake';
const input = { name: ' Owner ', email: ' OWNER@EXAMPLE.COM ', phone: '+62 81234567890', subject: ' Listing help ', message: 'Please help with my listing.', category: 'general_inquiry' };
describe('support intake', () => {
  it('normalizes contact information', () => {
    const result = supportIntakeSchema.parse(input);
    expect(result.name).toBe('Owner');
    expect(result.email).toBe('owner@example.com');
  });
  it('rejects invalid emails and messages over 5000 characters', () => {
    expect(supportIntakeSchema.safeParse({ ...input, email: 'bad' }).success).toBe(false);
    expect(supportIntakeSchema.safeParse({ ...input, message: 'x'.repeat(5001) }).success).toBe(false);
  });
  it('uses the confirmed support inbox and encodes mail parameters', () => {
    const draft = supportEmailDraft(supportIntakeSchema.parse({ ...input, subject: 'A & B' }));
    expect(draft.startsWith('mailto:cs@astravilla.com?')).toBe(true);
    expect(draft).toContain('subject=A%20%26%20B');
  });
  it('rejects subject header injection', () => {
    expect(supportIntakeSchema.safeParse({ ...input, subject: 'Help\r\nBcc: bad@example.com' }).success).toBe(false);
  });
});
