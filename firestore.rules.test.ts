/**
 * Phase 0: Security Rules Invariant & Dirty Dozen Test Specification
 * Run with Firebase Emulator or Rules Unit Testing harness when configured.
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-Tenant Contact Write',
    operation: 'create',
    path: 'workspaces/ws_victim/contacts/c_evil',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { id: 'c_evil', workspaceId: 'ws_victim', fullName: 'Intruder', ownerId: 'attacker_uid', status: 'lead', tags: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Self-Role Escalation to Owner',
    operation: 'update',
    path: 'workspaces/ws_team/members/member_uid',
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { role: 'owner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Viewer Write Bypass on Deals',
    operation: 'update',
    path: 'workspaces/ws_team/deals/deal_1',
    auth: { uid: 'viewer_uid', email: 'viewer@example.com', email_verified: true },
    payload: { stage: 'Won' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Shadow Field Injection on Contact',
    operation: 'create',
    path: 'workspaces/ws_team/contacts/c_shadow',
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { id: 'c_shadow', workspaceId: 'ws_team', fullName: 'Test', ownerId: 'member_uid', status: 'lead', tags: [], isSystemVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unverified Email Admin Spoofing',
    operation: 'create',
    path: 'workspaces/ws_team/contacts/c_spoof',
    auth: { uid: 'spoof_uid', email: 'mursalineparvez@gmail.com', email_verified: false },
    payload: { id: 'c_spoof', workspaceId: 'ws_team', fullName: 'Spoof', ownerId: 'spoof_uid', status: 'lead', tags: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Private PII Cross-User Read',
    operation: 'get',
    path: 'users/victim_uid/private/info',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'User Collection Enumeration',
    operation: 'list',
    path: 'users',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'ID Poisoning via Oversized Document ID',
    operation: 'create',
    path: `workspaces/ws_team/contacts/${'a'.repeat(200)}`,
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { id: 'a'.repeat(200), workspaceId: 'ws_team', fullName: 'Poison', ownerId: 'member_uid', status: 'lead', tags: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Identity Spoofing on Activity Creation',
    operation: 'create',
    path: 'workspaces/ws_team/activities/act_spoof',
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { id: 'act_spoof', workspaceId: 'ws_team', type: 'call', title: 'Fake Call', actorId: 'owner_uid', actorName: 'Owner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Immutable WorkspaceId Mutation on Update',
    operation: 'update',
    path: 'workspaces/ws_team/deals/deal_1',
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { workspaceId: 'ws_other' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Client-Forged Timestamp on Create',
    operation: 'create',
    path: 'workspaces/ws_team/tasks/task_1',
    auth: { uid: 'member_uid', email: 'member@example.com', email_verified: true },
    payload: { id: 'task_1', workspaceId: 'ws_team', title: 'Backdated', createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Cross-User Membership List Scraping',
    operation: 'list',
    path: 'users/victim_uid/memberships',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
