const LENGTH = 10;

/** The ten digits of an Indian mobile number, whether it was typed, or pasted with +91 or a leading 0. */
export function mobileDigits(text: string): string {
  let digits = text.replace(/\D/g, '');
  if (digits.startsWith('91') && (digits.length >= LENGTH + 2 || text.trim().startsWith('+')))
    digits = digits.slice(2);
  return digits.replace(/^0+/, '').slice(0, LENGTH);
}

/** 9876543210 is written 98765 43210 in India. */
export function formatMobile(text: string): string {
  const digits = mobileDigits(text);
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}
