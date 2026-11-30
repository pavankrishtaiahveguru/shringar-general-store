export function createLocalStorageStore(key, normalize) {
  const serverSnapshot = [];
  const listeners = new Set();
  let snapshot;
  let initialized = false;

  const getSnapshot = () => {
    if (typeof window === "undefined") return serverSnapshot;
    if (initialized) return snapshot;

    initialized = true;
    try {
      const savedValue = window.localStorage.getItem(key);
      if (savedValue) {
        snapshot = normalize(JSON.parse(savedValue));
      } else {
        snapshot = serverSnapshot;
      }
    } catch (error) {
      snapshot = serverSnapshot;
      console.error(`Unable to load ${key} from local storage.`, error);
    }

    return snapshot;
  };

  const getServerSnapshot = () => serverSnapshot;

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const setSnapshot = (updater) => {
    const currentSnapshot = getSnapshot();
    snapshot =
      typeof updater === "function" ? updater(currentSnapshot) : updater;
    initialized = true;

    try {
      window.localStorage.setItem(key, JSON.stringify(snapshot));
    } catch (error) {
      console.error(`Unable to save ${key} to local storage.`, error);
    }

    listeners.forEach((listener) => listener());
  };

  return { getSnapshot, getServerSnapshot, subscribe, setSnapshot };
}
