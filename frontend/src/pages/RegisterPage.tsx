import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage, getErrorStatus } from "../api/client";
import { register } from "../api/auth-service";
import { useAuth } from "../context/AuthContext";
import { ErrorMessage } from "../components/common/StatusMessage";

// Giriş sayfasının kopyası + iki alan daha: ad soyad ve şifre tekrarı
interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
  password2?: string;
}

function checkRegister(name: string, email: string, password: string, password2: string) {
  const result: RegisterErrors = {};
  if (name.trim().length < 3) result.name = "Ad soyad en az 3 harf olmalı.";
  if (!email.includes("@")) result.email = "E-posta adresinde @ işareti olmalı.";
  if (password.length < 6) result.password = "Şifre en az 6 karakterden oluşmalı.";
  if (password2 !== password) result.password2 = "Şifreler aynı değil.";
  return result;
}

// Alan kontrolleri → POST /auth/register → aynı bilgilerle giriş → yönetim sayfası
function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const found = checkRegister(name, email, password, password2);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true); // istek sürerken düğme kilitli
    setServerError("");
    try {
      await register(name.trim(), email.trim(), password);
      await login(email.trim(), password); // kayıt başarılı: aynı bilgilerle giriş
      navigate("/admin");
    } catch (err) {
      setServerError(getErrorStatus(err) === 409 ? "Bu e-posta zaten kayıtlı." : getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="kayit-baslik">
      <h2 id="kayit-baslik" className="bolum-baslik">
        Kayıt Ol
      </h2>

      {serverError && <ErrorMessage message={serverError} />}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="alan">
          <label htmlFor="name">Ad Soyad</label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name) || undefined}
            aria-describedby="name-hata"
          />
          <span id="name-hata" className="hata-metni">
            {errors.name}
          </span>
        </div>

        <div className="alan">
          <label htmlFor="email">E-posta adresi</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="ornek@ogr.edu.tr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby="email-hata"
          />
          <span id="email-hata" className="hata-metni">
            {errors.email}
          </span>
        </div>

        <div className="alan">
          <label htmlFor="password">Şifre</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password) || undefined}
            aria-describedby="password-hata"
          />
          <span id="password-hata" className="hata-metni">
            {errors.password}
          </span>
        </div>

        <div className="alan">
          <label htmlFor="password2">Şifre (tekrar)</label>
          <input
            id="password2"
            name="password2"
            type="password"
            autoComplete="new-password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            aria-invalid={Boolean(errors.password2) || undefined}
            aria-describedby="password2-hata"
          />
          <span id="password2-hata" className="hata-metni">
            {errors.password2}
          </span>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? "Kayıt yapılıyor…" : "Kayıt ol"}
        </button>
      </form>

      <nav className="form-linkler" aria-label="Hesap bağlantıları">
        <Link to="/login">Zaten hesabın var mı? Giriş yap</Link>
      </nav>
    </section>
  );
}

export default RegisterPage;
