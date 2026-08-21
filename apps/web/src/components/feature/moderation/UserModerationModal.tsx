'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  faAt,
  faBan,
  faCheck,
  faFileExport,
  faKey,
  faRightFromBracket,
  faUser,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import {
  USER_ROLES,
  USER_ROLE_LABELS,
  type UserRole,
} from '@simpictures/shared';

import Modal from '@/components/common/Modal';
import Input from '@/components/common/Input';
import Checkbox from '@/components/common/Checkbox';
import Separator from '@/components/common/Separator';
import FormMessage from '@/components/common/FormMessage';
import ThemedReactSelect from '@/components/common/ThemedReactSelect';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { Button } from '@/components/common/Button';
import { displayDate } from '@/lib/utils/displayDate';

type ModeratedUser = {
  id: number;
  username: string;
  email: string;
  createdAt: string;
  roles: UserRole[];
  sessionIps: string[];
  sessionCount: number;
};

type SectionState = {
  busy: boolean;
  error: string | null;
  success: string | null;
};

const idleSection: SectionState = { busy: false, error: null, success: null };

const roleOptions = USER_ROLES.map((role) => ({
  value: role,
  label: USER_ROLE_LABELS[role],
}));

/* First field error if the route reported one, otherwise the root message. */
function messageOf(body: ApiBody, fallback: string): string {
  const fieldError = body.fieldErrors
    ? Object.values(body.fieldErrors)[0]
    : undefined;
  return fieldError ?? body.message ?? fallback;
}

type ApiBody = {
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, number>;
};

/* Each section reports its own outcome, so one failure never hides another. */
const Section = ({
  title,
  description,
  state,
  children,
}: {
  title: string;
  description: string;
  state: SectionState;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div>
      <h3 className="font-bold">{title}</h3>
      <span className="text-sp-gray-500 dark:text-sp-gray-400">
        {description}
      </span>
    </div>
    {children}
    {state.error && <FormMessage>{state.error}</FormMessage>}
    {state.success && <FormMessage type="success">{state.success}</FormMessage>}
  </section>
);

const UserModerationModal = ({
  isOpen,
  onClose,
  userId,
}: {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
}) => {
  const { data, isError, refetch } = useQuery<ModeratedUser>({
    queryKey: ['moderatedUser', userId],
    enabled: isOpen,
    queryFn: async () => {
      const res = await fetch(`/api/v1/moderation/user/${userId}`);
      const body = await res.json();
      if (!res.ok) throw new Error(messageOf(body, 'Could not load this user'));
      return body.data;
    },
  });

  /*
   * The editable fields are drafts layered over the loaded row rather than
   * copies of it, so nothing has to be pushed into state when the row
   * arrives or is refetched. A saved section clears its draft and falls back
   * to whatever the server now reports.
   */
  const [rolesDraft, setRolesDraft] = useState<UserRole[] | null>(null);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);

  const roles = rolesDraft ?? data?.roles ?? [];
  const username = usernameDraft ?? data?.username ?? '';
  const email = emailDraft ?? data?.email ?? '';

  const [rolesState, setRolesState] = useState(idleSection);
  const [identityState, setIdentityState] = useState(idleSection);
  const [sessionsState, setSessionsState] = useState(idleSection);
  const [blockState, setBlockState] = useState(idleSection);
  const [gdprState, setGdprState] = useState(idleSection);

  const [blockIps, setBlockIps] = useState<string[]>([]);
  const [blockUsername, setBlockUsername] = useState(false);
  const [blockEmail, setBlockEmail] = useState(false);
  const [blockNote, setBlockNote] = useState('');
  const [passphrase, setPassphrase] = useState('');

  const saveRoles = async () => {
    setRolesState({ busy: true, error: null, success: null });
    const res = await fetch(`/api/v1/moderation/user/${userId}/roles`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roles }),
    });
    const body = await res.json();
    if (!res.ok) {
      setRolesState({
        busy: false,
        error: messageOf(body, 'Could not save the roles'),
        success: null,
      });
      return;
    }
    setRolesDraft(null);
    await refetch();
    setRolesState({ busy: false, error: null, success: 'Roles saved.' });
  };

  const saveIdentity = async () => {
    setIdentityState({ busy: true, error: null, success: null });
    const res = await fetch(`/api/v1/moderation/user/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email }),
    });
    const body = await res.json();
    if (!res.ok) {
      setIdentityState({
        busy: false,
        error: messageOf(body, 'Could not save the changes'),
        success: null,
      });
      return;
    }
    setUsernameDraft(null);
    setEmailDraft(null);
    await refetch();
    setIdentityState({
      busy: false,
      error: null,
      success: 'Username and e-mail saved.',
    });
  };

  const revokeSessions = async () => {
    setSessionsState({ busy: true, error: null, success: null });
    const res = await fetch(`/api/v1/moderation/user/${userId}/sessions`, {
      method: 'DELETE',
    });
    const body = await res.json();
    if (!res.ok) {
      setSessionsState({
        busy: false,
        error: messageOf(body, 'Could not delete the sessions'),
        success: null,
      });
      return;
    }
    setBlockIps([]);
    await refetch();
    setSessionsState({
      busy: false,
      error: null,
      success: `Deleted ${body.data.revoked} session(s).`,
    });
  };

  const addToBlocklist = async () => {
    setBlockState({ busy: true, error: null, success: null });
    const res = await fetch(`/api/v1/moderation/user/${userId}/blocklist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ips: blockIps,
        username: blockUsername,
        email: blockEmail,
        ...(blockNote.trim() && { note: blockNote.trim() }),
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      setBlockState({
        busy: false,
        error: messageOf(body, 'Could not update the blocklist'),
        success: null,
      });
      return;
    }
    const { requested, added } = body.data;
    setBlockState({
      busy: false,
      error: null,
      success:
        added === requested
          ? `Blocked ${added} value(s).`
          : `Blocked ${added} value(s); ${requested - added} already on the list.`,
    });
  };

  const requestGdprExport = async () => {
    if (!data) return;
    setGdprState({ busy: true, error: null, success: null });
    const res = await fetch('/api/v1/moderation/gdpr-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: data.username, passphrase }),
    });
    const body = await res.json();
    if (!res.ok) {
      setGdprState({
        busy: false,
        error: messageOf(body, 'Could not trigger the export'),
        success: null,
      });
      return;
    }
    setPassphrase('');
    setGdprState({
      busy: false,
      error: null,
      success:
        'Export triggered. The user gets an e-mail once the archive is ready.',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      label="Moderation panel"
      withCloseButton
      isNarrow
    >
      <h2 className="text-2xl font-bold mb-1">Moderation panel</h2>
      {isError && <FormMessage>Could not load this user.</FormMessage>}
      {!data && !isError && <LoadingAnimationCircle className="my-16" />}
      {data && (
        <>
          <span className="block text-sp-gray-500 dark:text-sp-gray-400 mb-6">
            {data.username}, ID {data.id}, joined{' '}
            {displayDate(new Date(data.createdAt))}
          </span>

          <div className="flex flex-col gap-6">
            <Section
              title="Roles"
              description="Roles are independent: holding one never implies another. 'Banned' overrides all of them."
              state={rolesState}
            >
              <ThemedReactSelect
                id="moderationRoles"
                name="roles"
                icon={faUserShield}
                isMulti
                options={roleOptions}
                placeholder="No roles"
                value={roles.map((role) => ({
                  value: role,
                  label: USER_ROLE_LABELS[role],
                }))}
                onChange={(selected: { value: UserRole }[]) =>
                  setRolesDraft(selected.map((option) => option.value))
                }
              />
              <Button
                icon={faCheck}
                text={rolesState.busy ? 'Saving...' : 'Save roles'}
                variant="blue"
                disabled={rolesState.busy}
                onClick={saveRoles}
              />
            </Section>

            <Separator />

            <Section
              title="Username and e-mail"
              description="A moderator-set e-mail counts as verified, the account holder is never asked to confirm it."
              state={identityState}
            >
              <Input
                icon={faUser}
                type="text"
                id="moderationUsername"
                label="Username"
                placeholder="Username"
                maxLength={20}
                value={username}
                onChange={(e) => setUsernameDraft(e.target.value)}
              />
              <Input
                icon={faAt}
                type="email"
                id="moderationEmail"
                label="E-mail"
                placeholder="E-mail"
                maxLength={75}
                value={email}
                onChange={(e) => setEmailDraft(e.target.value)}
              />
              <Button
                icon={faCheck}
                text={
                  identityState.busy ? 'Saving...' : 'Save username and e-mail'
                }
                variant="blue"
                disabled={identityState.busy}
                onClick={saveIdentity}
              />
            </Section>

            <Separator />

            <Section
              title="Sessions"
              description={`This account currently holds ${data.sessionCount} session(s). Deleting them signs the user out everywhere.`}
              state={sessionsState}
            >
              <Button
                icon={faRightFromBracket}
                text={
                  sessionsState.busy ? 'Deleting...' : 'Delete all sessions'
                }
                variant="red"
                disabled={sessionsState.busy || data.sessionCount === 0}
                onClick={revokeSessions}
              />
            </Section>

            <Separator />

            <Section
              title="Blocklist"
              description="Blocked usernames and e-mails cannot be used to sign up again. Check for shared addresses before blocking an IP."
              state={blockState}
            >
              {data.sessionIps.length > 0 ? (
                <div>
                  <span className="block mb-2">Session IPs</span>
                  {data.sessionIps.map((ip) => (
                    <Checkbox
                      key={ip}
                      id={`blockIp-${ip}`}
                      checked={blockIps.includes(ip)}
                      onChange={(e) =>
                        setBlockIps((prev) =>
                          e.target.checked
                            ? [...prev, ip]
                            : prev.filter((value) => value !== ip),
                        )
                      }
                    >
                      {ip}
                    </Checkbox>
                  ))}
                </div>
              ) : (
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  No session IPs to block, this account holds no sessions.
                </span>
              )}
              <div>
                <Checkbox
                  id="blockUsername"
                  checked={blockUsername}
                  onChange={(e) => setBlockUsername(e.target.checked)}
                >
                  Username ({data.username})
                </Checkbox>
                <Checkbox
                  id="blockEmail"
                  checked={blockEmail}
                  onChange={(e) => setBlockEmail(e.target.checked)}
                >
                  E-mail ({data.email})
                </Checkbox>
              </div>
              <Input
                icon={faBan}
                type="text"
                id="blockNote"
                label="Note"
                placeholder="Why this is being blocked"
                maxLength={500}
                value={blockNote}
                onChange={(e) => setBlockNote(e.target.value)}
              />
              <Button
                icon={faBan}
                text={blockState.busy ? 'Blocking...' : 'Add to blocklist'}
                variant="red"
                disabled={blockState.busy}
                onClick={addToBlocklist}
              />
            </Section>

            <Separator />

            <Section
              title="GDPR data export"
              description="Triggers a full personal data export. The user receives a download link that needs their account password. Use only for verified GDPR requests from Jira."
              state={gdprState}
            >
              <Input
                icon={faKey}
                type="password"
                id="gdprPassphrase"
                label="Export passphrase"
                placeholder="Passphrase"
                maxLength={200}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
              <Button
                icon={faFileExport}
                text={gdprState.busy ? 'Loading...' : 'Request GDPR export'}
                variant="blue"
                disabled={gdprState.busy || passphrase.length === 0}
                onClick={requestGdprExport}
              />
            </Section>
          </div>
        </>
      )}
    </Modal>
  );
};

export default UserModerationModal;
