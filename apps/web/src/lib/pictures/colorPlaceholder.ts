export function colorPlaceholder(
  aspectRatio: string,
  color = '#9d9d9d',
): `data:image/${string}` {
  const [w, h] = aspectRatio.split('/').map(Number);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${color}"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
