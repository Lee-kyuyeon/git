import { EXERCISE_BY_ID } from '@core';

const object = (value: unknown): value is Record<string, any> => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const id = (value: unknown) => typeof value === 'string' && value.length > 0 && value.length <= 200;
const array = (value: unknown) => Array.isArray(value) && value.length <= 100000;
const plan = (value: any) => object(value) && id(value.exerciseId) && EXERCISE_BY_ID.has(value.exerciseId) && Number.isInteger(value.sets) && value.sets >= 1 && value.sets <= 100 && finite(value.repMin) && finite(value.repMax) && value.repMin >= 0 && value.repMax >= value.repMin && finite(value.restSec) && value.restSec >= 0 && finite(value.targetRpe);
const program = (value: any) => object(value) && ['fullBody', 'upperLower', 'upperLowerPpl', 'pushPullLegs'].includes(value.split) && array(value.days) && value.days.length > 0 && value.days.length <= 7 && object(value.weeklyTargets) && value.days.every((day: any) => object(day) && typeof day.name === 'string' && array(day.focus) && array(day.exercises) && day.exercises.every(plan));
const session = (value: any) => object(value) && id(value.id) && finite(value.startedAt) && (value.endedAt === undefined || finite(value.endedAt)) && typeof value.dayName === 'string' && (value.dayIndex === null || (Number.isInteger(value.dayIndex) && value.dayIndex >= 0)) && array(value.exercises) && value.exercises.every((entry: any) => object(entry) && id(entry.exerciseId) && EXERCISE_BY_ID.has(entry.exerciseId) && plan(entry.plan) && entry.plan.exerciseId === entry.exerciseId && array(entry.sets) && entry.sets.every((s: any) => object(s) && finite(s.weightKg) && finite(s.reps) && typeof s.done === 'boolean'));

/** Validate before replacing any current data. Invalid or unknown records remain untouched. */
export function validBackup(value: unknown): boolean {
  if (!object(value) || value.version !== 1 || !array(value.sessions) || !value.sessions.every(session)) return false;
  if (value.profile !== undefined && (!object(value.profile) || !['health', 'fatLoss', 'strength', 'hypertrophy'].includes(value.profile.goal) || !['beginner', 'intermediate', 'advanced'].includes(value.profile.experience) || !array(value.profile.equipment) || !array(value.profile.injuries) || !finite(value.profile.daysPerWeek) || !finite(value.profile.minutesPerSession))) return false;
  if (value.program !== undefined && !program(value.program)) return false;
  if (value.profile && !value.program && !value.plans?.length) return false;
  if (value.active !== undefined && !session(value.active)) return false;
  if (value.notes !== undefined && !object(value.notes)) return false;
  if (value.settings !== undefined && !object(value.settings)) return false;
  if (value.plans !== undefined && (!array(value.plans) || !value.plans.every((p: any) => object(p) && id(p.id) && program(p.program)))) return false;
  if (value.locations !== undefined && (!array(value.locations) || !value.locations.every((l: any) => object(l) && id(l.id) && typeof l.name === 'string' && array(l.equipment)))) return false;
  for (const key of ['meals', 'compositionRecords', 'diary', 'favoriteFoods', 'coachMessages'] as const) if (value[key] !== undefined && !array(value[key])) return false;
  if (value.meals && !value.meals.every((m: any) => object(m) && id(m.id) && finite(m.at) && typeof m.name === 'string' && ['grams', 'kcal', 'protein', 'carbs', 'fat'].every(k => finite(m[k])))) return false;
  if (value.compositionRecords && !value.compositionRecords.every((r: any) => object(r) && id(r.id) && typeof r.date === 'string')) return false;
  if (value.diary && !value.diary.every((d: any) => object(d) && typeof d.date === 'string' && array(d.tags))) return false;
  if (value.coachMessages && !value.coachMessages.every((m: any) => object(m) && ['user', 'assistant'].includes(m.role) && typeof m.text === 'string')) return false;
  if (value.cardioSessions !== undefined && (!array(value.cardioSessions) || !value.cardioSessions.every((c: any) => object(c) && id(c.id) && finite(c.at) && ['walk', 'run', 'bike', 'elliptical', 'swim'].includes(c.activity) && finite(c.minutes) && c.minutes > 0 && c.minutes <= 300 && (c.rpe === undefined || (finite(c.rpe) && c.rpe >= 1 && c.rpe <= 10)) && (c.talk === undefined || ['easy', 'limited', 'difficult'].includes(c.talk)) && (c.pain === undefined || typeof c.pain === 'boolean') && (c.tired === undefined || typeof c.tired === 'boolean')))) return false;
  return true;
}
