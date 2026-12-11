import { useState } from 'react'
import { reviewNoteId, type ReviewNote } from '../lib/fileReview'

export function reviewNoteLocation(note: ReviewNote): string {
  if (!note.line) return note.path
  return `${note.path}:${note.line}（${note.side === 'before' ? '改动前' : '改动后'}）`
}

export function ReviewNotes({ notes, open, resolve }: {
  notes: ReviewNote[]
  open: (note: ReviewNote) => (() => void) | undefined
  resolve: (note: ReviewNote) => void
}) {
  return (
    <details className="us-review-notes">
      <summary>待修项 <b>{notes.length}</b></summary>
      <ul>
        {notes.map((note) => {
          const reopen = open(note)
          return (
            <li key={reviewNoteId(note)}>
              <div className="us-review-note-head">
                {reopen
                  ? <button className="btn btn-xs btn-ghost" onClick={reopen}>{reviewNoteLocation(note)}</button>
                  : <span className="mono">{reviewNoteLocation(note)}</span>}
                {!reopen && <span className="muted small" title={`${note.beforeRef} → ${note.afterRef}`}>来自其他快照</span>}
                <button className="btn btn-xs btn-ghost" onClick={() => resolve(note)}>解决</button>
              </div>
              <p>{note.text}</p>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

export function ReviewNoteEditor({ note, save }: { note?: ReviewNote; save: (text: string) => boolean }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  if (!editing) return <button className="btn btn-sm btn-ghost" onClick={() => { setText(note?.text ?? ''); setEditing(true) }}>{note ? '编辑待修项' : '添加待修项'}</button>
  return (
    <form className="us-review-editor" onSubmit={(e) => {
      e.preventDefault()
      if (text.trim() && save(text.trim())) setEditing(false)
    }}>
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="记录需要修改或确认的问题" aria-label="待修项内容" autoFocus />
      <div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(false)}>取消</button>
        <button type="submit" className="btn btn-sm btn-primary" disabled={!text.trim()}>保存待修项</button>
      </div>
    </form>
  )
}
