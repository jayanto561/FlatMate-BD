import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage'
import { getStorageInstance } from './storage'
import { dHashFromGray, DHASH_GRID } from './photoHash'
import { MAX_LISTING_PHOTOS } from '../matching'

export { MAX_LISTING_PHOTOS }
export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const
/** Largest file the browser will accept before resizing. */
export const MAX_INPUT_BYTES = 15 * 1024 * 1024
/** Storage rules reject anything at or above this size. */
export const MAX_STORED_BYTES = 3 * 1024 * 1024
export const MAX_IMAGE_EDGE = 1600
export const JPEG_QUALITY = 0.82

export function validateImageFile(file: { type: string; size: number }) {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new Error('Use a JPEG, PNG or WebP photo.')
  if (file.size <= 0) throw new Error('That photo is empty.')
  if (file.size > MAX_INPUT_BYTES)
    throw new Error('Photos must be 15 MB or smaller.')
}

/** Target size keeping the longest edge at or below MAX_IMAGE_EDGE. */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_EDGE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export interface PreparedPhoto {
  blob: Blob
  hash: string
  width: number
  height: number
}

/**
 * Decodes, resizes and re-encodes as JPEG. Drawing to a canvas and exporting
 * JPEG drops EXIF, GPS and other metadata. The perceptual hash is computed from the same pixels.
 */
export async function prepareImage(file: File): Promise<PreparedPhoto> {
  validateImageFile(file)
  const bitmap = await createImageBitmap(file)
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot process photos.')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b ? resolve(b) : reject(new Error('Could not encode the photo.')),
        'image/jpeg',
        JPEG_QUALITY,
      ),
    )
    if (blob.size >= MAX_STORED_BYTES)
      throw new Error(
        'This photo is too large after resizing. Try a smaller image.',
      )
    return { blob, hash: await hashBitmap(bitmap), width, height }
  } finally {
    bitmap.close()
  }
}

async function hashBitmap(bitmap: ImageBitmap): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = DHASH_GRID.cols
  canvas.height = DHASH_GRID.rows
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('This browser cannot process photos.')
  ctx.drawImage(bitmap, 0, 0, DHASH_GRID.cols, DHASH_GRID.rows)
  const { data } = ctx.getImageData(0, 0, DHASH_GRID.cols, DHASH_GRID.rows)
  const gray: number[][] = []
  for (let y = 0; y < DHASH_GRID.rows; y++) {
    const row: number[] = []
    for (let x = 0; x < DHASH_GRID.cols; x++) {
      const i = (y * DHASH_GRID.cols + x) * 4
      row.push(
        Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]),
      )
    }
    gray.push(row)
  }
  return dHashFromGray(gray)
}

/** Storage path for a listing photo. */
export function listingPhotoPath(
  uid: string,
  listingId: string,
  fileId: string,
) {
  return `listings/${uid}/${listingId}/${fileId}.jpg`
}

export function uploadListingPhoto(
  uid: string,
  listingId: string,
  photo: PreparedPhoto,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const fileId = crypto.randomUUID()
  const task = uploadBytesResumable(
    ref(getStorageInstance(), listingPhotoPath(uid, listingId, fileId)),
    photo.blob,
    { contentType: 'image/jpeg', cacheControl: 'public, max-age=86400' },
  )
  return new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snap) =>
        onProgress?.(
          snap.totalBytes ? snap.bytesTransferred / snap.totalBytes : 0,
        ),
      reject,
      () => {
        getDownloadURL(task.snapshot.ref).then(resolve, reject)
      },
    )
  })
}

/** Removes a previously uploaded photo. Ignores URLs that are not Storage objects. */
export async function removeListingPhoto(url: string) {
  try {
    await deleteObject(ref(getStorageInstance(), url))
  } catch {
    /* already gone or not ours: the listing reference is still removed */
  }
}
