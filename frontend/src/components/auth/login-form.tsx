"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { signIn } from "next-auth/react";
import {
  getPasswordHint,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "@/lib/auth-validation";
import styles from "./auth-form.module.css";

interface LoginFormProps {
  callbackUrl: string;
  registered?: boolean;
  allowGitHub: boolean;
}

export function LoginForm({
  callbackUrl,
  registered = false,
  allowGitHub,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailValid = useMemo(() => isValidEmail(email), [email]);
  const passwordValid = useMemo(() => isValidPassword(password), [password]);

  async function handleCredentialsLogin(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email: normalizeEmail(email),
      password,
      redirect: false,
      callbackUrl,
    });

    setLoading(false);

    if (!result || result.error) {
      setError("Email ou mot de passe incorrect.");
      return;
    }

    window.location.href = result.url ?? callbackUrl;
  }

  async function handleGitHubLogin() {
    setError("");
    setLoading(true);

    const result = await signIn("github", {
      redirect: false,
      callbackUrl,
    });

    setLoading(false);

    if (!result || result.error) {
      setError("La connexion GitHub a echoue. Verifiez la configuration OAuth.");
      return;
    }

    window.location.href = result.url ?? callbackUrl;
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <span className={`${styles.corner} ${styles.cornerTopLeft}`} />
        <span className={`${styles.corner} ${styles.cornerTopRight}`} />
        <span className={`${styles.corner} ${styles.cornerBottomLeft}`} />
        <span className={`${styles.corner} ${styles.cornerBottomRight}`} />

        <header className={styles.header}>
          <div className={styles.logoWrap}>
            <Image
              src="/branding/fiscalia.png"
              alt="Fiscalia"
              width={156}
              height={156}
              className={styles.logo}
              priority
            />
          </div>
          <div className={styles.kicker}>Cabinet numerique documentaire</div>
          <h1 className={styles.title}>Connexion</h1>
          <p className={styles.description}>
            Connectez-vous avec votre email et mot de passe pour acceder a vos
            dossiers Fiscalia.
          </p>
        </header>

        <form className={styles.form} onSubmit={handleCredentialsLogin}>
          {registered ? (
            <div className={styles.panel}>
              <p className={styles.panelTitle}>Compte cree</p>
              <p className={styles.hint}>
                Votre compte est pret. Vous pouvez maintenant vous connecter.
              </p>
            </div>
          ) : null}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-email">
              Email
            </label>
            <div className={styles.inputWrap}>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={`${styles.input} ${styles.inputPlain} ${
                  email.length ? (emailValid ? styles.inputValid : styles.inputInvalid) : ""
                }`}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.fr"
                required
              />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-password">
              Mot de passe
            </label>
            <div className={styles.inputWrap}>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                className={styles.input}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Votre mot de passe"
                required
              />
              <button
                type="button"
                className={styles.toggle}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? "Masquer" : "Afficher"}
              </button>
            </div>
            <p
              className={`${styles.hint} ${
                password.length
                  ? passwordValid
                    ? styles.hintSuccess
                    : styles.hintError
                  : ""
              }`}
            >
              {getPasswordHint(password)}
            </p>
          </div>

          {error ? <div className={styles.error}>{error}</div> : null}

          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? "[ CONNEXION EN COURS ]" : "[ SE CONNECTER ]"}
          </button>

          {allowGitHub ? (
            <>
              <div className={styles.divider}>
                <span>ou</span>
              </div>
              <button
                type="button"
                className={styles.secondary}
                onClick={handleGitHubLogin}
                disabled={loading}
              >
                [ CONTINUER AVEC GITHUB ]
              </button>
            </>
          ) : null}
        </form>

        <footer className={styles.footer}>
          <p className={styles.footerText}>
            Pas encore de compte ?{" "}
            <Link className={styles.footerLink} href="/register">
              Creer un compte
            </Link>
          </p>
        </footer>
      </section>
    </main>
  );
}
