/** Years to retain project data after `completedAt` (inclusive of completion moment). */
export const RETENTION_YEARS_AFTER_COMPLETE = 2;

export function addYearsUtc(d: Date, years: number): Date {
  const out = new Date(d.getTime());
  out.setUTCFullYear(out.getUTCFullYear() + years);
  return out;
}

/** When a project is marked complete, data is kept until this instant (UTC). */
export function retentionExpiresAt(completedAt: Date): Date {
  return addYearsUtc(completedAt, RETENTION_YEARS_AFTER_COMPLETE);
}
