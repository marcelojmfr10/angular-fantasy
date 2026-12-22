/** Cuerpo `multipart/form-data` de los recursos con imagen. Omite lo indefinido. */
export function toFormData(
  fields: Record<string, string | number | boolean | null | undefined>,
  image: File | null,
): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) data.append(name, String(value));
  }
  if (image) data.append('image', image);
  return data;
}
