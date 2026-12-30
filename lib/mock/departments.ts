export interface MockTeamMember {
  id: string;
  name: string;
  email: string;
  title: string;
}

export interface MockDepartment {
  id: string;
  name: string;
  head: string;
  members: MockTeamMember[];
}

const initialDepartments: MockDepartment[] = [
  {
    id: "it-support",
    name: "IT Support",
    head: "Daniel Cho",
    members: [
      { id: "it-1", name: "Daniel Cho", email: "daniel.cho@example.com", title: "Department Head" },
      { id: "it-2", name: "Taylor Brooks", email: "taylor.brooks@example.com", title: "Support Specialist" },
    ],
  },
  {
    id: "hr",
    name: "HR",
    head: "Sofia Nguyen",
    members: [
      { id: "hr-1", name: "Sofia Nguyen", email: "sofia.nguyen@example.com", title: "Department Head" },
      { id: "hr-2", name: "Hannah Ivers", email: "hannah.ivers@example.com", title: "HR Specialist" },
    ],
  },
  {
    id: "admin",
    name: "Admin",
    head: "Jordan Ellis",
    members: [
      { id: "admin-1", name: "Jordan Ellis", email: "jordan.ellis@example.com", title: "Department Head" },
      { id: "admin-2", name: "Avery Patel", email: "avery.patel@example.com", title: "Office Administrator" },
    ],
  },
  {
    id: "accounts",
    name: "Accounts",
    head: "Elena Voss",
    members: [
      { id: "accounts-1", name: "Elena Voss", email: "elena.voss@example.com", title: "Department Head" },
      { id: "accounts-2", name: "Marcus Hale", email: "marcus.hale@example.com", title: "Accountant" },
    ],
  },
  {
    id: "development",
    name: "Development",
    head: "Liam Ortiz",
    members: [
      { id: "development-1", name: "Liam Ortiz", email: "liam.ortiz@example.com", title: "Department Head" },
      { id: "development-2", name: "Maya Chen", email: "maya.chen@example.com", title: "Software Engineer" },
    ],
  },
  {
    id: "sales-marketing",
    name: "Sales & Marketing",
    head: "Priya Shah",
    members: [
      { id: "sales-1", name: "Priya Shah", email: "priya.shah@example.com", title: "Department Head" },
      { id: "sales-2", name: "Chris Adeyemi", email: "chris.adeyemi@example.com", title: "Sales Specialist" },
    ],
  },
  {
    id: "security",
    name: "Security",
    head: "Owen Blake",
    members: [
      { id: "security-1", name: "Owen Blake", email: "owen.blake@example.com", title: "Department Head" },
      { id: "security-2", name: "Taylor Brooks", email: "taylor.brooks@example.com", title: "Security Analyst" },
    ],
  },
  {
    id: "infrastructure-network",
    name: "Infrastructure & Network",
    head: "Alex Morgan",
    members: [
      { id: "infrastructure-1", name: "Alex Morgan", email: "alex.morgan@example.com", title: "Department Head" },
      { id: "infrastructure-2", name: "Daniel Cho", email: "daniel.cho@example.com", title: "Network Engineer" },
    ],
  },
];

const storageKey = "smartsupport.mock-departments";
const departmentsChangedEvent = "smartsupport:mock-departments-change";

export function getMockDepartmentsSnapshot() {
  if (typeof window === "undefined") return "[]";
  return window.localStorage.getItem(storageKey) ?? "[]";
}

export function parseMockDepartmentsSnapshot(snapshot: string) {
  const savedDepartments = parseSavedDepartments(snapshot);
  const departments = new Map(
    initialDepartments.map((department) => [department.id, department]),
  );
  for (const department of savedDepartments) {
    departments.set(department.id, department);
  }
  return [...departments.values()];
}

export function subscribeToMockDepartments(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(departmentsChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(departmentsChangedEvent, onChange);
  };
}

export function createMockDepartment(name: string, head: string) {
  const trimmedName = name.trim();
  const trimmedHead = head.trim();
  const departments = getDepartments();
  if (
    departments.some(
      (department) => department.name.toLowerCase() === trimmedName.toLowerCase(),
    )
  ) {
    return { success: false as const, error: "That department already exists." };
  }

  const id = createId(trimmedName);
  const department: MockDepartment = {
    id,
    name: trimmedName,
    head: trimmedHead,
    members: [
      {
        id: createId("member"),
        name: trimmedHead,
        email: `${id}.head@example.com`,
        title: "Department Head",
      },
    ],
  };
  if (!saveDepartments([...departments, department])) {
    return {
      success: false as const,
      error: "Unable to save this department in your browser.",
    };
  }
  return { success: true as const, department };
}

export function createMockTeamMember(
  departmentId: string,
  member: Omit<MockTeamMember, "id">,
) {
  const departments = getDepartments();
  const department = departments.find((item) => item.id === departmentId);
  if (!department) {
    return { success: false as const, error: "Choose a valid department." };
  }
  const updatedDepartment = {
    ...department,
    members: [...department.members, { ...member, id: createId("member") }],
  };
  if (
    !saveDepartments(
      departments.map((item) =>
        item.id === departmentId ? updatedDepartment : item,
      ),
    )
  ) {
    return {
      success: false as const,
      error: "Unable to save this team member in your browser.",
    };
  }
  return { success: true as const, department: updatedDepartment };
}

function getDepartments() {
  return parseMockDepartmentsSnapshot(
    typeof window === "undefined"
      ? "[]"
      : (window.localStorage.getItem(storageKey) ?? "[]"),
  );
}

function saveDepartments(departments: MockDepartment[]) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(departments));
    window.dispatchEvent(new Event(departmentsChangedEvent));
    return true;
  } catch {
    return false;
  }
}

function parseSavedDepartments(snapshot: string) {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (Array.isArray(parsed)) return parsed.filter(isMockDepartment);
  } catch {
    return [];
  }
  return [];
}

function isMockDepartment(value: unknown): value is MockDepartment {
  if (typeof value !== "object" || value === null) return false;
  const department = value as Record<string, unknown>;
  return (
    typeof department.id === "string" &&
    typeof department.name === "string" &&
    typeof department.head === "string" &&
    Array.isArray(department.members) &&
    department.members.every(isMockTeamMember)
  );
}

function isMockTeamMember(value: unknown): value is MockTeamMember {
  if (typeof value !== "object" || value === null) return false;
  const member = value as Record<string, unknown>;
  return (
    typeof member.id === "string" &&
    typeof member.name === "string" &&
    typeof member.email === "string" &&
    typeof member.title === "string"
  );
}

function createId(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
