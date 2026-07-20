import React, { createContext, useCallback, useEffect, useState } from "react";
import { ITokenUser, IUserExposedDetail } from "../api/data";
import { ELocalStorageKey, loadFromLocal, saveToLocal } from "../data";
import { axiosEmitter, fetcher } from "../api";

interface IAuthContextProviderProps {
  children?: React.ReactNode;
}

export interface IAuthContext {
  user: IUserExposedDetail | null;
  isLogin: boolean;

  logout: () => void;
  login: (data: ITokenUser) => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<IAuthContext>({
  isLogin: false,
  user: null,
  logout: () => {},
  login: () => {},
});

const setup = (): {
  user: IUserExposedDetail | null;
} => {
  const user = loadFromLocal<IUserExposedDetail>(
    ELocalStorageKey.ACCOUNT,
    true
  );
  return { user };
};

export default function AuthContextProvider({
  children,
}: IAuthContextProviderProps) {
  const { user: sUser } = setup();

  const [isLogin, setIsLogin] = useState<boolean>(sUser != null);

  const [user, setUser] = useState<IUserExposedDetail | null>(sUser);

  // Update the user info
  useEffect(() => {
    if (user == null) return;
    fetcher.getUser(user._id).then((data) => setUser(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(async () => {
    fetcher.logout();
    setUser(null);
    setIsLogin(false);
    localStorage.removeItem(ELocalStorageKey.ACCOUNT);
  }, []);

  const login = useCallback((data: ITokenUser) => {
    saveToLocal(ELocalStorageKey.ACCOUNT, JSON.stringify(data.user));
    setIsLogin(true);
    setUser(data.user);
  }, []);

  useEffect(() => {
    const tokenInvalidEvent = () => {
      logout();
    };
    axiosEmitter.addEventListener("token-invalid", tokenInvalidEvent);
    return () => {
      axiosEmitter.removeEventListener("token-invalid", tokenInvalidEvent);
    };
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        isLogin,
        user,
        logout,
        login,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
