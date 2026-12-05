import { timetableBlock } from './timetable';

describe('timetableBlock', () => {
  it('places 08:00 at the left edge, 10% per hour', () => {
    expect(timetableBlock('08:00', '10:00')).toEqual({ left: '0%', width: '20%' });
  });

  it('handles half hours', () => {
    expect(timetableBlock('09:30', '11:00')).toEqual({ left: '15%', width: '15%' });
  });

  it('fills the whole board from 08:00 to 18:00', () => {
    expect(timetableBlock('08:00', '18:00')).toEqual({ left: '0%', width: '100%' });
  });

  it('places a three-hour afternoon lecture', () => {
    expect(timetableBlock('13:00', '16:00')).toEqual({ left: '50%', width: '30%' });
  });
});
