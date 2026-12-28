/** Saves a generated file: normal download on a website, or the host's save dialog inside a Claude preview. */
type Host = {
  use(
    name: 'downloads',
  ): Promise<{ save(f: { filename: string; data: Blob }): Promise<unknown> } | null>;
};
export const inFrame = window.self !== window.top;
export async function saveFile(filename: string, data: Blob): Promise<boolean> {
  const host = (window as unknown as { claude?: Host }).claude;
  if (host?.use) {
    try {
      const d = await host.use('downloads');
      if (!d) return false;
      await d.save({ filename, data });
      return true;
    } catch {
      return false;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
