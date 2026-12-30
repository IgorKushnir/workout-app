/** m:ss, for example 7:05. */
export function formatDuration(totalSec: number): string {
  const seconds = Math.max(0, Math.round(totalSec));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function estimateSec(count: number, exerciseSec: number, restSec: number): number {
  return count === 0 ? 0 : count * exerciseSec + (count - 1) * restSec;
}

export function exerciseCount(count: number): string {
  return `${count} ${count === 1 ? 'exercise' : 'exercises'}`;
}
