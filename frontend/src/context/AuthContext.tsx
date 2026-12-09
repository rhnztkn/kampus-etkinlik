import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TOKEN_KEY, getErrorStatus } from "../api/client";
import * as authService from "../api/auth-service";
import type { User } from "../types/user";

/** Context'in taşıdığı değer: giriş yapan kullanıcı + oturum işlemleri */
interface AuthContextValue {
  user: User | null; // giriş yapan kullanıcı ya da null
  loading: boolean; // sayfa açılırken token kontrol ediliyor mu?
  login(email: string, password: string): Promise<User>;
  logout(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Token varsa açılışta /auth/me'ye sorulacak; cevap gelene kadar loading true
  const [loading, setLoading] = useState(() => localStorage.getItem(TOKEN_KEY) !== null);

  // Sayfa yenilenince state sıfırlanır ama token localStorage'da durur: kullanıcıyı geri yükle
  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY) === null) return; // token yok → yapacak bir şey yok

    let active = true; // bileşen kapanınca gelen yanıt state'e yazılmasın
    async function restoreSession() {
      try {
        const me = await authService.getCurrentUser();
        if (active) setUser(me);
      } catch (err) {
        // 401: token'ın süresi dolmuş ya da geçersiz → sil
        if (getErrorStatus(err) === 401) localStorage.removeItem(TOKEN_KEY);
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    async login(email, password) {
      const { token, user: loggedIn } = await authService.login(email, password);
      localStorage.setItem(TOKEN_KEY, token); // yenilemede kaybolmasın diye state'te değil localStorage'da
      setUser(loggedIn);
      return loggedIn;
    },
    logout() {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react/only-export-components -- hook, Provider ile aynı dosyada
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth yalnızca <AuthProvider> içinde kullanılabilir.");
  }
  return ctx;
}
