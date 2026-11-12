'use client';

import { Button } from '@/components/common/Button';
import { clientPlatform } from '@/lib/utils/clientPlatform';
import GoogleLogo from './GoogleLogo';

/*
 * Starts Google sign-in, which falls through to sign-up for a Google account
 * no one has connected. Navigates on click so the platform is read in the
 * browser, not during server rendering.
 */
const GoogleButton = () => (
  <Button
    icon={<GoogleLogo />}
    text="Continue with Google"
    variant="google"
    className="w-full"
    onClick={() => {
      const params = new URLSearchParams({
        intent: 'sign_in',
        platform: clientPlatform(),
      });
      window.location.assign(`/auth/connect/google/initiate?${params}`);
    }}
  />
);

export default GoogleButton;
