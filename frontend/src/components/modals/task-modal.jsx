"use client";

import { useEffect, useId, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import StatusBadge from "@/components/status-badge/status-badge";
import styles from "./modal.module.css";

const SELECTABLE_STATUSES = ["TODO", "IN_PROGRESS", "DONE"];

/*
  Création ou modification d'une tâche.
  Props :
  - projectId : identifiant du projet
  - contributors : [{ id, name }] (propriétaire + membres)
  - task : tâche à modifier (absente = création)
  - onClose : appelée quand la modale se ferme
  - onSaved : appelée avec la tâche créée ou mise à jour
*/
export default function TaskModal({ projectId, contributors, task, onClose, onSaved }) {
  const isEdit = Boolean(task);
  const uid = useId(); // identifiants uniques pour les labels
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const assigneesRef = useRef(null); // MODIF 1 : référence vers le menu « Assigné à »

  /* Valeurs de départ : celles de la tâche, ou vides en création*/
  const initialDate = task?.dueDate ? task.dueDate.slice(0, 10) : "";
  const initialAssigneeIds = (task?.assignees ?? []).map(
    (assignee) => assignee.userId ?? assignee.user?.id
  );

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [dueDate, setDueDate] = useState(initialDate);
  const [assigneeIds, setAssigneeIds] = useState(initialAssigneeIds);
  const [status, setStatus] = useState(task?.status ?? "TODO");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  /* Ouverture en mode modal : focus piégé, Échap géré par le navigateur*/
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    titleRef.current?.focus();
  }, []);

  /* close() rend le focus au bouton qui a ouvert la modale*/
  function handleClose() {
    dialogRef.current?.close();
  }

  /* Clic sur le fond sombre (en dehors du contenu)*/
  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) handleClose();
  }

  function toggleAssignee(id) {
    setAssigneeIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  /* Échap ferme seulement le menu « Assigné à », pas toute la modale*/
  function handleAssigneesKeyDown(event) {
    const details = assigneesRef.current;
    if (event.key === "Escape" && details.open) {
      event.preventDefault(); // empêche la modale de se fermer
      event.stopPropagation();
      details.open = false;
      details.querySelector("summary").focus();
    }
  }

  /* Le menu se referme quand le focus en sort (Tab ou clic ailleurs)*/
  function handleAssigneesBlur(event) {
    if (!assigneesRef.current.contains(event.relatedTarget)) {
      assigneesRef.current.open = false;
    }
  }

  /* En modification, « Enregistrer » n'est actif que si un champ a changé*/
  const sameAssignees =
    [...assigneeIds].sort().join() === [...initialAssigneeIds].sort().join();
  const hasChanged =
    !isEdit ||
    title.trim() !== task.title ||
    description.trim() !== (task.description ?? "") ||
    dueDate !== initialDate ||
    status !== task.status ||
    !sameAssignees;
  const canSubmit =
    title.trim() && description.trim() && dueDate && hasChanged && !isSending;

  const selected = contributors.filter((person) => assigneeIds.includes(person.id));
  const assigneesLabel = selected.length
    ? `${selected.length} collaborateur${selected.length > 1 ? "s" : ""}`
    : "Choisir un ou plusieurs collaborateurs";
  const required = isEdit ? "" : "*"; // astérisque seulement en création

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setError("");
    setIsSending(true);
    try {
      const { data } = await apiFetch(
        isEdit
          ? `/projects/${projectId}/tasks/${task.id}`
          : `/projects/${projectId}/tasks`,
        {
          method: isEdit ? "PUT" : "POST",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            dueDate: new Date(dueDate).toISOString(),
            status,
            assigneeIds,
          }),
        }
      );
      onSaved({
        ...data.task,
        assignees:
          data.task.assignees ??
          selected.map((person) => ({ userId: person.id, user: { name: person.name } })),
        comments: data.task.comments ?? task?.comments ?? [], // MODIF 4 : on garde les commentaires existants
      });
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
          {isEdit ? "Modifier" : "Créer une tâche"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className={styles.group}>
            <label htmlFor={`${uid}-title`} className={styles.label}>Titre{required}</label>
            <input
              id={`${uid}-title`}
              ref={titleRef}
              className={styles.input}
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className={styles.group}>
            <label htmlFor={`${uid}-description`} className={styles.label}>Description{required}</label>
            <input
              id={`${uid}-description`}
              className={styles.input}
              type="text"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className={styles.group}>
            <label htmlFor={`${uid}-date`} className={styles.label}>Échéance{required}</label>
            <div className={styles.dateWrapper}>
              <input
                id={`${uid}-date`}
                className={styles.input}
                type="date"
                required
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
              <img src="/images/calendar-icon-grey.svg" alt="" className={styles.dateIcon} />
            </div>
          </div>

          <div className={styles.group}>
            <span className={styles.label} id={`${uid}-assignees`}>Assigné à :</span>
            {/* ref + gestion clavier (Échap) et fermeture quand le focus sort */}
            <details
              ref={assigneesRef}
              className={styles.select}
              onKeyDown={handleAssigneesKeyDown}
              onBlur={handleAssigneesBlur}
            >
              {/* Le nom accessible inclut « Assigné à : » + le texte du résumé */}
              <summary
                className={styles.selectSummary}
                aria-labelledby={`${uid}-assignees ${uid}-assignees-value`}
              >
                <span id={`${uid}-assignees-value`}>{assigneesLabel}</span>
              </summary>
              <fieldset className={styles.options}>
                <legend className={styles.srOnly}>Collaborateurs</legend>
                {contributors.map((person) => (
                  <label key={person.id} className={styles.option}>
                    <input
                      type="checkbox"
                      checked={assigneeIds.includes(person.id)}
                      onChange={() => toggleAssignee(person.id)}
                    />
                    {person.name}
                  </label>
                ))}
              </fieldset>
            </details>
          </div>

          <fieldset className={styles.statusGroup}>
            <legend className={styles.statusLegend}>Statut :</legend>
            {SELECTABLE_STATUSES.map((value) => (
              <span key={value} className={styles.statusItem}>
                <input
                  type="radio"
                  name={`${uid}-status`}
                  id={`${uid}-status-${value}`}
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className={styles.radio}
                />
                <StatusBadge
                  as="label"
                  htmlFor={`${uid}-status-${value}`}
                  status={value}
                  className={styles.choice}
                />
              </span>
            ))}
          </fieldset>

          {error && <p role="alert" className={styles.error}>{error}</p>}

          <button type="submit" className={styles.submit} disabled={!canSubmit}>
            {isEdit ? "Enregistrer" : "+ Ajouter une tâche"}
          </button>
        </form>
      </div>
    </dialog>
  );
}