'use client';

import { Button } from '@/components/common/Button';
import FormGroup from '@/components/common/FormGroup';
import type { UserConnectionRow } from '@/db/queries/userConnections';
import { faDiscord, faPatreon } from '@fortawesome/free-brands-svg-icons';
import GoogleLogo from '@/components/feature/auth/GoogleLogo';
import FormMessage from '@/components/common/FormMessage';
import { useRouter } from 'next/navigation';
import { ComponentProps, useState } from 'react';
import { useIdentityCheckedFetch } from '@/lib/hooks/useIdentityCheckedFetch';

interface ConnectionsProps {
  connections: UserConnectionRow[];
}

interface ProviderConfig {
  label: string;
  icon: ComponentProps<typeof Button>['icon'];
  variant: 'discord' | 'patreon' | 'google';
  getOAuthUrl: () => string;
}

const PROVIDERS: Record<string, ProviderConfig> = {
  google: {
    label: 'Google',
    icon: <GoogleLogo />,
    variant: 'google',
    getOAuthUrl: () => '/auth/connect/google/initiate?intent=connect',
  },
  discord: {
    label: 'Discord',
    icon: faDiscord,
    variant: 'discord',
    getOAuthUrl: () => '/auth/connect/discord/initiate?returnTo=settings',
  },
  patreon: {
    label: 'Patreon',
    icon: faPatreon,
    variant: 'patreon',
    getOAuthUrl: () => '/auth/connect/patreon/initiate',
  },
};

const Connections = ({ connections }: ConnectionsProps) => {
  const router = useRouter();
  const checkedFetch = useIdentityCheckedFetch();
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const connectionMap = Object.fromEntries(
    connections.map((c) => [c.provider, c]),
  );

  async function handleDisconnect(provider: string) {
    setLoadingProvider(provider);
    setMessage('');
    const res = await checkedFetch(
      `/api/v1/settings/account/connections/${provider}`,
      {
        method: 'DELETE',
      },
    );
    if (!res.ok) setMessage((await res.json()).message);
    router.refresh();
    setLoadingProvider(null);
  }

  return (
    <FormGroup title="Connections" className="p-4 flex flex-col gap-3">
      {Object.entries(PROVIDERS).map(([key, config]) => {
        const connection = connectionMap[key];
        return (
          <div key={key} className="flex w-full justify-between items-center">
            <div className="flex flex-col">
              <span>{config.label}</span>
              {connection && (
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  {connection.username}
                </span>
              )}
            </div>
            {connection ? (
              <button
                className="text-sp-red-400 font-bold"
                onClick={() => handleDisconnect(key)}
                disabled={loadingProvider === key}
              >
                {loadingProvider === key ? 'Disconnecting...' : 'Disconnect'}
              </button>
            ) : (
              <Button
                icon={config.icon}
                text={`Connect ${config.label}`}
                href={config.getOAuthUrl()}
                variant={config.variant}
              />
            )}
          </div>
        );
      })}
      {message && <FormMessage>{message}</FormMessage>}
    </FormGroup>
  );
};

export default Connections;
