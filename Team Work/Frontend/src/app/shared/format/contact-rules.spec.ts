import { CITY_INVALID, ContactRule, MOBILE_INVALID, NAME_AR_INVALID, NAME_EN_INVALID, PHONE_INVALID, ruleError, ruleErrors } from './contact-rules';

describe('contact rules (F10.2 B, C1)', () => {
  it.each(['01012345678', '01112345678', '01212345678', '01512345678', ' 01012345678 '])('mobile accepts %s', (value) => {
    expect(ruleError(ContactRule.Mobile, value)).toBeUndefined();
  });

  it.each(['01312345678', '0101234567', '010123456789', '+201012345678', '010-1234-5678', 'abc', '1012345678'])('mobile refuses %s', (value) => {
    expect(ruleError(ContactRule.Mobile, value)).toBe(MOBILE_INVALID);
  });

  it.each(['035550148', '+20 3 555 0148', '(03) 555-0148'])('home phone accepts %s', (value) => {
    expect(ruleError(ContactRule.Phone, value)).toBeUndefined();
  });

  it.each(['03 555 abc', 'phone', '+-()'])('home phone refuses %s', (value) => {
    expect(ruleError(ContactRule.Phone, value)).toBe(PHONE_INVALID);
  });

  it.each(['Hurghada', 'Sharm El-Sheikh', "Ra's Gharib", 'St. Catherine', 'الغردقة', 'مرسى علم'])('city accepts %s', (value) => {
    expect(ruleError(ContactRule.City, value)).toBeUndefined();
  });

  it.each(['Cairo 2', '6th of October', '---', 'Giza!'])('city refuses %s', (value) => {
    expect(ruleError(ContactRule.City, value)).toBe(CITY_INVALID);
  });

  it.each(['مريم خالد حسن', 'عبد الله', 'آلاء'])('Arabic name accepts %s', (value) => {
    expect(ruleError(ContactRule.NameAr, value)).toBeUndefined();
  });

  it.each(['Mariam', 'مريم Khaled', 'مريم 2', '...'])('Arabic name refuses %s', (value) => {
    expect(ruleError(ContactRule.NameAr, value)).toBe(NAME_AR_INVALID);
  });

  it.each(['Mariam Khaled Hassan', "O'Neil", 'Abdel-Rahman', 'Dr. Amr Nassar'])('English name accepts %s', (value) => {
    expect(ruleError(ContactRule.NameEn, value)).toBeUndefined();
  });

  it.each(['مريم', 'Mariam 2', 'Mariam_K', '--'])('English name refuses %s', (value) => {
    expect(ruleError(ContactRule.NameEn, value)).toBe(NAME_EN_INVALID);
  });

  it('an empty value is left to the required checks', () => {
    expect(ruleError(ContactRule.Mobile, '')).toBeUndefined();
    expect(ruleError(ContactRule.City, '   ')).toBeUndefined();
    expect(ruleError(ContactRule.Phone, null)).toBeUndefined();
  });

  it('F10.2 update: every save checks every field, so an old +20 value is refused like a new one', () => {
    expect(ruleErrors({ mobile: '+20 106 442 9081', city: 'Hurghada' }, { mobile: ContactRule.Mobile, city: ContactRule.City })).toEqual({ mobile: MOBILE_INVALID });
    expect(ruleErrors({ mobile: '01064429081', city: 'Hurghada' }, { mobile: ContactRule.Mobile, city: ContactRule.City })).toEqual({});
  });

  it('an empty emergency phone is allowed', () => {
    expect(ruleErrors({ emergencyPhone: '' }, { emergencyPhone: ContactRule.Mobile })).toEqual({});
  });
});
