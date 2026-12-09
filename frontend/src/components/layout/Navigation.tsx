import { startTransition } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface MenuLink {
  to: string;
  label: string;
  exact?: boolean; // sadece bu adreste aktif olsun
}

// "/" her adresin başında olduğu için exact (NavLink'te end) gerekir
const PUBLIC_LINKS: MenuLink[] = [
  { to: "/", label: "Ana Sayfa", exact: true },
  { to: "/events", label: "Etkinlikler" },
];
const GUEST_LINKS: MenuLink[] = [
  { to: "/login", label: "Giriş" },
  { to: "/register", label: "Kayıt" },
];
const USER_LINKS: MenuLink[] = [{ to: "/admin", label: "Yönetim" }];

// Menü oturuma göre değişir: kullanıcıyı AuthContext'ten okur.
// NavLink açık sayfaya aria-current="page" ekler; CSS onu beyaz kutuyla gösterir.
function Navigation() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    // İkisi aynı anda çizilsin: yoksa korumalı sayfa (ör. /admin) user=null'u görüp
    // ana sayfa yerine giriş sayfasına yönlendirirdi.
    startTransition(() => {
      logout(); // token silinir, user null olur
      navigate("/"); // ana sayfaya dön
    });
  }

  // Token kontrolü sürerken Giriş/Kayıt bir an görünüp kaybolmasın
  const sessionLinks = loading ? [] : user ? USER_LINKS : GUEST_LINKS;
  const links = [...PUBLIC_LINKS, ...sessionLinks];

  return (
    <nav className="menu" aria-label="Ana menü">
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <NavLink to={link.to} end={link.exact}>
              {link.label}
            </NavLink>
          </li>
        ))}
        {user && (
          <li className="oturum">
            <span className="kullanici-adi">{user.name}</span>
            <button type="button" className="cikis" onClick={handleLogout}>
              Çıkış
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default Navigation;
