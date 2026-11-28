export function differenceInCents(reported: number | null, simulated: number): number | null {
  return reported === null ? null : reported - simulated;
}
