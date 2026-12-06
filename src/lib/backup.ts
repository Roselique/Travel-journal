const STORAGE_KEY = 'travel-journal-storage'

export function exportBackup() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return
  const blob = new Blob([raw], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const date = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `travel-journal-backup-${date}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export async function importBackup(file: File): Promise<void> {
  const text = await file.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const looksLikeBackup =
    typeof parsed === 'object' &&
    parsed !== null &&
    'state' in parsed &&
    typeof (parsed as { state: unknown }).state === 'object'
  if (!looksLikeBackup) {
    throw new Error("That file doesn't look like a Travel Journal backup.")
  }
  localStorage.setItem(STORAGE_KEY, text)
  window.location.reload()
}
