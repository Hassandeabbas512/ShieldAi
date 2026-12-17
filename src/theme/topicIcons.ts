/**
 * Line icons for learning topics.
 *
 * The learning data files still carry emoji `icon` fields; the UI no longer
 * shows them. Instead it picks a plain Ionicons glyph from the topic id.
 */

import type { Ionicons } from '@expo/vector-icons';
import type React from 'react';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

const RULES: [RegExp, IconName][] = [
  [/legit/, 'checkmark-circle-outline'],
  [/bank/, 'business-outline'],
  [/otp|easypaisa|wallet/, 'phone-portrait-outline'],
  [/prize|lottery/, 'gift-outline'],
  [/job/, 'briefcase-outline'],
  [/parcel|delivery/, 'cube-outline'],
  [/govt|fbr|government/, 'library-outline'],
  [/tech/, 'desktop-outline'],
  [/investment|crypto/, 'trending-up-outline'],
  [/romance/, 'heart-outline'],
];

/** Icon for a learning module or detective scenario id. */
export function topicIcon(id: string): IconName {
  const key = String(id).toLowerCase();
  for (const [pattern, icon] of RULES) {
    if (pattern.test(key)) return icon;
  }
  return 'document-text-outline';
}

/** "A", "B", "C" … for answer choices. */
export function choiceLetter(index: number): string {
  return String.fromCharCode(65 + index);
}
