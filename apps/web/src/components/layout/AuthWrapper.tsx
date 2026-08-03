'use client';

import type { SessionUserRow } from '@/db/queries/sessions';
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useState,
} from 'react';

export const AuthContext = createContext<{
  user: SessionUserRow | null | undefined;
  setUser: Dispatch<SetStateAction<SessionUserRow | null | undefined>>;
}>({
  user: null,
  setUser: () => {},
});

const AuthWrapper = ({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser: SessionUserRow | null;
}) => {
  const [user, setUser] = useState<SessionUserRow | null | undefined>(
    initialUser,
  );

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthWrapper;
