/**
 * Session-level store for the most recent analysis.
 *
 * Purely additive: the existing scanning -> result navigation flow is
 * untouched. This store only lets the Scanner's XAI output pane render
 * the latest verdict after the user returns from the result screen.
 */

import type { AnalysisResult } from '../mocks/analysisResult';

export interface LastAnalysis {
  result: AnalysisResult;
  /** The raw analyzed content, when available (text / URL channels). */
  content?: string;
  inputType?: string;
  at: number;
}

let last: LastAnalysis | null = null;

export function setLastAnalysis(entry: LastAnalysis): void {
  last = entry;
}

export function getLastAnalysis(): LastAnalysis | null {
  return last;
}

export function clearLastAnalysis(): void {
  last = null;
}
