// Returns the events on a BS date, or those on the nearest earlier day of the BS year.
export function findHistory(historyData, { month, day }) {
  let nearest = null;
  for (const [key, entries] of Object.entries(historyData)) {
    const [entryMonth, entryDay] = key.split("-").map(Number);
    // BS months have at most 32 days, so month * 32 + day orders dates; wrap past 1 Baisakh.
    const difference = (month - entryMonth) * 32 + day - entryDay;
    const distance = difference < 0 ? difference + 12 * 32 : difference;
    if (!nearest || distance < nearest.distance) {
      nearest = { month: entryMonth, day: entryDay, entries, distance };
    }
  }
  if (!nearest) return null;
  const { distance, ...match } = nearest;
  return { ...match, isToday: distance === 0 };
}
