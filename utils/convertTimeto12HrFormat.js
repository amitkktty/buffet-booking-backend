export function convertTimeRangeTo12Hour(timeRange) {
  try {
    if (
      !timeRange ||
      typeof timeRange !== "string" ||
      timeRange.toUpperCase().includes("AM") ||
      timeRange.toUpperCase().includes("PM")
    ) {
      return timeRange; // Already in 12-hour format or invalid input
    }

    const to12Hour = (time24) => {
      let [hourStr, minute] = time24.split(":");
      let hour = parseInt(hourStr, 10);
      if (isNaN(hour) || isNaN(parseInt(minute))) throw new Error();
      const ampm = hour >= 12 ? "PM" : "AM";
      hour = hour % 12 || 12;
      return `${hour.toString().padStart(2, "0")}:${minute} ${ampm}`;
    };

    const [start24, end24] = timeRange.split("-");
    const start12 = to12Hour(start24.trim());
    const end12 = to12Hour(end24.trim());

    return `${start12} - ${end12}`;
  } catch (error) {
    return timeRange; // Return original if anything goes wrong
  }
}