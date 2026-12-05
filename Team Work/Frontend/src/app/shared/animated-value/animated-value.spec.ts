import { formatAnimatedValue, parseAnimatedValue } from './animated-value';

describe('parseAnimatedValue', () => {
  it('parses a grouped number', () => {
    expect(parseAnimatedValue('1,842')).toEqual({ prefix: '', target: 1842, decimals: 0, grouped: true, suffix: '' });
  });

  it('keeps a percent suffix', () => {
    expect(parseAnimatedValue('91%')).toEqual({ prefix: '', target: 91, decimals: 0, grouped: false, suffix: '%' });
  });

  it('keeps the decimals', () => {
    expect(parseAnimatedValue('3.47')).toMatchObject({ target: 3.47, decimals: 2 });
  });

  it('keeps a text prefix', () => {
    expect(parseAnimatedValue('GPA 3.5')).toMatchObject({ prefix: 'GPA ', target: 3.5, suffix: '' });
  });

  it('does not animate values with more digits or a colon after the number', () => {
    expect(parseAnimatedValue('72 / 132')).toBeNull();
    expect(parseAnimatedValue('09:30')).toBeNull();
    expect(parseAnimatedValue('12:00')).toBeNull();
  });

  it('does not animate a leading zero or a value with no number', () => {
    expect(parseAnimatedValue('08')).toBeNull();
    expect(parseAnimatedValue('—')).toBeNull();
  });
});

describe('formatAnimatedValue', () => {
  it('formats with grouping, decimals, prefix and suffix', () => {
    expect(formatAnimatedValue(parseAnimatedValue('1,842')!, 1842)).toBe('1,842');
    expect(formatAnimatedValue(parseAnimatedValue('1,842')!, 920.6)).toBe('921');
    expect(formatAnimatedValue(parseAnimatedValue('3.47')!, 1)).toBe('1.00');
    expect(formatAnimatedValue(parseAnimatedValue('91%')!, 45)).toBe('45%');
  });
});
