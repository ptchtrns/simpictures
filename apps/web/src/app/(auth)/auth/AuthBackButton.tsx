import { faAngleLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';

export default function AuthBackButton({ href }: { href: string }) {
  return (
    <>
      <div className="relative h-12 py-2 mb-3">
        <Link href={href} aria-label="Go back">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faAngleLeft}
            className="absolute m-auto top-0 bottom-0 text-xl"
          />
        </Link>
      </div>
    </>
  );
}
