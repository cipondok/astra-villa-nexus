import { describe, expect, it } from 'vitest';
import { isSignupPromotionActive } from '../auth/SignupPromotionBanner';
describe('signup promotion expiry', () => {
  it('never offers expired signup rewards', () => {
    expect(isSignupPromotionActive(new Date('2026-11-30T00:00:00').getTime())).toBe(false);
  });
});
