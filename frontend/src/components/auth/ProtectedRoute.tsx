import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Loading } from "../common/StatusMessage";

// Giriş isteyen sayfaların sarmalayıcısı (yönetim, ekleme, düzenleme)
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  // Token kontrolü bitmeden karar verilmez; yoksa yenilemede giriş sayfasına atılırdı
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default ProtectedRoute;
