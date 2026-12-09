/**
 * Difference hash (dHash) over a 9x8 grayscale grid: 64 bits, returned as 16 hex chars.
 * Used only to flag near-identical photos across listings. It is not a face or identity check.
 */

export const DHASH_GRID = { cols: 9, rows: 8 } as const
/** Two photos whose hashes differ in at most this many bits are treated as the same picture. */
export const DUPLICATE_HAMMING_THRESHOLD = 4

/** `gray` is 8 rows of 9 luminance values (0-255). */
export function dHashFromGray(gray: number[][]): string {
  if (
    gray.length !== DHASH_GRID.rows ||
    gray.some((row) => row.length !== DHASH_GRID.cols)
  )
    throw new Error('dHash needs an 8x9 grayscale grid.')
  let bits = ''
  for (const row of gray)
    for (let x = 0; x < DHASH_GRID.cols - 1; x++)
      bits += row[x] > row[x + 1] ? '1' : '0'
  let hex = ''
  for (let i = 0; i < bits.length; i += 4)
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16)
  return hex
}

export function hammingHex(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY
  let distance = 0
  for (let i = 0; i < a.length; i++) {
    let v = parseInt(a[i], 16) ^ parseInt(b[i], 16)
    while (v) {
      distance += v & 1
      v >>= 1
    }
  }
  return distance
}

export function isSameImage(
  a: string,
  b: string,
  threshold = DUPLICATE_HAMMING_THRESHOLD,
) {
  return hammingHex(a, b) <= threshold
}

/**
 * Flags listings whose photo hashes match a photo on a listing by a DIFFERENT owner.
 * Same-owner reuse is ignored. Returns listing id -> matched listing ids.
 */
export function findCrossOwnerDuplicates(
  listings: ReadonlyArray<{
    id: string
    authorUid: string
    photoHashes?: string[]
  }>,
): Record<string, string[]> {
  const flags: Record<string, string[]> = {}
  for (const a of listings) {
    for (const b of listings) {
      if (a.id === b.id || a.authorUid === b.authorUid) continue
      const hit = (a.photoHashes ?? []).some((ha) =>
        (b.photoHashes ?? []).some((hb) => isSameImage(ha, hb)),
      )
      if (hit) (flags[a.id] ??= []).push(b.id)
    }
  }
  return flags
}
