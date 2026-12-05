import { displayName, initials, instructorInitials } from './display-name';

describe('displayName', () => {
  it('shows the first and the last word', () => {
    expect(displayName('Mariam Khaled Hassan')).toBe('Mariam Hassan');
    expect(displayName('Sara Adel')).toBe('Sara Adel');
    expect(displayName('Dr. Amr Nassar')).toBe('Dr. Nassar');
  });

  it('handles one word, extra spaces and an empty name', () => {
    expect(displayName('Mariam')).toBe('Mariam');
    expect(displayName('  Mariam   Khaled  Hassan ')).toBe('Mariam Hassan');
    expect(displayName('')).toBe('');
  });
});

describe('initials', () => {
  it('uses the first letter of the first word and of the last word', () => {
    expect(initials('Mariam Khaled Hassan')).toBe('MH');
    expect(initials('  Mariam   Khaled  Hassan ')).toBe('MH');
    expect(initials('Hany Abbas')).toBe('HA');
  });

  it('handles one word and an empty name', () => {
    expect(initials('mariam')).toBe('M');
    expect(initials('')).toBe('');
  });
});

describe('instructorInitials', () => {
  it('removes the title first, then the first and last word (Yara, 4 Dec 2026)', () => {
    expect(instructorInitials('Dr. Amr Nassar')).toBe('AN');
    expect(instructorInitials('Eng. Mai Samir')).toBe('MS');
    expect(instructorInitials('Prof. Tarek Mohamed Youssef')).toBe('TY');
    expect(instructorInitials('Amr Nassar')).toBe('AN');
  });
});
