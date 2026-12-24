
const STORAGE_KEY = "studybuddy_activities";
const HISTORY_EVENT = "studybuddy-history-updated";

export function getActivities() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load history:", error);
    return [];
  }
}

export function logActivity(type, section, action, details) {
  const activity = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type,
    section,
    action,
    task: details,
    date: new Date().toISOString(),
  };

  try {
    const updated = [activity, ...getActivities()].slice(0, 500);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(HISTORY_EVENT));

    return activity;
  } catch (error) {
    console.error("Could not save history:", error);
    return null;
  }
}

export function clearActivities() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch (error) {
    console.error("Could not clear history:", error);
  }
}

export function subscribeToHistory(callback) {
  window.addEventListener(HISTORY_EVENT, callback);

  return () => {
    window.removeEventListener(HISTORY_EVENT, callback);
  };
}
