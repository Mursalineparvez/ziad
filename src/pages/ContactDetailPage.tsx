import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Mail, PhoneCall, Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import { AppShell } from '@/src/components/layout/AppShell';
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  SemanticStatus,
  Textarea,
} from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import { useWorkspace } from '@/src/contexts/WorkspaceContext';
import { canManage, canWrite, formatCurrency, formatRelativeTime, sanitizeUrl } from '@/src/lib/utils';
import { apiService, type AiBriefResponse, type AiEmailDraftResponse } from '@/src/services/apiService';
import {
  createComment,
  createNote,
  createTask,
  deleteContact,
  deleteNote,
  logActivity,
  updateContact,
} from '@/src/services/crmService';
import type { ActivityType, ContactStatus } from '@/src/types/crm';

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isDemoMode } = useAuth();
  const {
    activeWorkspaceId,
    currentRole,
    workspace,
    contacts,
    companies,
    deals,
    activities,
    tasks,
    notes,
    comments,
    members,
  } = useWorkspace();

  const contact = useMemo(() => contacts.find((c) => c.id === id), [contacts, id]);
  const company = useMemo(() => companies.find((c) => c.id === contact?.companyId), [companies, contact]);
  const relatedDeals = useMemo(() => deals.filter((d) => d.contactId === id), [deals, id]);
  const relatedActivities = useMemo(() => activities.filter((a) => a.contactId === id), [activities, id]);
  const relatedTasks = useMemo(() => tasks.filter((t) => t.contactId === id), [tasks, id]);
  const relatedNotes = useMemo(() => notes.filter((n) => n.contactId === id), [notes, id]);

  const editable = canWrite(currentRole);
  const manageable = canManage(currentRole);
  const actorName = profile?.displayName || user?.displayName || 'User';

  const [tab, setTab] = useState<'timeline' | 'notes' | 'tasks' | 'deals'>('timeline');
  const [activityType, setActivityType] = useState<ActivityType>('call');
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDesc, setActivityDesc] = useState('');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteMentionUid, setNoteMentionUid] = useState('');
  const [commentBody, setCommentBody] = useState<Record<string, string>>({});

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [aiBrief, setAiBrief] = useState<AiBriefResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailGoal, setEmailGoal] = useState('Follow up on our recent conversation and propose next steps');
  const [emailDraft, setEmailDraft] = useState<AiEmailDraftResponse | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    setAiBrief(null);
    setEmailDraft(null);
  }, [id]);

  if (!contact) {
    return (
      <AppShell breadcrumbs={[{ label: 'Contacts', to: '/contacts' }, { label: 'Not Found' }]}>
        <EmptyState
          title="Contact not found"
          description="This contact may have been deleted or belongs to another workspace."
          action={
            <Link to="/contacts">
              <Button variant="outline">Back to Contacts</Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !activityTitle.trim()) return;
    try {
      await logActivity(activeWorkspaceId, {
        type: activityType,
        title: activityTitle,
        description: activityDesc || undefined,
        contactId: contact.id,
        companyId: contact.companyId,
        actorId: user.uid,
        actorName,
      });
      setActivityTitle('');
      setActivityDesc('');
      toast.success('Activity logged.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to log activity.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !noteContent.trim()) return;
    try {
      await createNote(
        activeWorkspaceId,
        {
          title: noteTitle || `Note on ${contact.fullName}`,
          content: noteContent,
          contactId: contact.id,
          companyId: contact.companyId,
          mentions: noteMentionUid ? [noteMentionUid] : [],
        },
        { uid: user.uid, name: actorName }
      );
      setNoteTitle('');
      setNoteContent('');
      setNoteMentionUid('');
      toast.success('Note saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save note.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !user || !taskTitle.trim()) return;
    try {
      await createTask(
        activeWorkspaceId,
        {
          title: taskTitle,
          assigneeId: user.uid,
          assigneeName: actorName,
          contactId: contact.id,
          companyId: contact.companyId,
          priority: 'medium',
          dueDate: taskDate,
          status: 'todo',
          isMeeting: false,
        },
        { uid: user.uid, name: actorName }
      );
      setTaskTitle('');
      toast.success('Follow-up task created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create task.');
    }
  };

  const handleGenerateBrief = async () => {
    setAiLoading(true);
    try {
      const payload = {
        entityType: 'contact' as const,
        name: contact.fullName,
        details: `Title: ${contact.jobTitle || 'N/A'}, Company: ${contact.companyName || 'N/A'}, Status: ${contact.status}, Email: ${contact.email || 'N/A'}, Location: ${contact.location || 'N/A'}`,
        recentActivities: relatedActivities.slice(0, 8).map((a) => `${a.type}: ${a.title}`),
      };
      const brief = isDemoMode
        ? apiService.demoPreviewBrief(payload)
        : await apiService.generateBrief(payload);
      setAiBrief(brief);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to generate AI brief.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDraftEmail = async () => {
    setAiLoading(true);
    try {
      const payload = {
        recipientName: contact.fullName,
        companyName: contact.companyName,
        goal: emailGoal,
        tone: 'concise' as const,
        context: relatedActivities.slice(0, 5).map((a) => a.title).join('; '),
      };
      const draft = isDemoMode
        ? apiService.demoPreviewEmailDraft(payload)
        : await apiService.draftEmail(payload);
      setEmailDraft(draft);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to draft email.');
    } finally {
      setAiLoading(false);
    }
  };

  const rightPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Record Attributes
        </h3>
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Status</dt>
            <dd>
              {editable ? (
                <Select
                  className="h-7 text-xs w-32"
                  value={contact.status}
                  onChange={async (e) => {
                    if (!activeWorkspaceId || !user) return;
                    try {
                      await updateContact(
                        activeWorkspaceId,
                        contact.id,
                        { status: e.target.value as ContactStatus },
                        { uid: user.uid, name: actorName }
                      );
                      toast.success('Status updated.');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
                    }
                  }}
                >
                  <option value="lead">Lead</option>
                  <option value="prospect">Prospect</option>
                  <option value="active">Active</option>
                  <option value="customer">Customer</option>
                  <option value="churned">Churned</option>
                </Select>
              ) : (
                <SemanticStatus status={contact.status} />
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Owner</dt>
            <dd className="font-medium text-right">{contact.ownerName || 'Unassigned'}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Email</dt>
            <dd className="text-right truncate max-w-[180px]">{contact.email || '—'}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Phone</dt>
            <dd className="text-right tabular-nums">{contact.phone || '—'}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Location</dt>
            <dd className="text-right">{contact.location || '—'}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Source</dt>
            <dd className="text-right">{contact.source || '—'}</dd>
          </div>
          {contact.linkedinUrl && sanitizeUrl(contact.linkedinUrl) && (
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">LinkedIn</dt>
              <dd>
                <a
                  href={sanitizeUrl(contact.linkedinUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline text-slate-700 dark:text-slate-300"
                >
                  Profile &rarr;
                </a>
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Company Relationship
        </h3>
        {company ? (
          <Link
            to={`/companies/${company.id}`}
            className="block p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
          >
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{company.name}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {company.industry || 'Organization'} · {company.location || company.status}
            </div>
          </Link>
        ) : (
          <p className="text-xs text-slate-500">No linked company.</p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            AI Relationship Brief
          </h3>
          <Button variant="outline" size="sm" onClick={handleGenerateBrief} disabled={aiLoading}>
            <Sparkles className="w-3.5 h-3.5" />
            {aiLoading ? 'Analyzing...' : 'Generate'}
          </Button>
        </div>
        {aiBrief && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{aiBrief.summary}</p>
            {aiBrief.nextActions?.length > 0 && (
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 mt-1">Next Actions</div>
                <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-0.5 mt-1">
                  {aiBrief.nextActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Contacts', to: '/contacts' },
        { label: contact.fullName },
      ]}
      rightPanel={rightPanel}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEmailModalOpen(true)}>
            <Mail className="w-3.5 h-3.5" />
            Draft Follow-Up
          </Button>
          {manageable && (
            <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
            </Button>
          )}
        </div>
      }
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/contacts" className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Avatar src={contact.photoURL} name={contact.fullName} size="lg" />
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{contact.fullName}</h1>
            <p className="text-sm text-slate-500">
              {[contact.jobTitle, contact.companyName, contact.email].filter(Boolean).join(' · ') || 'CRM Contact'}
            </p>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg w-fit border border-slate-200 dark:border-slate-800">
          {(['timeline', 'notes', 'tasks', 'deals'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                tab === t
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t} ({t === 'timeline' ? relatedActivities.length : t === 'notes' ? relatedNotes.length : t === 'tasks' ? relatedTasks.length : relatedDeals.length})
            </button>
          ))}
        </div>

        {tab === 'timeline' && (
          <div className="space-y-4">
            {editable && (
              <form
                onSubmit={handleLogActivity}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    className="w-36 h-8 text-xs"
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ActivityType)}
                  >
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                    <option value="meeting">Meeting</option>
                    <option value="note">Note</option>
                  </Select>
                  <Input
                    required
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    placeholder={`Log an interaction with ${contact.fullName}...`}
                    className="flex-1 h-8 text-xs"
                  />
                  <Button type="submit" size="sm">
                    <PhoneCall className="w-3.5 h-3.5" />
                    Log Activity
                  </Button>
                </div>
                <Input
                  value={activityDesc}
                  onChange={(e) => setActivityDesc(e.target.value)}
                  placeholder="Optional summary or call outcome..."
                  className="h-8 text-xs"
                />
              </form>
            )}

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {relatedActivities.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No activities logged yet.</div>
              ) : (
                relatedActivities.map((act) => (
                  <div key={act.id} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{act.title}</span>
                      <span className="text-xs text-slate-400">
                        {act.type} · {formatRelativeTime(act.occurredAt || act.createdAt)}
                      </span>
                    </div>
                    {act.description && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{act.description}</p>}
                    <div className="text-[11px] text-slate-400 mt-1">Recorded by {act.actorName}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-4">
            {editable && (
              <form
                onSubmit={handleAddNote}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <Input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title..."
                />
                <Textarea
                  rows={3}
                  required
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write collaborative notes, meeting takeaways, or next steps..."
                />
                <div className="flex items-center justify-between gap-3">
                  <Select
                    className="w-56 h-8 text-xs"
                    value={noteMentionUid}
                    onChange={(e) => setNoteMentionUid(e.target.value)}
                  >
                    <option value="">Mention teammate (optional)...</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>@{m.displayName}</option>
                    ))}
                  </Select>
                  <Button type="submit" size="sm">Save Note</Button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {relatedNotes.map((n) => {
                const noteComments = comments.filter((c) => c.targetType === 'note' && c.targetId === n.id);
                return (
                  <div key={n.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{n.title}</h4>
                        <div className="text-xs text-slate-400">
                          {n.createdByName} · {formatRelativeTime(n.createdAt)}
                        </div>
                      </div>
                      {(manageable || n.createdBy === user?.uid) && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!activeWorkspaceId) return;
                            try {
                              await deleteNote(activeWorkspaceId, n.id);
                              toast.success('Note deleted.');
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : 'Failed to delete note.');
                            }
                          }}
                          className="text-xs text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{n.content}</p>

                    {/* Comments on Note */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      {noteComments.map((c) => (
                        <div key={c.id} className="text-xs bg-slate-50 dark:bg-slate-800/50 rounded-lg px-3 py-2">
                          <span className="font-medium">{c.authorName}:</span> {c.body}
                        </div>
                      ))}
                      {editable && (
                        <div className="flex gap-2">
                          <Input
                            className="h-8 text-xs"
                            value={commentBody[n.id] || ''}
                            onChange={(e) => setCommentBody((p) => ({ ...p, [n.id]: e.target.value }))}
                            placeholder="Add a comment..."
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              const body = (commentBody[n.id] || '').trim();
                              if (!body || !activeWorkspaceId || !user) return;
                              try {
                                await createComment(
                                  activeWorkspaceId,
                                  { targetType: 'note', targetId: n.id, body },
                                  { uid: user.uid, name: actorName }
                                );
                                setCommentBody((p) => ({ ...p, [n.id]: '' }));
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : 'Failed to post comment.');
                              }
                            }}
                          >
                            <Send className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-4">
            {editable && (
              <form
                onSubmit={handleAddTask}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <Input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Create follow-up task..."
                  className="flex-1 h-8 text-xs"
                />
                <Input type="date" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} className="w-40 h-8 text-xs" />
                <Button type="submit" size="sm">
                  <Plus className="w-3.5 h-3.5" />
                  Add Task
                </Button>
              </form>
            )}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {relatedTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No tasks linked to this contact.</div>
              ) : (
                relatedTasks.map((t) => (
                  <div key={t.id} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{t.title}</div>
                      <div className="text-xs text-slate-500">Due {t.dueDate} · {t.assigneeName}</div>
                    </div>
                    <SemanticStatus status={t.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'deals' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {relatedDeals.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No deals linked to this contact.</div>
            ) : (
              relatedDeals.map((d) => (
                <Link key={d.id} to={`/deals/${d.id}`} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <div>
                    <div className="text-sm font-medium">{d.name}</div>
                    <div className="text-xs text-slate-500">{d.stage} · {d.probability}% probability</div>
                  </div>
                  <div className="font-mono font-semibold text-sm tabular-nums">
                    {formatCurrency(d.value, d.currency || workspace?.currency)}
                  </div>
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <Modal open={emailModalOpen} onClose={() => setEmailModalOpen(false)} title="AI Follow-Up Email Drafter" maxWidth="max-w-lg">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Email Goal</label>
            <Input value={emailGoal} onChange={(e) => setEmailGoal(e.target.value)} />
          </div>
          <Button onClick={handleDraftEmail} disabled={aiLoading}>
            <Sparkles className="w-4 h-4" />
            {aiLoading ? 'Drafting...' : 'Generate Draft'}
          </Button>
          {emailDraft && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500">Subject</div>
                <div className="text-sm font-medium">{emailDraft.subject}</div>
              </div>
              <Textarea rows={6} value={emailDraft.body} readOnly />
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`Subject: ${emailDraft.subject}\n\n${emailDraft.body}`);
                      toast.success('Copied email draft to clipboard.');
                    } catch {
                      toast.error('Unable to copy to clipboard.');
                    }
                  }}
                >
                  Copy Draft
                </Button>
                {editable && (
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (!activeWorkspaceId || !user) return;
                      try {
                        await logActivity(activeWorkspaceId, {
                          type: 'email',
                          title: `Sent email: ${emailDraft.subject}`,
                          description: emailDraft.body.slice(0, 400),
                          contactId: contact.id,
                          companyId: contact.companyId,
                          actorId: user.uid,
                          actorName,
                        });
                        setEmailModalOpen(false);
                        toast.success('Email logged to timeline.');
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : 'Failed to log email.');
                      }
                    }}
                  >
                    Log to Timeline
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Contact"
        description={`Delete "${contact.fullName}" permanently?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (activeWorkspaceId) {
            try {
              await deleteContact(activeWorkspaceId, contact.id);
              toast.success('Contact deleted.');
              navigate('/contacts');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Failed to delete contact.');
            }
          }
        }}
      />
    </AppShell>
  );
}
