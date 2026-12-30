import type { AppData, Exercise, Session } from '../types';
import { EXERCISE_SEC, REST_SEC } from './limits';

export type ParseResult = { ok: true; data: AppData } | { ok: false; error: string };

class Invalid extends Error {}

function fail(message: string): never {
  throw new Invalid(message);
}

function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(`${where} must be an object`);
  }
  return value as Record<string, unknown>;
}

function asArray(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) fail(`${where} must be a list`);
  return value;
}

function asString(value: unknown, where: string): string {
  if (typeof value !== 'string') fail(`${where} must be text`);
  return value;
}

function asId(value: unknown, where: string, seen: Set<string>): string {
  const id = asString(value, where);
  if (id === '') fail(`${where} must not be empty`);
  if (seen.has(id)) fail(`${where} "${id}" is used twice`);
  seen.add(id);
  return id;
}

function asInteger(value: unknown, where: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    fail(`${where} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

function parseExercise(value: unknown, index: number, ids: Set<string>): Exercise {
  const where = `exercises[${index}]`;
  const raw = asRecord(value, where);
  const exercise: Exercise = {
    id: asId(raw.id, `${where}.id`, ids),
    title: asString(raw.title, `${where}.title`),
  };
  if (raw.description !== undefined) {
    exercise.description = asString(raw.description, `${where}.description`);
  }
  return exercise;
}

function parseSession(
  value: unknown,
  index: number,
  ids: Set<string>,
  exerciseIds: Set<string>,
): Session {
  const where = `sessions[${index}]`;
  const raw = asRecord(value, where);

  const completed = raw.lastCompletedAt;
  if (completed !== null && (typeof completed !== 'string' || Number.isNaN(Date.parse(completed)))) {
    fail(`${where}.lastCompletedAt must be a timestamp or null`);
  }

  return {
    id: asId(raw.id, `${where}.id`, ids),
    title: asString(raw.title, `${where}.title`),
    exerciseIds: asArray(raw.exerciseIds, `${where}.exerciseIds`).map((item) => {
      const id = asString(item, `${where}.exerciseIds`);
      if (!exerciseIds.has(id)) fail(`${where} refers to an unknown exercise "${id}"`);
      return id;
    }),
    exerciseSec: asInteger(raw.exerciseSec, `${where}.exerciseSec`, EXERCISE_SEC.min, EXERCISE_SEC.max),
    restSec: asInteger(raw.restSec, `${where}.restSec`, REST_SEC.min, REST_SEC.max),
    lastCompletedAt: completed,
  };
}

export function validateAppData(value: unknown): ParseResult {
  try {
    const raw = asRecord(value, 'data');
    if (raw.schemaVersion !== 1) fail('schemaVersion must be 1');
    if (typeof raw.soundOn !== 'boolean') fail('soundOn must be true or false');

    const exerciseIds = new Set<string>();
    const exercises = asArray(raw.exercises, 'exercises').map((item, i) =>
      parseExercise(item, i, exerciseIds),
    );
    const sessionIds = new Set<string>();
    const sessions = asArray(raw.sessions, 'sessions').map((item, i) =>
      parseSession(item, i, sessionIds, exerciseIds),
    );

    return { ok: true, data: { schemaVersion: 1, exercises, sessions, soundOn: raw.soundOn } };
  } catch (error) {
    if (error instanceof Invalid) return { ok: false, error: error.message };
    throw error;
  }
}

export function parseAppData(text: string): ParseResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Not valid JSON' };
  }
  return validateAppData(value);
}
