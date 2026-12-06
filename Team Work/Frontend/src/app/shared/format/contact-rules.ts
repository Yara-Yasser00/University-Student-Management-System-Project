export const MOBILE_INVALID = 'Enter a valid Egyptian mobile number, 11 digits, for example 01012345678.';
export const PHONE_INVALID = 'Enter a valid phone number.';
export const CITY_INVALID = 'City can contain letters only.';
export const NAME_AR_INVALID = 'Enter the name in Arabic.';
export const NAME_EN_INVALID = 'Enter the name in English.';

export const ContactRule = { Mobile: 'mobile', Phone: 'phone', City: 'city', NameAr: 'nameAr', NameEn: 'nameEn' } as const;
export type ContactRule = (typeof ContactRule)[keyof typeof ContactRule];

const ARABIC_LETTER = /[ء-يٱ-ۓۺ-ۿ]/;

const RULES: Record<ContactRule, [(value: string) => boolean, string]> = {
  mobile: [(value) => /^01[0125]\d{8}$/.test(value), MOBILE_INVALID],
  phone: [(value) => /^[0-9+\s\-()]+$/.test(value) && /\d/.test(value), PHONE_INVALID],
  city: [(value) => /^[A-Za-z؀-ۿ\s\-'.]+$/.test(value) && /[A-Za-zء-يٱ-ۓۺ-ۿ]/.test(value), CITY_INVALID],
  nameAr: [(value) => /^[؀-ۿ\s\-'.()،]+$/.test(value) && ARABIC_LETTER.test(value), NAME_AR_INVALID],
  nameEn: [(value) => /^[A-Za-z\s\-'.]+$/.test(value) && /[A-Za-z]/.test(value), NAME_EN_INVALID],
};

export function ruleError(rule: ContactRule, value: string | null | undefined): string | undefined {
  const text = (value ?? '').trim();
  if (!text) return undefined;
  const [valid, message] = RULES[rule];
  return valid(text) ? undefined : message;
}

export function ruleErrors<K extends string>(form: Readonly<Record<K, string>>, rules: Partial<Record<K, ContactRule>>): Partial<Record<K, string>> {
  const errors: Partial<Record<K, string>> = {};
  for (const key of Object.keys(rules) as K[]) {
    const rule = rules[key];
    if (!rule) continue;
    const message = ruleError(rule, form[key]);
    if (message) errors[key] = message;
  }
  return errors;
}
