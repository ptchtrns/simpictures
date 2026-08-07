import { faAngleLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';

const AuthBackButton = ({ href }: { href: string }) => {
  return (
    <Link href={href} aria-label="Go back" className="self-start">
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faAngleLeft}
        className="text-xl"
      />
    </Link>
  );
};

export default AuthBackButton;
