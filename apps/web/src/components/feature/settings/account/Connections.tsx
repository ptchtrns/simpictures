'use client';

import { Button } from '@/components/common/Button';
import FormGroup from '@/components/common/FormGroup';
import { UserConnection } from '@/app/types/data/userConnection';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface ConnectionsProps {
  connections: UserConnection[];
}

interface ProviderConfig {
  label: string;
  icon: typeof faDiscord;
  variant: 'discord';
  getOAuthUrl: () => string;
}

const PROVIDERS: Record<string, ProviderConfig> = {
  discord: {
    label: 'Discord',
    icon: faDiscord,
    variant: 'discord',
    getOAuthUrl: () => {
      const params = new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
        redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
        response_type: 'code',
        scope: 'identify',
      });
      return `https://discord.com/oauth2/authorize?${params}`;
    },
  },
};

const Connections = ({ connections }: ConnectionsProps) => {
  const router = useRouter();
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const connectionMap = Object.fromEntries(connections.map((c) => [c.provider, c]));

  async function handleDisconnect(provider: string) {
    setLoadingProvider(provider);
    await axios.delete(`/api/v1/settings/account/connections/${provider}`);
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
                <span className="text-xs text-sp-gray-500 dark:text-sp-gray-400">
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
    </FormGroup>
  );
};

export default Connections;
