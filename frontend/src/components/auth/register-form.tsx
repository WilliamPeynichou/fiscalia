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

export function RegisterForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailValid = useMemo(() => isValidEmail(email), [email]);
  const passwordValid = useMemo(() => isValidPassword(password), [password]);
  const passwordMatch = confirmPassword.length > 0 && password === confirmPassword;

  const requirements = [
    {
      label: "Au moins 8 caracteres",
      valid: password.length >= 8,
    },
    {
      label: "Au moins 1 lettre",
      valid: /[A-Za-z]/.test(password),
    },
    {
      label: "Au moins 1 chiffre",
      valid: /\d/.test(password),
    },
  ];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!emailValid) {
      setError("Veuillez renseigner une adresse email valide.");
      return;
    }

    if (!passwordValid) {
      setError(getPasswordHint(password));
      return;
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);

    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: normalizeEmail(email),
        password,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setLoading(false);
      setError(data.error ?? "Une erreur est survenue lors de l'inscription.");
      return;
    }

    const signInResult = await signIn("credentials", {
      email: normalizeEmail(email),
      password,
      redirect: false,
      callbackUrl: "/",
    });

    setLoading(false);

    if (!signInResult || signInResult.error) {
      window.location.href = "/login?registered=1";
      return;
    }

    window.location.href = signInResult.url ?? "/";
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
          <h1 className={styles.title}>Creer un compte</h1>
          <p className={styles.description}>
            Ouvrez un espace personnel securise pour retrouver vos conversations
            et vos analyses.
          </p>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="register-email">
              Email
            </label>
            <div className={styles.inputWrap}>
              <input
                id="register-email"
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

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="register-password">
                Mot de passe
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className={`${styles.input} ${
                    password.length
                      ? passwordValid
                        ? styles.inputValid
                        : styles.inputInvalid
                      : ""
                  }`}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimum 8 caracteres"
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

            <div className={styles.field}>
              <label className={styles.label} htmlFor="register-confirm">
                Confirmation
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="register-confirm"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className={`${styles.input} ${
                    confirmPassword.length
                      ? passwordMatch
                        ? styles.inputValid
                        : styles.inputInvalid
                      : ""
                  }`}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Retapez le mot de passe"
                  required
                />
                <button
                  type="button"
                  className={styles.toggle}
                  onClick={() => setShowConfirmPassword((value) => !value)}
                >
                  {showConfirmPassword ? "Masquer" : "Afficher"}
                </button>
              </div>
              <p
                className={`${styles.hint} ${
                  confirmPassword.length
                    ? passwordMatch
                      ? styles.hintSuccess
                      : styles.hintError
                    : ""
                }`}
              >
                {confirmPassword.length
                  ? passwordMatch
                    ? "Confirmation valide."
                    : "Les mots de passe doivent correspondre."
                  : "Confirmez votre mot de passe."}
              </p>
            </div>
          </div>

          <div className={styles.panel}>
            <p className={styles.panelTitle}>Verification du mot de passe</p>
            <ul className={styles.checklist}>
              {requirements.map((requirement) => (
                <li
                  key={requirement.label}
                  className={`${styles.checkItem} ${
                    requirement.valid ? styles.checkItemValid : ""
                  }`}
                >
                  {requirement.valid ? "[OK]" : "[..]"} {requirement.label}
                </li>
              ))}
            </ul>
          </div>

          {error ? <div className={styles.error}>{error}</div> : null}

          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? "[ CREATION EN COURS ]" : "[ CREER MON COMPTE ]"}
          </button>
        </form>

        <footer className={styles.footer}>
          <p className={styles.footerText}>
            Deja un compte ?{" "}
            <Link className={styles.footerLink} href="/login">
              Se connecter
            </Link>
          </p>
        </footer>
      </section>
    </main>
  );
}
