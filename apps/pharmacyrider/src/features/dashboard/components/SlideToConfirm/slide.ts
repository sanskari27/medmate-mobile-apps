export const slideKnob = 52;
export const slideInset = 5;

export function slideTravel(width: number): number {
  if (!Number.isFinite(width) || width <= 0) return 0;
  return Math.max(0, width - slideKnob - slideInset * 2);
}

export function slideOffset(pageX: number, origin: number, travel: number): number {
  if (!Number.isFinite(pageX) || !Number.isFinite(origin) || travel <= 0) return 0;
  const delta = pageX - origin;
  if (delta <= 0) return 0;
  if (delta >= travel) return travel;
  return delta;
}

export function slideConfirmed(offset: number, travel: number): boolean {
  return travel > 0 && offset >= travel * 0.8;
}
