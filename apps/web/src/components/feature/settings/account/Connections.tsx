import { Button } from '@/components/common/Button';
import FormGroup from '@/components/common/FormGroup';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';

const Connections = () => {
  function getDiscordOAuthUrl() {
    const params = new URLSearchParams({
      client_id: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
      redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
      response_type: 'code',
      scope: 'identify',
    });

    return `https://discord.com/oauth2/authorize?${params}`;
  }
  return (
    <FormGroup title="Connections" className="p-4">
      <div>
        <label className="flex w-full justify-between items-center">
          <span>Connect Discord</span>
          <Button
            icon={faDiscord}
            text="Connect Discord"
            href={getDiscordOAuthUrl()}
            variant="discord"
          />{' '}
        </label>
      </div>
    </FormGroup>
  );
};

export default Connections;
