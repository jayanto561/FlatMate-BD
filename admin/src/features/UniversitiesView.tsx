/** Admin screen for the universities used by student matching and the map. */
import { useEffect, useState, type FormEvent } from 'react'
import {
  deleteUniversity,
  saveUniversity,
  universityIdFromName,
  watchUniversities,
  type University,
} from '@shared'

const EMPTY = { name: '', shortName: '', city: '', lat: '', lng: '' }

export function UniversitiesView() {
  const [items, setItems] = useState<University[]>([])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => watchUniversities(setItems, (e) => setError(e.message)), [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const lat = Number(form.lat)
    const lng = Number(form.lng)
    if (!form.name.trim() || !form.shortName.trim())
      return setError('Enter a name and a short name.')
    if (!(lat >= 20.5 && lat <= 26.7 && lng >= 88 && lng <= 92.8))
      return setError(
        'Coordinates must be inside Bangladesh (lat 20.5–26.7, lng 88–92.8).',
      )
    try {
      await saveUniversity({
        id: universityIdFromName(form.name),
        name: form.name.trim(),
        shortName: form.shortName.trim(),
        city: form.city.trim() || undefined,
        lat,
        lng,
        active: true,
      })
      setForm(EMPTY)
      setNotice('Saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Not saved.')
    }
  }

  return (
    <section className="card" aria-label="Universities">
      <h2>Universities</h2>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <ul className="moderation-list">
        {items.map((u) => (
          <li key={u.id}>
            <strong>{u.name}</strong> ({u.shortName}) — {u.lat.toFixed(4)},{' '}
            {u.lng.toFixed(4)}
            <button
              type="button"
              className="danger"
              onClick={() =>
                void deleteUniversity(u.id).catch((e: Error) =>
                  setError(e.message),
                )
              }
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={onSubmit} className="university-form">
        <h3>Add or update</h3>
        {(['name', 'shortName', 'city', 'lat', 'lng'] as const).map((k) => (
          <label key={k}>
            {k}
            <input
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            />
          </label>
        ))}
        <button type="submit">Save university</button>
      </form>
    </section>
  )
}
