'use client';

import { Session } from '@/app/types/data/session';
import FormGroup from '@/components/common/FormGroup';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const Sessions = () => {
  const queryClient = useQueryClient();

  const { data: sessions = [], isLoading } = useQuery<Session[]>({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data } = await axios.get('/api/v1/settings/account/sessions');
      return data;
    },
  });

  async function handleLogOut(public_uuid: string) {
    await axios.delete('/api/v1/settings/account/sessions', {
      data: { public_uuid },
    });
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
  }

  if (isLoading) return <LoadingAnimationCircle size="sm" />;

  return (
    <FormGroup title='Sessions' className="p-4 flex flex-col gap-2">
      {sessions.map((session) => (
        <div
          key={session.public_uuid}
          className="not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold">{session.platform}</span>
            <div className="flex items-center gap-3">
              {session.is_current ? (
                <span className="text-xs text-green-500 font-semibold">
                  Current session
                </span>
              ) : (
                <button
                  className="text-sp-red-400 font-bold"
                  onClick={() => handleLogOut(session.public_uuid)}
                >
                  <FontAwesomeIcon icon={faRightFromBracket} />
                </button>
              )}
            </div>
          </div>
          <div className="block mt-1 text-sp-gray-500 dark:text-sp-gray-400">
            {session.ip} {session.location ? `· ${session.location}` : ''}
          </div>
        </div>
      ))}
    </FormGroup>
  );
};

export default Sessions;
