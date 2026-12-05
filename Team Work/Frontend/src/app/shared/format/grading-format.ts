export const PASS_MARK_LEGEND = 50;

export const PASSED_LEGEND = `Total ${PASS_MARK_LEGEND} or more`;
export const FAILED_LEGEND = `Below ${PASS_MARK_LEGEND}`;

export function letterResultClass(passed: boolean | null | undefined): string {
  return passed === false ? 'grade-letter-failed' : '';
}

export function passedLabel(passed: boolean | null | undefined): string {
  return passed === true ? 'Passed' : passed === false ? 'Failed' : '';
}
