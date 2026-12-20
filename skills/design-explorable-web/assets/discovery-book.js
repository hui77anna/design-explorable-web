/* One book per scene. Commit real events first. Drain notices only when the view is free. */
(function (root) {
  'use strict'
  function createDiscoveryBook({key, entries, storage}) {
    const named = s => typeof s === 'string' && s.trim().length > 0
    if (!named(key) || !Array.isArray(entries)) throw new TypeError('Expected a storage key and entries')
    const states = new Map(), notices = []
    for (const entry of entries) {
      const {id, kind = 'once', goal = 1} = entry
      if (!named(id) || states.has(id)) throw new TypeError('Each discovery needs a distinct ID')
      if (!['once', 'count', 'unique'].includes(kind) || !Number.isSafeInteger(goal) || goal < 1 ||
          (kind === 'once' && goal !== 1)) throw new TypeError('Invalid discovery rule for ' + id)
      states.set(id, {entry: {...entry, kind, goal}, current: 0, seen: kind === 'unique' ? new Set() : null})
    }

    // Restore data only. Labels, callbacks and presentation order always come from the scene.
    try {
      if (storage === undefined) storage = root.localStorage
      const raw = storage.getItem(key)
      if (raw !== null) {
        const saved = JSON.parse(raw)
        if (saved?.version !== 1 || !Array.isArray(saved.progress)) {
          storage = null // Never overwrite another version.
        } else {
          for (const item of saved.progress) {
            const s = states.get(item?.id)
            if (!s || item.kind !== s.entry.kind || item.goal !== s.entry.goal) continue
            const value = item.value
            if (s.seen) {
              if (!Array.isArray(value) || value.length > item.goal || !value.every(named)) continue
              s.seen = new Set(value)
              s.current = s.seen.size
            } else if (Number.isSafeInteger(value) && value >= 0 && value <= item.goal) {
              s.current = value
            }
          }
        }
      }
    } catch {
      storage = null // Blocked storage, file URL restrictions or corrupt JSON.
    }
    function save() {
      if (!storage) return
      const progress = []
      for (const {entry: {id, kind, goal}, current, seen} of states.values()) {
        if (current) progress.push({id, kind, goal, value: seen ? [...seen] : current})
      }
      try {
        storage.setItem(key, JSON.stringify({version: 1, progress}))
      } catch {
        storage = null // Keep this session's discoveries even if the write failed.
      }
    }
    function row({entry, current}) {
      return {...entry, current, done: current === entry.goal}
    }
    function record(id, token) {
      const s = states.get(id)
      if (!s || s.current >= s.entry.goal) return false
      if (s.seen) {
        if (!named(token) || s.seen.has(token)) return false
        s.seen.add(token)
      }
      s.current++
      save()
      if (s.current < s.entry.goal) return false
      notices.push(row(s))
      return true
    }
    return {
      record,
      rows: () => Array.from(states.values(), row),
      next: () => notices.shift() ?? null,
      get persistent() { return !!storage }
    }
  }
  root.createDiscoveryBook = createDiscoveryBook
})(globalThis)
