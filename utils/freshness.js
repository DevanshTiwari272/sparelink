const HOUR = 60 * 60 * 1000;
const UNVERIFIED_AFTER_HOURS = 24;

// [upper limit in hours, stage name]; after the last limit a listing is Unverified.
// Listings are never deleted: an old listing stays visible so factories can still call the shop.
const STAGES = [
  [3, "Latest"],
  [8, "Recent"],
  [12, "Earlier"],
  [UNVERIFIED_AFTER_HOURS, "Getting old"],
];

function updatedAgo(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days} day${days > 1 ? "s" : ""} ago`;
}

function freshness(lastConfirmedAt, now = Date.now()) {
  const age = Math.max(0, now - new Date(lastConfirmedAt).getTime());
  const stage = STAGES.find(([limit]) => age < limit * HOUR);
  return { updated: updatedAgo(age), stage: stage ? stage[1] : "Unverified" };
}

// shown to the retailer once a listing is Unverified
function reminder(lastConfirmedAt, now = Date.now()) {
  const age = now - new Date(lastConfirmedAt).getTime();
  if (age < UNVERIFIED_AFTER_HOURS * HOUR) return null;
  const hours = Math.floor(age / HOUR);
  const text = hours < 48 ? `${hours} hr` : `${Math.floor(hours / 24)} days`;
  return `Not confirmed for ${text}, renew?`;
}

module.exports = { freshness, reminder, UNVERIFIED_AFTER_HOURS };
