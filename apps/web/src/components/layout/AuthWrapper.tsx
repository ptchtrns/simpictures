'use client';

import type { SessionUserRow } from '@/db/queries/sessions';
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useState,
} from 'react';

export const AuthContext = createContext<{
  user: SessionUserRow | null | undefined;
  setUser: Dispatch<SetStateAction<SessionUserRow | null | undefined>>;
}>({
  user: undefined,
  setUser: () => {},
});

const AuthWrapper = ({
  children,
  userPromise,
}: {
  children: ReactNode;
  userPromise: Promise<SessionUserRow | null>;
}) => {
  const [user, setUser] = useState<SessionUserRow | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    userPromise.then((resolvedUser) => {
      if (!cancelled) setUser(resolvedUser);
    });
    return () => {
      cancelled = true;
    };
  }, [userPromise]);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthWrapper;
