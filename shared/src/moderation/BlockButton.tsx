import { useEffect, useState } from 'react'
import { blockUser, isBlocked, unblockUser } from './moderation-store'
import { BLOCK_LABELS, type BlockLabels } from './labels'

/** Blocks stop new conversations between the two users (enforced by rules). */
export function BlockButton({
  viewerUid,
  otherUid,
  labels,
}: {
  viewerUid: string
  otherUid: string
  labels?: Partial<BlockLabels>
}) {
  const l = { ...BLOCK_LABELS, ...labels }
  const [blocked, setBlocked] = useState<boolean | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    isBlocked(viewerUid, otherUid)
      .then((v) => live && setBlocked(v))
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [viewerUid, otherUid])
  if (blocked === null) return null
  return (
    <div>
      <button
        type="button"
        className="secondary"
        onClick={() =>
          void (
            blocked
              ? unblockUser(viewerUid, otherUid)
              : blockUser(viewerUid, otherUid)
          )
            .then(() => setBlocked(!blocked))
            .catch((e: Error) => setError(e.message))
        }
      >
        {blocked ? l.unblock : l.block}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
