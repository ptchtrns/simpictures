'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Controller,
  useForm,
  useWatch,
  type FieldValues,
  type Path,
  type UseFormSetError,
} from 'react-hook-form';
import {
  faAt,
  faBan,
  faCheck,
  faFileExport,
  faFingerprint,
  faRightFromBracket,
  faUser,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import {
  USER_ROLES,
  USER_ROLE_LABELS,
  type UserRole,
  type UserRoleObject,
} from '@simpictures/shared';

import Modal from '@/components/common/Modal';
import Input from '@/components/common/Input';
import Checkbox from '@/components/common/Checkbox';
import Separator from '@/components/common/Separator';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { Button } from '@/components/common/Button';
import SearchableSelect from '@/components/common/SearchableSelect';
import { displayDate } from '@/lib/utils/displayDate';
import { BADGE_CONFIG } from '@/lib/badges';
import { useIdentityCheckedFetch } from '@/lib/hooks/useIdentityCheckedFetch';

type ModeratedUser = {
  id: number;
  username: string;
  email: string;
  createdAt: string;
  roles: UserRoleObject[];
  sessionIps: string[];
  sessionCount: number;
  passkeyCount: number;
};

type RoleOption = { value: UserRole; label: string };

type RolesFormInputs = { roles: RoleOption[]; hiddenBadgeRoles: UserRole[] };
type IdentityFormInputs = { username: string; email: string };
type BlocklistFormInputs = {
  ips: string[];
  username: boolean;
  email: boolean;
  note: string;
};

type ApiBody = {
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, number>;
};

const roleOptions: RoleOption[] = USER_ROLES.map((role) => ({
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

/*
 * Field errors land on the input that caused them, everything else on the
 * root, which is where each section prints it.
 */
function applyServerErrors<T extends FieldValues>(
  body: ApiBody,
  setError: UseFormSetError<T>,
  fallback: string,
) {
  if (body.fieldErrors) {
    Object.entries(body.fieldErrors).forEach(([field, message]) => {
      setError(field as Path<T>, { type: 'server', message });
    });
    return;
  }
  setError('root', { type: 'server', message: body.message ?? fallback });
}

/* Each section submits on its own, so one failure never hides another. */
const Section = ({
  title,
  description,
  onSubmit,
  error,
  success,
  children,
}: {
  title: string;
  description: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  error?: string;
  success: string | null;
  children: React.ReactNode;
}) => (
  <form onSubmit={onSubmit} className="flex flex-col gap-3">
    <div>
      <h3 className="font-bold">{title}</h3>
      <span className="text-sp-gray-500 dark:text-sp-gray-400">
        {description}
      </span>
    </div>
    {children}
    {error && <FormMessage>{error}</FormMessage>}
    {success && <FormMessage type="success">{success}</FormMessage>}
  </form>
);

class IdentityCheckDismissed extends Error {}

const UserModerationModal = ({
  isOpen,
  onClose,
  userId,
}: {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
}) => {
  const checkedFetch = useIdentityCheckedFetch();
  const queryClient = useQueryClient();

  // Opening the panel needs a passkey check like its actions, see
  // identityCheckResponse. A dismissed check closes the panel.
  const { data, isError, refetch } = useQuery<ModeratedUser>({
    queryKey: ['moderatedUser', userId],
    enabled: isOpen,
    queryFn: async () => {
      const res = await checkedFetch(`/api/v1/moderation/user/${userId}`);
      const body = await res.json();
      if (body.identityCheckRequired) {
        onClose();
        throw new IdentityCheckDismissed();
      }
      if (!res.ok) throw new Error(messageOf(body, 'Could not load this user'));
      return body.data;
    },
    retry: (failureCount, error) =>
      !(error instanceof IdentityCheckDismissed) && failureCount < 3,
  });

  // Nothing stays cached once closed, reopening loads through the check again
  useEffect(() => {
    if (!isOpen)
      queryClient.removeQueries({ queryKey: ['moderatedUser', userId] });
  }, [isOpen, userId, queryClient]);

  /*
   * The loaded row feeds the forms through `values`, so a refetch flows
   * straight into the inputs. Edits that have not been saved yet survive it.
   */
  const rolesForm = useForm<RolesFormInputs>({
    values: {
      roles: (data?.roles ?? []).map((role) => ({
        value: role.name,
        label: USER_ROLE_LABELS[role.name],
      })),
      hiddenBadgeRoles: (data?.roles ?? [])
        .filter((role) => role.hidden)
        .map((role) => role.name),
    },
    resetOptions: { keepDirtyValues: true },
  });
  const selectedRoles = useWatch({ control: rolesForm.control, name: 'roles' });
  const badgeRoleOptions = selectedRoles.filter((role) =>
    Boolean(BADGE_CONFIG[role.value]),
  );

  const identityForm = useForm<IdentityFormInputs>({
    values: { username: data?.username ?? '', email: data?.email ?? '' },
    resetOptions: { keepDirtyValues: true },
  });
  const sessionsForm = useForm();
  const twoFactorForm = useForm();
  const blocklistForm = useForm<BlocklistFormInputs>({
    defaultValues: { ips: [], username: false, email: false, note: '' },
  });
  const gdprForm = useForm();

  const [rolesSuccess, setRolesSuccess] = useState<string | null>(null);
  const [identitySuccess, setIdentitySuccess] = useState<string | null>(null);
  const [sessionsSuccess, setSessionsSuccess] = useState<string | null>(null);
  const [twoFactorSuccess, setTwoFactorSuccess] = useState<string | null>(null);
  const [blockSuccess, setBlockSuccess] = useState<string | null>(null);
  const [gdprSuccess, setGdprSuccess] = useState<string | null>(null);

  const saveRoles = async ({ roles, hiddenBadgeRoles }: RolesFormInputs) => {
    setRolesSuccess(null);
    const res = await checkedFetch(`/api/v1/moderation/user/${userId}/roles`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roles: roles.map((option) => option.value),
        hiddenBadgeRoles,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(body, rolesForm.setError, 'Could not save the roles');
      return;
    }
    /* Reset off the saved row, so the fields stop counting as edited. */
    const { data: saved } = await refetch();
    rolesForm.reset(
      saved && {
        roles: saved.roles.map((role) => ({
          value: role.name,
          label: USER_ROLE_LABELS[role.name],
        })),
        hiddenBadgeRoles: saved.roles
          .filter((role) => role.hidden)
          .map((role) => role.name),
      },
    );
    setRolesSuccess('Roles saved.');
  };

  const saveIdentity = async (values: IdentityFormInputs) => {
    setIdentitySuccess(null);
    const res = await checkedFetch(`/api/v1/moderation/user/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(
        body,
        identityForm.setError,
        'Could not save the changes',
      );
      return;
    }
    const { data: saved } = await refetch();
    identityForm.reset(
      saved && { username: saved.username, email: saved.email },
    );
    setIdentitySuccess('Username and e-mail saved.');
  };

  const revokeSessions = async () => {
    setSessionsSuccess(null);
    const res = await checkedFetch(
      `/api/v1/moderation/user/${userId}/sessions`,
      {
        method: 'DELETE',
      },
    );
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(
        body,
        sessionsForm.setError,
        'Could not delete the sessions',
      );
      return;
    }
    /* The IPs those sessions carried are gone with them. */
    blocklistForm.setValue('ips', []);
    await refetch();
    setSessionsSuccess(`Deleted ${body.data.revoked} session(s).`);
  };

  const resetTwoFactor = async () => {
    setTwoFactorSuccess(null);
    const res = await checkedFetch(
      `/api/v1/moderation/user/${userId}/two-factor`,
      {
        method: 'DELETE',
      },
    );
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(
        body,
        twoFactorForm.setError,
        'Could not reset two-factor authentication',
      );
      return;
    }
    await refetch();
    setTwoFactorSuccess(
      `Removed ${body.data.removed} passkey(s) and the recovery codes.`,
    );
  };

  const addToBlocklist = async ({ note, ...values }: BlocklistFormInputs) => {
    setBlockSuccess(null);
    const res = await checkedFetch(
      `/api/v1/moderation/user/${userId}/blocklist`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          ...(note.trim() && { note: note.trim() }),
        }),
      },
    );
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(
        body,
        blocklistForm.setError,
        'Could not update the blocklist',
      );
      return;
    }
    const { requested, added } = body.data;
    setBlockSuccess(
      added === requested
        ? `Blocked ${added} value(s).`
        : `Blocked ${added} value(s); ${requested - added} already on the list.`,
    );
  };

  const requestGdprExport = async () => {
    if (!data) return;
    setGdprSuccess(null);
    const res = await checkedFetch('/api/v1/moderation/gdpr-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: data.username }),
    });
    const body = await res.json();
    if (!res.ok) {
      applyServerErrors(
        body,
        gdprForm.setError,
        'Could not trigger the export',
      );
      return;
    }
    setGdprSuccess(
      'Export triggered. The user gets an e-mail once the archive is ready.',
    );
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
              onSubmit={rolesForm.handleSubmit(saveRoles)}
              error={rolesForm.formState.errors.root?.message}
              success={rolesSuccess}
            >
              <Controller
                name="roles"
                control={rolesForm.control}
                render={({ field }) => (
                  <SearchableSelect
                    id="moderationRoles"
                    name={field.name}
                    icon={faUserShield}
                    isMulti
                    options={roleOptions}
                    placeholder="No roles"
                    value={field.value}
                    onChange={(selected: RoleOption[]) =>
                      field.onChange(selected)
                    }
                    message={rolesForm.formState.errors.roles?.message}
                  />
                )}
              />
              {badgeRoleOptions.length > 0 && (
                <div>
                  <span className="block mb-2">Hide badges</span>
                  <Controller
                    name="hiddenBadgeRoles"
                    control={rolesForm.control}
                    render={({ field }) => (
                      <>
                        {badgeRoleOptions.map((role) => (
                          <Checkbox
                            key={role.value}
                            id={`moderationHideBadge-${role.value}`}
                            checked={field.value.includes(role.value)}
                            onChange={(e) =>
                              field.onChange(
                                e.target.checked
                                  ? [...field.value, role.value]
                                  : field.value.filter(
                                      (value) => value !== role.value,
                                    ),
                              )
                            }
                          >
                            {role.label}
                          </Checkbox>
                        ))}
                      </>
                    )}
                  />
                </div>
              )}
              <Button
                icon={faCheck}
                submit
                text={
                  rolesForm.formState.isSubmitting ? 'Saving...' : 'Save roles'
                }
                variant="blue"
                disabled={rolesForm.formState.isSubmitting}
              />
            </Section>

            <Separator />

            <Section
              title="Username and e-mail"
              description="A moderator-set e-mail counts as verified, the account holder is never asked to confirm it."
              onSubmit={identityForm.handleSubmit(saveIdentity)}
              error={identityForm.formState.errors.root?.message}
              success={identitySuccess}
            >
              <Input
                icon={faUser}
                type="text"
                id="moderationUsername"
                label="Username"
                placeholder="Username"
                maxLength={20}
                message={identityForm.formState.errors.username?.message}
                {...identityForm.register('username', {
                  required: 'Username is required',
                })}
              />
              <Input
                icon={faAt}
                type="email"
                id="moderationEmail"
                label="E-mail"
                placeholder="E-mail"
                maxLength={75}
                message={identityForm.formState.errors.email?.message}
                {...identityForm.register('email', {
                  required: 'E-mail is required',
                })}
              />
              <Button
                icon={faCheck}
                submit
                text={
                  identityForm.formState.isSubmitting
                    ? 'Saving...'
                    : 'Save username and e-mail'
                }
                variant="blue"
                disabled={identityForm.formState.isSubmitting}
              />
            </Section>

            <Separator />

            <Section
              title="Sessions"
              description={`This account currently holds ${data.sessionCount} session(s). Deleting them signs the user out everywhere.`}
              onSubmit={sessionsForm.handleSubmit(revokeSessions)}
              error={sessionsForm.formState.errors.root?.message}
              success={sessionsSuccess}
            >
              <Button
                icon={faRightFromBracket}
                submit
                text={
                  sessionsForm.formState.isSubmitting
                    ? 'Deleting...'
                    : 'Delete all sessions'
                }
                variant="red"
                disabled={
                  sessionsForm.formState.isSubmitting || data.sessionCount === 0
                }
              />
            </Section>

            <Separator />

            <Section
              title="Two-factor authentication"
              description={
                data.passkeyCount > 0
                  ? `On, with ${data.passkeyCount} passkey(s). Resetting removes every passkey and recovery code, so the user can log in with only the password or Google. Do it only after confirming the request comes from the account owner. The user is notified by e-mail.`
                  : 'Off, this account has no passkeys.'
              }
              onSubmit={twoFactorForm.handleSubmit(resetTwoFactor)}
              error={twoFactorForm.formState.errors.root?.message}
              success={twoFactorSuccess}
            >
              <Button
                icon={faFingerprint}
                submit
                text={
                  twoFactorForm.formState.isSubmitting
                    ? 'Resetting...'
                    : 'Reset two-factor authentication'
                }
                variant="red"
                disabled={
                  twoFactorForm.formState.isSubmitting ||
                  data.passkeyCount === 0
                }
              />
            </Section>

            <Separator />

            <Section
              title="Blocklist"
              description="Blocked usernames and e-mails cannot be used to sign up again. Check for shared addresses before blocking an IP."
              onSubmit={blocklistForm.handleSubmit(addToBlocklist)}
              error={blocklistForm.formState.errors.root?.message}
              success={blockSuccess}
            >
              {data.sessionIps.length > 0 ? (
                <div>
                  <span className="block mb-2">Session IPs</span>
                  <Controller
                    name="ips"
                    control={blocklistForm.control}
                    render={({ field }) => (
                      <>
                        {data.sessionIps.map((ip) => (
                          <Checkbox
                            key={ip}
                            id={`blockIp-${ip}`}
                            checked={field.value.includes(ip)}
                            onChange={(e) =>
                              field.onChange(
                                e.target.checked
                                  ? [...field.value, ip]
                                  : field.value.filter((value) => value !== ip),
                              )
                            }
                          >
                            {ip}
                          </Checkbox>
                        ))}
                      </>
                    )}
                  />
                </div>
              ) : (
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  No session IPs to block, this account holds no sessions.
                </span>
              )}
              <div>
                <Controller
                  name="username"
                  control={blocklistForm.control}
                  render={({ field }) => (
                    <Checkbox
                      id="blockUsername"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    >
                      Username ({data.username})
                    </Checkbox>
                  )}
                />
                <Controller
                  name="email"
                  control={blocklistForm.control}
                  render={({ field }) => (
                    <Checkbox
                      id="blockEmail"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    >
                      E-mail ({data.email})
                    </Checkbox>
                  )}
                />
              </div>
              <Input
                icon={faBan}
                type="text"
                id="blockNote"
                label="Note"
                placeholder="Why this is being blocked"
                maxLength={500}
                message={blocklistForm.formState.errors.note?.message}
                {...blocklistForm.register('note')}
              />
              <Button
                icon={faBan}
                submit
                text={
                  blocklistForm.formState.isSubmitting
                    ? 'Blocking...'
                    : 'Add to blocklist'
                }
                variant="red"
                disabled={blocklistForm.formState.isSubmitting}
              />
            </Section>

            <Separator />

            <Section
              title="GDPR data export"
              description="Triggers a full personal data export. The user receives a download link that needs their account password. Use only for verified GDPR requests from Jira, every request is logged and no more than five are accepted in two hours."
              onSubmit={gdprForm.handleSubmit(requestGdprExport)}
              error={gdprForm.formState.errors.root?.message}
              success={gdprSuccess}
            >
              <Button
                icon={faFileExport}
                submit
                text={
                  gdprForm.formState.isSubmitting
                    ? 'Loading...'
                    : 'Request GDPR export'
                }
                variant="blue"
                disabled={gdprForm.formState.isSubmitting}
              />
            </Section>
          </div>
        </>
      )}
    </Modal>
  );
};

export default UserModerationModal;
