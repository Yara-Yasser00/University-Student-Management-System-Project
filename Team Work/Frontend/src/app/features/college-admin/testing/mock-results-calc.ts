import { ResultCourse, ResultTerm, TermName } from '../../../models';
import { MOCK_GRADE_SCALE, PASS_MARK, scaleRowOf } from './mock-grading';

export { MOCK_GRADE_SCALE, PASS_MARK } from './mock-grading';

export type MockCourseMark = [code: string, name: string, credits: number, score: number, deprived?: boolean];

export interface MockTermRecord {
  termID: number;
  academicYear: string;
  termName: TermName;
  published: boolean;
  courses: MockCourseMark[];
}

export function passedOf(score: number, deprived = false): boolean {
  return !deprived && score >= PASS_MARK;
}

export function letterOf(score: number, credits: number, deprived = false): string {
  if (credits === 0) return passedOf(score, deprived) ? 'P' : 'F';
  return deprived ? 'F' : scaleRowOf(score).letter;
}

const pointsOf = (score: number, deprived: boolean) => (deprived ? 0 : scaleRowOf(score).gradePoints);

const round2 = (value: number) => Math.round(value * 100) / 100;

export function calculateTerms(records: readonly MockTermRecord[]): ResultTerm[] {
  let cumulativePoints = 0;
  let cumulativeHours = 0;
  return records.map((record) => {
    if (!record.published) {
      return { termID: record.termID, academicYear: record.academicYear, termName: record.termName, published: false, courses: [], registeredHours: null, earnedHours: null, semesterGPA: null, cumulativeGPA: null };
    }
    const deprivedCodes = new Set(record.courses.filter((course) => course[4]).map((course) => course[0]));
    const courses: ResultCourse[] = record.courses.map(([courseCode, courseName, creditHours, totalScore, deprived = false], index) => ({
      offeringID: record.termID * 100 + index + 1,
      courseCode,
      courseName,
      creditHours,
      totalScore,
      letter: letterOf(totalScore, creditHours, deprived),
      passed: passedOf(totalScore, deprived),
    }));
    const graded = courses.filter((course) => course.creditHours > 0);
    const points = graded.reduce((sum, course) => sum + pointsOf(course.totalScore, deprivedCodes.has(course.courseCode)) * course.creditHours, 0);
    const hours = graded.reduce((sum, course) => sum + course.creditHours, 0);
    cumulativePoints += points;
    cumulativeHours += hours;
    return {
      termID: record.termID,
      academicYear: record.academicYear,
      termName: record.termName,
      published: true,
      courses,
      registeredHours: courses.reduce((sum, course) => sum + course.creditHours, 0),
      earnedHours: graded.filter((course) => course.passed).reduce((sum, course) => sum + course.creditHours, 0),
      semesterGPA: hours ? round2(points / hours) : 0,
      cumulativeGPA: cumulativeHours ? round2(cumulativePoints / cumulativeHours) : 0,
    };
  });
}
