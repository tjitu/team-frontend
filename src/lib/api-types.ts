export type TeamRole = 'SYSTEM_OWNER' | 'SYSTEM_ADMIN' | 'MEMBER' | 'AFFILIATOR';
export type ProjectRole = 'PROJECT_MANAGER' | 'MEMBER' | 'VIEWER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';
export type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
}

export interface CurrentMember extends TeamMember {
  userId: string;
  role: TeamRole;
  departments: Array<{ id: string; name: string; slug: string }>;
}

export interface ManagedMember extends Omit<CurrentMember, 'departments'> {
  isActive: boolean;
  createdAt: string;
  departments: Array<{ department: { id: string; name: string; slug: string } }>;
}

export type InvitationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'ACCEPTED' | 'REVOKED';

export interface TeamInvitation {
  id: string;
  email: string;
  role: TeamRole;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  createdBy: TeamMember;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  _count?: { members: number; projects?: number };
}

export interface DepartmentMember {
  id: string;
  createdAt: string;
  teamMember: TeamMember & { role: TeamRole };
}

export interface ActivityRecord {
  id: string;
  actorTeamMemberId: string;
  projectId: string | null;
  eventType: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: TeamMember & { role: TeamRole };
  project: Pick<Project, 'id' | 'name' | 'slug'> | null;
}

export interface ActivityPage {
  items: ActivityRecord[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
  confirmedPayments: number;
}

export interface RevenueSummary {
  configured: boolean;
  totalRevenue: number;
  confirmedPayments: number;
  pendingPayments: number;
  monthlyRevenue: MonthlyRevenue[];
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  departmentId: string;
  startsAt: string | null;
  endsAt: string | null;
  hasPartnershipSheet?: boolean;
  department: Pick<Department, 'id' | 'name' | 'slug'> & { isActive?: boolean };
  createdBy: TeamMember;
  version: number;
  updatedAt: string;
  createdAt: string;
  archivedAt: string | null;
  _count?: { members: number; tasks?: number };
  members?: Array<{ id: string; role: ProjectRole; teamMember: TeamMember }>;
}

export interface Task {
  id: string;
  projectId?: string | null;
  departmentId?: string | null;
  partnershipId?: string | null;
  project?: { id: string; name: string; hasPartnershipSheet?: boolean } | null;
  title: string;
  description: string | null;
  attachments?: string[];
  status: TaskStatus;
  priority: TaskPriority;
  version: number;
  dueAt: string | null;
  updatedAt: string;
  createdAt: string;
  assignees: Array<{ teamMember: TeamMember }>;
  createdBy: TeamMember;
  _count?: { comments: number };
  comments?: Array<{ id: string; body: string; createdAt: string; author: TeamMember }>;
}

export type BroadcastStatus =
  | 'NOT_STARTED'
  | 'CONTACTED'
  | 'NEGOTIATING'
  | 'AWAITING_RESPONSE'
  | 'PUBLISHED'
  | 'DECLINED';

export interface MarketingPartnership {
  id: string;
  name: string;
  category: string;
  platform: string;
  totalMembers: number;
  picName: string | null;
  picContact: string | null;
  broadcastStatus: BroadcastStatus;
  followUpDate: string | null;
  notes: string | null;
  departmentId: string | null;
  projectId: string | null;
  sortOrder: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  createdBy: TeamMember | null;
  updatedBy: TeamMember | null;
  tasks?: Array<{
    id: string;
    projectId: string | null;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueAt: string | null;
  }>;
}

export interface DepartmentWorkspaceResponse {
  department: Department;
  isMember: boolean;
  projects: Project[];
  tasks: Task[];
  members: Array<{
    id: string;
    teamMember: TeamMember & { role: TeamRole };
  }>;
}

export interface MarketingPartnershipSummary {
  totalTarget: number;
  totalReach: number;
  broadcastPublished: number;
  inProgress: number;
  successRate: number;
}

export interface MarketingPartnershipsResponse {
  summary: MarketingPartnershipSummary;
  items: MarketingPartnership[];
  facets: {
    categories: string[];
    platforms: string[];
  };
}

export interface TaskListPage {
  items: Task[];
  hasMore: boolean;
  nextCursor: string | null;
}
