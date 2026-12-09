import { useState } from 'react'
import {
  MAX_LISTING_PHOTOS,
  prepareImage,
  removeListingPhoto,
  uploadListingPhoto,
  ACCEPTED_IMAGE_TYPES,
} from './imageUpload'

export interface PhotoUploaderProps {
  uid: string
  listingId: string
  photos: string[]
  photoHashes: string[]
  disabled?: boolean
  onChange: (next: { photos: string[]; photoHashes: string[] }) => void
}

/**
 * Owner photo picker: validates, resizes and strips metadata in the browser,
 * uploads each photo with progress, and lets owners remove photos. Max 8 per listing.
 */
export function PhotoUploader({
  uid,
  listingId,
  photos,
  photoHashes,
  disabled = false,
  onChange,
}: PhotoUploaderProps) {
  const [progress, setProgress] = useState<Record<string, number>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    const room = MAX_LISTING_PHOTOS - photos.length
    if (room <= 0) {
      setErrors([`You can add up to ${MAX_LISTING_PHOTOS} photos per listing.`])
      return
    }
    const selected = Array.from(files)
    const batch = selected.slice(0, room)
    const notes: string[] = []
    if (selected.length > room)
      notes.push(`Only ${room} more photo(s) fit. The rest were skipped.`)
    setBusy(true)
    setErrors(notes)
    let nextPhotos = photos
    let nextHashes = photoHashes
    for (const file of batch) {
      const key = `${file.name}-${file.size}-${file.lastModified}`
      try {
        const prepared = await prepareImage(file)
        const url = await uploadListingPhoto(uid, listingId, prepared, (f) =>
          setProgress((p) => ({ ...p, [key]: f })),
        )
        nextPhotos = [...nextPhotos, url]
        nextHashes = [...nextHashes, prepared.hash]
        onChange({ photos: nextPhotos, photoHashes: nextHashes })
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Upload failed.'
        setErrors((prev) => [...prev, `${file.name}: ${message}`])
      } finally {
        setProgress((p) => {
          const { [key]: _done, ...rest } = p
          return rest
        })
      }
    }
    setBusy(false)
  }

  async function removeAt(index: number) {
    const url = photos[index]
    onChange({
      photos: photos.filter((_, i) => i !== index),
      photoHashes: photoHashes.filter((_, i) => i !== index),
    })
    await removeListingPhoto(url)
  }

  const inProgress = Object.entries(progress)
  return (
    <div className="photo-uploader">
      <p>
        Photos ({photos.length}/{MAX_LISTING_PHOTOS}). Use real photos of the
        room or apartment. Location and metadata are removed on upload.
      </p>
      <input
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        multiple
        disabled={disabled || busy || photos.length >= MAX_LISTING_PHOTOS}
        onChange={(e) => {
          void addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      {inProgress.map(([key, fraction]) => (
        <p key={key} role="status">
          Uploading {key.split('-')[0]}… {Math.round(fraction * 100)}%
          <progress value={fraction} max={1} />
        </p>
      ))}
      {photos.length > 0 && (
        <ul className="photo-previews">
          {photos.map((url, i) => (
            <li key={url}>
              <img
                src={url}
                alt={`Listing photo ${i + 1}`}
                loading="lazy"
                width={120}
                height={90}
              />
              <button
                type="button"
                onClick={() => void removeAt(i)}
                disabled={disabled || busy}
              >
                Remove photo {i + 1}
              </button>
            </li>
          ))}
        </ul>
      )}
      {errors.map((e) => (
        <p key={e} role="alert">
          {e}
        </p>
      ))}
    </div>
  )
}
