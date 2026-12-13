/** Simulated payment gateway helpers. No real card data is stored or sent. */

export function luhnValid(cardNumber: string) {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Any card ending in 0000 is declined so the failure path can be demonstrated. */
export function simulateCharge(cardNumber: string) {
  const digits = cardNumber.replace(/\D/g, "");
  if (!luhnValid(digits)) return { ok: false as const, error: "That card number is not valid." };
  if (digits.endsWith("0000")) {
    return { ok: false as const, error: "Your card was declined by the issuer. Try another card." };
  }
  return { ok: true as const, reference: `PAY-${Date.now().toString(36).toUpperCase()}` };
}
