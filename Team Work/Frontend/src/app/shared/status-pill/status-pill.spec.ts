import { statusTone } from './status-pill';

describe('statusTone', () => {
  it.each(['Active', 'Published', 'Open', 'Approved', 'Passed'])('%s is green', (status) => {
    expect(statusTone(status)).toBe('status-active');
  });

  it.each(['Submitted', 'Scheduled', 'Unpublished changes'])('%s is amber', (status) => {
    expect(statusTone(status)).toBe('status-warn');
  });

  it.each(['Inactive', 'Closed', 'Failed', 'Returned'])('%s is red', (status) => {
    expect(statusTone(status)).toBe('status-danger');
  });

  it.each(['Draft', 'active', ''])('"%s" is neutral', (status) => {
    expect(statusTone(status)).toBe('status-neutral');
  });
});
