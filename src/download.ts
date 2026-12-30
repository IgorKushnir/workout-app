export function download(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Revoking at once cancels the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
