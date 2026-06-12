export function subDays(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}
