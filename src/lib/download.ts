/**
 * Starts a browser download for `blob` under `filename`. The temporary object
 * URL is released afterwards; nothing is stored.
 */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  // Revoked on a later task so the browser has started reading the blob.
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
/**
 * File name from a `Content-Disposition` header (`filename*` wins over
 * `filename`), or undefined when there is none. Any path part is dropped so a
 * header can never place a file outside the downloads folder.
 */
export function filenameFromContentDisposition(
  header: string | null,
): string | undefined {
  if (!header) return undefined
  let name: string | undefined
  const extended = /filename\*\s*=\s*[^']*'[^']*'([^;]+)/i.exec(header)
  if (extended?.[1]) {
    try {
      name = decodeURIComponent(extended[1].trim())
    } catch {
      name = undefined
    }
  }
  if (!name) {
    const plain = /filename\s*=\s*(?:"([^"]*)"|([^;]+))/i.exec(header)
    name = (plain?.[1] ?? plain?.[2])?.trim()
  }
  const base = name?.split(/[\\/]/).pop()?.trim()
  return base ? base : undefined
}
