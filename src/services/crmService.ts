import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { generateId, sanitizeUrl, slugify, toDate, truncate } from '@/src/lib/utils';
import {
  demoMutations,
  isDemoUserId,
  isDemoWorkspaceId,
} from '@/src/services/demoStore';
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

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as T;
}

function wsCol(workspaceId: string, colName: string) {
  return collection(db, 'workspaces', workspaceId, colName);
}

function wsDoc(workspaceId: string, colName: string, id: string) {
  return doc(db, 'workspaces', workspaceId, colName, id);
}

// ============================================================
// User Profile & Workspace Onboarding
// ============================================================
export async function syncUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}): Promise<UserProfile> {
  const userRef = doc(db, 'users', params.uid);
  const privateRef = doc(db, 'users', params.uid, 'private', 'info');
  try {
    const existingSnap = await getDoc(userRef);
    const safeName = truncate(params.displayName.trim() || params.email.split('@')[0] || 'User', BLUEPRINT_LIMITS.NAME_MAX);
    const safePhoto = params.photoURL ? truncate(sanitizeUrl(params.photoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined;

    if (!existingSnap.exists()) {
      const profile: UserProfile = stripUndefined({
        uid: params.uid,
        displayName: safeName,
        photoURL: safePhoto || undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const privateInfo: UserPrivateInfo = {
        uid: params.uid,
        email: truncate(params.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        theme: 'light',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, profile);
      await setDoc(privateRef, privateInfo);
      return profile;
    }

    return existingSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function getUserPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  if (isDemoUserId(uid)) return demoMutations.getUserPrivateInfo(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName?: string; jobTitle?: string; photoURL?: string; phone?: string; timezone?: string; theme?: 'light' | 'dark' | 'system'; defaultWorkspaceId?: string },
  currentEmail: string
) {
  if (isDemoUserId(uid)) {
    demoMutations.updateUserProfile(uid, updates);
    return;
  }
  try {
    const userRef = doc(db, 'users', uid);
    const trimmedDisplayName = updates.displayName?.trim();
    const publicPatch = stripUndefined({
      displayName: trimmedDisplayName ? truncate(trimmedDisplayName, BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      jobTitle: updates.jobTitle !== undefined ? truncate(updates.jobTitle.trim(), BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      photoURL: updates.photoURL !== undefined ? truncate(sanitizeUrl(updates.photoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
      defaultWorkspaceId: updates.defaultWorkspaceId,
      updatedAt: serverTimestamp(),
    });
    if (Object.keys(publicPatch).length > 1) {
      await updateDoc(userRef, publicPatch);
    }

    if (updates.phone !== undefined || updates.timezone !== undefined || updates.theme !== undefined) {
      const privateRef = doc(db, 'users', uid, 'private', 'info');
      await updateDoc(
        privateRef,
        stripUndefined({
          email: truncate(currentEmail, BLUEPRINT_LIMITS.EMAIL_MAX),
          phone: updates.phone !== undefined ? truncate(updates.phone.trim(), BLUEPRINT_LIMITS.PHONE_MAX) : undefined,
          timezone: updates.timezone !== undefined ? truncate(updates.timezone, 64) : undefined,
          theme: updates.theme,
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export function subscribeUserMemberships(uid: string, onData: (memberships: UserMembership[]) => void): Unsubscribe {
  const q = query(
    collection(db, 'users', uid, 'memberships'),
    where('userId', '==', uid),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as UserMembership));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/memberships`)
  );
}

export async function createWorkspace(params: {
  name: string;
  domain?: string;
  currency?: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhotoURL?: string;
  isDemo?: boolean;
}): Promise<Workspace> {
  const workspaceId = generateId('ws');
  const pipelineId = generateId('pipe');
  const safeName = truncate(params.name.trim() || 'New Workspace', BLUEPRINT_LIMITS.NAME_MAX);
  const batch = writeBatch(db);

  const wsData: Workspace = stripUndefined({
    id: workspaceId,
    name: safeName,
    slug: slugify(safeName),
    domain: params.domain ? truncate(params.domain.trim(), 120) : undefined,
    ownerId: params.ownerId,
    isDemo: Boolean(params.isDemo),
    currency: params.currency || 'BDT',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const memberData: WorkspaceMember = stripUndefined({
    userId: params.ownerId,
    workspaceId,
    displayName: truncate(params.ownerName || 'Workspace Owner', BLUEPRINT_LIMITS.NAME_MAX),
    email: truncate(params.ownerEmail, BLUEPRINT_LIMITS.EMAIL_MAX),
    photoURL: params.ownerPhotoURL ? truncate(sanitizeUrl(params.ownerPhotoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
    role: 'owner' as const,
    status: 'active' as const,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const membershipData: UserMembership = {
    userId: params.ownerId,
    workspaceId,
    workspaceName: safeName,
    role: 'owner',
    isDemo: Boolean(params.isDemo),
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(doc(db, 'workspaces', workspaceId), wsData);
  batch.set(wsDoc(workspaceId, 'members', params.ownerId), memberData);
  batch.set(doc(db, 'users', params.ownerId, 'memberships', workspaceId), membershipData);

  try {
    await batch.commit();

    // Create default pipeline after workspace + owner member exist
    const pipelineData: Pipeline = {
      id: pipelineId,
      workspaceId,
      name: 'Enterprise Sales Pipeline',
      stages: DEFAULT_PIPELINE_STAGES,
      isDefault: true,
      createdBy: params.ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(wsDoc(workspaceId, 'pipelines', pipelineId), pipelineData);

    await recordAuditLog(workspaceId, {
      actorId: params.ownerId,
      actorName: params.ownerName,
      action: 'workspace.created',
      resourceType: 'workspace',
      resourceId: workspaceId,
      details: `Created workspace "${safeName}"`,
    });

    return wsData;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}`);
  }
}

export async function updateWorkspaceDetails(
  workspaceId: string,
  updates: { name?: string; domain?: string; currency?: string; timezone?: string },
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateWorkspaceDetails(updates, actor);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    const patch = stripUndefined({
      name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      slug: trimmedName ? slugify(trimmedName) : undefined,
      domain: updates.domain !== undefined ? truncate(updates.domain.trim(), 120) : undefined,
      currency: updates.currency,
      timezone: updates.timezone,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'workspaces', workspaceId), patch);
    if (trimmedName) {
      const memRef = doc(db, 'users', actor.uid, 'memberships', workspaceId);
      const memSnap = await getDoc(memRef);
      if (memSnap.exists()) {
        await updateDoc(memRef, {
          workspaceName: truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await recordAuditLog(workspaceId, {
      actorId: actor.uid,
      actorName: actor.name,
      action: 'workspace.updated',
      resourceType: 'workspace',
      resourceId: workspaceId,
      details: `Updated workspace settings`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}`);
  }
}

// ============================================================
// Clearly Identifiable Demo Workspace Seeding (Explicit Action)
// ============================================================
export async function createDemoWorkspace(params: {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
}): Promise<Workspace> {
  const ws = await createWorkspace({
    name: 'Dhaka Demo Workspace',
    domain: 'dhaka-demo.kestrelcrm.com.bd',
    currency: 'BDT',
    ownerId: params.uid,
    ownerName: params.name,
    ownerEmail: params.email,
    ownerPhotoURL: params.photoURL,
    isDemo: true,
  });

  const wsId = ws.id;
  const pipeSnap = await getDocs(
    query(wsCol(wsId, 'pipelines'), where('workspaceId', '==', wsId), limit(1))
  );
  const pipelineId = pipeSnap.docs[0]?.id || generateId('pipe');

  const batch = writeBatch(db);

  const comp1Id = generateId('comp');
  const comp2Id = generateId('comp');
  const comp3Id = generateId('comp');

  const companies: Company[] = [
    {
      id: comp1Id,
      workspaceId: wsId,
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
      ownerId: params.uid,
      ownerName: params.name,
      status: 'customer',
      tags: ['enterprise', 'cloud', 'dhaka'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: comp2Id,
      workspaceId: wsId,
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
      ownerId: params.uid,
      ownerName: params.name,
      status: 'active',
      tags: ['fintech', 'expansion'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: comp3Id,
      workspaceId: wsId,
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
      ownerId: params.uid,
      ownerName: params.name,
      status: 'prospect',
      tags: ['logistics', 'chattogram'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  companies.forEach((c) => batch.set(wsDoc(wsId, 'companies', c.id), c));

  const c1Id = generateId('cont');
  const c2Id = generateId('cont');
  const c3Id = generateId('cont');

  const contacts: Contact[] = [
    {
      id: c1Id,
      workspaceId: wsId,
      fullName: 'Farhana Yasmin',
      firstName: 'Farhana',
      lastName: 'Yasmin',
      email: 'farhana.yasmin@padmacloud.com.bd',
      phone: '+880 1711-234568',
      jobTitle: 'VP of Revenue Operations',
      companyId: comp1Id,
      companyName: 'Padma Cloud Systems Ltd.',
      location: 'Gulshan-2, Dhaka',
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Inbound Demo',
      status: 'customer',
      tags: ['decision-maker', 'champion'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: c2Id,
      workspaceId: wsId,
      fullName: 'Tariqul Alam',
      firstName: 'Tariqul',
      lastName: 'Alam',
      email: 't.alam@meghnafintech.com.bd',
      phone: '+880 1819-345679',
      jobTitle: 'Head of Partnerships',
      companyId: comp2Id,
      companyName: 'Meghna FinTech Solutions',
      location: 'Motijheel, Dhaka',
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Outbound Sequence',
      status: 'active',
      tags: ['fintech', 'executive'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: c3Id,
      workspaceId: wsId,
      fullName: 'Mahmudul Haque',
      firstName: 'Mahmudul',
      lastName: 'Haque',
      email: 'mahmudul@ctglogistics.com.bd',
      phone: '+880 1912-456790',
      jobTitle: 'Managing Director',
      companyId: comp3Id,
      companyName: 'Chattogram Port Logistics Ltd.',
      location: 'Agrabad, Chattogram',
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Founder Referral',
      status: 'prospect',
      tags: ['founder', 'logistics'],
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  contacts.forEach((c) => batch.set(wsDoc(wsId, 'contacts', c.id), c));

  const d1Id = generateId('deal');
  const d2Id = generateId('deal');
  const d3Id = generateId('deal');
  const d4Id = generateId('deal');

  const deals: Deal[] = [
    {
      id: d1Id,
      workspaceId: wsId,
      name: 'Padma Cloud Nationwide Seat Expansion',
      companyId: comp1Id,
      companyName: 'Padma Cloud Systems Ltd.',
      contactId: c1Id,
      contactName: 'Farhana Yasmin',
      value: 1450000,
      currency: 'BDT',
      pipelineId,
      stage: 'Negotiation',
      probability: 85,
      expectedCloseDate: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Expansion',
      description: 'Multi-year enterprise seat expansion across Dhaka and Chattogram GTM teams.',
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: d2Id,
      workspaceId: wsId,
      name: 'Meghna FinTech Merchant CRM Rollout',
      companyId: comp2Id,
      companyName: 'Meghna FinTech Solutions',
      contactId: c2Id,
      contactName: 'Tariqul Alam',
      value: 780000,
      currency: 'BDT',
      pipelineId,
      stage: 'Proposal Sent',
      probability: 65,
      expectedCloseDate: new Date(Date.now() + 28 * 86400_000).toISOString().slice(0, 10),
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Outbound',
      description: 'Full institutional merchant partnerships CRM deployment.',
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: d3Id,
      workspaceId: wsId,
      name: 'Chattogram Port Fleet Sales Hub',
      companyId: comp3Id,
      companyName: 'Chattogram Port Logistics Ltd.',
      contactId: c3Id,
      contactName: 'Mahmudul Haque',
      value: 520000,
      currency: 'BDT',
      pipelineId,
      stage: 'Meeting Scheduled',
      probability: 45,
      expectedCloseDate: new Date(Date.now() + 45 * 86400_000).toISOString().slice(0, 10),
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Referral',
      description: 'Initial commercial sales pipeline setup for 40 account executives.',
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: d4Id,
      workspaceId: wsId,
      name: 'Padma Cloud Initial Platform License',
      companyId: comp1Id,
      companyName: 'Padma Cloud Systems Ltd.',
      contactId: c1Id,
      contactName: 'Farhana Yasmin',
      value: 960000,
      currency: 'BDT',
      pipelineId,
      stage: 'Won',
      probability: 100,
      expectedCloseDate: new Date(Date.now() - 10 * 86400_000).toISOString().slice(0, 10),
      ownerId: params.uid,
      ownerName: params.name,
      source: 'Inbound',
      description: 'Initial annual agreement closed.',
      createdBy: params.uid,
      updatedBy: params.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  deals.forEach((d) => batch.set(wsDoc(wsId, 'deals', d.id), d));

  const listId = generateId('list');
  const demoList: CrmList = {
    id: listId,
    workspaceId: wsId,
    name: 'Q4 Strategic Accounts (BD)',
    description: 'High-priority Bangladesh enterprise accounts tracked with custom scoring and next steps.',
    objectType: 'custom',
    columns: [
      { id: 'col_tier', key: 'tier', label: 'Account Tier', type: 'single_select', width: 150, options: ['Tier 1', 'Tier 2', 'Strategic'] },
      { id: 'col_arr', key: 'arrPotential', label: 'ARR Potential', type: 'currency', width: 140 },
      { id: 'col_champion', key: 'champion', label: 'Executive Sponsor', type: 'text', width: 180 },
      { id: 'col_target', key: 'targetDate', label: 'Target Launch', type: 'date', width: 140 },
      { id: 'col_sec', key: 'securityReview', label: 'Security Cleared', type: 'checkbox', width: 140 },
    ],
    createdBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(wsDoc(wsId, 'lists', listId), demoList);

  const rec1: ListRecord = {
    id: generateId('rec'),
    workspaceId: wsId,
    listId,
    title: 'Padma Cloud Systems — Nationwide Rollout',
    values: { tier: 'Strategic', arrPotential: 1450000, champion: 'Farhana Yasmin', targetDate: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10), securityReview: true },
    linkedEntityType: 'company',
    linkedEntityId: comp1Id,
    createdBy: params.uid,
    updatedBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const rec2: ListRecord = {
    id: generateId('rec'),
    workspaceId: wsId,
    listId,
    title: 'Meghna FinTech — Compliance Pilot',
    values: { tier: 'Tier 1', arrPotential: 780000, champion: 'Tariqul Alam', targetDate: new Date(Date.now() + 28 * 86400_000).toISOString().slice(0, 10), securityReview: false },
    linkedEntityType: 'company',
    linkedEntityId: comp2Id,
    createdBy: params.uid,
    updatedBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(wsDoc(wsId, 'listRecords', rec1.id), rec1);
  batch.set(wsDoc(wsId, 'listRecords', rec2.id), rec2);

  const task1: Task = {
    id: generateId('task'),
    workspaceId: wsId,
    title: 'Send revised MSA to Farhana Yasmin',
    description: 'Confirm ISO 27001 addendum and BDT seat pricing schedule.',
    assigneeId: params.uid,
    assigneeName: params.name,
    contactId: c1Id,
    companyId: comp1Id,
    dealId: d1Id,
    priority: 'high',
    dueDate: new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10),
    status: 'in_progress',
    isMeeting: false,
    createdBy: params.uid,
    updatedBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const task2: Task = {
    id: generateId('task'),
    workspaceId: wsId,
    title: 'Architecture Alignment Call with Chattogram Port Logistics',
    description: 'Technical walkthrough of custom object lists and pipeline automation.',
    assigneeId: params.uid,
    assigneeName: params.name,
    contactId: c3Id,
    companyId: comp3Id,
    dealId: d3Id,
    priority: 'medium',
    dueDate: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
    status: 'todo',
    isMeeting: true,
    meetingStart: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10) + 'T14:00',
    meetingEnd: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10) + 'T14:45',
    createdBy: params.uid,
    updatedBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(wsDoc(wsId, 'tasks', task1.id), task1);
  batch.set(wsDoc(wsId, 'tasks', task2.id), task2);

  const act1: Activity = {
    id: generateId('act'),
    workspaceId: wsId,
    type: 'meeting',
    title: 'Executive alignment review with Farhana Yasmin',
    description: 'Reviewed Q4 expansion timeline and confirmed 120 additional licenses in Dhaka.',
    contactId: c1Id,
    companyId: comp1Id,
    dealId: d1Id,
    actorId: params.uid,
    actorName: params.name,
    occurredAt: new Date(Date.now() - 86400_000).toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const act2: Activity = {
    id: generateId('act'),
    workspaceId: wsId,
    type: 'email',
    title: 'Sent commercial proposal to Tariqul Alam',
    description: 'Shared annual BDT pricing deck and compliance packet.',
    contactId: c2Id,
    companyId: comp2Id,
    dealId: d2Id,
    actorId: params.uid,
    actorName: params.name,
    occurredAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(wsDoc(wsId, 'activities', act1.id), act1);
  batch.set(wsDoc(wsId, 'activities', act2.id), act2);

  const auto1: Automation = {
    id: generateId('auto'),
    workspaceId: wsId,
    name: 'High-Value Deal Follow-up Task',
    description: 'Automatically creates a security & exec review task when a deal >= ৳5,00,000 is created.',
    enabled: true,
    trigger: 'deal_created',
    conditions: [{ field: 'value', operator: 'gt', value: '499999' }],
    actions: [
      { type: 'create_task', params: { title: 'Schedule Executive & Security Review', priority: 'high' } },
      { type: 'create_activity', params: { title: 'Automated enterprise playbook triggered' } },
    ],
    runCount: 1,
    lastRunAt: new Date().toISOString(),
    createdBy: params.uid,
    updatedBy: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(wsDoc(wsId, 'automations', auto1.id), auto1);

  try {
    await batch.commit();
    return ws;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${wsId}/demo`);
  }
}

// ============================================================
// Generic Workspace Real-Time Subscription Helper
// ============================================================
function getSortTimestamp(item: unknown, field: string): number {
  if (!item || typeof item !== 'object') return 0;
  const val = (item as Record<string, unknown>)[field];
  if (!val) return 0;
  const parsed = toDate(val);
  if (parsed) return parsed.getTime();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'seconds' in val && typeof (val as { seconds: unknown }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return 0;
}

export function subscribeWorkspaceCollection<T>(
  workspaceId: string,
  collectionName: string,
  onData: (items: T[]) => void,
  maxItems = 150,
  orderField = 'updatedAt'
): Unsubscribe {
  const fetchLimit = Math.max(maxItems, 250);
  const q = query(
    wsCol(workspaceId, collectionName),
    where('workspaceId', '==', workspaceId),
    limit(fetchLimit)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as T)
        .sort((a, b) => getSortTimestamp(b, orderField) - getSortTimestamp(a, orderField))
        .slice(0, maxItems);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `workspaces/${workspaceId}/${collectionName}`);
    }
  );
}

// ============================================================
// Contacts
// ============================================================
export async function createContact(
  workspaceId: string,
  input: Omit<Contact, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; name: string }
): Promise<Contact> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createContact(input, actor);
  const id = generateId('cont');
  const payload: Contact = stripUndefined({
    id,
    workspaceId,
    fullName: truncate(input.fullName.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
    firstName: input.firstName ? truncate(input.firstName.trim(), 80) : undefined,
    lastName: input.lastName ? truncate(input.lastName.trim(), 80) : undefined,
    photoURL: input.photoURL ? truncate(sanitizeUrl(input.photoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
    email: input.email ? truncate(input.email.trim(), BLUEPRINT_LIMITS.EMAIL_MAX) : undefined,
    phone: input.phone ? truncate(input.phone.trim(), BLUEPRINT_LIMITS.PHONE_MAX) : undefined,
    jobTitle: input.jobTitle ? truncate(input.jobTitle.trim(), BLUEPRINT_LIMITS.NAME_MAX) : undefined,
    companyId: input.companyId || undefined,
    companyName: input.companyName ? truncate(input.companyName.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
    location: input.location ? truncate(input.location.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
    website: input.website ? truncate(sanitizeUrl(input.website), BLUEPRINT_LIMITS.URL_MAX) : undefined,
    linkedinUrl: input.linkedinUrl ? truncate(sanitizeUrl(input.linkedinUrl), BLUEPRINT_LIMITS.URL_MAX) : undefined,
    ownerId: input.ownerId || actor.uid,
    ownerName: truncate(input.ownerName || actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    source: input.source ? truncate(input.source.trim(), BLUEPRINT_LIMITS.SHORT_STR_MAX) : undefined,
    status: input.status || 'lead',
    tags: (input.tags || []).slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS).map((t) => truncate(String(t), 40)),
    customAttributes: input.customAttributes || undefined,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'contacts', id), payload);
    await logActivity(workspaceId, {
      type: 'status_change',
      title: `Created contact ${payload.fullName}`,
      contactId: id,
      companyId: payload.companyId,
      actorId: actor.uid,
      actorName: actor.name,
    });
    await evaluateAndRunAutomations(workspaceId, 'contact_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/contacts/${id}`);
  }
}

export async function updateContact(
  workspaceId: string,
  contactId: string,
  updates: Partial<Contact>,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateContact(contactId, updates, actor);
    return;
  }
  try {
    const trimmedFullName = updates.fullName?.trim();
    const trimmedOwnerName = updates.ownerName?.trim();
    const patch = stripUndefined({
      fullName: trimmedFullName ? truncate(trimmedFullName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      firstName: updates.firstName !== undefined ? truncate(updates.firstName.trim(), 80) : undefined,
      lastName: updates.lastName !== undefined ? truncate(updates.lastName.trim(), 80) : undefined,
      photoURL: updates.photoURL !== undefined ? truncate(sanitizeUrl(updates.photoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
      email: updates.email !== undefined ? truncate(updates.email.trim(), BLUEPRINT_LIMITS.EMAIL_MAX) : undefined,
      phone: updates.phone !== undefined ? truncate(updates.phone.trim(), BLUEPRINT_LIMITS.PHONE_MAX) : undefined,
      jobTitle: updates.jobTitle !== undefined ? truncate(updates.jobTitle.trim(), BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      companyId: updates.companyId,
      companyName: updates.companyName !== undefined ? truncate(updates.companyName.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      location: updates.location !== undefined ? truncate(updates.location.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      website: updates.website !== undefined ? truncate(sanitizeUrl(updates.website), BLUEPRINT_LIMITS.URL_MAX) : undefined,
      linkedinUrl: updates.linkedinUrl !== undefined ? truncate(sanitizeUrl(updates.linkedinUrl), BLUEPRINT_LIMITS.URL_MAX) : undefined,
      ownerId: updates.ownerId,
      ownerName: trimmedOwnerName ? truncate(trimmedOwnerName, BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      source: updates.source !== undefined ? truncate(updates.source.trim(), BLUEPRINT_LIMITS.SHORT_STR_MAX) : undefined,
      status: updates.status,
      tags: updates.tags !== undefined ? updates.tags.slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS) : undefined,
      customAttributes: updates.customAttributes,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(wsDoc(workspaceId, 'contacts', contactId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/contacts/${contactId}`);
  }
}

export async function deleteContact(workspaceId: string, contactId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteContact(contactId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/contacts/${contactId}`);
  }
}

// ============================================================
// Companies
// ============================================================
export async function createCompany(
  workspaceId: string,
  input: Omit<Company, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; name: string }
): Promise<Company> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createCompany(input, actor);
  const id = generateId('comp');
  const payload: Company = stripUndefined({
    id,
    workspaceId,
    name: truncate(input.name.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
    logoURL: input.logoURL ? truncate(sanitizeUrl(input.logoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
    website: input.website ? truncate(sanitizeUrl(input.website), BLUEPRINT_LIMITS.URL_MAX) : undefined,
    industry: input.industry ? truncate(input.industry.trim(), BLUEPRINT_LIMITS.NAME_MAX) : undefined,
    companySize: input.companySize ? truncate(input.companySize.trim(), 40) : undefined,
    annualRevenue: typeof input.annualRevenue === 'number' && input.annualRevenue >= 0 ? input.annualRevenue : undefined,
    location: input.location ? truncate(input.location.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
    address: input.address ? truncate(input.address.trim(), BLUEPRINT_LIMITS.URL_MAX) : undefined,
    phone: input.phone ? truncate(input.phone.trim(), BLUEPRINT_LIMITS.PHONE_MAX) : undefined,
    email: input.email ? truncate(input.email.trim(), BLUEPRINT_LIMITS.EMAIL_MAX) : undefined,
    linkedinUrl: input.linkedinUrl ? truncate(sanitizeUrl(input.linkedinUrl), BLUEPRINT_LIMITS.URL_MAX) : undefined,
    description: input.description ? truncate(input.description.trim(), BLUEPRINT_LIMITS.DESC_MAX) : undefined,
    ownerId: input.ownerId || actor.uid,
    ownerName: truncate(input.ownerName || actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    status: input.status || 'prospect',
    tags: (input.tags || []).slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS),
    customAttributes: input.customAttributes || undefined,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'companies', id), payload);
    await logActivity(workspaceId, {
      type: 'status_change',
      title: `Created company ${payload.name}`,
      companyId: id,
      actorId: actor.uid,
      actorName: actor.name,
    });
    await evaluateAndRunAutomations(workspaceId, 'company_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/companies/${id}`);
  }
}

export async function updateCompany(
  workspaceId: string,
  companyId: string,
  updates: Partial<Omit<Company, 'annualRevenue'>> & { annualRevenue?: number | null },
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateCompany(companyId, updates, actor);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    const annualRevenuePatch =
      updates.annualRevenue === null
        ? deleteField()
        : typeof updates.annualRevenue === 'number' && Number.isFinite(updates.annualRevenue) && updates.annualRevenue >= 0
        ? updates.annualRevenue
        : undefined;
    const patch = stripUndefined({
      name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      logoURL: updates.logoURL !== undefined ? truncate(sanitizeUrl(updates.logoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
      website: updates.website !== undefined ? truncate(sanitizeUrl(updates.website), BLUEPRINT_LIMITS.URL_MAX) : undefined,
      industry: updates.industry !== undefined ? truncate(updates.industry.trim(), BLUEPRINT_LIMITS.NAME_MAX) : undefined,
      companySize: updates.companySize !== undefined ? truncate(updates.companySize.trim(), 40) : undefined,
      annualRevenue: annualRevenuePatch,
      location: updates.location !== undefined ? truncate(updates.location.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      address: updates.address !== undefined ? truncate(updates.address.trim(), BLUEPRINT_LIMITS.URL_MAX) : undefined,
      phone: updates.phone !== undefined ? truncate(updates.phone.trim(), BLUEPRINT_LIMITS.PHONE_MAX) : undefined,
      email: updates.email !== undefined ? truncate(updates.email.trim(), BLUEPRINT_LIMITS.EMAIL_MAX) : undefined,
      linkedinUrl: updates.linkedinUrl !== undefined ? truncate(sanitizeUrl(updates.linkedinUrl), BLUEPRINT_LIMITS.URL_MAX) : undefined,
      description: updates.description !== undefined ? truncate(updates.description.trim(), BLUEPRINT_LIMITS.DESC_MAX) : undefined,
      ownerId: updates.ownerId,
      ownerName: updates.ownerName,
      status: updates.status,
      tags: updates.tags !== undefined ? updates.tags.slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS) : undefined,
      customAttributes: updates.customAttributes,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(wsDoc(workspaceId, 'companies', companyId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/companies/${companyId}`);
  }
}

export async function deleteCompany(workspaceId: string, companyId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteCompany(companyId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'companies', companyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/companies/${companyId}`);
  }
}

// ============================================================
// Deals & Pipelines
// ============================================================
export async function createPipeline(
  workspaceId: string,
  input: { name: string; stages: Pipeline['stages']; isDefault?: boolean },
  actor: { uid: string; name: string }
): Promise<Pipeline> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createPipeline(input, actor);
  const id = generateId('pipe');
  const payload: Pipeline = {
    id,
    workspaceId,
    name: truncate(input.name.trim(), BLUEPRINT_LIMITS.NAME_MAX),
    stages: input.stages.slice(0, 20),
    isDefault: Boolean(input.isDefault),
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(wsDoc(workspaceId, 'pipelines', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/pipelines/${id}`);
  }
}

export async function updatePipeline(
  workspaceId: string,
  pipelineId: string,
  updates: { name?: string; stages?: Pipeline['stages']; isDefault?: boolean }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updatePipeline(pipelineId, updates);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    await updateDoc(
      wsDoc(workspaceId, 'pipelines', pipelineId),
      stripUndefined({
        name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : undefined,
        stages: updates.stages,
        isDefault: updates.isDefault,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/pipelines/${pipelineId}`);
  }
}

export async function createDeal(
  workspaceId: string,
  input: Omit<Deal, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; name: string }
): Promise<Deal> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createDeal(input, actor);
  const id = generateId('deal');
  const payload: Deal = stripUndefined({
    id,
    workspaceId,
    name: truncate(input.name.trim(), BLUEPRINT_LIMITS.FULL_NAME_MAX),
    companyId: input.companyId || undefined,
    companyName: input.companyName ? truncate(input.companyName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
    contactId: input.contactId || undefined,
    contactName: input.contactName ? truncate(input.contactName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
    value: Math.max(0, Number(input.value) || 0),
    currency: input.currency || 'BDT',
    pipelineId: input.pipelineId,
    stage: truncate(input.stage, BLUEPRINT_LIMITS.SHORT_STR_MAX),
    probability: Math.min(100, Math.max(0, Number(input.probability) || 0)),
    expectedCloseDate: input.expectedCloseDate || undefined,
    ownerId: input.ownerId || actor.uid,
    ownerName: truncate(input.ownerName || actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    source: input.source ? truncate(input.source, BLUEPRINT_LIMITS.SHORT_STR_MAX) : undefined,
    description: input.description ? truncate(input.description, BLUEPRINT_LIMITS.DESC_MAX) : undefined,
    lossReason: input.lossReason ? truncate(input.lossReason, 300) : undefined,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'deals', id), payload);
    await logActivity(workspaceId, {
      type: 'deal_update',
      title: `Created deal ${payload.name} (${payload.stage})`,
      description: `Deal value: ${payload.currency} ${payload.value.toLocaleString()}`,
      contactId: payload.contactId,
      companyId: payload.companyId,
      dealId: id,
      actorId: actor.uid,
      actorName: actor.name,
    });
    await evaluateAndRunAutomations(workspaceId, 'deal_created', payload as unknown as Record<string, unknown>, actor);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/deals/${id}`);
  }
}

export async function updateDealStage(
  workspaceId: string,
  deal: Deal,
  newStage: string,
  newProbability: number,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateDealStage(deal, newStage, newProbability, actor);
    return;
  }
  try {
    await updateDoc(wsDoc(workspaceId, 'deals', deal.id), {
      stage: truncate(newStage, BLUEPRINT_LIMITS.SHORT_STR_MAX),
      probability: Math.min(100, Math.max(0, newProbability)),
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, {
      type: 'deal_update',
      title: `Moved "${deal.name}" from ${deal.stage} to ${newStage}`,
      contactId: deal.contactId,
      companyId: deal.companyId,
      dealId: deal.id,
      actorId: actor.uid,
      actorName: actor.name,
    });
    await evaluateAndRunAutomations(
      workspaceId,
      'deal_stage_changed',
      { ...deal, stage: newStage, previousStage: deal.stage },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/deals/${deal.id}`);
  }
}

export async function updateDeal(
  workspaceId: string,
  dealId: string,
  updates: Partial<Deal>,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateDeal(dealId, updates, actor);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    const patch = stripUndefined({
      name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.FULL_NAME_MAX) : undefined,
      companyId: updates.companyId,
      companyName: updates.companyName,
      contactId: updates.contactId,
      contactName: updates.contactName,
      value: updates.value !== undefined ? Math.max(0, Number(updates.value)) : undefined,
      currency: updates.currency,
      pipelineId: updates.pipelineId,
      stage: updates.stage,
      probability: updates.probability !== undefined ? Math.min(100, Math.max(0, Number(updates.probability))) : undefined,
      expectedCloseDate: updates.expectedCloseDate,
      ownerId: updates.ownerId,
      ownerName: updates.ownerName,
      source: updates.source,
      description: updates.description !== undefined ? truncate(updates.description, BLUEPRINT_LIMITS.DESC_MAX) : undefined,
      lossReason: updates.lossReason !== undefined ? truncate(updates.lossReason, 300) : undefined,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(wsDoc(workspaceId, 'deals', dealId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/deals/${dealId}`);
  }
}

export async function deleteDeal(workspaceId: string, dealId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteDeal(dealId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'deals', dealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/deals/${dealId}`);
  }
}

// ============================================================
// Activities, Tasks, Notes & Comments
// ============================================================
export async function logActivity(
  workspaceId: string,
  input: {
    type: ActivityType;
    title: string;
    description?: string;
    contactId?: string;
    companyId?: string;
    dealId?: string;
    actorId: string;
    actorName: string;
    occurredAt?: string;
  }
): Promise<Activity> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.logActivity(input);
  const id = generateId('act');
  const payload: Activity = stripUndefined({
    id,
    workspaceId,
    type: input.type,
    title: truncate(input.title.trim(), BLUEPRINT_LIMITS.TITLE_MAX),
    description: input.description ? truncate(input.description.trim(), BLUEPRINT_LIMITS.DESC_MAX) : undefined,
    contactId: input.contactId || undefined,
    companyId: input.companyId || undefined,
    dealId: input.dealId || undefined,
    actorId: input.actorId,
    actorName: truncate(input.actorName || 'Team Member', BLUEPRINT_LIMITS.NAME_MAX),
    occurredAt: input.occurredAt || new Date().toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'activities', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/activities/${id}`);
  }
}

export async function createTask(
  workspaceId: string,
  input: Omit<Task, 'id' | 'workspaceId' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string; name: string }
): Promise<Task> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createTask(input, actor);
  const id = generateId('task');
  const payload: Task = stripUndefined({
    id,
    workspaceId,
    title: truncate(input.title.trim(), BLUEPRINT_LIMITS.TITLE_MAX),
    description: input.description ? truncate(input.description.trim(), BLUEPRINT_LIMITS.DESC_MAX) : undefined,
    assigneeId: input.assigneeId || actor.uid,
    assigneeName: truncate(input.assigneeName || actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    contactId: input.contactId || undefined,
    companyId: input.companyId || undefined,
    dealId: input.dealId || undefined,
    priority: input.priority || 'medium',
    dueDate: input.dueDate || new Date().toISOString().slice(0, 10),
    status: input.status || 'todo',
    isMeeting: Boolean(input.isMeeting),
    meetingStart: input.meetingStart || undefined,
    meetingEnd: input.meetingEnd || undefined,
    reminderAt: input.reminderAt || undefined,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'tasks', id), payload);
    await logActivity(workspaceId, {
      type: payload.isMeeting ? 'meeting' : 'task',
      title: `${payload.isMeeting ? 'Scheduled meeting' : 'Created task'}: ${payload.title}`,
      contactId: payload.contactId,
      companyId: payload.companyId,
      dealId: payload.dealId,
      actorId: actor.uid,
      actorName: actor.name,
    });
    if (payload.assigneeId !== actor.uid) {
      await createNotification(workspaceId, {
        recipientId: payload.assigneeId,
        title: payload.isMeeting ? 'New Meeting Assigned' : 'New Task Assigned',
        message: `${actor.name} assigned you "${payload.title}"`,
        type: 'task',
        entityType: 'task',
        entityId: id,
        createdBy: actor.uid,
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/tasks/${id}`);
  }
}

export async function updateTask(
  workspaceId: string,
  task: Task,
  updates: Partial<Task>,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateTask(task, updates, actor);
    return;
  }
  try {
    const trimmedTitle = updates.title?.trim();
    const patch = stripUndefined({
      title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : undefined,
      description: updates.description !== undefined ? truncate(updates.description.trim(), BLUEPRINT_LIMITS.DESC_MAX) : undefined,
      assigneeId: updates.assigneeId,
      assigneeName: updates.assigneeName,
      contactId: updates.contactId,
      companyId: updates.companyId,
      dealId: updates.dealId,
      priority: updates.priority,
      dueDate: updates.dueDate,
      status: updates.status,
      isMeeting: updates.isMeeting,
      meetingStart: updates.meetingStart,
      meetingEnd: updates.meetingEnd,
      reminderAt: updates.reminderAt,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(wsDoc(workspaceId, 'tasks', task.id), patch);

    if (updates.status === 'completed' && task.status !== 'completed') {
      await logActivity(workspaceId, {
        type: 'task',
        title: `Completed task: ${task.title}`,
        contactId: task.contactId,
        companyId: task.companyId,
        dealId: task.dealId,
        actorId: actor.uid,
        actorName: actor.name,
      });
      await evaluateAndRunAutomations(
        workspaceId,
        'task_completed',
        { ...task, status: 'completed' },
        actor
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/tasks/${task.id}`);
  }
}

export async function deleteTask(workspaceId: string, taskId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteTask(taskId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/tasks/${taskId}`);
  }
}

export async function createNote(
  workspaceId: string,
  input: {
    title: string;
    content: string;
    contactId?: string;
    companyId?: string;
    dealId?: string;
    mentions?: string[];
  },
  actor: { uid: string; name: string }
): Promise<Note> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createNote(input, actor);
  const id = generateId('note');
  const payload: Note = stripUndefined({
    id,
    workspaceId,
    title: truncate(input.title.trim() || 'Untitled Note', BLUEPRINT_LIMITS.TITLE_MAX),
    content: truncate(input.content, BLUEPRINT_LIMITS.NOTE_CONTENT_MAX),
    contactId: input.contactId || undefined,
    companyId: input.companyId || undefined,
    dealId: input.dealId || undefined,
    mentions: (input.mentions || []).slice(0, 25),
    createdBy: actor.uid,
    createdByName: truncate(actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(wsDoc(workspaceId, 'notes', id), payload);
    await logActivity(workspaceId, {
      type: 'note',
      title: `Added note: ${payload.title}`,
      contactId: payload.contactId,
      companyId: payload.companyId,
      dealId: payload.dealId,
      actorId: actor.uid,
      actorName: actor.name,
    });
    for (const mentionedUid of payload.mentions) {
      if (mentionedUid && mentionedUid !== actor.uid) {
        await createNotification(workspaceId, {
          recipientId: mentionedUid,
          title: 'Mentioned in a note',
          message: `${actor.name} mentioned you in "${payload.title}"`,
          type: 'mention',
          entityType: 'note',
          entityId: id,
          createdBy: actor.uid,
        });
      }
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/notes/${id}`);
  }
}

export async function updateNote(
  workspaceId: string,
  noteId: string,
  updates: { title?: string; content?: string; mentions?: string[] },
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateNote(noteId, updates, actor);
    return;
  }
  try {
    const trimmedTitle = updates.title?.trim();
    await updateDoc(
      wsDoc(workspaceId, 'notes', noteId),
      stripUndefined({
        title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : undefined,
        content: updates.content !== undefined ? truncate(updates.content, BLUEPRINT_LIMITS.NOTE_CONTENT_MAX) : undefined,
        mentions: updates.mentions?.slice(0, 25),
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/notes/${noteId}`);
  }
}

export async function deleteNote(workspaceId: string, noteId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteNote(noteId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/notes/${noteId}`);
  }
}

export async function createComment(
  workspaceId: string,
  input: { targetType: Comment['targetType']; targetId: string; body: string; mentions?: string[] },
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createComment(input, actor);
  const id = generateId('cmt');
  const payload: Comment = {
    id,
    workspaceId,
    targetType: input.targetType,
    targetId: input.targetId,
    body: truncate(input.body.trim(), BLUEPRINT_LIMITS.DESC_MAX),
    mentions: (input.mentions || []).slice(0, 20),
    authorId: actor.uid,
    authorName: truncate(actor.name, BLUEPRINT_LIMITS.NAME_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(wsDoc(workspaceId, 'comments', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/comments/${id}`);
  }
}

// ============================================================
// Custom Lists, List Records, Custom Attributes, Saved Views
// ============================================================
export async function createCrmList(
  workspaceId: string,
  input: Omit<CrmList, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string }
): Promise<CrmList> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createCrmList(input, actor);
  const id = generateId('list');
  const payload: CrmList = stripUndefined({
    id,
    workspaceId,
    name: truncate(input.name.trim(), BLUEPRINT_LIMITS.NAME_MAX),
    description: input.description ? truncate(input.description.trim(), 500) : undefined,
    objectType: input.objectType || 'custom',
    columns: input.columns.slice(0, 40),
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(wsDoc(workspaceId, 'lists', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/lists/${id}`);
  }
}

export async function updateCrmList(
  workspaceId: string,
  listId: string,
  updates: { name?: string; description?: string; columns?: CrmList['columns'] }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateCrmList(listId, updates);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    await updateDoc(
      wsDoc(workspaceId, 'lists', listId),
      stripUndefined({
        name: trimmedName ? truncate(trimmedName, BLUEPRINT_LIMITS.NAME_MAX) : undefined,
        description: updates.description !== undefined ? truncate(updates.description.trim(), 500) : undefined,
        columns: updates.columns?.slice(0, 40),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/lists/${listId}`);
  }
}

export async function duplicateCrmList(workspaceId: string, source: CrmList, actor: { uid: string }) {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.duplicateCrmList(source, actor);
  const newList = await createCrmList(
    workspaceId,
    {
      name: `${source.name} (Copy)`,
      description: source.description,
      objectType: source.objectType,
      columns: source.columns.map((c) => ({ ...c })),
    },
    actor
  );
  try {
    const recSnap = await getDocs(
      query(wsCol(workspaceId, 'listRecords'), where('workspaceId', '==', workspaceId), limit(500))
    );
    const matchingDocs = recSnap.docs.filter((d) => (d.data() as ListRecord).listId === source.id);
    if (matchingDocs.length > 0) {
      const batch = writeBatch(db);
      matchingDocs.forEach((d) => {
        const oldRec = d.data() as ListRecord;
        const recId = generateId('rec');
        batch.set(
          wsDoc(workspaceId, 'listRecords', recId),
          stripUndefined({
            id: recId,
            workspaceId,
            listId: newList.id,
            title: oldRec.title,
            values: oldRec.values,
            linkedEntityType: oldRec.linkedEntityType,
            linkedEntityId: oldRec.linkedEntityId,
            createdBy: actor.uid,
            updatedBy: actor.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      });
      await batch.commit();
    }
    return newList;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/listRecords`);
  }
}

export async function deleteCrmList(workspaceId: string, listId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteCrmList(listId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'lists', listId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/lists/${listId}`);
  }
}

export async function createListRecord(
  workspaceId: string,
  input: { listId: string; title: string; values: Record<string, unknown>; linkedEntityType?: string; linkedEntityId?: string },
  actor: { uid: string }
): Promise<ListRecord> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createListRecord(input, actor);
  const id = generateId('rec');
  const payload: ListRecord = stripUndefined({
    id,
    workspaceId,
    listId: input.listId,
    title: truncate(input.title.trim(), BLUEPRINT_LIMITS.TITLE_MAX),
    values: input.values || {},
    linkedEntityType: input.linkedEntityType || undefined,
    linkedEntityId: input.linkedEntityId || undefined,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(wsDoc(workspaceId, 'listRecords', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/listRecords/${id}`);
  }
}

export async function updateListRecord(
  workspaceId: string,
  recordId: string,
  updates: { title?: string; values?: Record<string, unknown>; linkedEntityType?: string; linkedEntityId?: string },
  actor: { uid: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateListRecord(recordId, updates, actor);
    return;
  }
  try {
    const trimmedTitle = updates.title?.trim();
    await updateDoc(
      wsDoc(workspaceId, 'listRecords', recordId),
      stripUndefined({
        title: trimmedTitle ? truncate(trimmedTitle, BLUEPRINT_LIMITS.TITLE_MAX) : undefined,
        values: updates.values,
        linkedEntityType: updates.linkedEntityType,
        linkedEntityId: updates.linkedEntityId,
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/listRecords/${recordId}`);
  }
}

export async function deleteListRecord(workspaceId: string, recordId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteListRecord(recordId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'listRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/listRecords/${recordId}`);
  }
}

export async function createCustomAttribute(
  workspaceId: string,
  input: Omit<CustomAttribute, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string }
) {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createCustomAttribute(input, actor);
  const id = generateId('attr');
  const cleanKey = input.key.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 64) || 'custom_field';
  const payload: CustomAttribute = {
    id,
    workspaceId,
    entityType: input.entityType,
    key: cleanKey,
    label: truncate(input.label.trim(), 80),
    fieldType: input.fieldType,
    options: (input.options || []).slice(0, 30),
    required: Boolean(input.required),
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(wsDoc(workspaceId, 'customAttributes', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/customAttributes/${id}`);
  }
}

export async function deleteCustomAttribute(workspaceId: string, attrId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteCustomAttribute(attrId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'customAttributes', attrId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/customAttributes/${attrId}`);
  }
}

export async function saveView(
  workspaceId: string,
  input: Omit<SavedView, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string }
): Promise<SavedView> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.saveView(input, actor);
  const id = generateId('view');
  const payload: SavedView = stripUndefined({
    id,
    workspaceId,
    scope: input.scope,
    listId: input.listId || undefined,
    name: truncate(input.name.trim(), BLUEPRINT_LIMITS.NAME_MAX),
    filters: input.filters.slice(0, 20),
    filterLogic: input.filterLogic || 'AND',
    sortField: input.sortField || undefined,
    sortDirection: input.sortDirection || 'asc',
    groupBy: input.groupBy || undefined,
    hiddenColumns: input.hiddenColumns?.slice(0, 50),
    columnOrder: input.columnOrder?.slice(0, 50),
    isShared: Boolean(input.isShared),
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(wsDoc(workspaceId, 'savedViews', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/savedViews/${id}`);
  }
}

export async function deleteSavedView(workspaceId: string, viewId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteSavedView(viewId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'savedViews', viewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/savedViews/${viewId}`);
  }
}

// ============================================================
// Automations & Real Execution Engine
// ============================================================
export async function createAutomation(
  workspaceId: string,
  input: Omit<Automation, 'id' | 'workspaceId' | 'runCount' | 'lastRunAt' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string }
): Promise<Automation> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createAutomation(input, actor);
  const id = generateId('auto');
  const payload: Automation = stripUndefined({
    id,
    workspaceId,
    name: truncate(input.name.trim(), 140),
    description: input.description ? truncate(input.description.trim(), 500) : undefined,
    enabled: Boolean(input.enabled),
    trigger: input.trigger,
    conditions: input.conditions.slice(0, 15),
    actions: input.actions.slice(0, 15),
    runCount: 0,
    createdBy: actor.uid,
    updatedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(wsDoc(workspaceId, 'automations', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/automations/${id}`);
  }
}

export async function updateAutomation(
  workspaceId: string,
  automationId: string,
  updates: Partial<Automation>,
  actor: { uid: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateAutomation(automationId, updates, actor);
    return;
  }
  try {
    const trimmedName = updates.name?.trim();
    await updateDoc(
      wsDoc(workspaceId, 'automations', automationId),
      stripUndefined({
        name: trimmedName ? truncate(trimmedName, 140) : undefined,
        description: updates.description !== undefined ? truncate(updates.description.trim(), 500) : undefined,
        enabled: updates.enabled,
        trigger: updates.trigger,
        conditions: updates.conditions?.slice(0, 15),
        actions: updates.actions?.slice(0, 15),
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/automations/${automationId}`);
  }
}

export async function deleteAutomation(workspaceId: string, automationId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteAutomation(automationId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'automations', automationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/automations/${automationId}`);
  }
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

export async function evaluateAndRunAutomations(
  workspaceId: string,
  trigger: AutomationTrigger,
  payload: Record<string, unknown>,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.evaluateAndRunAutomations(trigger, payload, actor);
    return;
  }
  try {
    const q = query(
      wsCol(workspaceId, 'automations'),
      where('workspaceId', '==', workspaceId),
      limit(50)
    );
    const snap = await getDocs(q);
    const activeAutomations = snap.docs
      .map((d) => d.data() as Automation)
      .filter((a) => a.enabled && a.trigger === trigger)
      .slice(0, 15);
    if (activeAutomations.length === 0) return;

    for (const auto of activeAutomations) {
      const logId = generateId('alog');
      if (!matchesConditions(auto.conditions, payload)) {
        const skipLog: AutomationLog = {
          id: logId,
          workspaceId,
          automationId: auto.id,
          automationName: auto.name,
          status: 'skipped',
          triggerEvent: trigger,
          summary: `Conditions not met for ${trigger}`,
          executedBy: actor.uid,
          createdAt: serverTimestamp(),
        };
        await setDoc(wsDoc(workspaceId, 'automationLogs', logId), skipLog);
        continue;
      }

      try {
        const executedSummaries: string[] = [];
        for (const action of auto.actions) {
          if (action.type === 'create_task') {
            const taskId = generateId('task');
            const taskTitle = action.params.title || `Follow up on ${String(payload.name || payload.fullName || payload.title || 'record')}`;
            await setDoc(
              wsDoc(workspaceId, 'tasks', taskId),
              stripUndefined({
                id: taskId,
                workspaceId,
                title: truncate(taskTitle, BLUEPRINT_LIMITS.TITLE_MAX),
                assigneeId: action.params.assigneeId || actor.uid,
                assigneeName: actor.name,
                contactId: typeof payload.contactId === 'string' ? payload.contactId : trigger === 'contact_created' ? String(payload.id || '') : undefined,
                companyId: typeof payload.companyId === 'string' ? payload.companyId : trigger === 'company_created' ? String(payload.id || '') : undefined,
                dealId: trigger.startsWith('deal_') ? String(payload.id || '') : undefined,
                priority: (action.params.priority as Task['priority']) || 'medium',
                dueDate: new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10),
                status: 'todo',
                isMeeting: false,
                createdBy: actor.uid,
                updatedBy: actor.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
            executedSummaries.push(`Created task "${taskTitle}"`);
          } else if (action.type === 'create_activity') {
            const actTitle = action.params.title || `Automation "${auto.name}" executed`;
            await logActivity(workspaceId, {
              type: 'status_change',
              title: actTitle,
              contactId: trigger === 'contact_created' ? String(payload.id || '') : undefined,
              companyId: trigger === 'company_created' ? String(payload.id || '') : undefined,
              dealId: trigger.startsWith('deal_') ? String(payload.id || '') : undefined,
              actorId: actor.uid,
              actorName: actor.name,
            });
            executedSummaries.push(`Logged activity "${actTitle}"`);
          } else if (action.type === 'send_notification') {
            await createNotification(workspaceId, {
              recipientId: actor.uid,
              title: action.params.title || auto.name,
              message: action.params.message || `Triggered on ${trigger}`,
              type: 'automation',
              createdBy: actor.uid,
            });
            executedSummaries.push('Sent workspace notification');
          } else if (action.type === 'add_tag' && action.params.tag) {
            const targetCol = trigger === 'contact_created' ? 'contacts' : trigger === 'company_created' ? 'companies' : null;
            if (targetCol && typeof payload.id === 'string') {
              const existingTags = Array.isArray(payload.tags) ? (payload.tags as string[]) : [];
              if (!existingTags.includes(action.params.tag)) {
                await updateDoc(wsDoc(workspaceId, targetCol, payload.id), {
                  tags: [...existingTags, action.params.tag].slice(0, BLUEPRINT_LIMITS.TAG_MAX_ITEMS),
                  updatedBy: actor.uid,
                  updatedAt: serverTimestamp(),
                });
                executedSummaries.push(`Added tag "${action.params.tag}"`);
              }
            }
          } else if (action.type === 'update_record' && action.params.field && action.params.value) {
            if (trigger.startsWith('deal_') && typeof payload.id === 'string' && action.params.field === 'source') {
              await updateDoc(wsDoc(workspaceId, 'deals', payload.id), {
                source: truncate(action.params.value, BLUEPRINT_LIMITS.SHORT_STR_MAX),
                updatedBy: actor.uid,
                updatedAt: serverTimestamp(),
              });
              executedSummaries.push(`Updated deal source to "${action.params.value}"`);
            }
          } else if (action.type === 'assign_owner' && action.params.ownerId) {
            const targetCol = trigger === 'contact_created' ? 'contacts' : trigger === 'company_created' ? 'companies' : trigger.startsWith('deal_') ? 'deals' : null;
            if (targetCol && typeof payload.id === 'string') {
              await updateDoc(wsDoc(workspaceId, targetCol, payload.id), {
                ownerId: action.params.ownerId,
                ownerName: action.params.ownerName || actor.name,
                updatedBy: actor.uid,
                updatedAt: serverTimestamp(),
              });
              executedSummaries.push(`Assigned owner ${action.params.ownerName || action.params.ownerId}`);
            }
          }
        }

        await updateDoc(wsDoc(workspaceId, 'automations', auto.id), {
          runCount: (auto.runCount || 0) + 1,
          lastRunAt: new Date().toISOString(),
          updatedBy: actor.uid,
          updatedAt: serverTimestamp(),
        });

        const successLog: AutomationLog = {
          id: logId,
          workspaceId,
          automationId: auto.id,
          automationName: auto.name,
          status: 'success',
          triggerEvent: trigger,
          summary: executedSummaries.join('; ') || 'Executed successfully',
          executedBy: actor.uid,
          createdAt: serverTimestamp(),
        };
        await setDoc(wsDoc(workspaceId, 'automationLogs', logId), successLog);
      } catch (innerErr) {
        const errLog: AutomationLog = {
          id: logId,
          workspaceId,
          automationId: auto.id,
          automationName: auto.name,
          status: 'error',
          triggerEvent: trigger,
          summary: 'Action execution failed',
          errorMessage: truncate(innerErr instanceof Error ? innerErr.message : String(innerErr), 450),
          executedBy: actor.uid,
          createdAt: serverTimestamp(),
        };
        await setDoc(wsDoc(workspaceId, 'automationLogs', logId), errLog);
      }
    }
  } catch (err) {
    console.warn('Automation evaluation skipped:', err);
  }
}

// ============================================================
// Notifications, Team Members, Invites, Integrations, Reports, Audit
// ============================================================
export async function createNotification(
  workspaceId: string,
  input: Omit<AppNotification, 'id' | 'workspaceId' | 'read' | 'createdAt'>
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.createNotification(input);
    return;
  }
  const id = generateId('notif');
  const payload: AppNotification = stripUndefined({
    id,
    workspaceId,
    recipientId: input.recipientId,
    title: truncate(input.title, 160),
    message: truncate(input.message, 500),
    type: input.type,
    entityType: input.entityType || undefined,
    entityId: input.entityId || undefined,
    read: false,
    createdBy: input.createdBy,
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(wsDoc(workspaceId, 'notifications', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/notifications/${id}`);
  }
}

export async function markNotificationRead(workspaceId: string, notificationId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.markNotificationRead(notificationId);
    return;
  }
  try {
    await updateDoc(wsDoc(workspaceId, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/notifications/${notificationId}`);
  }
}

export async function createWorkspaceInvite(
  workspaceId: string,
  workspaceName: string,
  input: { email: string; role: WorkspaceInvite['role'] },
  actor: { uid: string; name: string }
): Promise<WorkspaceInvite> {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createWorkspaceInvite(input, actor);
  const id = generateId('inv');
  const payload: WorkspaceInvite = {
    id,
    workspaceId,
    workspaceName: truncate(workspaceName, BLUEPRINT_LIMITS.NAME_MAX),
    email: truncate(input.email.trim().toLowerCase(), BLUEPRINT_LIMITS.EMAIL_MAX),
    role: input.role,
    status: 'pending',
    invitedBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(wsDoc(workspaceId, 'invites', id), payload);
    await recordAuditLog(workspaceId, {
      actorId: actor.uid,
      actorName: actor.name,
      action: 'member.invited',
      resourceType: 'invite',
      resourceId: id,
      details: `Invited ${payload.email} as ${payload.role}`,
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/invites/${id}`);
  }
}

export async function acceptWorkspaceInvite(params: {
  workspaceId: string;
  inviteId: string;
  user: { uid: string; email: string; displayName: string; photoURL?: string };
}) {
  const inviteRef = wsDoc(params.workspaceId, 'invites', params.inviteId);
  let inviteSnap;
  try {
    inviteSnap = await getDoc(inviteRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `workspaces/${params.workspaceId}/invites/${params.inviteId}`);
  }
  if (!inviteSnap.exists()) throw new Error('Invitation not found.');
  const invite = inviteSnap.data() as WorkspaceInvite;
  if (invite.status !== 'pending') throw new Error('This invitation has already been used or revoked.');
  if (invite.email.toLowerCase() !== params.user.email.toLowerCase()) {
    throw new Error(`This invitation was issued for ${invite.email}.`);
  }

  try {
    const batch = writeBatch(db);
    batch.set(
      wsDoc(params.workspaceId, 'members', params.user.uid),
      stripUndefined({
        userId: params.user.uid,
        workspaceId: params.workspaceId,
        displayName: truncate(params.user.displayName, BLUEPRINT_LIMITS.NAME_MAX),
        email: truncate(params.user.email, BLUEPRINT_LIMITS.EMAIL_MAX),
        photoURL: params.user.photoURL ? truncate(sanitizeUrl(params.user.photoURL), BLUEPRINT_LIMITS.PHOTO_URL_MAX) : undefined,
        inviteId: params.inviteId,
        role: invite.role,
        status: 'active',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    batch.set(doc(db, 'users', params.user.uid, 'memberships', params.workspaceId), {
      userId: params.user.uid,
      workspaceId: params.workspaceId,
      workspaceName: invite.workspaceName,
      role: invite.role,
      isDemo: false,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(inviteRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${params.workspaceId}/invites/${params.inviteId}`);
  }
}

export async function updateMemberRole(
  workspaceId: string,
  memberUserId: string,
  role: WorkspaceRole,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.updateMemberRole(memberUserId, role, actor);
    return;
  }
  try {
    const batch = writeBatch(db);
    batch.update(wsDoc(workspaceId, 'members', memberUserId), {
      role,
      updatedAt: serverTimestamp(),
    });
    const membershipRef = doc(db, 'users', memberUserId, 'memberships', workspaceId);
    const membershipSnap = await getDoc(membershipRef);
    if (membershipSnap.exists()) {
      batch.update(membershipRef, {
        role,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await recordAuditLog(workspaceId, {
      actorId: actor.uid,
      actorName: actor.name,
      action: 'member.role_updated',
      resourceType: 'member',
      resourceId: memberUserId,
      details: `Updated role to ${role}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/members/${memberUserId}`);
  }
}

export async function removeWorkspaceMember(
  workspaceId: string,
  memberUserId: string,
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.removeWorkspaceMember(memberUserId);
    return;
  }
  try {
    const batch = writeBatch(db);
    batch.delete(wsDoc(workspaceId, 'members', memberUserId));
    const membershipRef = doc(db, 'users', memberUserId, 'memberships', workspaceId);
    const membershipSnap = await getDoc(membershipRef);
    if (membershipSnap.exists()) {
      batch.delete(membershipRef);
    }
    await batch.commit();
    await recordAuditLog(workspaceId, {
      actorId: actor.uid,
      actorName: actor.name,
      action: 'member.removed',
      resourceType: 'member',
      resourceId: memberUserId,
      details: `Removed member ${memberUserId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/members/${memberUserId}`);
  }
}

export async function revokeInvite(workspaceId: string, inviteId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.revokeInvite(inviteId);
    return;
  }
  try {
    await updateDoc(wsDoc(workspaceId, 'invites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/invites/${inviteId}`);
  }
}

export async function upsertIntegrationConfig(
  workspaceId: string,
  input: {
    id?: string;
    provider: string;
    status: IntegrationConfig['status'];
    webhookUrl?: string;
    config?: Record<string, unknown>;
    lastSyncAt?: string;
    lastError?: string;
  },
  actor: { uid: string; name: string }
) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.upsertIntegrationConfig(input, actor);
    return;
  }
  const id = input.id || slugify(input.provider);
  const ref = wsDoc(workspaceId, 'integrations', id);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          id,
          workspaceId,
          provider: truncate(input.provider, 64),
          status: input.status,
          webhookUrl: input.webhookUrl ? truncate(sanitizeUrl(input.webhookUrl), 500) : undefined,
          config: input.config || {},
          lastSyncAt: input.lastSyncAt,
          lastError: input.lastError ? truncate(input.lastError, 500) : undefined,
          updatedBy: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          status: input.status,
          webhookUrl: input.webhookUrl !== undefined ? truncate(sanitizeUrl(input.webhookUrl), 500) : undefined,
          config: input.config,
          lastSyncAt: input.lastSyncAt,
          lastError: input.lastError !== undefined ? truncate(input.lastError, 500) : undefined,
          updatedBy: actor.uid,
          updatedAt: serverTimestamp(),
        })
      );
    }
    await recordAuditLog(workspaceId, {
      actorId: actor.uid,
      actorName: actor.name,
      action: 'integration.updated',
      resourceType: 'integration',
      resourceId: id,
      details: `${input.provider} status set to ${input.status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/integrations/${id}`);
  }
}

export async function createSavedReport(
  workspaceId: string,
  input: Omit<SavedReport, 'id' | 'workspaceId' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actor: { uid: string }
) {
  if (isDemoWorkspaceId(workspaceId)) return demoMutations.createSavedReport(input, actor);
  const id = generateId('rep');
  const payload: SavedReport = {
    id,
    workspaceId,
    name: truncate(input.name.trim(), 140),
    metric: input.metric,
    chartType: input.chartType,
    dateRange: input.dateRange,
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(wsDoc(workspaceId, 'reports', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/reports/${id}`);
  }
}

export async function deleteSavedReport(workspaceId: string, reportId: string) {
  if (isDemoWorkspaceId(workspaceId)) {
    demoMutations.deleteSavedReport(reportId);
    return;
  }
  try {
    await deleteDoc(wsDoc(workspaceId, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/reports/${reportId}`);
  }
}

export async function recordAuditLog(
  workspaceId: string,
  input: Omit<AuditLog, 'id' | 'workspaceId' | 'createdAt'>
) {
  const id = generateId('aud');
  try {
    await setDoc(
      wsDoc(workspaceId, 'auditLogs', id),
      stripUndefined({
        id,
        workspaceId,
        actorId: input.actorId,
        actorName: truncate(input.actorName || 'User', BLUEPRINT_LIMITS.NAME_MAX),
        action: truncate(input.action, 120),
        resourceType: truncate(input.resourceType, 64),
        resourceId: truncate(input.resourceId, 128),
        details: input.details ? truncate(input.details, 500) : undefined,
        createdAt: serverTimestamp(),
      })
    );
  } catch {
    // Audit logging should not block primary user flow if viewer/non-admin
  }
}
