export function formatToYMD(dateInput) {
  const date = new Date(dateInput);

  if (isNaN(date)) return null; // Invalid date fallback

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}
