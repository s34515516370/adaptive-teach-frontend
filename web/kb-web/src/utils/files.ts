/** Trigger a local download for a Blob produced entirely in the browser. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  // Revoke on the next tick so Safari has a chance to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function saveTextFile(text: string, filename: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}
