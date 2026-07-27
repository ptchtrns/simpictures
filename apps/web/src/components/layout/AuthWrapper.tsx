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
  user: null,
  setUser: () => {},
});

const AuthWrapper = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<SessionUserRow | null | undefined>(
    undefined,
  );
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/v1/me');
        setUser(await res.json());
      } catch (error) {
        console.error('Error fetching user', error);
      }
    };

    fetchUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthWrapper;
