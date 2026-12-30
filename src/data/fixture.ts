import type { AppData } from '../types';

/** Data for tests, so that editing the seed never breaks them. */
export const fixture: AppData = {
  schemaVersion: 1,
  exercises: [
    { id: 'squats', title: 'Squats' },
    { id: 'push-ups', title: 'Push-ups' },
    { id: 'plank', title: 'Plank' },
  ],
  sessions: [
    {
      id: 'sample-a',
      title: 'Sample A',
      exerciseIds: ['squats', 'push-ups', 'plank'],
      exerciseSec: 30,
      restSec: 30,
      lastCompletedAt: null,
    },
    {
      id: 'sample-b',
      title: 'Sample B',
      exerciseIds: ['plank'],
      exerciseSec: 30,
      restSec: 30,
      lastCompletedAt: null,
    },
  ],
  soundOn: true,
};
