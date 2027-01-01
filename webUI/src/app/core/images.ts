const LONGEST_SIDE = 1200;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const AVATAR_SIDE = 256;
/** Makes a chosen photo small enough to store. Returns a JPEG data URL, or null when it is not a picture. */
export async function shrinkImage(file: File, square = false): Promise<string | null> {
  if (!IMAGE_TYPES.includes(file.type)) return null;
  try {
    const image = await createImageBitmap(file);
    // A square photo keeps the middle of the picture.
    const side = Math.min(image.width, image.height);
    const width = square ? side : image.width;
    const height = square ? side : image.height;
    const scale = Math.min(1, (square ? AVATAR_SIDE : LONGEST_SIDE) / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    const left = (image.width - width) / 2;
    const top = (image.height - height) / 2;
    context.drawImage(image, left, top, width, height, 0, 0, canvas.width, canvas.height);
    image.close();
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}
