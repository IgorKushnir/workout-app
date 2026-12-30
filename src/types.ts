export type Exercise = { id: string; title: string; description?: string };

export type Session = {
  id: string;
  title: string;
  exerciseIds: string[]; // ordered; the same id may appear more than once
  exerciseSec: number; // last used value, default 30
  restSec: number; // last used value, default 30
  lastCompletedAt: string | null; // ISO timestamp
};

export type AppData = {
  schemaVersion: 1;
  exercises: Exercise[];
  sessions: Session[]; // array order = display and queue order
  soundOn: boolean; // default true
};
