import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage, getErrorStatus } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { ErrorMessage } from "../components/common/StatusMessage";

interface LoginErrors {
  email?: string;
  password?: string;
}

// Kurallar ayrı bir fonksiyonda: e-postada @ olmalı, şifre en az 6 karakter
function checkLogin(email: string, password: string): LoginErrors {
  const result: LoginErrors = {};
  if (!email.includes("@")) {
    result.email = "E-posta adresinde @ işareti olmalı.";
  }
  if (password.length < 6) {
    result.password = "Şifre en az 6 karakterden oluşmalı.";
  }
  return result;
}

// Önce alan kontrolleri, geçerse backend'e giriş isteği (POST /auth/login)
function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const found = checkLogin(email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true); // istek sürerken düğme kilitli
    setServerError("");
    try {
      await login(email.trim(), password); // token localStorage'a, kullanıcı AuthContext'e
      navigate("/admin");
    } catch (err) {
      // 401: hangisinin yanlış olduğu söylenmez. Form temizlenmez, sayfa değişmez.
      setServerError(getErrorStatus(err) === 401 ? "E-posta ya da şifre hatalı." : getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="giris-baslik">
      <h2 id="giris-baslik" className="bolum-baslik">
        Giriş Yap
      </h2>

      {serverError && <ErrorMessage message={serverError} />}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="alan">
          <label htmlFor="email">E-posta adresi</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password) || undefined}
            aria-describedby="password-hata"
          />
          <span id="password-hata" className="hata-metni">
            {errors.password}
          </span>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? "Giriş yapılıyor…" : "Giriş yap"}
        </button>
      </form>

      <nav className="form-linkler" aria-label="Hesap bağlantıları">
        <Link to="/forgot-password">Şifremi unuttum</Link>
        <Link to="/register">Hesabın yok mu? Kayıt ol</Link>
      </nav>
    </section>
  );
}

export default LoginPage;
