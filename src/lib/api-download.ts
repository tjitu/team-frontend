import { requestResponse } from './api';

/** Uses the normal API session, inactivity and error handling without caching private files. */
export async function downloadApiFile(path: string, filename: string): Promise<void> {
  const response = await requestResponse(path);
  if (!response.headers.get('content-type')?.includes('application/zip')) {
    throw new Error('File ZIP tidak tersedia. Coba unduh ulang.');
  }
  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  try { anchor.click(); }
  finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
