import { generateId, sanitizeUrl, slugify, truncate } from '@/src/lib/utils';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_PIPELINE_STAGES,
  type Activity,
  type ActivityType,
  type AppNotification,
  type AuditLog,
  type Automation,
  type AutomationLog,
  type AutomationTrigger,
  type Comment,
  type Company,
  type Contact,
  type CrmList,
  type CustomAttribute,
  type Deal,
  type IntegrationConfig,
  type ListRecord,
  type Note,
  type Pipeline,
  type SavedReport,
  type SavedView,
  type Task,
  type UserMembership,
  type UserPrivateInfo,
  type UserProfile,
  type Workspace,
  type WorkspaceInvite,
  type WorkspaceMember,
  type WorkspaceRole,
} from '@/src/types/crm';

export const DEMO_SANDBOX_WS_ID = 'ws_acme_demo_sandbox';
const DEMO_STORAGE_KEY = 'kestrel_demo_sandbox_v2';

export interface DemoAccount {
  uid: string;
  displayName: string;
  email: string;
  jobTitle: string;
  role: WorkspaceRole;
  roleSummary: string;
  photoURL?: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    uid: 'demo_ziad_owner',
    displayName: 'Md. Ziad Hossain',
    email: 'ziad.hossain@acmedemo.kestrelcrm.io',
    jobTitle: 'Founder & Workspace Owner',
    role: 'owner',
    roleSummary: 'Full access to records, team, settings, and audit logs',
  },
  {
    uid: 'demo_alfahad_manager',
    displayName: 'Al Fahad Bin Onick',
    email: 'alfahad.onick@acmedemo.kestrelcrm.io',
    jobTitle: 'Sales Manager',
    role: 'manager',
    roleSummary: 'Manage pipeline stages, custom fields, and team performance',
    photoURL: '/src/assets/images/avatar_executive_man_1797048103012.jpg',
  },
  {
    uid: 'demo_masudur_manager',
    displayName: 'Md. Masudur Rahman',
    email: 'masudur.rahman@acmedemo.kestrelcrm.io',
    jobTitle: 'Sales Manager',
    role: 'manager',
    roleSummary: 'Manage pipeline stages, custom fields, and team performance',
    photoURL: '/src/assets/images/avatar_founder_portrait_1797048102706.jpg',
  },
  {
    uid: 'demo_priya_member',
    displayName: 'Priya Nair',
    email: 'priya.nair@acmedemo.kestrelcrm.io',
    jobTitle: 'Senior Account Executive',
    role: 'member',
    roleSummary: 'Create and update contacts, companies, deals, tasks, and notes',
    photoURL: '/src/assets/images/avatar_executive_woman_1797048103121.jpg',
  },
  {
    uid: 'demo_taylor_viewer',
    displayName: 'Taylor Brooks',
    email: 'taylor.brooks@acmedemo.kestrelcrm.io',
    jobTitle: 'Revenue Operations Analyst',
    role: 'viewer',
    roleSummary: 'Read-only access to dashboards, pipelines, and reports',
  },
];

export function isDemoWorkspaceId(workspaceId?: string | null): boolean {
  return workspaceId === DEMO_SANDBOX_WS_ID;
}

export function isDemoUserId(uid?: string | null): boolean {
  return Boolean(uid && uid.startsWith('demo_'));
}

export interface DemoWorkspaceState {
  workspace: Workspace;
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
  contacts: Contact[];
  companies: Company[];
  pipelines: Pipeline[];
  deals: Deal[];
  activities: Activity[];
  tasks: Task[];
  notes: Note[];
  comments: Comment[];
  lists: CrmList[];
  listRecords: ListRecord[];
  customAttributes: CustomAttribute[];
  savedViews: SavedView[];
  automations: Automation[];
  automationLogs: AutomationLog[];
  notifications: AppNotification[];
  integrations: IntegrationConfig[];
  reports: SavedReport[];
  auditLogs: AuditLog[];
  userOverrides: Record<string, Partial<UserProfile & UserPrivateInfo>>;
}

function isoOffset(daysOffset: number, timeSuffix?: string): string {
  const d = new Date(Date.now() + daysOffset * 86400_000);
  const datePart = d.toISOString().slice(0, 10);
  return timeSuffix ? `${datePart}T${timeSuffix}` : d.toISOString();
}

function createInitialDemoState(): DemoWorkspaceState {
  const nowIso = new Date().toISOString();
  const owner = DEMO_ACCOUNTS[0];
  const manager1 = DEMO_ACCOUNTS[1];
  const manager2 = DEMO_ACCOUNTS[2];
  const member = DEMO_ACCOUNTS[3];
  const viewer = DEMO_ACCOUNTS[4];

  const workspace: Workspace = {
    id: DEMO_SANDBOX_WS_ID,
    name: 'Acme Demo Workspace',
    slug: 'acme-demo-workspace',
    domain: 'acmedemo.kestrelcrm.io',
    ownerId: owner.uid,
    isDemo: true,
    currency: 'USD',
    timezone: 'America/Los_Angeles',
    createdAt: isoOffset(-45),
    updatedAt: nowIso,
  };

  const members: WorkspaceMember[] = DEMO_ACCOUNTS.map((acct, i) => ({
    userId: acct.uid,
    workspaceId: DEMO_SANDBOX_WS_ID,
    displayName: acct.displayName,
    email: acct.email,
    photoURL: acct.photoURL,
    role: acct.role,
    status: 'active',
    joinedAt: isoOffset(-40 + i * 3),
    updatedAt: nowIso,
  }));

  const invites: WorkspaceInvite[] = [
    {
      id: 'inv_demo_01',
      workspaceId: DEMO_SANDBOX_WS_ID,
      workspaceName: workspace.name,
      email: 'sam.chen@acmedemo.kestrelcrm.io',
      role: 'member',
      status: 'pending',
      invitedBy: owner.uid,
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-2),
    },
  ];

  const companies: Company[] = [
    {
      id: 'comp_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Vanguard Cloud Systems',
      website: 'https://vanguardcloud.example.com',
      industry: 'Cloud Infrastructure',
      companySize: '250-500',
      annualRevenue: 48000000,
      location: 'San Francisco, CA',
      address: '548 Market St, Suite 400, San Francisco, CA',
      phone: '+1 (415) 555-0100',
      email: 'hello@vanguardcloud.example.com',
      description: 'Enterprise multi-region cloud observability and Kubernetes deployment platform.',
      ownerId: owner.uid,
      ownerName: owner.displayName,
      status: 'customer',
      tags: ['enterprise', 'cloud', 'tier-1'],
      customAttributes: { renewal_quarter: 'Q4 2026', security_tier: 'SOC2 Type II' },
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-38),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'comp_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Northstar FinTech',
      website: 'https://northstar.example.com',
      industry: 'Financial Services',
      companySize: '100-250',
      annualRevenue: 22000000,
      location: 'New York, NY',
      address: '200 Liberty St, New York, NY',
      phone: '+1 (212) 555-0190',
      email: 'partnerships@northstar.example.com',
      description: 'B2B treasury automation and cross-border liquidity infrastructure.',
      ownerId: manager1.uid,
      ownerName: manager1.displayName,
      status: 'active',
      tags: ['fintech', 'expansion'],
      customAttributes: { renewal_quarter: 'Q1 2027', security_tier: 'ISO 27001' },
      createdBy: manager1.uid,
      updatedBy: manager1.uid,
      createdAt: isoOffset(-28),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'comp_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Helios Robotics',
      website: 'https://heliosrobotics.example.com',
      industry: 'Autonomous Hardware',
      companySize: '50-100',
      annualRevenue: 11500000,
      location: 'Austin, TX',
      phone: '+1 (512) 555-0140',
      description: 'Warehouse fulfillment robotics and fleet telemetry software.',
      ownerId: member.uid,
      ownerName: member.displayName,
      status: 'prospect',
      tags: ['robotics', 'series-b'],
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-18),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'comp_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Meridian BioLabs',
      website: 'https://meridianbio.example.com',
      industry: 'Biotechnology',
      companySize: '500-1000',
      annualRevenue: 84000000,
      location: 'Boston, MA',
      description: 'Clinical lab automation and genomic assay data orchestration.',
      ownerId: manager2.uid,
      ownerName: manager2.displayName,
      status: 'partner',
      tags: ['biotech', 'strategic'],
      createdBy: manager2.uid,
      updatedBy: manager2.uid,
      createdAt: isoOffset(-10),
      updatedAt: isoOffset(-4),
    },
  ];

  const contacts: Contact[] = [
    {
      id: 'cont_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Claire Donovan',
      firstName: 'Claire',
      lastName: 'Donovan',
      photoURL: '/src/assets/images/avatar_executive_woman_1797048103121.jpg',
      email: 'claire.donovan@vanguardcloud.example.com',
      phone: '+1 (415) 555-0142',
      jobTitle: 'VP of Revenue Systems',
      companyId: 'comp_demo_1',
      companyName: 'Vanguard Cloud Systems',
      location: 'San Francisco, CA',
      linkedinUrl: 'https://linkedin.com/in/clairedonovan',
      ownerId: owner.uid,
      ownerName: owner.displayName,
      source: 'Inbound Demo',
      status: 'customer',
      tags: ['champion', 'decision-maker'],
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-36),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'cont_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Devon Albright',
      firstName: 'Devon',
      lastName: 'Albright',
      photoURL: '/src/assets/images/avatar_executive_man_1797048103012.jpg',
      email: 'd.albright@northstar.example.com',
      phone: '+1 (212) 555-0198',
      jobTitle: 'Head of Institutional Partnerships',
      companyId: 'comp_demo_2',
      companyName: 'Northstar FinTech',
      location: 'New York, NY',
      ownerId: manager1.uid,
      ownerName: manager1.displayName,
      source: 'Outbound Sequence',
      status: 'active',
      tags: ['fintech', 'executive'],
      createdBy: manager1.uid,
      updatedBy: manager1.uid,
      createdAt: isoOffset(-25),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'cont_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Ananya Rao',
      firstName: 'Ananya',
      lastName: 'Rao',
      photoURL: '/src/assets/images/avatar_founder_portrait_1797048102706.jpg',
      email: 'ananya@heliosrobotics.example.com',
      phone: '+1 (512) 555-0164',
      jobTitle: 'Co-Founder & COO',
      companyId: 'comp_demo_3',
      companyName: 'Helios Robotics',
      location: 'Austin, TX',
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Founder Referral',
      status: 'prospect',
      tags: ['founder', 'series-b'],
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-15),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'cont_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Henrik Lindqvist',
      firstName: 'Henrik',
      lastName: 'Lindqvist',
      email: 'hlindqvist@meridianbio.example.com',
      phone: '+1 (617) 555-0133',
      jobTitle: 'Chief Information Officer',
      companyId: 'comp_demo_4',
      companyName: 'Meridian BioLabs',
      location: 'Boston, MA',
      ownerId: manager2.uid,
      ownerName: manager2.displayName,
      source: 'Partner Channel',
      status: 'prospect',
      tags: ['enterprise', 'security-reviewer'],
      createdBy: manager2.uid,
      updatedBy: manager2.uid,
      createdAt: isoOffset(-9),
      updatedAt: isoOffset(-4),
    },
    {
      id: 'cont_demo_5',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Sora Takahashi',
      firstName: 'Sora',
      lastName: 'Takahashi',
      email: 'sora.t@vanguardcloud.example.com',
      phone: '+1 (415) 555-0187',
      jobTitle: 'Director of GTM Analytics',
      companyId: 'comp_demo_1',
      companyName: 'Vanguard Cloud Systems',
      location: 'Seattle, WA',
      ownerId: manager2.uid,
      ownerName: manager2.displayName,
      source: 'Account Expansion',
      status: 'customer',
      tags: ['technical-evaluator'],
      createdBy: manager2.uid,
      updatedBy: manager2.uid,
      createdAt: isoOffset(-7),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'cont_demo_6',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Mateo Alvarez',
      firstName: 'Mateo',
      lastName: 'Alvarez',
      email: 'mateo@cobaltfreight.example.com',
      phone: '+1 (305) 555-0115',
      jobTitle: 'VP Commercial Strategy',
      companyName: 'Cobalt Freight',
      location: 'Miami, FL',
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Webinar',
      status: 'lead',
      tags: ['logistics', 'inbound'],
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-1),
    },
  ];

  const pipelines: Pipeline[] = [
    {
      id: 'pipe_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Enterprise Sales Pipeline',
      stages: DEFAULT_PIPELINE_STAGES,
      isDefault: true,
      createdBy: owner.uid,
      createdAt: isoOffset(-45),
      updatedAt: isoOffset(-45),
    },
  ];

  const deals: Deal[] = [
    {
      id: 'deal_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Vanguard Global Seat Expansion',
      companyId: 'comp_demo_1',
      companyName: 'Vanguard Cloud Systems',
      contactId: 'cont_demo_1',
      contactName: 'Claire Donovan',
      value: 145000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Negotiation',
      probability: 85,
      expectedCloseDate: isoOffset(12).slice(0, 10),
      ownerId: owner.uid,
      ownerName: owner.displayName,
      source: 'Expansion',
      description: 'Multi-year enterprise seat expansion across EMEA and NA revenue teams.',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-22),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'deal_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Northstar Treasury CRM Rollout',
      companyId: 'comp_demo_2',
      companyName: 'Northstar FinTech',
      contactId: 'cont_demo_2',
      contactName: 'Devon Albright',
      value: 78000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Proposal Sent',
      probability: 65,
      expectedCloseDate: isoOffset(26).slice(0, 10),
      ownerId: manager1.uid,
      ownerName: manager1.displayName,
      source: 'Outbound',
      description: 'Institutional partnerships deployment with custom compliance lists.',
      createdBy: manager1.uid,
      updatedBy: manager1.uid,
      createdAt: isoOffset(-16),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'deal_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Helios Fleet Sales Hub',
      companyId: 'comp_demo_3',
      companyName: 'Helios Robotics',
      contactId: 'cont_demo_3',
      contactName: 'Ananya Rao',
      value: 52000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Meeting Scheduled',
      probability: 45,
      expectedCloseDate: isoOffset(38).slice(0, 10),
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Referral',
      description: 'Commercial pipeline setup for 40 account executives.',
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-12),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'deal_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Vanguard Initial Platform License',
      companyId: 'comp_demo_1',
      companyName: 'Vanguard Cloud Systems',
      contactId: 'cont_demo_1',
      contactName: 'Claire Donovan',
      value: 96000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Won',
      probability: 100,
      expectedCloseDate: isoOffset(-35).slice(0, 10),
      ownerId: owner.uid,
      ownerName: owner.displayName,
      source: 'Inbound',
      description: 'Initial annual platform agreement closed.',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-65),
      updatedAt: isoOffset(-35),
    },
    {
      id: 'deal_demo_5',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Meridian Clinical Lab CRM',
      companyId: 'comp_demo_4',
      companyName: 'Meridian BioLabs',
      contactId: 'cont_demo_4',
      contactName: 'Henrik Lindqvist',
      value: 118000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Qualified',
      probability: 25,
      expectedCloseDate: isoOffset(55).slice(0, 10),
      ownerId: manager2.uid,
      ownerName: manager2.displayName,
      source: 'Partner',
      description: 'Enterprise biotech partner lifecycle tracking.',
      createdBy: manager2.uid,
      updatedBy: manager2.uid,
      createdAt: isoOffset(-8),
      updatedAt: isoOffset(-4),
    },
    {
      id: 'deal_demo_6',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Cobalt Freight Discovery',
      contactId: 'cont_demo_6',
      contactName: 'Mateo Alvarez',
      value: 34000,
      currency: 'USD',
      pipelineId: 'pipe_demo_1',
      stage: 'Lead',
      probability: 10,
      expectedCloseDate: isoOffset(60).slice(0, 10),
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Webinar',
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-1),
    },
  ];

  const lists: CrmList[] = [
    {
      id: 'list_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Q4 Strategic Accounts',
      description: 'High-priority enterprise accounts tracked with custom scoring and launch readiness.',
      objectType: 'custom',
      columns: [
        { id: 'col_tier', key: 'tier', label: 'Account Tier', type: 'single_select', width: 140, options: ['Tier 1', 'Tier 2', 'Strategic'] },
        { id: 'col_arr', key: 'arrPotential', label: 'ARR Potential', type: 'currency', width: 140 },
        { id: 'col_champ', key: 'champion', label: 'Executive Sponsor', type: 'person', width: 170 },
        { id: 'col_date', key: 'targetDate', label: 'Target Launch', type: 'date', width: 140 },
        { id: 'col_sec', key: 'securityCleared', label: 'Security Cleared', type: 'checkbox', width: 130 },
      ],
      createdBy: owner.uid,
      createdAt: isoOffset(-20),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'list_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Enterprise Security Reviews',
      description: 'SOC2, ISO, and procurement sign-off tracking for active deals.',
      objectType: 'deals',
      columns: [
        { id: 'col_stage', key: 'reviewStage', label: 'Review Stage', type: 'single_select', width: 150, options: ['Intake', 'Legal Review', 'Approved'] },
        { id: 'col_owner', key: 'reviewer', label: 'Owner', type: 'person', width: 160 },
        { id: 'col_notes', key: 'notes', label: 'Blockers / Notes', type: 'text', width: 220 },
      ],
      createdBy: manager1.uid,
      createdAt: isoOffset(-12),
      updatedAt: isoOffset(-2),
    },
  ];

  const listRecords: ListRecord[] = [
    {
      id: 'rec_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_1',
      title: 'Vanguard Cloud Systems — Global Rollout',
      values: {
        tier: 'Strategic',
        arrPotential: 145000,
        champion: owner.displayName,
        targetDate: isoOffset(12).slice(0, 10),
        securityCleared: true,
      },
      linkedEntityType: 'company',
      linkedEntityId: 'comp_demo_1',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-18),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'rec_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_1',
      title: 'Northstar FinTech — Treasury Pilot',
      values: {
        tier: 'Tier 1',
        arrPotential: 78000,
        champion: manager1.displayName,
        targetDate: isoOffset(26).slice(0, 10),
        securityCleared: false,
      },
      linkedEntityType: 'company',
      linkedEntityId: 'comp_demo_2',
      createdBy: manager1.uid,
      updatedBy: manager1.uid,
      createdAt: isoOffset(-14),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'rec_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_1',
      title: 'Meridian BioLabs — Lab Integration',
      values: {
        tier: 'Strategic',
        arrPotential: 118000,
        champion: member.displayName,
        targetDate: isoOffset(55).slice(0, 10),
        securityCleared: false,
      },
      linkedEntityType: 'company',
      linkedEntityId: 'comp_demo_4',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-7),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'rec_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_2',
      title: 'Vanguard MSA Addendum & DPA',
      values: {
        reviewStage: 'Legal Review',
        reviewer: owner.displayName,
        notes: 'Redlines returned to Claire Donovan; awaiting final signature.',
      },
      linkedEntityType: 'deal',
      linkedEntityId: 'deal_demo_1',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-5),
      updatedAt: isoOffset(-1),
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Send redlined MSA to Claire Donovan',
      description: 'Confirm SOC2 Type II addendum and seat pricing schedule.',
      assigneeId: owner.uid,
      assigneeName: owner.displayName,
      contactId: 'cont_demo_1',
      companyId: 'comp_demo_1',
      dealId: 'deal_demo_1',
      priority: 'high',
      dueDate: isoOffset(1).slice(0, 10),
      status: 'in_progress',
      isMeeting: false,
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'task_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Architecture Alignment Call with Helios Robotics',
      description: 'Technical walkthrough of custom object lists and webhook integrations.',
      assigneeId: member.uid,
      assigneeName: member.displayName,
      contactId: 'cont_demo_3',
      companyId: 'comp_demo_3',
      dealId: 'deal_demo_3',
      priority: 'medium',
      dueDate: isoOffset(2).slice(0, 10),
      status: 'todo',
      isMeeting: true,
      meetingStart: isoOffset(2, '14:00'),
      meetingEnd: isoOffset(2, '14:45'),
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'task_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Northstar Pricing Proposal Q&A',
      description: 'Review treasury onboarding timeline with Devon Albright.',
      assigneeId: manager1.uid,
      assigneeName: manager1.displayName,
      contactId: 'cont_demo_2',
      companyId: 'comp_demo_2',
      dealId: 'deal_demo_2',
      priority: 'high',
      dueDate: isoOffset(0).slice(0, 10),
      status: 'todo',
      isMeeting: true,
      meetingStart: isoOffset(0, '11:00'),
      meetingEnd: isoOffset(0, '11:30'),
      createdBy: manager1.uid,
      updatedBy: manager1.uid,
      createdAt: isoOffset(-4),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'task_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Prepare Meridian security packet',
      description: 'Share SOC2 Type II report and data residency summary.',
      assigneeId: member.uid,
      assigneeName: member.displayName,
      contactId: 'cont_demo_4',
      companyId: 'comp_demo_4',
      dealId: 'deal_demo_5',
      priority: 'urgent',
      dueDate: isoOffset(-1).slice(0, 10),
      status: 'todo',
      isMeeting: false,
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-5),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'task_demo_5',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Qualify Cobalt Freight inbound lead',
      assigneeId: member.uid,
      assigneeName: member.displayName,
      contactId: 'cont_demo_6',
      dealId: 'deal_demo_6',
      priority: 'low',
      dueDate: isoOffset(-2).slice(0, 10),
      status: 'completed',
      isMeeting: false,
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-2),
    },
  ];

  const activities: Activity[] = [
    {
      id: 'act_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      type: 'meeting',
      title: 'Executive alignment review with Claire Donovan',
      description: 'Confirmed 120 additional seats and Q4 rollout target.',
      contactId: 'cont_demo_1',
      companyId: 'comp_demo_1',
      dealId: 'deal_demo_1',
      actorId: owner.uid,
      actorName: owner.displayName,
      occurredAt: isoOffset(-1),
      createdAt: isoOffset(-1),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'act_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      type: 'email',
      title: 'Sent commercial proposal to Devon Albright',
      description: 'Shared annual pricing deck and security compliance packet.',
      contactId: 'cont_demo_2',
      companyId: 'comp_demo_2',
      dealId: 'deal_demo_2',
      actorId: manager1.uid,
      actorName: manager1.displayName,
      occurredAt: isoOffset(-2),
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'act_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      type: 'call',
      title: 'Discovery call with Ananya Rao (Helios Robotics)',
      description: 'Mapped current spreadsheet workflow and fleet telemetry CRM goals.',
      contactId: 'cont_demo_3',
      companyId: 'comp_demo_3',
      dealId: 'deal_demo_3',
      actorId: member.uid,
      actorName: member.displayName,
      occurredAt: isoOffset(-3),
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'act_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      type: 'deal_update',
      title: 'Moved "Vanguard Global Seat Expansion" to Negotiation',
      contactId: 'cont_demo_1',
      companyId: 'comp_demo_1',
      dealId: 'deal_demo_1',
      actorId: owner.uid,
      actorName: owner.displayName,
      occurredAt: isoOffset(-4),
      createdAt: isoOffset(-4),
      updatedAt: isoOffset(-4),
    },
  ];

  const notes: Note[] = [
    {
      id: 'note_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Vanguard Q4 Expansion Playbook',
      content: 'Claire Donovan confirmed budget approval from Finance. Key requirement is SSO + role-based field permissions before December rollout. @Al Fahad Bin Onick reviewing EMEA pricing tier.',
      contactId: 'cont_demo_1',
      companyId: 'comp_demo_1',
      dealId: 'deal_demo_1',
      mentions: [manager1.uid],
      createdBy: owner.uid,
      createdByName: owner.displayName,
      updatedBy: owner.uid,
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'note_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Helios Technical Discovery Takeaways',
      content: 'Team wants custom list views for distributor onboarding and automated follow-up tasks when deals move to Proposal Sent.',
      contactId: 'cont_demo_3',
      companyId: 'comp_demo_3',
      dealId: 'deal_demo_3',
      mentions: [],
      createdBy: member.uid,
      createdByName: member.displayName,
      updatedBy: member.uid,
      createdAt: isoOffset(-3),
      updatedAt: isoOffset(-3),
    },
  ];

  const comments: Comment[] = [
    {
      id: 'cmt_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      targetType: 'deal',
      targetId: 'deal_demo_1',
      body: 'Legal sign-off expected by Thursday afternoon—updated MSA attached in Legal folder.',
      mentions: [owner.uid],
      authorId: manager2.uid,
      authorName: manager2.displayName,
      createdAt: isoOffset(-1),
      updatedAt: isoOffset(-1),
    },
  ];

  const customAttributes: CustomAttribute[] = [
    {
      id: 'attr_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      entityType: 'company',
      key: 'renewal_quarter',
      label: 'Renewal Quarter',
      fieldType: 'text',
      options: [],
      required: false,
      createdBy: owner.uid,
      createdAt: isoOffset(-30),
      updatedAt: isoOffset(-30),
    },
    {
      id: 'attr_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      entityType: 'company',
      key: 'security_tier',
      label: 'Security Tier',
      fieldType: 'single_select',
      options: ['SOC2 Type II', 'ISO 27001', 'Standard'],
      required: false,
      createdBy: owner.uid,
      createdAt: isoOffset(-30),
      updatedAt: isoOffset(-30),
    },
  ];

  const savedViews: SavedView[] = [
    {
      id: 'view_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      scope: 'contacts',
      name: 'Active & Customer Champions',
      filters: [{ field: 'status', operator: 'not_equals', value: 'lead' }],
      filterLogic: 'AND',
      sortField: 'fullName',
      sortDirection: 'asc',
      isShared: true,
      createdBy: owner.uid,
      createdAt: isoOffset(-10),
      updatedAt: isoOffset(-10),
    },
  ];

  const automations: Automation[] = [
    {
      id: 'auto_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'High-Value Deal Security Review',
      description: 'Creates a high-priority follow-up task and logs activity whenever a deal > $50,000 is created.',
      enabled: true,
      trigger: 'deal_created',
      conditions: [{ field: 'value', operator: 'gt', value: '50000' }],
      actions: [
        { type: 'create_task', params: { title: 'Schedule Executive & Security Review', priority: 'high' } },
        { type: 'create_activity', params: { title: 'Enterprise security playbook triggered' } },
      ],
      runCount: 3,
      lastRunAt: isoOffset(-2),
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-25),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'auto_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Negotiation Stage Executive Alert',
      description: 'Sends workspace notification when an opportunity enters Negotiation.',
      enabled: true,
      trigger: 'deal_stage_changed',
      conditions: [{ field: 'stage', operator: 'equals', value: 'Negotiation' }],
      actions: [
        { type: 'send_notification', params: { title: 'Deal Entered Negotiation', message: 'Executive sponsor alignment recommended.' } },
      ],
      runCount: 1,
      lastRunAt: isoOffset(-4),
      createdBy: manager2.uid,
      updatedBy: manager2.uid,
      createdAt: isoOffset(-15),
      updatedAt: isoOffset(-4),
    },
  ];

  const automationLogs: AutomationLog[] = [
    {
      id: 'alog_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      automationId: 'auto_demo_1',
      automationName: 'High-Value Deal Security Review',
      status: 'success',
      triggerEvent: 'deal_created',
      summary: 'Created task "Schedule Executive & Security Review"; Logged activity "Enterprise security playbook triggered"',
      executedBy: owner.uid,
      createdAt: isoOffset(-2),
    },
    {
      id: 'alog_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      automationId: 'auto_demo_2',
      automationName: 'Negotiation Stage Executive Alert',
      status: 'success',
      triggerEvent: 'deal_stage_changed',
      summary: 'Sent workspace notification',
      executedBy: owner.uid,
      createdAt: isoOffset(-4),
    },
  ];

  const notifications: AppNotification[] = DEMO_ACCOUNTS.map((acct, idx) => ({
    id: `notif_demo_${idx + 1}`,
    workspaceId: DEMO_SANDBOX_WS_ID,
    recipientId: acct.uid,
    title: 'Welcome to Acme Demo Workspace',
    message: `Signed in as ${acct.displayName} (${acct.role.toUpperCase()}). Explore contacts, deals, custom lists, and automations.`,
    type: 'system',
    read: false,
    createdBy: owner.uid,
    createdAt: isoOffset(-1),
  }));

  const reports: SavedReport[] = [
    {
      id: 'rep_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Executive Pipeline by Stage',
      metric: 'deals_by_stage',
      chartType: 'bar',
      dateRange: 'all',
      createdBy: owner.uid,
      createdAt: isoOffset(-14),
      updatedAt: isoOffset(-14),
    },
    {
      id: 'rep_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: '6-Month Revenue & Forecast',
      metric: 'revenue',
      chartType: 'area',
      dateRange: '12m',
      createdBy: manager2.uid,
      createdAt: isoOffset(-9),
      updatedAt: isoOffset(-9),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      actorId: owner.uid,
      actorName: owner.displayName,
      action: 'workspace.created',
      resourceType: 'workspace',
      resourceId: DEMO_SANDBOX_WS_ID,
      details: 'Initialized Acme Demo Workspace with 4 role personas',
      createdAt: isoOffset(-45),
    },
    {
      id: 'aud_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      actorId: owner.uid,
      actorName: owner.displayName,
      action: 'member.invited',
      resourceType: 'invite',
      resourceId: 'inv_demo_01',
      details: 'Invited sam.chen@acmedemo.kestrelcrm.io as member',
      createdAt: isoOffset(-2),
    },
  ];

  return {
    workspace,
    members,
    invites,
    contacts,
    companies,
    pipelines,
    deals,
    activities,
    tasks,
    notes,
    comments,
    lists,
    listRecords,
    customAttributes,
    savedViews,
    automations,
    automationLogs,
    notifications,
    integrations: [],
    reports,
    auditLogs,
    userOverrides: {},
  };
}

let cachedState: DemoWorkspaceState | null = null;
const listeners = new Set<(state: DemoWorkspaceState) => void>();

export function getDemoState(): DemoWorkspaceState {
  if (cachedState) return cachedState;
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      cachedState = JSON.parse(raw) as DemoWorkspaceState;
      return cachedState;
    }
  } catch {
    // Ignore storage read errors
  }
  cachedState = createInitialDemoState();
  persistDemoState(cachedState);
  return cachedState;
}

function persistDemoState(next: DemoWorkspaceState) {
  cachedState = next;
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  listeners.forEach((fn) => fn(next));
}

export function subscribeDemoState(listener: (state: DemoWorkspaceState) => void): () => void {
  listeners.add(listener);
  listener(getDemoState());
  return () => {
    listeners.delete(listener);
  };
}

export function resetDemoSandbox(): DemoWorkspaceState {
  const fresh = createInitialDemoState();
  persistDemoState(fresh);
  return fresh;
}

export function getDemoMemberships(uid: string): UserMembership[] {
  const st = getDemoState();
  const member = st.members.find((m) => m.userId === uid);
  if (!member) return [];
  return [
    {
      userId: uid,
      workspaceId: st.workspace.id,
      workspaceName: st.workspace.name,
      role: member.role,
      isDemo: true,
      joinedAt: member.joinedAt,
      updatedAt: st.workspace.updatedAt,
    },
  ];
}

// ============================================================
// Demo Sandbox Mutation Helpers (LocalStorage Backed)
// ============================================================
function updateState(updater: (prev: DemoWorkspaceState) => DemoWorkspaceState) {
  const next = updater(getDemoState());
  persistDemoState(next);
}

function nowStamp() {
  return new Date().toISOString();
}

function matchesConditions(conditions: Automation['conditions'], payload: Record<string, unknown>): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((cond) => {
    const raw = payload[cond.field];
    const strVal = raw === undefined || raw === null ? '' : String(raw).toLowerCase();
    const target = (cond.value || '').toLowerCase();
    if (cond.operator === 'equals') return strVal === target;
    if (cond.operator === 'not_equals') return strVal !== target;
    if (cond.operator === 'contains') return strVal.includes(target);
    if (cond.operator === 'gt') return Number(raw || 0) > Number(cond.value || 0);
    if (cond.operator === 'lt') return Number(raw || 0) < Number(cond.value || 0);
    return false;
  });
}

export const demoMutations = {
  getUserPrivateInfo(uid: string): UserPrivateInfo | null {
    const acct = DEMO_ACCOUNTS.find((a) => a.uid === uid);
    const over = getDemoState().userOverrides[uid] || {};
    if (!acct) return null;
    return {
      uid,
      email: acct.email,
      phone: over.phone || '',
      timezone: over.timezone || 'America/Los_Angeles',
      theme: over.theme || 'light',
      updatedAt: over.updatedAt,
    };
  },

  updateUserProfile(
    uid: string,
    updates: { displayName?: string; jobTitle?: string; photoURL?: string; phone?: string; timezone?: string; theme?: 'light' | 'dark' | 'system' }
  ) {
    const trimmedName = updates.displayName?.trim();
    updateState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.userId === uid
          ? {
              ...m,
              displayName: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : m.displayName,
              photoURL: updates.photoURL !== undefined ? sanitizeUrl(updates.photoURL) || undefined : m.photoURL,
              updatedAt: nowStamp(),
            }
          : m
      ),
      userOverrides: {
        ...prev.userOverrides,
        [uid]: {
          ...(prev.userOverrides[uid] || {}),
          ...updates,
          displayName: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : prev.userOverrides[uid]?.displayName,
          updatedAt: nowStamp(),
        },
      },
    }));
  },

  updateWorkspaceDetails(updates: { name?: string; domain?: string; currency?: string; timezone?: string }, actor: { uid: string; name: string }) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      workspace: {
        ...prev.workspace,
        name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : prev.workspace.name,
        slug: trimmedName ? slugify(trimmedName) : prev.workspace.slug,
        domain: updates.domain !== undefined ? truncate(updates.domain.trim(), 120) : prev.workspace.domain,
        currency: updates.currency || prev.workspace.currency,
        timezone: updates.timezone || prev.workspace.timezone,
        updatedAt: nowStamp(),
      },
      auditLogs: [
        {
          id: generateId('aud'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          actorId: actor.uid,
          actorName: actor.name,
          action: 'workspace.updated',
          resourceType: 'workspace',
          resourceId: DEMO_SANDBOX_WS_ID,
          details: 'Updated demo workspace settings',
          createdAt: nowStamp(),
        },
        ...prev.auditLogs,
      ],
    }));
  },

  createContact(input: Omit<Contact, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string; name: string }): Contact {
    const id = generateId('cont');
    const payload: Contact = {
      ...input,
      id,
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: truncate(input.fullName.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
      ownerId: input.ownerId || actor.uid,
      ownerName: input.ownerName || actor.name,
      status: input.status || 'lead',
      tags: input.tags || [],
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      contacts: [payload, ...prev.contacts],
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: 'status_change',
          title: `Created contact ${payload.fullName}`,
          contactId: id,
          companyId: payload.companyId,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    this.evaluateAndRunAutomations('contact_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  },

  updateContact(contactId: string, updates: Partial<Contact>, actor: { uid: string; name: string }) {
    const trimmedFullName = updates.fullName?.trim();
    updateState((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) =>
        c.id === contactId
          ? {
              ...c,
              ...updates,
              fullName: trimmedFullName ? truncate(trimmedFullName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : c.fullName,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : c
      ),
    }));
  },

  deleteContact(contactId: string) {
    updateState((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== contactId),
    }));
  },

  createCompany(input: Omit<Company, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string; name: string }): Company {
    const id = generateId('comp');
    const payload: Company = {
      ...input,
      id,
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: truncate(input.name.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
      ownerId: input.ownerId || actor.uid,
      ownerName: input.ownerName || actor.name,
      status: input.status || 'prospect',
      tags: input.tags || [],
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      companies: [payload, ...prev.companies],
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: 'status_change',
          title: `Created company ${payload.name}`,
          companyId: id,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    this.evaluateAndRunAutomations('company_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  },

  updateCompany(
    companyId: string,
    updates: Partial<Omit<Company, 'annualRevenue'>> & { annualRevenue?: number | null },
    actor: { uid: string; name: string }
  ) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => {
        if (c.id !== companyId) return c;
        const { annualRevenue, ...rest } = updates;
        const next: Company = {
          ...c,
          ...rest,
          name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : c.name,
          updatedBy: actor.uid,
          updatedAt: nowStamp(),
        };
        if (annualRevenue === null) {
          delete next.annualRevenue;
        } else if (typeof annualRevenue === 'number' && Number.isFinite(annualRevenue) && annualRevenue >= 0) {
          next.annualRevenue = annualRevenue;
        }
        return next;
      }),
    }));
  },

  deleteCompany(companyId: string) {
    updateState((prev) => ({
      ...prev,
      companies: prev.companies.filter((c) => c.id !== companyId),
    }));
  },

  createPipeline(input: { name: string; stages: Pipeline['stages']; isDefault?: boolean }, actor: { uid: string; name: string }): Pipeline {
    const payload: Pipeline = {
      id: generateId('pipe'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: input.name,
      stages: input.stages,
      isDefault: Boolean(input.isDefault),
      createdBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, pipelines: [...prev.pipelines, payload] }));
    return payload;
  },

  updatePipeline(pipelineId: string, updates: { name?: string; stages?: Pipeline['stages']; isDefault?: boolean }) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      pipelines: prev.pipelines.map((p) =>
        p.id === pipelineId
          ? {
              ...p,
              ...updates,
              name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : p.name,
              updatedAt: nowStamp(),
            }
          : p
      ),
    }));
  },

  createDeal(input: Omit<Deal, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string; name: string }): Deal {
    const id = generateId('deal');
    const payload: Deal = {
      ...input,
      id,
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: truncate(input.name.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
      value: Math.max(0, Number(input.value) || 0),
      currency: input.currency || 'USD',
      ownerId: input.ownerId || actor.uid,
      ownerName: input.ownerName || actor.name,
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      deals: [payload, ...prev.deals],
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: 'deal_update',
          title: `Created deal ${payload.name} (${payload.stage})`,
          description: `Deal value: ${payload.currency} ${payload.value.toLocaleString()}`,
          contactId: payload.contactId,
          companyId: payload.companyId,
          dealId: id,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    this.evaluateAndRunAutomations('deal_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  },

  updateDealStage(deal: Deal, newStage: string, newProbability: number, actor: { uid: string; name: string }) {
    updateState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === deal.id
          ? { ...d, stage: newStage, probability: newProbability, updatedBy: actor.uid, updatedAt: nowStamp() }
          : d
      ),
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: 'deal_update',
          title: `Moved "${deal.name}" from ${deal.stage} to ${newStage}`,
          contactId: deal.contactId,
          companyId: deal.companyId,
          dealId: deal.id,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    this.evaluateAndRunAutomations('deal_stage_changed', { ...deal, stage: newStage, previousStage: deal.stage }, actor);
  },

  updateDeal(dealId: string, updates: Partial<Deal>, actor: { uid: string; name: string }) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? {
              ...d,
              ...updates,
              name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : d.name,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : d
      ),
    }));
  },

  deleteDeal(dealId: string) {
    updateState((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d.id !== dealId),
    }));
  },

  logActivity(input: {
    type: ActivityType;
    title: string;
    description?: string;
    contactId?: string;
    companyId?: string;
    dealId?: string;
    actorId: string;
    actorName: string;
    occurredAt?: string;
  }): Activity {
    const payload: Activity = {
      id: generateId('act'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      ...input,
      occurredAt: input.occurredAt || nowStamp(),
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      activities: [payload, ...prev.activities],
    }));
    return payload;
  },

  createTask(input: Omit<Task, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string; name: string }): Task {
    const id = generateId('task');
    const payload: Task = {
      ...input,
      id,
      workspaceId: DEMO_SANDBOX_WS_ID,
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      tasks: [payload, ...prev.tasks],
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: payload.isMeeting ? 'meeting' : 'task',
          title: `${payload.isMeeting ? 'Scheduled meeting' : 'Created task'}: ${payload.title}`,
          contactId: payload.contactId,
          companyId: payload.companyId,
          dealId: payload.dealId,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    return payload;
  },

  updateTask(task: Task, updates: Partial<Task>, actor: { uid: string; name: string }) {
    const trimmedTitle = updates.title?.trim();
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              ...updates,
              title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : t.title,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : t
      ),
    }));
    if (updates.status === 'completed' && task.status !== 'completed') {
      this.logActivity({
        type: 'task',
        title: `Completed task: ${task.title}`,
        contactId: task.contactId,
        companyId: task.companyId,
        dealId: task.dealId,
        actorId: actor.uid,
        actorName: actor.name,
      });
      this.evaluateAndRunAutomations('task_completed', { ...task, status: 'completed' }, actor);
    }
  },

  deleteTask(taskId: string) {
    updateState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
  },

  createNote(input: { title: string; content: string; contactId?: string; companyId?: string; dealId?: string; mentions?: string[] }, actor: { uid: string; name: string }): Note {
    const id = generateId('note');
    const payload: Note = {
      id,
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: input.title.trim() || 'Untitled Note',
      content: input.content,
      contactId: input.contactId,
      companyId: input.companyId,
      dealId: input.dealId,
      mentions: input.mentions || [],
      createdBy: actor.uid,
      createdByName: actor.name,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({
      ...prev,
      notes: [payload, ...prev.notes],
      activities: [
        {
          id: generateId('act'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          type: 'note',
          title: `Added note: ${payload.title}`,
          contactId: payload.contactId,
          companyId: payload.companyId,
          dealId: payload.dealId,
          actorId: actor.uid,
          actorName: actor.name,
          occurredAt: nowStamp(),
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        },
        ...prev.activities,
      ],
    }));
    return payload;
  },

  updateNote(noteId: string, updates: { title?: string; content?: string; mentions?: string[] }, actor: { uid: string; name: string }) {
    const trimmedTitle = updates.title?.trim();
    updateState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              ...updates,
              title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : n.title,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : n
      ),
    }));
  },

  deleteNote(noteId: string) {
    updateState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== noteId) }));
  },

  createComment(input: { targetType: Comment['targetType']; targetId: string; body: string; mentions?: string[] }, actor: { uid: string; name: string }): Comment {
    const payload: Comment = {
      id: generateId('cmt'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      targetType: input.targetType,
      targetId: input.targetId,
      body: input.body.trim(),
      mentions: input.mentions || [],
      authorId: actor.uid,
      authorName: actor.name,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, comments: [payload, ...prev.comments] }));
    return payload;
  },

  createCrmList(input: Omit<CrmList, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string }): CrmList {
    const payload: CrmList = {
      ...input,
      id: generateId('list'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      createdBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, lists: [payload, ...prev.lists] }));
    return payload;
  },

  updateCrmList(listId: string, updates: { name?: string; description?: string; columns?: CrmList['columns'] }) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      lists: prev.lists.map((l) =>
        l.id === listId
          ? {
              ...l,
              ...updates,
              name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : l.name,
              updatedAt: nowStamp(),
            }
          : l
      ),
    }));
  },

  duplicateCrmList(source: CrmList, actor: { uid: string }): CrmList {
    const newList = this.createCrmList(
      {
        name: `${source.name} (Copy)`,
        description: source.description,
        objectType: source.objectType,
        columns: source.columns.map((c) => ({ ...c })),
      },
      actor
    );
    updateState((prev) => {
      const cloned = prev.listRecords
        .filter((r) => r.listId === source.id)
        .map((r) => ({
          ...r,
          id: generateId('rec'),
          listId: newList.id,
          createdBy: actor.uid,
          updatedBy: actor.uid,
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
        }));
      return { ...prev, listRecords: [...cloned, ...prev.listRecords] };
    });
    return newList;
  },

  deleteCrmList(listId: string) {
    updateState((prev) => ({
      ...prev,
      lists: prev.lists.filter((l) => l.id !== listId),
      listRecords: prev.listRecords.filter((r) => r.listId !== listId),
    }));
  },

  createListRecord(input: { listId: string; title: string; values: Record<string, unknown>; linkedEntityType?: string; linkedEntityId?: string }, actor: { uid: string }): ListRecord {
    const payload: ListRecord = {
      id: generateId('rec'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      ...input,
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, listRecords: [payload, ...prev.listRecords] }));
    return payload;
  },

  updateListRecord(recordId: string, updates: { title?: string; values?: Record<string, unknown>; linkedEntityType?: string; linkedEntityId?: string }, actor: { uid: string }) {
    const trimmedTitle = updates.title?.trim();
    updateState((prev) => ({
      ...prev,
      listRecords: prev.listRecords.map((r) =>
        r.id === recordId
          ? {
              ...r,
              ...updates,
              title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : r.title,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : r
      ),
    }));
  },

  deleteListRecord(recordId: string) {
    updateState((prev) => ({ ...prev, listRecords: prev.listRecords.filter((r) => r.id !== recordId) }));
  },

  createCustomAttribute(input: Omit<CustomAttribute, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string }): CustomAttribute {
    const payload: CustomAttribute = {
      ...input,
      id: generateId('attr'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      createdBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, customAttributes: [payload, ...prev.customAttributes] }));
    return payload;
  },

  deleteCustomAttribute(attrId: string) {
    updateState((prev) => ({ ...prev, customAttributes: prev.customAttributes.filter((a) => a.id !== attrId) }));
  },

  saveView(input: Omit<SavedView, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string }): SavedView {
    const payload: SavedView = {
      ...input,
      id: generateId('view'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      createdBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, savedViews: [payload, ...prev.savedViews] }));
    return payload;
  },

  deleteSavedView(viewId: string) {
    updateState((prev) => ({ ...prev, savedViews: prev.savedViews.filter((v) => v.id !== viewId) }));
  },

  createAutomation(input: Omit<Automation, 'id' | 'workspaceId' | 'runCount' | 'lastRunAt' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string }): Automation {
    const payload: Automation = {
      ...input,
      id: generateId('auto'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      runCount: 0,
      createdBy: actor.uid,
      updatedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, automations: [payload, ...prev.automations] }));
    return payload;
  },

  updateAutomation(automationId: string, updates: Partial<Automation>, actor: { uid: string }) {
    const trimmedName = updates.name?.trim();
    updateState((prev) => ({
      ...prev,
      automations: prev.automations.map((a) =>
        a.id === automationId
          ? {
              ...a,
              ...updates,
              name: trimmedName ? truncate(trimmedName, 140) : a.name,
              updatedBy: actor.uid,
              updatedAt: nowStamp(),
            }
          : a
      ),
    }));
  },

  deleteAutomation(automationId: string) {
    updateState((prev) => ({ ...prev, automations: prev.automations.filter((a) => a.id !== automationId) }));
  },

  evaluateAndRunAutomations(trigger: AutomationTrigger, payload: Record<string, unknown>, actor: { uid: string; name: string }) {
    const state = getDemoState();
    const matching = state.automations.filter((a) => a.enabled && a.trigger === trigger);
    for (const auto of matching) {
      if (!matchesConditions(auto.conditions, payload)) {
        updateState((prev) => ({
          ...prev,
          automationLogs: [
            {
              id: generateId('alog'),
              workspaceId: DEMO_SANDBOX_WS_ID,
              automationId: auto.id,
              automationName: auto.name,
              status: 'skipped',
              triggerEvent: trigger,
              summary: `Conditions not met for ${trigger}`,
              executedBy: actor.uid,
              createdAt: nowStamp(),
            },
            ...prev.automationLogs,
          ],
        }));
        continue;
      }

      const summaries: string[] = [];
      const linkedContactId =
        typeof payload.contactId === 'string'
          ? payload.contactId
          : trigger === 'contact_created'
          ? String(payload.id || '')
          : undefined;
      const linkedCompanyId =
        typeof payload.companyId === 'string'
          ? payload.companyId
          : trigger === 'company_created'
          ? String(payload.id || '')
          : undefined;
      const linkedDealId = trigger.startsWith('deal_') ? String(payload.id || '') : undefined;

      for (const act of auto.actions) {
        if (act.type === 'create_task') {
          const title = act.params.title || `Follow up on ${String(payload.name || payload.fullName || payload.title || 'record')}`;
          this.createTask(
            {
              title,
              assigneeId: act.params.assigneeId || actor.uid,
              assigneeName: actor.name,
              contactId: linkedContactId,
              companyId: linkedCompanyId,
              dealId: linkedDealId,
              priority: (act.params.priority as Task['priority']) || 'medium',
              dueDate: isoOffset(2).slice(0, 10),
              status: 'todo',
              isMeeting: false,
            },
            actor
          );
          summaries.push(`Created task "${title}"`);
        } else if (act.type === 'create_activity') {
          const title = act.params.title || `Automation "${auto.name}" executed`;
          this.logActivity({
            type: 'status_change',
            title,
            contactId: trigger === 'contact_created' ? String(payload.id || '') : undefined,
            companyId: trigger === 'company_created' ? String(payload.id || '') : undefined,
            dealId: linkedDealId,
            actorId: actor.uid,
            actorName: actor.name,
          });
          summaries.push(`Logged activity "${title}"`);
        } else if (act.type === 'send_notification') {
          this.createNotification({
            recipientId: actor.uid,
            title: act.params.title || auto.name,
            message: act.params.message || `Triggered on ${trigger}`,
            type: 'automation',
            createdBy: actor.uid,
          });
          summaries.push('Sent workspace notification');
        } else if (act.type === 'add_tag' && act.params.tag && typeof payload.id === 'string') {
          const tag = act.params.tag;
          if (trigger === 'contact_created') {
            updateState((prev) => ({
              ...prev,
              contacts: prev.contacts.map((c) =>
                c.id === payload.id && !c.tags.includes(tag)
                  ? { ...c, tags: [...c.tags, tag].slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS), updatedBy: actor.uid, updatedAt: nowStamp() }
                  : c
              ),
            }));
            summaries.push(`Added tag "${tag}"`);
          } else if (trigger === 'company_created') {
            updateState((prev) => ({
              ...prev,
              companies: prev.companies.map((c) =>
                c.id === payload.id && !c.tags.includes(tag)
                  ? { ...c, tags: [...c.tags, tag].slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS), updatedBy: actor.uid, updatedAt: nowStamp() }
                  : c
              ),
            }));
            summaries.push(`Added tag "${tag}"`);
          }
        } else if (act.type === 'update_record' && act.params.field === 'source' && act.params.value && trigger.startsWith('deal_') && typeof payload.id === 'string') {
          this.updateDeal(payload.id, { source: truncate(act.params.value, BLUEPRINT_LIMITS.SHORT_STR_MAX) }, actor);
          summaries.push(`Updated deal source to "${act.params.value}"`);
        } else if (act.type === 'assign_owner' && act.params.ownerId && typeof payload.id === 'string') {
          const ownerPatch = { ownerId: act.params.ownerId, ownerName: act.params.ownerName || actor.name };
          if (trigger === 'contact_created') {
            this.updateContact(payload.id, ownerPatch, actor);
          } else if (trigger === 'company_created') {
            this.updateCompany(payload.id, ownerPatch, actor);
          } else if (trigger.startsWith('deal_')) {
            this.updateDeal(payload.id, ownerPatch, actor);
          }
          summaries.push(`Assigned owner ${ownerPatch.ownerName}`);
        }
      }

      updateState((prev) => ({
        ...prev,
        automations: prev.automations.map((a) =>
          a.id === auto.id ? { ...a, runCount: (a.runCount || 0) + 1, lastRunAt: nowStamp(), updatedAt: nowStamp() } : a
        ),
        automationLogs: [
          {
            id: generateId('alog'),
            workspaceId: DEMO_SANDBOX_WS_ID,
            automationId: auto.id,
            automationName: auto.name,
            status: 'success',
            triggerEvent: trigger,
            summary: summaries.join('; ') || 'Executed successfully',
            executedBy: actor.uid,
            createdAt: nowStamp(),
          },
          ...prev.automationLogs,
        ],
      }));
    }
  },

  createNotification(input: Omit<AppNotification, 'id' | 'workspaceId' | 'read' | 'createdAt'>) {
    const payload: AppNotification = {
      ...input,
      id: generateId('notif'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      read: false,
      createdAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, notifications: [payload, ...prev.notifications] }));
  },

  markNotificationRead(notificationId: string) {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    }));
  },

  createWorkspaceInvite(input: { email: string; role: WorkspaceInvite['role'] }, actor: { uid: string; name: string }): WorkspaceInvite {
    const payload: WorkspaceInvite = {
      id: generateId('inv'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      workspaceName: getDemoState().workspace.name,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      status: 'pending',
      invitedBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, invites: [payload, ...prev.invites] }));
    return payload;
  },

  updateMemberRole(memberUserId: string, role: WorkspaceRole, actor: { uid: string; name: string }) {
    updateState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.userId === memberUserId ? { ...m, role, updatedAt: nowStamp() } : m)),
      auditLogs: [
        {
          id: generateId('aud'),
          workspaceId: DEMO_SANDBOX_WS_ID,
          actorId: actor.uid,
          actorName: actor.name,
          action: 'member.role_updated',
          resourceType: 'member',
          resourceId: memberUserId,
          details: `Updated role to ${role}`,
          createdAt: nowStamp(),
        },
        ...prev.auditLogs,
      ],
    }));
  },

  removeWorkspaceMember(memberUserId: string) {
    updateState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.userId !== memberUserId),
    }));
  },

  revokeInvite(inviteId: string) {
    updateState((prev) => ({
      ...prev,
      invites: prev.invites.map((inv) => (inv.id === inviteId ? { ...inv, status: 'revoked', updatedAt: nowStamp() } : inv)),
    }));
  },

  upsertIntegrationConfig(input: {
    id?: string;
    provider: string;
    status: IntegrationConfig['status'];
    webhookUrl?: string;
    config?: Record<string, unknown>;
    lastSyncAt?: string;
    lastError?: string;
  }, actor: { uid: string; name: string }) {
    const id = input.id || slugify(input.provider);
    updateState((prev) => {
      const exists = prev.integrations.some((i) => i.id === id);
      const nextItem: IntegrationConfig = {
        id,
        workspaceId: DEMO_SANDBOX_WS_ID,
        provider: input.provider,
        status: input.status,
        webhookUrl: input.webhookUrl,
        config: input.config,
        lastSyncAt: input.lastSyncAt,
        lastError: input.lastError,
        updatedBy: actor.uid,
        createdAt: nowStamp(),
        updatedAt: nowStamp(),
      };
      return {
        ...prev,
        integrations: exists
          ? prev.integrations.map((i) => (i.id === id ? { ...i, ...nextItem } : i))
          : [nextItem, ...prev.integrations],
      };
    });
  },

  createSavedReport(input: Omit<SavedReport, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>, actor: { uid: string }): SavedReport {
    const payload: SavedReport = {
      ...input,
      id: generateId('rep'),
      workspaceId: DEMO_SANDBOX_WS_ID,
      createdBy: actor.uid,
      createdAt: nowStamp(),
      updatedAt: nowStamp(),
    };
    updateState((prev) => ({ ...prev, reports: [payload, ...prev.reports] }));
    return payload;
  },

  deleteSavedReport(reportId: string) {
    updateState((prev) => ({ ...prev, reports: prev.reports.filter((r) => r.id !== reportId) }));
  },
};
