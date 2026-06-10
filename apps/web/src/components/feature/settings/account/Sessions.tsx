'use client';

import { Session } from '@/app/types/data/session';
import FormGroup from '@/components/common/FormGroup';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import {
  faEye,
  faEyeSlash,
  faRightFromBracket,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

const Sessions = () => {
  const queryClient = useQueryClient();
  const [visibleIps, setVisibleIps] = useState<Set<string>>(new Set());
  const toggleIp = (uuid: string) =>
    setVisibleIps((prev) => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid);
      else next.add(uuid);
      return next;
    });

  const { data: sessions = [], isLoading } = useQuery<Session[]>({
    queryKey: ['sessions'],
    queryFn: async () => {
      return fetch('/api/v1/settings/account/sessions')
        .then((r) => r.json())
        .then((res) => res.data);
    },
  });

  async function handleLogOut(public_uuid: string) {
    await fetch('/api/v1/settings/account/sessions', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ public_uuid }),
    });
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
  }

  if (isLoading) return <LoadingAnimationCircle size="sm" />;

  return (
    <FormGroup title="Sessions" className="p-4 flex flex-col gap-2">
      {sessions.map((session) => (
        <div
          key={session.public_uuid}
          className="not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold">{session.platform}</span>
            <div className="flex items-center gap-3">
              {session.is_current ? (
                <span className="text-xs text-green-500 font-semibold text-right">
                  Current session
                </span>
              ) : (
                <button
                  className="text-sp-red-400 font-bold"
                  aria-label="Log out this session"
                  onClick={() => handleLogOut(session.public_uuid)}
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faRightFromBracket}
                  />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1 text-sp-gray-500 dark:text-sp-gray-400">
            <span>
              {visibleIps.has(session.public_uuid) ? session.ip : '••••••••'}
            </span>
            {session.location ? <span>· {session.location}</span> : null}
            <button
              onClick={() => toggleIp(session.public_uuid)}
              aria-label={
                visibleIps.has(session.public_uuid)
                  ? 'Hide IP address'
                  : 'Show IP address'
              }
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={visibleIps.has(session.public_uuid) ? faEyeSlash : faEye}
              />
            </button>
          </div>
        </div>
      ))}
    </FormGroup>
  );
};

export default Sessions;
