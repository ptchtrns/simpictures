/* Browser and OS of this client, shown on the session list. Browser only. */
export function clientPlatform(): string {
  if (navigator.userAgentData) {
    const brands = navigator.userAgentData.brands;
    const browser = brands?.map((b) => b.brand).join(', ') ?? 'Unknown browser';
    const platform = navigator.userAgentData.platform ?? 'unknown platform';
    return `${browser}, ${platform}`;
  }
  return navigator.userAgent ?? 'Unknown';
}
