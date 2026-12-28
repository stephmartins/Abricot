"use client";

import { useEffect, useState } from "react";
import styles from "./account.module.css";
import Header from "@/components/header/header.jsx";
import Footer from "@/components/footer/footer.jsx";
import { apiFetch } from "@/lib/api";

const DOTS = "••••••••••••";
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const PASSWORD_HINT =
  "8 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial parmi @$!%*?&. Les accents, espaces et autres symboles ne sont pas acceptés.";

const FIELDS = [
  { id: "lastName", label: "Nom", type: "text", autoComplete: "family-name" },
  { id: "firstName", label: "Prénom", type: "text", autoComplete: "given-name" },
  { id: "email", label: "Email", type: "email", autoComplete: "email" },
];

/* Transforme le profil de l'API en valeurs de formulaire*/
function toForm(user) {
  const [firstName = "", ...rest] = (user.name ?? "").trim().split(/\s+/);
  return {
    firstName,
    lastName: rest.join(" "),
    email: user.email ?? "",
    password: "",
    currentPassword: "",
  };
}

/* Vrai si au moins un champ obligatoire est vide */
function isIncomplete(values) {
  return FIELDS.some(({ id }) => !values[id].trim());
}

export default function AccountPage() {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [passwordActive, setPasswordActive] = useState(false);
  const [savedName, setSavedName] = useState(""); /*Mise à jour du nom et prénom*/

  useEffect(() => {
    apiFetch("/auth/profile")
      .then(({ data }) => {
        if (!data?.user) throw new Error("Profil introuvable");
      
        const values = toForm(data.user);
        setForm(values);
        if (isIncomplete(values)) setIsEditing(true);
      })
      .catch((err) => setError(err.message));
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value })); /*previous : récupère les propriétés non modifiées de l'ancien formulaire*/
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    /* Premier clic : on passe simplement en mode modification*/
    if (!isEditing) {
      setIsEditing(true);
      return;
    }

    if (form.password && !PASSWORD_RULE.test(form.password)) {
      setError(`Mot de passe invalide : ${PASSWORD_HINT}`);
      return;
    }

    setIsSaving(true);
    try {
      const { data } = await apiFetch("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
          email: form.email.trim(),
        }),
      });

      setSavedName(data.user.name); /*Enregistrement initial ou modification du nom et prénom*/

      /* Le mot de passe n'est envoyé que s'il a été saisi*/
      if (form.password) {
        await apiFetch("/auth/password", {
          method: "PUT",
          body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.password }),
        });
      }

      setForm(toForm(data.user));
      setIsEditing(false);
      setPasswordActive(false);
      setSuccess("Les informations ont été mises à jour.");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  const showPassword = passwordActive || Boolean(form?.password);

  return (
    <>
      <title>Mon compte - Abricot</title>
      <div className={styles.accountHeader}>
        <Header userName={savedName} /> /*Mise à jour des initiales en cas d'inscription ou de modification de nom et prénom*/
      </div>

      <main id="main-content" className={styles.page} aria-labelledby="account-title">
        <div className={styles.card}>
          <h1 id="account-title" className={styles.title}>
            Mon compte
          </h1>

          {!form && !error && <p role="status">Chargement du profil…</p>}
          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}

          {form && (
            <form onSubmit={handleSubmit}>
              {FIELDS.map(({ id, label, ...inputProps }) => (
                <div key={id} className={styles.field}>
                  <label htmlFor={id} className={styles.label}>
                    {label}
                  </label>
                  <input
                    id={id}
                    name={id}
                    className={styles.input}
                    value={form[id]}
                    onChange={handleChange}
                    readOnly={!isEditing}
                    required
                    pattern=".*\S.*" /*Refuser saisie uniquement d'espaces*/
                    title="Ce champ est obligatoire"
                    {...inputProps}
                  />
                </div>
              ))}

              <div className={styles.field}>
                <label htmlFor="password" className={styles.label}>
                  Mot de passe
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  className={styles.input}
                  value={showPassword ? form.password : DOTS}
                  onChange={handleChange}
                  onFocus={() => isEditing && setPasswordActive(true)}
                  onBlur={() => setPasswordActive(false)}
                  readOnly={!isEditing}
                  aria-describedby={showPassword ? "password-hint" : undefined}
                />
                {showPassword && <p id="password-hint" className={styles.hint}>{PASSWORD_HINT}</p>}
              </div>

              {/*En cas de modification du mot de passe : mot de passe actuel à confirmer*/}
              {form.password && (
                <div className={styles.field}>
                  <label htmlFor="currentPassword" className={styles.label}>
                    Mot de passe actuel (pour confirmer)
                  </label>
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    className={styles.input}
                    value={form.currentPassword}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              <button type="submit" className={styles.button} disabled={isSaving}>
                {isEditing ? "Enregistrer les modifications" : "Modifier les informations"}
              </button>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}