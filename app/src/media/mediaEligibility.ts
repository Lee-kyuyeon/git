import { MEDIA_REVIEW_FINDINGS } from './reviewFindings.ts';

/** A finding applies to a specific candidate, not every possible user mapping. */
export function isKnownMismatch(exerciseId: string, mediaId?: string): boolean {
  const finding = MEDIA_REVIEW_FINDINGS[exerciseId];
  return !!mediaId && finding?.candidateId === mediaId && finding.outcome === 'mismatch';
}
