import "server-only"

export default async function isBlacklisted(type: "email" | "ip" | "username", value: string): Promise<boolean> {
  return false
}