"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import styles from "../login/login.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showHint, setShowHint] = useState(false); /* Pour afficher ou masquer les consignes pour le format du mot de passe */

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return; /* Évite un double envoi */

    setError("");
    setIsLoading(true);

    /* Transforme les données du formulaire (email et mot de passe) en objet JS */
    const formData = new FormData(event.currentTarget);

    try {
        await apiFetch("/auth/register", {
            method: "POST",
            body: JSON.stringify(Object.fromEntries(formData)),
        });
  /* Le cookie est posé par le serveur Next.js */
    router.push("/account");
    }
     catch (err) {
      setError(
        err.message.replace(
            /Le mot de passe doit contenir.*?\(@\$!%\*\?&\)/,
            "Le mot de passe ne respecte pas les règles ci-dessus."
        )
      );
      setShowHint(true);
      setIsLoading(false);
    }
  }

  const errorId = error ? "register-error" : undefined;

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <img className={styles.logo} src="/images/logo-abricot-orange.svg" alt="Abricot" />
      <div
          className={`${styles.visual} ${styles.visualRegister} ${styles.mobileVisual}`}
          aria-hidden="true"
        />
        <div className={styles.content}>
          <h1 className={styles.title}>Inscription</h1>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-describedby={errorId}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password">Mot de passe</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                onFocus={() => setShowHint(true)} /*Consignes de format pour le mot de passe*/
                aria-describedby={["password-hint", errorId].filter(Boolean).join(" ")}
                className={styles.input}
              />
              {/* Règles imposées par l'API, lues aussi par les lecteurs d'écran */}
              <p id="password-hint" hidden={!showHint} className={styles.hint}>
                8 caractères minimum, avec une majuscule, une minuscule, un chiffre
                et un caractère spécial parmi @$!%*?&amp;. Les accents, espaces et
                autres symboles ne sont pas acceptés.
              </p>
            </div>

            {error && (
              <p id="register-error" role="alert" className={styles.error}>
                {error}
              </p>
            )}

            {/* aria-disabled (et non disabled) : le bouton garde le focus clavier */}
            <button
              type="submit"
              aria-disabled={isLoading}
              className={styles.button}
            >
              {isLoading ? "Inscription..." : "S'inscrire"}
            </button>
          </form>
        </div>

        <p className={styles.signup}>
          Déjà inscrit ?{" "}
          <Link href="/login" className={styles.link}>
            Se connecter
          </Link>
        </p>
      </div>

      {/* Image décorative : ignorée par les lecteurs d'écran */}
      <div
        className={`${styles.visual} ${styles.visualRegister}`}
        aria-hidden="true"
      />
    </main>
  );
}
