import { ThemedLink } from '@/components/common/ThemedLink';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Policies',
};

const Developers = async () => {
  return (
    <div>
      <h1 className="text-2xl font-black mt-2 md:mt-10 mb-4">Docs</h1>
      <div>
        <ThemedLink withIcon href="/docs/about">
          About
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/guidelines">
          Guidelines
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/privacy">
          Privacy Policy
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/terms">
          Terms of Service
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/cookies">
          Cookies
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/api">
          Public API
        </ThemedLink>
      </div>
      <div>
        <ThemedLink withIcon href="/docs/acknowledgements">
          Acknowledgements
        </ThemedLink>
      </div>
    </div>
  );
};

export default Developers;
