export function displayDate(date: Date, showTime: boolean = false) {
  const now = new Date();
  const isCurrentYear = date.getFullYear() === now.getFullYear();

  const formattedDate =
    `${date.toLocaleString("en-gb", { month: "long" })} ${date.toLocaleString("de-de", { day: "2-digit" })}` +
    (isCurrentYear ? "" : `, ${date.getFullYear()}`);

  if (showTime) {
    const hours = date.getUTCHours().toString().padStart(2, "0");
    const minutes = date.getUTCMinutes().toString().padStart(2, "0");
    const formattedTime = `${hours}${minutes}Z`;
    return `${formattedDate} ${formattedTime}`;
  }

  return formattedDate;
}
