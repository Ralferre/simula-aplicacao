/** 5.5 kW: SEW DRN132S4 nameplate (60 Hz). Others: estimate from the SEW 2009 catalog slip. */
export const PLATE_KW = 5.5;
const RPM: Record<string, number> = {
  0.75: 1680, 1.5: 1710, 2.2: 1710, 3.7: 1720, 5.5: 1768, 7.5: 1730,
  9.2: 1740, 11: 1740, 15: 1760, 18.5: 1765, 22: 1765, 30: 1770,
};
export const defaultMotorRpm = (kw: number): number | undefined => RPM[String(kw)];
