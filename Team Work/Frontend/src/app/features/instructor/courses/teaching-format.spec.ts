import { scheduleSample } from '../instructor.testing';
import { allGroupsText, filterRoster, formatSlot, groupCountText, lectureRows, levelChipClass, sortLectures, studentGroup } from './teaching-format';

describe('teaching-format', () => {
  it('formats a slot as the prototype formatSlot', () => {
    expect(formatSlot({ day: 'Sun', startTime: '09:00:00', endTime: '12:00:00' })).toBe('Sun 09:00–12:00');
  });

  it('uses the singular for one group', () => {
    expect(groupCountText(1)).toBe('1 group');
    expect(groupCountText(2)).toBe('2 groups');
    expect(allGroupsText('Lab')).toBe('All lab groups');
  });

  it('builds the level chip class and the group label', () => {
    expect(levelChipClass('Senior')).toBe('level-chip level-senior');
    expect(studentGroup('Section', 2)).toBe('Section 2');
    expect(studentGroup('Section', null)).toBe('—');
    expect(studentGroup(null, null)).toBe('—');
  });

  it('filters the roster by group and by name or Student ID, case-insensitive', () => {
    const rows = [
      { nameEn: 'Mariam Khaled', loginID: 'ST-2021-0842', groupNumber: 2 },
      { nameEn: 'Ahmed Tarek', loginID: 'ST-2021-0655', groupNumber: 1 },
    ];
    expect(filterRoster(rows, 'all', '').length).toBe(2);
    expect(filterRoster(rows, '1', '').map((row) => row.loginID)).toEqual(['ST-2021-0655']);
    expect(filterRoster(rows, 'all', 'MARIAM').map((row) => row.loginID)).toEqual(['ST-2021-0842']);
    expect(filterRoster(rows, 'all', '0655 ').map((row) => row.loginID)).toEqual(['ST-2021-0655']);
  });

  it('sorts lectures Saturday first and merges the Day cell', () => {
    const sorted = sortLectures(scheduleSample().lectures);
    expect(sorted.map((item) => item.courseCode)).toEqual(['IS 301', 'CS 315', 'IS 215', 'IS 320', 'IS 410']);
    expect(lectureRows(sorted).map((row) => [row.day, row.daySpan])).toEqual([['Sunday', 1], ['Monday', 2], ['Monday', 0], ['Tuesday', 1], ['Wednesday', 1]]);
  });
});
