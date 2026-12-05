import { TranscriptTerm } from '../../../models';
import { gpaText } from '../results/results-format';

export function transcriptTermTitle(term: Pick<TranscriptTerm, 'termName' | 'academicYear'>): string {
  return `${term.termName} Term · ${term.academicYear}`;
}

export function footerGpa(cumulativeGPA: number | null): string {
  return cumulativeGPA === null ? '—' : `${gpaText(cumulativeGPA)} / 4.00`;
}
