export type WorkspaceRole = 'owner' | 'admin' | 'manager' | 'member' | 'viewer';

export type ContactStatus = 'lead' | 'prospect' | 'active' | 'customer' | 'churned';
export type CompanyStatus = 'prospect' | 'active' | 'customer' | 'partner' | 'inactive';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled';
export type ActivityType = 'call' | 'email' | 'meeting' | 'note' | 'task' | 'status_change' | 'deal_update' | 'comment';

export type FieldType =
  | 'text'
  | 'long_text'
  | 'number'
  | 'currency'
  | 'date'
  | 'email'
  | 'phone'
  | 'url'
  | 'checkbox'
  | 'single_select'
  | 'multi_select'
  | 'person'
  | 'company'
  | 'relation';

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  FULL_NAME_MAX: 160,
  TITLE_MAX: 200,
  EMAIL_MAX: 254,
  PHONE_MAX: 40,
  URL_MAX: 300,
  PHOTO_URL_MAX: 1000,
  DESC_MAX: 2000,
  NOTE_CONTENT_MAX: 10000,
  SHORT_STR_MAX: 80,
  TAG_MAX_ITEMS: 25,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  jobTitle?: string;
  defaultWorkspaceId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  timezone?: string;
  theme?: 'light' | 'dark' | 'system';
  updatedAt?: unknown;
}

export interface UserMembership {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  role: WorkspaceRole;
  isDemo: boolean;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  ownerId: string;
  isDemo: boolean;
  currency: string;
  timezone?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceMember {
  userId: string;
  workspaceId: string;
  displayName: string;
  email: string;
  photoURL?: string;
  inviteId?: string;
  role: WorkspaceRole;
  status: 'active' | 'suspended';
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceInvite {
  id: string;
  workspaceId: string;
  workspaceName: string;
  email: string;
  role: Exclude<WorkspaceRole, 'owner'>;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Contact {
  id: string;
  workspaceId: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  photoURL?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  companyId?: string;
  companyName?: string;
  location?: string;
  website?: string;
  linkedinUrl?: string;
  ownerId: string;
  ownerName?: string;
  source?: string;
  status: ContactStatus;
  tags: string[];
  customAttributes?: Record<string, unknown>;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Company {
  id: string;
  workspaceId: string;
  name: string;
  logoURL?: string;
  website?: string;
  industry?: string;
  companySize?: string;
  annualRevenue?: number;
  location?: string;
  address?: string;
  phone?: string;
  email?: string;
  linkedinUrl?: string;
  description?: string;
  ownerId: string;
  ownerName?: string;
  status: CompanyStatus;
  tags: string[];
  customAttributes?: Record<string, unknown>;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PipelineStage {
  id: string;
  name: string;
  probability: number;
  color: string;
}

export interface Pipeline {
  id: string;
  workspaceId: string;
  name: string;
  stages: PipelineStage[];
  isDefault: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Deal {
  id: string;
  workspaceId: string;
  name: string;
  companyId?: string;
  companyName?: string;
  contactId?: string;
  contactName?: string;
  value: number;
  currency: string;
  pipelineId: string;
  stage: string;
  probability: number;
  expectedCloseDate?: string;
  ownerId: string;
  ownerName?: string;
  source?: string;
  description?: string;
  lossReason?: string;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Activity {
  id: string;
  workspaceId: string;
  type: ActivityType;
  title: string;
  description?: string;
  contactId?: string;
  companyId?: string;
  dealId?: string;
  actorId: string;
  actorName: string;
  occurredAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Task {
  id: string;
  workspaceId: string;
  title: string;
  description?: string;
  assigneeId: string;
  assigneeName?: string;
  contactId?: string;
  companyId?: string;
  dealId?: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  isMeeting: boolean;
  meetingStart?: string;
  meetingEnd?: string;
  reminderAt?: string;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Note {
  id: string;
  workspaceId: string;
  title: string;
  content: string;
  contactId?: string;
  companyId?: string;
  dealId?: string;
  mentions: string[];
  sharedWith?: string[];
  createdBy: string;
  createdByName?: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Comment {
  id: string;
  workspaceId: string;
  targetType: 'note' | 'contact' | 'company' | 'deal' | 'task';
  targetId: string;
  body: string;
  mentions: string[];
  authorId: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListColumn {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  width: number;
  hidden?: boolean;
  options?: string[];
}

export interface CrmList {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  objectType: 'custom' | 'contacts' | 'companies' | 'deals';
  columns: ListColumn[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListRecord {
  id: string;
  workspaceId: string;
  listId: string;
  title: string;
  values: Record<string, unknown>;
  linkedEntityType?: string;
  linkedEntityId?: string;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomAttribute {
  id: string;
  workspaceId: string;
  entityType: 'contact' | 'company' | 'deal';
  key: string;
  label: string;
  fieldType: FieldType;
  options: string[];
  required: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ViewFilterRule {
  field: string;
  operator: 'contains' | 'equals' | 'not_equals' | 'gt' | 'lt';
  value: string;
}

export interface SavedView {
  id: string;
  workspaceId: string;
  scope: 'contacts' | 'companies' | 'deals' | 'list';
  listId?: string;
  name: string;
  filters: ViewFilterRule[];
  filterLogic: 'AND' | 'OR';
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  groupBy?: string;
  hiddenColumns?: string[];
  columnOrder?: string[];
  isShared: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AutomationTrigger =
  | 'contact_created'
  | 'company_created'
  | 'deal_created'
  | 'deal_stage_changed'
  | 'task_completed';

export interface AutomationCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'gt' | 'lt' | 'contains';
  value: string;
}

export interface AutomationAction {
  type: 'create_task' | 'update_record' | 'assign_owner' | 'add_tag' | 'create_activity' | 'send_notification';
  params: Record<string, string>;
}

export interface Automation {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  runCount: number;
  lastRunAt?: string;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AutomationLog {
  id: string;
  workspaceId: string;
  automationId: string;
  automationName: string;
  status: 'success' | 'error' | 'skipped';
  triggerEvent: string;
  summary: string;
  errorMessage?: string;
  executedBy: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  workspaceId: string;
  recipientId: string;
  title: string;
  message: string;
  type: 'task' | 'deal' | 'mention' | 'automation' | 'system';
  entityType?: string;
  entityId?: string;
  read: boolean;
  createdBy: string;
  createdAt?: unknown;
}

export interface IntegrationConfig {
  id: string;
  workspaceId: string;
  provider: string;
  status: 'connected' | 'configured' | 'disconnected' | 'error';
  webhookUrl?: string;
  config?: Record<string, unknown>;
  lastSyncAt?: string;
  lastError?: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  workspaceId: string;
  actorId: string;
  actorName: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: string;
  createdAt?: unknown;
}

export interface SavedReport {
  id: string;
  workspaceId: string;
  name: string;
  metric: 'revenue' | 'deals_by_stage' | 'contacts_growth' | 'company_growth' | 'activities' | 'task_completion' | 'team_performance';
  chartType: 'bar' | 'line' | 'area' | 'pie';
  dateRange: '7d' | '30d' | '90d' | '12m' | 'all';
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_PIPELINE_STAGES: PipelineStage[] = [
  { id: 'lead', name: 'Lead', probability: 10, color: '#64748b' },
  { id: 'qualified', name: 'Qualified', probability: 25, color: '#0ea5e9' },
  { id: 'meeting_scheduled', name: 'Meeting Scheduled', probability: 45, color: '#6366f1' },
  { id: 'proposal_sent', name: 'Proposal Sent', probability: 65, color: '#8b5cf6' },
  { id: 'negotiation', name: 'Negotiation', probability: 85, color: '#d97706' },
  { id: 'won', name: 'Won', probability: 100, color: '#16a34a' },
  { id: 'lost', name: 'Lost', probability: 0, color: '#dc2626' },
];
