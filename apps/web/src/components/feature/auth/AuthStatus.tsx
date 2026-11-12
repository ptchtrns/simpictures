import { ComponentProps, ReactNode } from 'react';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '@/components/common/Button';
import AuthBackButton from './AuthBackButton';

/*
 * Outcome screen of an auth flow, e.g. a sent e-mail or a failed connection:
 * a title, a message, a large icon and an optional link to continue.
 */
const AuthStatus = ({
  title,
  message,
  icon,
  backHref,
  action,
}: {
  title: string;
  message: ReactNode;
  icon: IconDefinition;
  backHref?: string;
  action?: {
    href: string;
    text: string;
    variant?: ComponentProps<typeof Button>['variant'];
  };
}) => (
  <>
    {backHref && <AuthBackButton href={backHref} />}
    <h1 className="text-3xl font-extrabold block mb-2">{title}</h1>
    <p className="text-base font-normal block mb-12">{message}</p>
    <FontAwesomeIcon
      aria-hidden="true"
      icon={icon}
      className="text-8xl block text-center w-full mb-12"
    />
    {action && (
      <Button
        icon={faAngleRight}
        href={action.href}
        variant={action.variant ?? 'blue'}
        text={action.text}
        className="mb-4 w-full"
      />
    )}
  </>
);

export default AuthStatus;
