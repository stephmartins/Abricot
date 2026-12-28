"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/header/header";
import Footer from "@/components/footer/footer";
import Link from "next/link";
import TaskModal from "@/components/modals/task-modal";
import ProjectModal from "@/components/modals/project-modal";
import StatusBadge, { STATUS } from "@/components/status-badge/status-badge";
import { apiFetch } from "@/lib/api";
import { sortTasksByUrgency } from "@/lib/sorting";
import styles from "./project.module.css";

/*Récupération initiales utilisateur*/
function getInitials(user) {
  return (user?.name || user?.email || "?")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(date) {
  if (!date) return "Non définie";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

/*Pour affichage date et heure d'un commentaire*/
function formatDateTime(date) {
  if (!date) return "";
  const value = new Date(date);
  const day = value.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  const time = value.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

/* Pastille avec initiales suivie du nom (ou du rôle)*/
function Person({ user, label, isOwner = false }) {
  return (
    <li className={styles.person}>
      <span
        className={`${styles.avatar} ${isOwner ? styles.ownerAvatar : ""}`}
        aria-hidden="true"
      >
        {getInitials(user)}
      </span>
      <span
        className={`${styles.pill} ${isOwner ? styles.ownerPill : ""}`}
        title={user?.name}
      >
        {label ?? user?.name ?? user?.email}
        {isOwner && <span className={styles.srOnly}> : {user?.name}</span>}
      </span>
    </li>
  );
}

/*Commentaires dépliés*/
function Comments({ task, projectId, user, onCommentAdded }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const comments = task.comments ?? [];

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSending(true);
    try {
      const { data } = await apiFetch(
        `/projects/${projectId}/tasks/${task.id}/comments`,
        { method: "POST", body: JSON.stringify({ content: content.trim() }) }
      );
      onCommentAdded(task.id, { ...data.comment, author: data.comment.author ?? user });
      setContent("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <details className={styles.comments}>
      <summary className={styles.summary}>Commentaires ({comments.length})</summary>

      <ul className={styles.commentList}>
        {comments.map((comment) => (
          <li key={comment.id} className={styles.commentRow}>
            <span className={styles.avatar} aria-hidden="true">
              {getInitials(comment.author)}
            </span>
            <div className={styles.commentBox}>
              <div className={styles.commentHeader}>
                <span className={styles.author}>{comment.author?.name}</span>
                <time className={styles.commentDate} dateTime={comment.createdAt}>
                  {formatDateTime(comment.createdAt)}
                </time>
              </div>
              <p className={styles.commentText}>{comment.content}</p>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit}>
        <div className={styles.commentRow}>
          <span className={`${styles.avatar} ${styles.ownerAvatar}`} aria-hidden="true">
            {getInitials(user)}
          </span>
          <textarea
            className={styles.textarea}
            aria-label={`Ajouter un commentaire à la tâche ${task.title}`}
            placeholder="Ajouter un commentaire..."
            rows={3}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className={styles.send} disabled={!content.trim() || isSending}>
          Envoyer
        </button>
      </form>
    </details>
  );
}

/*Menu « ••• » d'une tâche : modifier ou supprimer*/
function TaskMenu({ task, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);

  /* Fermeture avec Échap, un clic à l'extérieur ou en quittant le menu au clavier*/
  useEffect(() => {
    if (!open) return;
    function handlePointer(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function handleBlur(event) {
    if (!wrapperRef.current?.contains(event.relatedTarget)) setOpen(false);
  }

  /* Le focus revient sur « ••• » avant d'agir : c'est là que la modale le rendra*/
  function choose(action) {
    setOpen(false);
    buttonRef.current?.focus();
    action(task);
  }

  return (
    <div ref={wrapperRef} className={styles.menuWrapper} onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.more}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Actions de la tâche ${task.title}`}
        onClick={() => setOpen((current) => !current)}
      >
        <img src="/images/see-more-grey.svg" alt="" className={styles.moreGrey} />
        <img src="/images/see-more-orange.svg" alt="" className={styles.moreOrange} />
      </button>

      {open && (
        <ul className={styles.menu}>
          <li>
            <button type="button" className={styles.menuItem} onClick={() => choose(onEdit)}>
              Modifier
            </button>
          </li>
          <li>
            <button
              type="button"
              className={`${styles.menuItem} ${styles.danger}`}
              onClick={() => choose(onDelete)}
            >
              Supprimer
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

function TaskCard({ task, projectId, user, onCommentAdded, onEdit, onDelete }) {
  const assignees = task.assignees ?? [];

  return (
    <li className={styles.task}>
      <div className={styles.taskHeader}>
        <div>
          <div className={styles.taskHeading}>
            <h3 className={styles.taskTitle}>{task.title}</h3>
            <StatusBadge status={task.status} />
          </div>
          <p className={styles.taskDescription}>{task.description}</p>
        </div>
          <TaskMenu task={task} onEdit={onEdit} onDelete={onDelete} />
      </div>

      <p className={styles.meta}>
          Échéance : 
          <img src="/images/calendar-icon-grey.svg" alt="" className={styles.calendarIconeGrey} />
          <span className={styles.date}>{formatDate(task.dueDate)}</span>
          </p>

      <div className={styles.assigned}>
        <span>Assigné à :</span>
        {assignees.length ? (
          <ul className={styles.people}>
            {assignees.map((assignee) => (
              <Person key={assignee.userId} user={assignee.user} />
            ))}
          </ul>
        ) : (
          <span>Personne</span>
        )}
      </div>
      <Comments task={task} projectId={projectId} user={user} onCommentAdded={onCommentAdded} />
    </li>
  );
}

/* Vue calendrier : tâches regroupées par date d'échéance*/
function CalendarView({ tasks, projectId, user, onCommentAdded, onEdit, onDelete }) {
  const sorted = [...tasks].sort((a, b) =>
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")
  );
  const groups = new Map();
  sorted.forEach((task) => {
    const day = formatDate(task.dueDate);
    groups.set(day, [...(groups.get(day) ?? []), task]);
  });

  return [...groups].map(([day, dayTasks]) => (
    <section key={day} className={styles.day}>
      <h3 className={styles.dayTitle}>{day}</h3>
      <ul className={styles.taskList}>
        {dayTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            projectId={projectId}
            user={user}
            onCommentAdded={onCommentAdded}
            onEdit={onEdit}
            onDelete={onDelete}
            />
        ))}
      </ul>
    </section>
  ));
}

export function ProjectContent() {
  /* Le segment [slug] contient l'identifiant du projet*/
  const { slug } = useParams();
  const router = useRouter(); /*Permet de revenir à la liste des projets en cas de suppression*/
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState("list");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [user, setUser] = useState(null);

    useEffect(() => {
      apiFetch("/auth/profile")
        .then(({ data }) => setUser(data?.user ?? null))
        .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
      Promise.all([
        apiFetch(`/projects/${slug}`),
        apiFetch(`/projects/${slug}/tasks`),
      ])
        .then(([projectResponse, tasksResponse]) => {
          setProject(projectResponse.data?.project ?? null);
          setTasks(tasksResponse.data?.tasks ?? []);
        })
        .catch((err) => setError(err.message))
        .finally(() => setIsLoading(false));
    }, [slug]);

  /* Le propriétaire est affiché à part, on l'exclut des autres membres*/
  const others = (project?.members ?? []).filter(
    (member) => member.userId !== project.ownerId
  );

  const contributors = project
    ? [
        { id: project.ownerId, name: project.owner?.name },
        ...others.map((member) => ({ id: member.userId, name: member.user?.name })),
      ]
    : [];

 /* Seul le créateur du projet peut le supprimer */
  const isOwner = Boolean(user && project && String(project.ownerId) === String(user.id));

/* Seul l'administrateur peut modifier le projet */
  const isAdmin = project?.userRole === "ADMIN";

  const query = search.trim().toLowerCase();
  const visibleTasks = sortTasksByUrgency(
    tasks
      .filter((task) => !statusFilter || task.status === statusFilter)
      .filter((task) =>
        `${task.title} ${task.description ?? ""}`.toLowerCase().includes(query)
      )
  );

  function addComment(taskId, comment) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? { ...task, comments: [...(task.comments ?? []), comment] }
          : task
      )
    );
  }

  async function deleteTask(task) {
    const confirmed = window.confirm(
      `Supprimer la tâche « ${task.title} » ? Ses commentaires seront aussi supprimés.`
    );
    if (!confirmed) return;
    try {
      await apiFetch(`/projects/${slug}/tasks/${task.id}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
    } catch (err) {
      setError(err.message);
    }
  }

async function deleteProject() {
    const confirmed = window.confirm(
      `Supprimer le projet « ${project.name} » ? Ses tâches et leurs commentaires seront aussi supprimés. Cette action est définitive.`
    );
    if (!confirmed) return;
    try {
      await apiFetch(`/projects/${slug}`, { method: "DELETE" });
      router.push("/projects");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <title>{`${project?.name ?? "Projet"} - Abricot`}</title>
      <Header />

      <main id="main-content" className={styles.page}>
        <div className={styles.container}>
          {error && <p role="alert">{error}</p>}
          <p role="status">{isLoading ? "Chargement du projet…" : ""}</p>

          {project && (
            <>
              <div className={styles.heading}>
                <Link href="/projects" className={styles.back} aria-label="Retour aux projets">
                <img src="/images/arrow-back-grey.svg" alt="" className={styles.backGrey} />
                <img src="/images/arrow-back-orange.svg" alt="" className={styles.backOrange} />
                </Link>
                <div className={styles.headingText}>
                  <div className={styles.titleRow}>
                    <h1 className={styles.title}>{project.name}</h1>
              
              {isAdmin && (
                <button
                  type="button"
                  className={styles.edit}
                  aria-haspopup="dialog"
                  onClick={() => setIsProjectModalOpen(true)}
                >
              
                  Modifier<span className={styles.srOnly}> le projet</span>
                </button>
              )}

              {isOwner && (
                <button type="button" className={styles.delete} onClick={deleteProject}>
                  Supprimer<span className={styles.srOnly}> le projet</span>
                </button>
              )}
                  </div>
                  <p className={styles.intro}>{project.description}</p>
                </div>
                <div className={styles.actions}>

                  <button
                    type="button"
                    className={styles.button}
                    aria-haspopup="dialog"
                    onClick={() => setIsTaskModalOpen(true)}
                  >
                    Créer une tâche
                  </button>

                  {/* Génération par IA (bonus) : à activer une fois développée */}
                  <button type="button" className={styles.aiButton} disabled>
                    <span aria-hidden="true">✦</span> IA
                  </button>
                </div>
              </div>

              <section className={styles.contributors} aria-labelledby="contributors-title">
                <div className={styles.contributorsHeading}>
                  <h2 id="contributors-title" className={styles.sectionTitle}>Contributeurs</h2>
                  <span>
                    {others.length + 1} personne{others.length ? "s" : ""}
                  </span>
                </div>
                <ul className={styles.people}>
                  <Person user={project.owner} label="Propriétaire" isOwner />
                  {others.map((member) => (
                    <Person key={member.userId} user={member.user} />
                  ))}


                  
                </ul>
              </section>

              <section className={styles.panel} aria-labelledby="tasks-title">
                <div className={styles.toolbar}>
                  <div className={styles.toolbarTitle}>
                    <h2 id="tasks-title" className={styles.sectionTitle}>Tâches</h2>
                    <p className={styles.subtitle}>
                      {view === "list" ? "Par ordre de priorité" : "Par date d'échéance"}
                    </p>
                  </div>

                  <div className={styles.views} role="group" aria-label="Affichage des tâches">
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={view === "list"}
                      onClick={() => setView("list")}
                    >
                    <img src="/images/tasks-icon-orange.svg" alt="" />
                      Liste
                    </button>
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={view === "calendar"}
                      onClick={() => setView("calendar")}
                    >
                    <img src="/images/calendar-icon-orange.svg" alt="" />
                      Calendrier
                    </button>
                  </div>

                  <select
                    className={styles.field}
                    aria-label="Filtrer par statut"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                  >
                    <option value="">Statut</option>
                    {Object.entries(STATUS).map(([value, { label }]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>

                  <input
                    type="search"
                    className={`${styles.field} ${styles.search}`}
                    placeholder="Rechercher une tâche"
                    aria-label="Rechercher une tâche"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <p role="status" className={styles.empty}>
                  {visibleTasks.length === 0 ? "Aucune tâche à afficher." : ""}
                </p>

                {view === "list" ? (
                  <ul className={styles.taskList}>
                    {visibleTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        projectId={slug}
                        user={user}
                        onCommentAdded={addComment}
                        onEdit={setEditingTask}
                        onDelete={deleteTask}
                        />
                    ))}
                  </ul>
                ) : (
                  <CalendarView
                    tasks={visibleTasks}
                    projectId={slug}
                    user={user}
                    onCommentAdded={addComment}
                    onEdit={setEditingTask}
                    onDelete={deleteTask}
                    />
                )}
              </section>
            </>
          )}
        </div>
    
    {/*Gestion du menu ... tâche : modifier ou supprimer*/}
        {isTaskModalOpen && (
  <TaskModal
    projectId={slug}
    contributors={contributors}
    onClose={() => setIsTaskModalOpen(false)}
    onSaved={(task) => setTasks((current) => [...current, task])}
  />
)}

{editingTask && (
  <TaskModal
    key={editingTask.id}
    projectId={slug}
    contributors={contributors}
    task={editingTask}
    onClose={() => setEditingTask(null)}
    onSaved={(updated) =>
      setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    }
  />
)}
      {isProjectModalOpen && (
        <ProjectModal
          project={project}
          onClose={() => setIsProjectModalOpen(false)}
          onSaved={(updated) => setProject(updated)}
        />
      )}

      </main>
      
      <Footer />
    </>
  );
}

/*Ajouté pour résoudre une erreur lié à useParams() : le fallback s'affiche brièvement pendant que Next.js récupère le paramètre slug. Le contenu de la page hors requête est préparé à l'avance.*/
export default function ProjectPage() {
  return (
    <Suspense fallback={<p role="status">Chargement du projet…</p>}>
      <ProjectContent />
    </Suspense>
  );
}
