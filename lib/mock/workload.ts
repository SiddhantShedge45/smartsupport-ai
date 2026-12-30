const thresholdStorageKey = "smartsupport.mock-active-ticket-threshold";
const thresholdChangedEvent = "smartsupport:mock-active-ticket-threshold-change";
export const defaultActiveTicketThreshold = 3;
const minimumActiveTicketThreshold = 1;
const maximumActiveTicketThreshold = 50;

export function getActiveTicketThresholdSnapshot() {
  if (typeof window === "undefined") {
    return String(defaultActiveTicketThreshold);
  }
  return (
    window.localStorage.getItem(thresholdStorageKey) ??
    String(defaultActiveTicketThreshold)
  );
}

export function parseActiveTicketThreshold(snapshot: string) {
  const threshold = Number(snapshot);
  return Number.isInteger(threshold) &&
    threshold >= minimumActiveTicketThreshold &&
    threshold <= maximumActiveTicketThreshold
    ? threshold
    : defaultActiveTicketThreshold;
}

export function subscribeToActiveTicketThreshold(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(thresholdChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(thresholdChangedEvent, onChange);
  };
}

export function saveActiveTicketThreshold(threshold: number) {
  if (
    !Number.isInteger(threshold) ||
    threshold < minimumActiveTicketThreshold ||
    threshold > maximumActiveTicketThreshold
  ) {
    return {
      success: false as const,
      error: `Choose a whole number between ${minimumActiveTicketThreshold} and ${maximumActiveTicketThreshold}.`,
    };
  }
  if (typeof window === "undefined") {
    return {
      success: false as const,
      error: "The workload threshold can only be saved in a browser.",
    };
  }
  try {
    window.localStorage.setItem(thresholdStorageKey, String(threshold));
    window.dispatchEvent(new Event(thresholdChangedEvent));
    return { success: true as const };
  } catch {
    return {
      success: false as const,
      error: "Unable to save the workload threshold in your browser.",
    };
  }
}
