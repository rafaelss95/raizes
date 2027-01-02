export function isNight(moment: Date): boolean {
  const hour = moment.getHours();
  return hour >= 18 || hour < 5;
}
