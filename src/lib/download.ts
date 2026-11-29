// Hands a file we already have in memory to the browser as a download.
// Used for the CSV report: the backend builds the CSV, we only save it.
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the temporary URL is freed.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
