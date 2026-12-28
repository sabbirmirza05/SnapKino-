'use client'
import { useState } from 'react'
export function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return <button type="button" className="underline" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}>{done ? 'Copied' : 'Copy parcel summary'}</button>
}
