import { EMPTY_VALUE, countText, fixedText, groupedText, hasNumber, percentText } from './portal-format';

describe('F9 (A1): null-safe number helpers', () => {
  it.each([
    [null, false],
    [undefined, false],
    [Number.NaN, false],
    [0, true],
    [3.456, true],
  ])('hasNumber(%s) is %s', (value, expected) => {
    expect(hasNumber(value as number | null | undefined)).toBe(expected);
  });

  it('fixedText: null and undefined show "—"; 0 and a normal number keep their decimals', () => {
    expect(fixedText(null)).toBe(EMPTY_VALUE);
    expect(fixedText(undefined)).toBe(EMPTY_VALUE);
    expect(fixedText(Number.NaN)).toBe(EMPTY_VALUE);
    expect(fixedText(0)).toBe('0.00');
    expect(fixedText(3.456)).toBe('3.46');
    expect(fixedText(3.4, 1)).toBe('3.4');
  });

  it('groupedText: null and undefined show "—"; 0 and a normal number are grouped', () => {
    expect(groupedText(null)).toBe(EMPTY_VALUE);
    expect(groupedText(undefined)).toBe(EMPTY_VALUE);
    expect(groupedText(0)).toBe('0');
    expect(groupedText(1842)).toBe('1,842');
  });

  it('percentText: null and undefined show "—"; 0 and a normal number are whole percents', () => {
    expect(percentText(null)).toBe(EMPTY_VALUE);
    expect(percentText(undefined)).toBe(EMPTY_VALUE);
    expect(percentText(0)).toBe('0%');
    expect(percentText(91.5)).toBe('92%');
  });
});

describe('F9 (#12): countText', () => {
  it('singular for 1, plural otherwise', () => {
    expect(['1 credit hour', '2 credit hours', '0 credit hours'].map((x) => x)).toEqual([countText(1, 'credit hour'), countText(2, 'credit hour'), countText(0, 'credit hour')]);
    expect(countText(1, 'course')).toBe('1 course');
  });
});
