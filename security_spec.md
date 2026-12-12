# Kestrel CRM Security Specification

## 1. Data Invariants
1. **Master Gate Tenant Isolation**: Every CRM record (`contacts`, `companies`, `deals`, `pipelines`, `activities`, `tasks`, `notes`, `comments`, `lists`, `listRecords`, `customAttributes`, `savedViews`, `automations`, `automationLogs`, `notifications`, `integrations`, `auditLogs`, `reports`) lives under `/workspaces/{workspaceId}/...` and requires active membership in `/workspaces/{workspaceId}/members/{request.auth.uid}` plus `incoming().workspaceId == workspaceId`.
2. **Verified Identity & Role-Based Access Control (RBAC)**:
   - Write operations inside workspaces strictly require `request.auth.token.email_verified == true`.
   - `viewer` role is strictly read-only.
   - `member` role can create/update operational CRM records but cannot alter workspace settings, members, integrations, or delete records unless permitted.
   - `manager` role can manage pipelines, custom attributes, automations, reports, and delete CRM records.
   - `admin` and `owner` roles govern members, invites, integrations, and workspace settings.
   - Users cannot self-escalate their own `role` in `members` or `memberships`.
3. **PII Isolation**: User email, phone, and private settings live in `/users/{userId}/private/info`, accessible only to `request.auth.uid == userId` or verified system admin.
4. **Temporal & Relational Integrity**:
   - `createdAt` must equal `request.time` on creation and remain immutable on update.
   - `updatedAt` must equal `request.time` on update.
   - `createdBy` must equal `request.auth.uid` on creation and remain immutable on update.
   - Document IDs must satisfy `^[a-zA-Z0-9_-]{1,128}$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read/Write**: Authenticated user A attempts to read/write `/workspaces/ws-B/contacts/c1` without membership in `ws-B` -> `PERMISSION_DENIED`.
2. **Self-Role Escalation**: A `member` updates `/workspaces/ws-A/members/{uid}` changing `role` from `"member"` to `"owner"` -> `PERMISSION_DENIED`.
3. **Viewer Write Bypass**: A `viewer` attempts to create a contact or drag a deal stage -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Client sends `{ ...validContact, isAdmin: true, shadowFlag: "pwned" }` -> `PERMISSION_DENIED` (`hasOnly` rejects unknown keys).
5. **Unverified Email Spoofing**: User with `email_verified: false` (even with admin email string) attempts workspace write -> `PERMISSION_DENIED`.
6. **PII Harvesting**: Authenticated user A calls `get` on `/users/user-B/private/info` -> `PERMISSION_DENIED`.
7. **User Enumeration**: Authenticated user attempts `list` on `/users` -> `PERMISSION_DENIED`.
8. **ID Poisoning / Payload Exhaustion**: Client creates a contact with a 1,500-char document ID or 500KB `fullName` -> `PERMISSION_DENIED`.
9. **Identity Spoofing on Creation**: User A creates a note or activity with `createdBy: "user-B"` or `actorId: "user-B"` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: User updates a deal modifying `workspaceId`, `createdAt`, or `createdBy` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Forgery**: Client creates a record with a forged `createdAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping**: User attempts `list` on `/users/{otherUid}/memberships` or `/workspaces/ws-B/contacts` -> `PERMISSION_DENIED`.
