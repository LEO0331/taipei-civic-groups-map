export const SCHOOL_ENROLMENT_FIELDS = [
  '項次', '民國年', '高級中等學校學生數【人】', '國民中學學生數【人】', '國民小學學生數【人】',
] as const;

export type SchoolEnrolmentRecord = {
  id: string;
  sourceValues: Record<string, string>;
  rocYear: string;
  academicYear: number | null;
  seniorHigh: number | null;
  juniorHigh: number | null;
  elementary: number | null;
};

export function parseEnrolmentCount(value: string): number | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) ? number : null;
}

export function parseAcademicYear(value: string): number | null {
  const year = parseEnrolmentCount(value);
  return year !== null && year > 0 && year < 1000 ? year : null;
}
