"use client";

import { useEffect, useId, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import styles from "./modal.module.css";

/*
  Création ou modification d'un projet.
  Props :
  - project : projet à modifier (absent = création)
  - onClose : appelée quand la modale se ferme
  - onSaved : appelée avec le projet créé ou mis à jour
*/
export default function ProjectModal({ project, onClose, onSaved }) {
  const isEdit = Boolean(project);
  const uid = useId();
  const dialogRef = useRef(null);
  const nameRef = useRef(null);

  /* Contributeurs actuels (le propriétaire est exclu : il fait toujours partie du projet)*/
  const initialMembers = (project?.members ?? [])
    .filter((member) => member.userId !== project.ownerId)
    .map((member) => ({
      id: member.userId,
      name: member.user?.name,
      email: member.user?.email,
    }));
  const initialIds = initialMembers.map((member) => member.id);

  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [selected, setSelected] = useState(initialMembers); // [{ id, name, email }]
  const [ownerId, setOwnerId] = useState(project?.ownerId ?? null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  /* Ouverture en mode modal : focus piégé, Échap géré par le navigateur*/
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    nameRef.current?.focus();
  }, []);

  /* En création, on récupère l'utilisateur connecté pour le retirer des résultats*/
  useEffect(() => {
    if (isEdit) return;
    apiFetch("/auth/profile")
      .then(({ data }) => setOwnerId(data?.user?.id ?? null))
      .catch(() => {});
  }, [isEdit]);

  /* Recherche d'utilisateurs (nom ou email), après une courte pause de saisie*/
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      apiFetch(`/users/search?query=${encodeURIComponent(text)}`)
        .then(({ data }) => {
          if (!cancelled) setResults(data?.users ?? []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  /* Les personnes choisies restent affichées, suivies des résultats de la recherche*/
  const options = [
    ...selected,
    ...results.filter(
      (user) => user.id !== ownerId && !selected.some((item) => item.id === user.id)
    ),
  ];

  function handleClose() {
    dialogRef.current?.close();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) handleClose();
  }

  function toggleMember(user) {
    setSelected((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, { id: user.id, name: user.name, email: user.email }]
    );
  }

  /* En modification, « Enregistrer » n'est actif que si un champ a changé*/
  const sameMembers =
    [...selected.map((item) => item.id)].sort().join() === [...initialIds].sort().join();
  const hasChanged =
    !isEdit ||
    name.trim() !== project.name ||
    description.trim() !== (project.description ?? "") ||
    !sameMembers;
  const canSubmit = name.trim() && description.trim() && hasChanged && !isSending;

  const membersLabel = selected.length
    ? `${selected.length} collaborateur${selected.length > 1 ? "s" : ""}`
    : "Choisir un ou plusieurs collaborateurs";

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setError("");
    setIsSending(true);
    try {
      let saved;

      if (!isEdit) {
        /* Les contributeurs sont envoyés par email*/
        const { data } = await apiFetch("/projects", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim(),
            contributors: selected.map((item) => item.email),
          }),
        });
        saved = data.project;
      } else {
        /* 1. Nom et description*/
        if (
          name.trim() !== project.name ||
          description.trim() !== (project.description ?? "")
        ) {
          await apiFetch(`/projects/${project.id}`, {
            method: "PUT",
            body: JSON.stringify({ name: name.trim(), description: description.trim() }),
          });
        }
        /* 2. Contributeurs ajoutés et retirés*/
        const added = selected.filter((item) => !initialIds.includes(item.id));
        const removed = initialIds.filter((id) => !selected.some((item) => item.id === id));
        await Promise.all([
          ...added.map((item) =>
            apiFetch(`/projects/${project.id}/contributors`, {
              method: "POST",
              body: JSON.stringify({ email: item.email }),
            })
          ),
          ...removed.map((id) =>
            apiFetch(`/projects/${project.id}/contributors/${id}`, { method: "DELETE" })
          ),
        ]);
        /* 3. Projet à jour (membres compris)*/
        const { data } = await apiFetch(`/projects/${project.id}`);
        saved = data.project;
      }

      onSaved(saved);
      handleClose();
    } catch (err) {
      setError(err.message);
      setIsSending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby={`${uid}-heading`}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className={styles.content}>
        <button type="button" className={styles.close} onClick={handleClose} aria-label="Fermer la fenêtre">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M1 1l14 14M15 1L1 15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>

        <h2 id={`${uid}-heading`} className={styles.title}>
          {isEdit ? "Modifier un projet" : "Créer un projet"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className={styles.group}>
            <label htmlFor={`${uid}-name`} className={styles.label}>Titre*</label>
            <input
              id={`${uid}-name`}
              ref={nameRef}
              className={styles.input}
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className={styles.group}>
            <label htmlFor={`${uid}-description`} className={styles.label}>Description*</label>
            <input
              id={`${uid}-description`}
              className={styles.input}
              type="text"
              required
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className={styles.group}>
            <span className={styles.label} id={`${uid}-members`}>Contributeurs</span>
            <details className={styles.select}>
              <summary className={styles.selectSummary} aria-labelledby={`${uid}-members`}>
                {membersLabel}
              </summary>
              <fieldset className={styles.options}>
                <legend className={styles.srOnly}>Collaborateurs</legend>

                <label htmlFor={`${uid}-search`} className={styles.srOnly}>
                  Rechercher un collaborateur par nom ou email
                </label>
                <input
                  id={`${uid}-search`}
                  type="search"
                  className={styles.memberSearch}
                  placeholder="Rechercher par nom ou email"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault(); // pas d'envoi du formulaire
                  }}
                />
                <p role="status" className={styles.hint}>
                  {query.trim().length < 2
                    ? "Saisissez au moins 2 caractères pour rechercher."
                    : options.length === 0
                      ? "Aucun résultat."
                      : ""}
                </p>

                {options.map((person) => (
                  <label key={person.id} className={styles.option}>
                    <input
                      type="checkbox"
                      checked={selected.some((item) => item.id === person.id)}
                      onChange={() => toggleMember(person)}
                    />
                    <span>
                      {person.name}
                      <span className={styles.optionEmail}> {person.email}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            </details>
          </div>

          {error && <p role="alert" className={styles.error}>{error}</p>}

          <button type="submit" className={styles.submit} disabled={!canSubmit}>
            {isEdit ? "Enregistrer" : "Ajouter un projet"}
          </button>
        </form>
      </div>
    </dialog>
  );
}