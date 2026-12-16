export const mockRoles = [
  { id: "user", label: "User" },
  { id: "support-team", label: "Support Team" },
  { id: "department-head", label: "Department Head" },
  { id: "hr-manager", label: "HR Manager" },
  { id: "ceo", label: "CEO" },
  { id: "admin", label: "Admin" },
] as const;

export type MockRole = (typeof mockRoles)[number]["id"];

export interface MockUser {
  name: string;
  email: string;
  role: MockRole;
}

type MockLoginResult =
  | { success: true; user: MockUser }
  | { success: false; error: string };

const sessionKey = "smartsupport.mock-session";
const sessionChangedEvent = "smartsupport:mock-session-change";
const roleIds = new Set<string>(mockRoles.map((role) => role.id));

export function isMockRole(role: string): role is MockRole {
  return roleIds.has(role);
}

export function getMockRoleLabel(role: MockRole) {
  return mockRoles.find((item) => item.id === role)?.label ?? role;
}

export function getMockRolePath(role: MockRole) {
  return `/dashboard/${role}`;
}

export function loginMockUser(
  emailValue: string,
  password: string,
  roleValue: string,
  remember: boolean,
): MockLoginResult {
  const email = emailValue.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: "Enter a valid email address." };
  }
  if (password.length < 6) {
    return {
      success: false,
      error: "Password must be at least 6 characters.",
    };
  }
  if (!isMockRole(roleValue)) {
    return { success: false, error: "Choose a valid workspace role." };
  }

  const user: MockUser = {
    name: nameFromEmail(email),
    email,
    role: roleValue,
  };

  if (typeof window === "undefined") {
    return {
      success: false,
      error: "Mock sign-in is only available in a browser.",
    };
  }

  try {
    window.localStorage.removeItem(sessionKey);
    window.sessionStorage.removeItem(sessionKey);
    const storage = remember ? window.localStorage : window.sessionStorage;
    storage.setItem(sessionKey, JSON.stringify(user));
    window.dispatchEvent(new Event(sessionChangedEvent));
  } catch {
    return {
      success: false,
      error: "Unable to save this mock session in your browser.",
    };
  }

  return { success: true, user };
}

export function subscribeToMockSession(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(sessionChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(sessionChangedEvent, onChange);
  };
}

export function getMockSessionSnapshot() {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(sessionKey) ??
    window.sessionStorage.getItem(sessionKey)
  );
}

export function getMockUser() {
  return parseMockUserSnapshot(getMockSessionSnapshot());
}

export function parseMockUserSnapshot(snapshot: string | null): MockUser | null {
  if (!snapshot) return null;

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(snapshot);
  } catch {
    return null;
  }
  return isMockUser(parsedUser) ? parsedUser : null;
}

export function logoutMockUser() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event(sessionChangedEvent));
}

function isMockUser(value: unknown): value is MockUser {
  if (typeof value !== "object" || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    typeof user.role === "string" &&
    isMockRole(user.role)
  );
}

function nameFromEmail(email: string) {
  const words = email
    .split("@")[0]
    .split(/[._+-]+/)
    .filter(Boolean);
  const name = words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  return name || "Workspace Member";
}
