export function isHexColor(input: string) {
  const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$/;
  return hexColorPattern.test(input);
}
