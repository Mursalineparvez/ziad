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

export const DEMO_SANDBOX_WS_ID = 'ws_dhaka_demo_sandbox';
const DEMO_STORAGE_KEY = 'kestrel_demo_sandbox_v7';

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
    email: 'ziad.hossain@dhakacrm.com.bd',
    jobTitle: 'Founder & Workspace Owner',
    role: 'owner',
    roleSummary: 'Full access to records, team, settings, and audit logs',
    photoURL: '/assets/aistudio/image_b89b9879.png',
  },
  {
    uid: 'demo_fahad_manager',
    displayName: 'Al Fahad Bin Onick',
    email: 'fahad.onick@dhakacrm.com.bd',
    jobTitle: 'Enterprise Sales Director',
    role: 'manager',
    roleSummary: 'Manage pipeline stages, custom fields, and delete records',
    photoURL: '/assets/aistudio/image_51134552.png',
  },
  {
    uid: 'demo_masudur_member',
    displayName: 'Md. Masudur Rahman',
    email: 'masudur.rahman@dhakacrm.com.bd',
    jobTitle: 'Senior Account Executive',
    role: 'member',
    roleSummary: 'Create and update contacts, companies, deals, tasks, and notes',
    photoURL: '/assets/aistudio/image_6e48da66.png',
  },
  {
    uid: 'demo_tahmid_viewer',
    displayName: 'Tahmid Hasan',
    email: 'tahmid.hasan@dhakacrm.com.bd',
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
  const manager = DEMO_ACCOUNTS[1];
  const member = DEMO_ACCOUNTS[2];

  const workspace: Workspace = {
    id: DEMO_SANDBOX_WS_ID,
    name: 'Dhaka Demo Workspace',
    slug: 'dhaka-demo-workspace',
    domain: 'dhakacrm.com.bd',
    ownerId: owner.uid,
    isDemo: true,
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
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
      email: 'tanvir.ahmed@dhakacrm.com.bd',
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
      name: 'Padma Cloud Systems Ltd.',
      website: 'https://padmacloud.com.bd',
      industry: 'IT & Cloud Infrastructure',
      companySize: '250-500',
      annualRevenue: 480000000,
      location: 'Gulshan-2, Dhaka 1212',
      address: 'House 42, Road 71, Gulshan-2, Dhaka 1212',
      phone: '+880 1711-234567',
      email: 'hello@padmacloud.com.bd',
      description: 'Enterprise cloud hosting, DevOps automation, and managed data center platform in Bangladesh.',
      ownerId: owner.uid,
      ownerName: owner.displayName,
      status: 'customer',
      tags: ['enterprise', 'cloud', 'dhaka'],
      customAttributes: { renewal_quarter: 'Q4 2026', security_tier: 'ISO 27001' },
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-38),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'comp_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Meghna FinTech Solutions',
      website: 'https://meghnafintech.com.bd',
      industry: 'Financial Services',
      companySize: '100-250',
      annualRevenue: 220000000,
      location: 'Motijheel, Dhaka 1000',
      address: '115 Motijheel C/A, Dhaka 1000',
      phone: '+880 1819-345678',
      email: 'partnerships@meghnafintech.com.bd',
      description: 'Digital MFS merchant settlement, SME credit scoring, and corporate treasury infrastructure.',
      ownerId: manager.uid,
      ownerName: manager.displayName,
      status: 'active',
      tags: ['fintech', 'expansion'],
      customAttributes: { renewal_quarter: 'Q1 2027', security_tier: 'PCI-DSS' },
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-28),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'comp_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Chattogram Port Logistics Ltd.',
      website: 'https://ctglogistics.com.bd',
      industry: 'Supply Chain & Logistics',
      companySize: '50-100',
      annualRevenue: 115000000,
      location: 'Agrabad, Chattogram 4100',
      address: '78 Agrabad C/A, Chattogram 4100',
      phone: '+880 1912-456789',
      email: 'ops@ctglogistics.com.bd',
      description: 'Container freight forwarding, customs clearance, and nationwide fleet telemetry.',
      ownerId: member.uid,
      ownerName: member.displayName,
      status: 'prospect',
      tags: ['logistics', 'chattogram'],
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-18),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'comp_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Bengal BioLabs & Diagnostics',
      website: 'https://bengalbiolabs.com.bd',
      industry: 'Healthcare & Diagnostics',
      companySize: '500-1000',
      annualRevenue: 840000000,
      location: 'Banani, Dhaka 1213',
      address: 'Road 11, Block F, Banani, Dhaka 1213',
      phone: '+880 1614-567890',
      email: 'info@bengalbiolabs.com.bd',
      description: 'Clinical lab automation and nationwide diagnostic network data orchestration.',
      ownerId: manager.uid,
      ownerName: manager.displayName,
      status: 'partner',
      tags: ['healthcare', 'strategic'],
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-10),
      updatedAt: isoOffset(-4),
    },
  ];

  const contacts: Contact[] = [
    {
      id: 'cont_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Farhana Yasmin',
      firstName: 'Farhana',
      lastName: 'Yasmin',
      email: 'farhana.yasmin@padmacloud.com.bd',
      phone: '+880 1711-234568',
      jobTitle: 'VP of Revenue Systems',
      companyId: 'comp_demo_1',
      companyName: 'Padma Cloud Systems Ltd.',
      location: 'Gulshan-2, Dhaka',
      linkedinUrl: 'https://linkedin.com/in/farhanayasmin',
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
      fullName: 'Tariqul Alam',
      firstName: 'Tariqul',
      lastName: 'Alam',
      email: 't.alam@meghnafintech.com.bd',
      phone: '+880 1819-345679',
      jobTitle: 'Head of Institutional Partnerships',
      companyId: 'comp_demo_2',
      companyName: 'Meghna FinTech Solutions',
      location: 'Motijheel, Dhaka',
      ownerId: manager.uid,
      ownerName: manager.displayName,
      source: 'Outbound Sequence',
      status: 'active',
      tags: ['fintech', 'executive'],
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-25),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'cont_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Mahmudul Haque',
      firstName: 'Mahmudul',
      lastName: 'Haque',
      email: 'mahmudul@ctglogistics.com.bd',
      phone: '+880 1912-456790',
      jobTitle: 'Managing Director',
      companyId: 'comp_demo_3',
      companyName: 'Chattogram Port Logistics Ltd.',
      location: 'Agrabad, Chattogram',
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Founder Referral',
      status: 'prospect',
      tags: ['founder', 'logistics'],
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-15),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'cont_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Dr. Sabrina Chowdhury',
      firstName: 'Sabrina',
      lastName: 'Chowdhury',
      email: 'sabrina@bengalbiolabs.com.bd',
      phone: '+880 1614-567891',
      jobTitle: 'Chief Information Officer',
      companyId: 'comp_demo_4',
      companyName: 'Bengal BioLabs & Diagnostics',
      location: 'Banani, Dhaka',
      ownerId: manager.uid,
      ownerName: manager.displayName,
      source: 'Partner Channel',
      status: 'prospect',
      tags: ['enterprise', 'security-reviewer'],
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-9),
      updatedAt: isoOffset(-4),
    },
    {
      id: 'cont_demo_5',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Imran Hossain',
      firstName: 'Imran',
      lastName: 'Hossain',
      email: 'imran.h@padmacloud.com.bd',
      phone: '+880 1715-889900',
      jobTitle: 'Director of GTM Analytics',
      companyId: 'comp_demo_1',
      companyName: 'Padma Cloud Systems Ltd.',
      location: 'Uttara, Dhaka',
      ownerId: manager.uid,
      ownerName: manager.displayName,
      source: 'Account Expansion',
      status: 'customer',
      tags: ['technical-evaluator'],
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-7),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'cont_demo_6',
      workspaceId: DEMO_SANDBOX_WS_ID,
      fullName: 'Nabil Siddiqui',
      firstName: 'Nabil',
      lastName: 'Siddiqui',
      email: 'nabil@sylhetteaexports.com.bd',
      phone: '+880 1718-445566',
      jobTitle: 'VP Commercial Strategy',
      companyName: 'Sylhet Tea & Agro Exports',
      location: 'Zindabazar, Sylhet',
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Webinar',
      status: 'lead',
      tags: ['export', 'inbound'],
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
      name: 'Padma Cloud Nationwide Seat Expansion',
      companyId: 'comp_demo_1',
      companyName: 'Padma Cloud Systems Ltd.',
      contactId: 'cont_demo_1',
      contactName: 'Farhana Yasmin',
      value: 1450000,
      currency: 'BDT',
      pipelineId: 'pipe_demo_1',
      stage: 'Negotiation',
      probability: 85,
      expectedCloseDate: isoOffset(12).slice(0, 10),
      ownerId: owner.uid,
      ownerName: owner.displayName,
      source: 'Expansion',
      description: 'Multi-year enterprise seat expansion across Dhaka and Chattogram revenue teams.',
      createdBy: owner.uid,
      updatedBy: owner.uid,
      createdAt: isoOffset(-22),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'deal_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Meghna FinTech Merchant CRM Rollout',
      companyId: 'comp_demo_2',
      companyName: 'Meghna FinTech Solutions',
      contactId: 'cont_demo_2',
      contactName: 'Tariqul Alam',
      value: 780000,
      currency: 'BDT',
      pipelineId: 'pipe_demo_1',
      stage: 'Proposal Sent',
      probability: 65,
      expectedCloseDate: isoOffset(26).slice(0, 10),
      ownerId: manager.uid,
      ownerName: manager.displayName,
      source: 'Outbound',
      description: 'Institutional merchant onboarding deployment with custom compliance lists.',
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-16),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'deal_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Chattogram Port Fleet Sales Hub',
      companyId: 'comp_demo_3',
      companyName: 'Chattogram Port Logistics Ltd.',
      contactId: 'cont_demo_3',
      contactName: 'Mahmudul Haque',
      value: 520000,
      currency: 'BDT',
      pipelineId: 'pipe_demo_1',
      stage: 'Meeting Scheduled',
      probability: 45,
      expectedCloseDate: isoOffset(38).slice(0, 10),
      ownerId: member.uid,
      ownerName: member.displayName,
      source: 'Referral',
      description: 'Commercial pipeline setup for 40 account executives across Chattogram & Dhaka.',
      createdBy: member.uid,
      updatedBy: member.uid,
      createdAt: isoOffset(-12),
      updatedAt: isoOffset(-3),
    },
    {
      id: 'deal_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Padma Cloud Initial Platform License',
      companyId: 'comp_demo_1',
      companyName: 'Padma Cloud Systems Ltd.',
      contactId: 'cont_demo_1',
      contactName: 'Farhana Yasmin',
      value: 960000,
      currency: 'BDT',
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
      name: 'Bengal BioLabs Diagnostic CRM',
      companyId: 'comp_demo_4',
      companyName: 'Bengal BioLabs & Diagnostics',
      contactId: 'cont_demo_4',
      contactName: 'Dr. Sabrina Chowdhury',
      value: 1180000,
      currency: 'BDT',
      pipelineId: 'pipe_demo_1',
      stage: 'Qualified',
      probability: 25,
      expectedCloseDate: isoOffset(55).slice(0, 10),
      ownerId: manager.uid,
      ownerName: manager.displayName,
      source: 'Partner',
      description: 'Enterprise healthcare partner lifecycle tracking across 64 districts.',
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-8),
      updatedAt: isoOffset(-4),
    },
    {
      id: 'deal_demo_6',
      workspaceId: DEMO_SANDBOX_WS_ID,
      name: 'Sylhet Agro Exports Discovery',
      contactId: 'cont_demo_6',
      contactName: 'Nabil Siddiqui',
      value: 340000,
      currency: 'BDT',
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
      name: 'Q4 Strategic Accounts (BD)',
      description: 'High-priority Bangladesh enterprise accounts tracked with custom scoring and launch readiness.',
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
      name: 'Enterprise Compliance Reviews',
      description: 'ISO 27001, Bangladesh Bank, and procurement sign-off tracking for active deals.',
      objectType: 'deals',
      columns: [
        { id: 'col_stage', key: 'reviewStage', label: 'Review Stage', type: 'single_select', width: 150, options: ['Intake', 'Legal Review', 'Approved'] },
        { id: 'col_owner', key: 'reviewer', label: 'Owner', type: 'person', width: 160 },
        { id: 'col_notes', key: 'notes', label: 'Blockers / Notes', type: 'text', width: 220 },
      ],
      createdBy: manager.uid,
      createdAt: isoOffset(-12),
      updatedAt: isoOffset(-2),
    },
  ];

  const listRecords: ListRecord[] = [
    {
      id: 'rec_demo_1',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_1',
      title: 'Padma Cloud Systems — Nationwide Rollout',
      values: {
        tier: 'Strategic',
        arrPotential: 1450000,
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
      title: 'Meghna FinTech — Merchant Pilot',
      values: {
        tier: 'Tier 1',
        arrPotential: 780000,
        champion: manager.displayName,
        targetDate: isoOffset(26).slice(0, 10),
        securityCleared: false,
      },
      linkedEntityType: 'company',
      linkedEntityId: 'comp_demo_2',
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-14),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'rec_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      listId: 'list_demo_1',
      title: 'Bengal BioLabs — Lab Integration',
      values: {
        tier: 'Strategic',
        arrPotential: 1180000,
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
      title: 'Padma Cloud MSA Addendum & DPA',
      values: {
        reviewStage: 'Legal Review',
        reviewer: owner.displayName,
        notes: 'Redlines returned to Farhana Yasmin; awaiting final signature in Gulshan.',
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
      title: 'Send revised MSA to Farhana Yasmin',
      description: 'Confirm ISO 27001 addendum and BDT seat pricing schedule.',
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
      title: 'Architecture Alignment Call with Chattogram Port Logistics',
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
      title: 'Meghna FinTech Pricing Proposal Q&A',
      description: 'Review merchant onboarding timeline with Tariqul Alam in Motijheel.',
      assigneeId: manager.uid,
      assigneeName: manager.displayName,
      contactId: 'cont_demo_2',
      companyId: 'comp_demo_2',
      dealId: 'deal_demo_2',
      priority: 'high',
      dueDate: isoOffset(0).slice(0, 10),
      status: 'todo',
      isMeeting: true,
      meetingStart: isoOffset(0, '11:00'),
      meetingEnd: isoOffset(0, '11:30'),
      createdBy: manager.uid,
      updatedBy: manager.uid,
      createdAt: isoOffset(-4),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'task_demo_4',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Prepare Bengal BioLabs security packet',
      description: 'Share ISO 27001 report and local Dhaka data residency summary.',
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
      title: 'Qualify Sylhet Tea & Agro inbound lead',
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
      title: 'Executive alignment review with Farhana Yasmin',
      description: 'Confirmed 120 additional seats and Q4 rollout target in Dhaka.',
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
      title: 'Sent commercial proposal to Tariqul Alam',
      description: 'Shared annual BDT pricing deck and compliance packet.',
      contactId: 'cont_demo_2',
      companyId: 'comp_demo_2',
      dealId: 'deal_demo_2',
      actorId: manager.uid,
      actorName: manager.displayName,
      occurredAt: isoOffset(-2),
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-2),
    },
    {
      id: 'act_demo_3',
      workspaceId: DEMO_SANDBOX_WS_ID,
      type: 'call',
      title: 'Discovery call with Mahmudul Haque (Chattogram Port Logistics)',
      description: 'Mapped current spreadsheet workflow and port fleet CRM goals.',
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
      title: 'Moved "Padma Cloud Nationwide Seat Expansion" to Negotiation',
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
      title: 'Padma Cloud Q4 Expansion Playbook',
      content: 'Farhana Yasmin confirmed budget approval from Finance in Gulshan-2. Key requirement is SSO + role-based field permissions before December rollout. @Al Fahad Bin Onick reviewing enterprise pricing tier.',
      contactId: 'cont_demo_1',
      companyId: 'comp_demo_1',
      dealId: 'deal_demo_1',
      mentions: [manager.uid],
      createdBy: owner.uid,
      createdByName: owner.displayName,
      updatedBy: owner.uid,
      createdAt: isoOffset(-2),
      updatedAt: isoOffset(-1),
    },
    {
      id: 'note_demo_2',
      workspaceId: DEMO_SANDBOX_WS_ID,
      title: 'Chattogram Port Discovery Takeaways',
      content: 'Team wants custom list views for freight agent onboarding and automated follow-up tasks when deals move to Proposal Sent.',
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
      authorId: manager.uid,
      authorName: manager.displayName,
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
      options: ['ISO 27001', 'PCI-DSS', 'Standard'],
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
      description: 'Creates a high-priority follow-up task and logs activity whenever a deal > ৳5,00,000 is created.',
      enabled: true,
      trigger: 'deal_created',
      conditions: [{ field: 'value', operator: 'gt', value: '500000' }],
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
      createdBy: manager.uid,
      updatedBy: manager.uid,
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
    title: 'Welcome to Dhaka Demo Workspace',
    message: `Signed in as ${acct.displayName} (${acct.role.toUpperCase()}). Explore Bangladesh contacts, deals in BDT, custom lists, and automations.`,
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
      name: '6-Month Revenue & Forecast (BDT)',
      metric: 'revenue',
      chartType: 'area',
      dateRange: '12m',
      createdBy: manager.uid,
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
      details: 'Initialized Dhaka Demo Workspace with 4 role personas',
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
      details: 'Invited tanvir.ahmed@dhakacrm.com.bd as member',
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
      timezone: over.timezone || 'Asia/Dhaka',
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
      currency: input.currency || 'BDT',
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
