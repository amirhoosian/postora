import { timingSafeEqual } from 'node:crypto';

/**
 * Constant-time string comparison suitable for webhook secrets and API tokens.
 * Returns false (rather than throwing) when the two inputs differ in length,
 * which avoids leaking length information through a timing or exception oracle.
 */
export function safeEqual(actual: string | undefined, expected: string): boolean {
  const actualBuffer = Buffer.from(actual ?? '', 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
}
