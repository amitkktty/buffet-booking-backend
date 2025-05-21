import dayjs from "dayjs";

export const parseSlotTimes = (slot) => {
  try {
    let { startTime, endTime } = slot;

    if (!startTime || !endTime) return {};

    // Parse startTime
    if (typeof startTime === "string") {
      startTime = dayjs(startTime).toDate();
    }
    if (!(startTime instanceof Date) || isNaN(startTime)) return {};

    // Parse endTime
    if (typeof endTime === "string") {
      endTime = dayjs(endTime).toDate();
    }
    if (!(endTime instanceof Date) || isNaN(endTime)) return {};

    if (endTime <= startTime) return {};

    return { startTime, endTime };
  } catch {
    return {};
  }
};
