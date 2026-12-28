"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/header/header";
import Footer from "@/components/footer/footer";
import StatusBadge from "@/components/status-badge/status-badge";
import ProjectModal from "@/components/modals/project-modal";
import { apiFetch } from "@/lib/api";
import { sortTasksByUrgency } from "@/lib/sorting";
import base from "../list/list.module.css";
import styles from "./kanban.module.css";

/* Une colonne par statut (la maquette n'affiche pas les tâches annulées)*/
const COLUMNS = [
  { status: "TODO", title: "À faire"},
  { status: "IN_PROGRESS", title: "En cours"},
  { status: "DONE", title: "Terminées"},
];

function formatDate(date) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function KanbanCard({ task, column }) {
  const commentCount = task.comments?.length ?? task._count?.comments ?? 0;
  const projectId = task.project?.id ?? task.projectId;

  return (
    <li className={styles.card}>
      <div className={styles.cardHeader}>
        <h3 className={base.taskTitle}>{task.title}</h3>
        <StatusBadge status={task.status} />
      </div>
      <p className={base.taskDescription}>{task.description}</p>

      <ul className={`${base.meta} ${styles.meta}`}>
        <li>
          <img src="/images/project-name-icon-grey.svg" alt="" />
          <span className={base.srOnly}>Projet : </span>
          {task.project?.name}
        </li>
        {task.dueDate && (
          <li>
            <img src="/images/calendar-icon-grey.svg" alt="" />
            <span className={base.srOnly}>Échéance : </span>
            {formatDate(task.dueDate)}
          </li>
        )}
        <li>
          <img src="/images/comment-icon-grey.svg" alt="" />
          <span className={base.srOnly}>Commentaires : </span>
          {commentCount}
        </li>
      </ul>

      <Link
        href={`/projects/${projectId}?task=${task.id}`}
        className={`${base.button} ${base.viewButton}`}
        aria-label={`Voir la tâche ${task.title}`}
      >
        Voir
      </Link>
    </li>
  );
}

export default function DashboardKanban() {
  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
  Promise.all([
    apiFetch("/auth/profile"),
    apiFetch("/dashboard/assigned-tasks"),
  ])
    .then(([profile, assigned]) => {
      setUserName(profile.data?.user?.name ?? "");
      setUserId(profile.data?.user?.id ?? null);
      setTasks(assigned.data?.tasks ?? []);
    })
    .catch((err) => setError(err.message))
    .finally(() => setIsLoading(false));
}, []);

  return (
    <>
      <title>Tableau de bord Kanban - Abricot</title>
      <Header userName={userName}/>

      <main id="main-content" className={base.page}>
        <div className={base.container}>
          <div className={base.heading}>
            <div>
              <h1 className={base.title}>Tableau de bord</h1>
              <p className={base.intro}>
                Bonjour {userName}, voici un aperçu de vos projets et tâches
              </p>
            </div>

            <button
              type="button"
              className={base.button}
              aria-haspopup="dialog"
              onClick={() => setIsModalOpen(true)}
            >
              + Créer un projet
            </button>

          </div>

          <nav aria-label="Affichage des tâches" className={base.views}>
            <Link href="/dashboard/list" className={base.view}>
              <img src="/images/list-icon-orange.svg" alt="" />
              Liste
            </Link>
            <Link href="/dashboard/kanban" className={base.view} aria-current="page">
              <img src="/images/kanban-icon-orange.svg" alt="" />
              Kanban
            </Link>
          </nav>
        </div>

        {isLoading && <p role="status">Chargement des tâches…</p>}
        {error && <p role="alert">{error}</p>}

        {!isLoading && !error && (
          <div className={styles.board}>
            {COLUMNS.map((column) => {
              const columnTasks = sortTasksByUrgency(
                tasks.filter((task) => task.status === column.status)
              );
              const titleId = `column-${column.status}`;
                           
              return (
                <section key={column.status} className={styles.column} aria-labelledby={titleId}>
                  <div className={styles.columnHeader}>
                    <h2 id={titleId} className={styles.columnTitle}>
                      {column.title}
                    </h2>
                    <span className={styles.count}>
                      {columnTasks.length}
                      <span className={base.srOnly}> tâches</span>
                    </span>
                  </div>

                  <ul className={styles.cards}>
                    {columnTasks.map((task) => (
                      <KanbanCard key={task.id} task={task} column={column} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}

        {isModalOpen && (
          <ProjectModal
            onClose={() => setIsModalOpen(false)}
            onSaved={(project) => router.push(`/projects/${project.id}`)}
            ownerId={userId}
          />
        )}

      </main>

      <Footer />
    </>
  );
}