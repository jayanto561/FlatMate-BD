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
const FIELD_LABELS = {
  name: 'University Name',
  shortName: 'Short Name',
  city: 'City',
  lat: 'Latitude',
  lng: 'Longitude',
} as const

export function UniversitiesView() {
  const [items, setItems] = useState<University[]>([])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState('')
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
    setSaving(true)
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
    } finally {
      setSaving(false)
    }
  }

  async function onRemove(id: string) {
    setRemovingId(id)
    try {
      await deleteUniversity(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Not removed.')
    } finally {
      setRemovingId('')
    }
  }

  return (
    <section className="card" aria-label="Universities">
      <h2>Universities</h2>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <ul className="university-list">
        {items.map((u) => (
          <li key={u.id} className="university-row">
            <div className="university-row__details">
              <strong className="university-row__name">{u.name}</strong>
              <span className="university-row__short-name">{u.shortName}</span>
              <span className="university-row__city">
                {u.city || 'City not set'}
              </span>
              <span className="university-row__coordinates">
                <span>Lat {u.lat.toFixed(4)}</span>
                <span>Lng {u.lng.toFixed(4)}</span>
              </span>
            </div>
            <button
              type="button"
              className="danger university-remove"
              disabled={removingId === u.id}
              aria-busy={removingId === u.id}
              onClick={() => void onRemove(u.id)}
            >
              {removingId === u.id ? 'Removing…' : 'Remove'}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={onSubmit} className="university-form">
        <h3>Add or update</h3>
        <div className="university-form__fields">
          {(['name', 'shortName', 'city', 'lat', 'lng'] as const).map((k) => (
            <label key={k}>
              {FIELD_LABELS[k]}
              <input
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <button
          type="submit"
          className="primary university-save"
          disabled={saving}
          aria-busy={saving}
        >
          {saving ? 'Saving…' : 'Save university'}
        </button>
      </form>
    </section>
  )
}
