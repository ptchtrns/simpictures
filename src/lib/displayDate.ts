export function displayDate(date: Date) {
  return `${date.toLocaleString("en-gb", { month: "long" })} ${date.toLocaleString("de-de", { day: "2-digit" })}, ${date.getFullYear()}`;
}
