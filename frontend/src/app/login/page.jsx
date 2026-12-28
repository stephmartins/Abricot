"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  /* Envoie les identifiants à l'API, puis redirige après leur validation*/
  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return; /* Évite un double envoi */

    setError("");
    setIsLoading(true);

    /* Transforme les données du formulaire (email et mot de passe) en objet JS */
    const formData = new FormData(event.currentTarget);

    /*Gestion des erreurs*/
    try {
      await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(formData)),
      });
  /* Le cookie est posé par le serveur Next.js */
  router.push("/dashboard/list"); /*Redirection vers le dashbord de l'utilisateur*/
  }
     catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  }

  const errorId = error ? "login-error" : undefined;

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <img className={styles.logo} src="/images/logo-abricot-orange.svg" alt="Abricot"/>
        <div
          className={`${styles.visual} ${styles.mobileVisual}`}
          aria-hidden="true"
        />
        <div className={styles.content}>
          <h1 className={styles.title}>Connexion</h1>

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
                autoComplete="current-password"
                required
                aria-describedby={errorId}
                className={styles.input}
              />
            </div>

            {error && (
              <p id="login-error" role="alert" className={styles.error}>
                {error}
              </p>
            )}

            {/* Annoncé aux lecteurs d'écran ; la zone reste dans le DOM pour que l'annonce soit détectée */}
              <p role="status" className={styles.status}>
                {isLoading ? "Chargement des données utilisateur…" : ""}
              </p>

            {/* aria-disabled (et non disabled) : le bouton garde le focus clavier */}
            <button
              type="submit"
              aria-disabled={isLoading}
              className={styles.button}
            >
              {isLoading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          <Link href="/forgot-password" className={styles.link}>
            Mot de passe oublié ?
          </Link>
        </div>

        <p className={styles.signup}>
          Pas encore de compte ?{" "}
          <Link href="/register" className={styles.link}>
            Créer un compte
          </Link>
        </p>
      </div>

      {/* Image décorative : ignorée par les lecteurs d'écran */}
      <div className={styles.visual} aria-hidden="true" />
    </main>
  );
}