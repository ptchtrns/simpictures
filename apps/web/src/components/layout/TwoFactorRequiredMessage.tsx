'use client';

import { useContext } from 'react';
import Link from 'next/link';
import { USER_ROLE_LABELS } from '@simpictures/shared';
import WarningBlock from '@/components/common/WarningBlock';
import { rolesMissingTwoFactor } from '@/lib/utils/authPredicates';
import { AuthContext } from './AuthWrapper';

const TwoFactorRequiredMessage = () => {
  const { user } = useContext(AuthContext);
  const roles = rolesMissingTwoFactor(user);
  if (roles.length === 0) return null;

  return (
    <WarningBlock variation="warning" className="mb-4">
      <span>
        Some of your roles need two-factor authentication and are paused until
        you turn it on: {roles.map((role) => USER_ROLE_LABELS[role]).join(', ')}
        . Add a passkey in your{' '}
        <Link href="/settings/account" className="underline">
          account settings
        </Link>
        .
      </span>
    </WarningBlock>
  );
};

export default TwoFactorRequiredMessage;
