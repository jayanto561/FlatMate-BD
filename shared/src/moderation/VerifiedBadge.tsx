import { useEffect, useState } from 'react'
import { isVerified } from './moderation-store'
import { VERIFIED_BADGE_LABELS, type VerifiedBadgeLabels } from './labels'

export function VerifiedBadge({
  uid,
  labels,
}: {
  uid: string
  labels?: Partial<VerifiedBadgeLabels>
}) {
  const l = { ...VERIFIED_BADGE_LABELS, ...labels }
  const [verified, setVerified] = useState(false)
  useEffect(() => {
    let live = true
    isVerified(uid)
      .then((v) => live && setVerified(v))
      .catch(() => live && setVerified(false))
    return () => {
      live = false
    }
  }, [uid])
  if (!verified) return null
  return <span className="verified-badge">✔ {l.verified}</span>
}
