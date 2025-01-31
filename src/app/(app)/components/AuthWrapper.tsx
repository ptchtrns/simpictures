"use client";

import checkAuth from "@/app/actions/auth/checkAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import axios from "axios";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useState,
} from "react";

export const AuthContext = createContext<{
  user: CheckAuth | null | undefined;
  setUser: Dispatch<SetStateAction<CheckAuth | null | undefined>>;
}>({
  user: null,
  setUser: () => {},
});

const AuthWrapper = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<CheckAuth | null | undefined>(undefined);
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await axios.get("/api/v1/me")
        setUser(user.data);
      } catch (error) {
        console.error("Error fetching user", error);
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
