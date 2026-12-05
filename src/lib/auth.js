import mockUsers from "@/data/mockUsers";

const USERS_STORAGE_KEY = "sgs-demo-users";
const SESSION_STORAGE_KEY = "sgs-demo-authenticated-user";
const authenticatedUserListeners = new Set();
let authenticatedUserSnapshot = null;
let authenticatedUserSnapshotInitialized = false;

export const DEMO_OTP = "123456";

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function normalizeIndianMobile(mobile) {
  if (typeof mobile !== "string") return null;

  let digits = mobile.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return /^[6-9]\d{9}$/.test(digits)
    ? `+91${digits}`
    : null;
}

function readStoredUsers() {
  if (typeof window === "undefined") return [];

  try {
    const savedUsers = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!savedUsers) return [];

    const users = JSON.parse(savedUsers);
    if (Array.isArray(users)) return users;

    console.error("Stored demo users are not an array.");
    return [];
  } catch (error) {
    console.error("Unable to load stored demo users.", error);
    return [];
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to save ${key} in local storage.`, error);
    throw error;
  }
}

function parseAuthenticatedUser(savedUser) {
  if (!savedUser) return null;

  try {
    const user = JSON.parse(savedUser);
    if (user && typeof user.email === "string") return user;

    console.error("Stored demo authentication session is invalid.");
    return null;
  } catch (error) {
    console.error("Unable to parse the demo authentication session.", error);
    return null;
  }
}

function updateAuthenticatedUserSnapshot(user) {
  authenticatedUserSnapshot = user;
  authenticatedUserSnapshotInitialized = true;
  authenticatedUserListeners.forEach((listener) => listener());
}

function handleSessionStorage(event) {
  if (event.key !== SESSION_STORAGE_KEY) return;
  updateAuthenticatedUserSnapshot(parseAuthenticatedUser(event.newValue));
}

export function subscribeToAuthenticatedUser(listener) {
  authenticatedUserListeners.add(listener);
  if (
    authenticatedUserListeners.size === 1 &&
    typeof window !== "undefined"
  ) {
    window.addEventListener("storage", handleSessionStorage);
  }

  return () => {
    authenticatedUserListeners.delete(listener);
    if (
      authenticatedUserListeners.size === 0 &&
      typeof window !== "undefined"
    ) {
      window.removeEventListener("storage", handleSessionStorage);
    }
  };
}

export function getAuthenticatedUserSnapshot() {
  if (typeof window === "undefined") return null;
  if (!authenticatedUserSnapshotInitialized) {
    try {
      authenticatedUserSnapshot = parseAuthenticatedUser(
        window.localStorage.getItem(SESSION_STORAGE_KEY),
      );
    } catch (error) {
      console.error("Unable to read the demo authentication session.", error);
      authenticatedUserSnapshot = null;
    }
    authenticatedUserSnapshotInitialized = true;
  }

  return authenticatedUserSnapshot;
}

export function getServerAuthenticatedUserSnapshot() {
  return null;
}

export function findMockUserByEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  const usersByEmail = new Map(
    [...mockUsers, ...readStoredUsers()]
      .filter((user) => user && typeof user.email === "string")
      .map((user) => [normalizeEmail(user.email), user]),
  );

  return usersByEmail.get(normalizedEmail) || null;
}

export function createMockOtpChallenge({ email, purpose, user }) {
  return {
    email: normalizeEmail(email),
    purpose,
    user,
    code: DEMO_OTP,
  };
}

export function verifyMockOtp(challenge, code) {
  return Boolean(challenge && code === challenge.code);
}

export function saveMockUser(user) {
  const users = readStoredUsers().filter(
    (storedUser) =>
      storedUser &&
      typeof storedUser.email === "string" &&
      normalizeEmail(storedUser.email) !== normalizeEmail(user.email),
  );
  writeStorage(USERS_STORAGE_KEY, [...users, user]);
}

export function setAuthenticatedUser(user) {
  writeStorage(SESSION_STORAGE_KEY, user);
  updateAuthenticatedUserSnapshot(user);
}

export function getAuthenticatedUser() {
  return getAuthenticatedUserSnapshot();
}

export function clearAuthenticatedUser() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.error("Unable to clear the demo authentication session.", error);
    throw error;
  }

  updateAuthenticatedUserSnapshot(null);
}
