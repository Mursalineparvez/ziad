import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { isAdminRole } from '@/src/lib/utils';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  subscribeUserMemberships,
  subscribeWorkspaceCollection,
} from '@/src/services/crmService';
import {
  DEMO_SANDBOX_WS_ID,
  getDemoMemberships,
  subscribeDemoState,
} from '@/src/services/demoStore';
import type {
  Activity,
  AppNotification,
  AuditLog,
  Automation,
  AutomationLog,
  Comment,
  Company,
  Contact,
  CrmList,
  CustomAttribute,
  Deal,
  IntegrationConfig,
  ListRecord,
  Note,
  Pipeline,
  SavedReport,
  SavedView,
  Task,
  UserMembership,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from '@/src/types/crm';

interface WorkspaceContextValue {
  memberships: UserMembership[];
  membershipsLoaded: boolean;
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string) => void;
  workspace: Workspace | null;
  currentRole: WorkspaceRole | null;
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
  dataLoading: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady, isDemoMode } = useAuth();
  const [memberships, setMemberships] = useState<UserMembership[]>([]);
  const [membershipsLoaded, setMembershipsLoaded] = useState(false);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem('kestrel_active_ws');
    } catch {
      return null;
    }
  });

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<WorkspaceInvite[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [lists, setLists] = useState<CrmList[]>([]);
  const [listRecords, setListRecords] = useState<ListRecord[]>([]);
  const [customAttributes, setCustomAttributes] = useState<CustomAttribute[]>([]);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [automationLogs, setAutomationLogs] = useState<AutomationLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>([]);
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const uid = user?.uid || null;
  const emailVerified = Boolean(user?.emailVerified);

  const setActiveWorkspaceId = (id: string) => {
    setActiveWorkspaceIdState(id);
    try {
      localStorage.setItem('kestrel_active_ws', id);
    } catch {
      // Ignore storage error
    }
  };

  // Demo Sandbox Subscription (when signed into a Demo Account)
  useEffect(() => {
    if (!isDemoMode || !uid) return;
    const unsub = subscribeDemoState((st) => {
      setMemberships(getDemoMemberships(uid));
      setMembershipsLoaded(true);
      setActiveWorkspaceIdState(DEMO_SANDBOX_WS_ID);
      setWorkspace(st.workspace);
      setMembers(st.members);
      setInvites(st.invites);
      setContacts(st.contacts);
      setCompanies(st.companies);
      setPipelines(st.pipelines);
      setDeals(st.deals);
      setActivities(st.activities);
      setTasks(st.tasks);
      setNotes(st.notes);
      setComments(st.comments);
      setLists(st.lists);
      setListRecords(st.listRecords);
      setCustomAttributes(st.customAttributes);
      setSavedViews(st.savedViews);
      setAutomations(st.automations);
      setAutomationLogs(st.automationLogs);
      setNotifications(st.notifications);
      setIntegrations(st.integrations);
      setReports(st.reports);
      const activeMember = st.members.find((m) => m.userId === uid);
      setAuditLogs(isAdminRole(activeMember?.role) ? st.auditLogs : []);
      setDataLoading(false);
    });
    return unsub;
  }, [isDemoMode, uid]);

  // Subscribe to real user's memberships
  useEffect(() => {
    if (isDemoMode) return;
    if (!authReady || !uid) {
      setMemberships([]);
      setMembershipsLoaded(false);
      return;
    }
    const unsub = subscribeUserMemberships(uid, (items) => {
      setMemberships(items);
      setMembershipsLoaded(true);
    });
    return unsub;
  }, [authReady, uid, isDemoMode]);

  // Select active workspace automatically when real memberships load
  useEffect(() => {
    if (isDemoMode || !membershipsLoaded) return;
    if (memberships.length === 0) {
      setActiveWorkspaceIdState(null);
      return;
    }
    const exists = memberships.some((m) => m.workspaceId === activeWorkspaceId);
    if (!activeWorkspaceId || !exists) {
      setActiveWorkspaceId(memberships[0].workspaceId);
    }
  }, [memberships, membershipsLoaded, activeWorkspaceId, isDemoMode]);

  const currentRole = useMemo<WorkspaceRole | null>(() => {
    if (!uid || !activeWorkspaceId) return null;
    const m = members.find((mem) => mem.userId === uid);
    if (m) return m.role;
    const membership = memberships.find((ms) => ms.workspaceId === activeWorkspaceId);
    return membership?.role || null;
  }, [members, memberships, uid, activeWorkspaceId]);

  // Subscribe to real active workspace collections (gated on authReady + uid + verified + activeWorkspaceId)
  useEffect(() => {
    if (isDemoMode) return;
    if (!authReady || !uid || !emailVerified || !activeWorkspaceId || activeWorkspaceId === DEMO_SANDBOX_WS_ID) {
      setWorkspace(null);
      setMembers([]);
      setInvites([]);
      setContacts([]);
      setCompanies([]);
      setPipelines([]);
      setDeals([]);
      setActivities([]);
      setTasks([]);
      setNotes([]);
      setComments([]);
      setLists([]);
      setListRecords([]);
      setCustomAttributes([]);
      setSavedViews([]);
      setAutomations([]);
      setAutomationLogs([]);
      setNotifications([]);
      setIntegrations([]);
      setReports([]);
      setAuditLogs([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'workspaces', activeWorkspaceId),
        (snap) => {
          setWorkspace(snap.exists() ? (snap.data() as Workspace) : null);
          setDataLoading(false);
        },
        (error) => handleFirestoreError(error, OperationType.GET, `workspaces/${activeWorkspaceId}`)
      )
    );

    unsubs.push(subscribeWorkspaceCollection<WorkspaceMember>(activeWorkspaceId, 'members', setMembers, 50, 'joinedAt'));
    unsubs.push(subscribeWorkspaceCollection<WorkspaceInvite>(activeWorkspaceId, 'invites', setInvites, 50, 'createdAt'));
    unsubs.push(subscribeWorkspaceCollection<Contact>(activeWorkspaceId, 'contacts', setContacts, 200));
    unsubs.push(subscribeWorkspaceCollection<Company>(activeWorkspaceId, 'companies', setCompanies, 150));
    unsubs.push(subscribeWorkspaceCollection<Pipeline>(activeWorkspaceId, 'pipelines', setPipelines, 20));
    unsubs.push(subscribeWorkspaceCollection<Deal>(activeWorkspaceId, 'deals', setDeals, 200));
    unsubs.push(subscribeWorkspaceCollection<Activity>(activeWorkspaceId, 'activities', setActivities, 150, 'createdAt'));
    unsubs.push(subscribeWorkspaceCollection<Task>(activeWorkspaceId, 'tasks', setTasks, 150));
    unsubs.push(subscribeWorkspaceCollection<Note>(activeWorkspaceId, 'notes', setNotes, 100));
    unsubs.push(subscribeWorkspaceCollection<Comment>(activeWorkspaceId, 'comments', setComments, 150, 'createdAt'));
    unsubs.push(subscribeWorkspaceCollection<CrmList>(activeWorkspaceId, 'lists', setLists, 50));
    unsubs.push(subscribeWorkspaceCollection<ListRecord>(activeWorkspaceId, 'listRecords', setListRecords, 200));
    unsubs.push(subscribeWorkspaceCollection<CustomAttribute>(activeWorkspaceId, 'customAttributes', setCustomAttributes, 100));
    unsubs.push(subscribeWorkspaceCollection<SavedView>(activeWorkspaceId, 'savedViews', setSavedViews, 60));
    unsubs.push(subscribeWorkspaceCollection<Automation>(activeWorkspaceId, 'automations', setAutomations, 50));
    unsubs.push(subscribeWorkspaceCollection<AutomationLog>(activeWorkspaceId, 'automationLogs', setAutomationLogs, 100, 'createdAt'));
    unsubs.push(subscribeWorkspaceCollection<AppNotification>(activeWorkspaceId, 'notifications', setNotifications, 50, 'createdAt'));
    unsubs.push(subscribeWorkspaceCollection<IntegrationConfig>(activeWorkspaceId, 'integrations', setIntegrations, 30));
    unsubs.push(subscribeWorkspaceCollection<SavedReport>(activeWorkspaceId, 'reports', setReports, 30));

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, emailVerified, activeWorkspaceId, isDemoMode]);

  // Admin-only auditLogs subscription
  useEffect(() => {
    if (isDemoMode) return;
    if (!authReady || !uid || !emailVerified || !activeWorkspaceId || activeWorkspaceId === DEMO_SANDBOX_WS_ID || !isAdminRole(currentRole)) {
      setAuditLogs([]);
      return;
    }
    const unsub = subscribeWorkspaceCollection<AuditLog>(activeWorkspaceId, 'auditLogs', setAuditLogs, 80, 'createdAt');
    return unsub;
  }, [authReady, uid, emailVerified, activeWorkspaceId, currentRole, isDemoMode]);

  return (
    <WorkspaceContext.Provider
      value={{
        memberships,
        membershipsLoaded,
        activeWorkspaceId,
        setActiveWorkspaceId,
        workspace,
        currentRole,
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
        integrations,
        reports,
        auditLogs,
        dataLoading,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
