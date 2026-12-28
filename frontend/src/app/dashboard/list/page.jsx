"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/header/header";
import Footer from "@/components/footer/footer";
import ProjectModal from "@/components/modals/project-modal";
import StatusBadge from "@/components/status-badge/status-badge";
import { apiFetch } from "@/lib/api";
import { sortTasksByUrgency } from "@/lib/sorting";
import styles from "./list.module.css";

function formatDate(date) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function TaskCard({ task }) {
  const commentCount = task.comments?.length ?? task._count?.comments ?? 0;
  const projectId = task.project?.id ?? task.projectId;

  return (
    <li className={styles.card}>
      <div>
        <h3 className={styles.taskTitle}>{task.title}</h3>
        <p className={styles.taskDescription}>{task.description}</p>
        <ul className={styles.meta}>
          <li>
            <img aria-hidden="true" src="/images/project-name-icon-grey.svg" alt=""/>
            <span className={styles.srOnly}>Projet : </span>
            {task.project?.name}
          </li>
          {task.dueDate && (
            <li>
              <img aria-hidden="true" src="/images/calendar-icon-grey.svg" alt=""/>
              <span className={styles.srOnly}>Échéance : </span>
              {formatDate(task.dueDate)}
            </li>
          )}
          <li>
            <img aria-hidden="true" src="/images/comment-icon-grey.svg" alt=""/>
            <span className={styles.srOnly}>Commentaires : </span>
            {commentCount}
          </li>
        </ul>
      </div>

      <div className={styles.cardSide}>
        <StatusBadge status={task.status} />

        <Link
          href={`/projects/${projectId}?task=${task.id}`}
          className={`${styles.button} ${styles.viewButton}`}
          aria-label={`Voir la tâche ${task.title}`}
        >
          Voir
        </Link>
      </div>
    </li>
  );
}

export default function DashboardList() {
  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
    
  useEffect(() => {
    Promise.all([
      apiFetch("/auth/profile"),
      apiFetch("/dashboard/assigned-tasks"),
    ])
      .then(([profile, assigned]) => {
        setUserName(profile.data?.user?.name ?? "");
        setTasks(assigned.data?.tasks ?? []);
        setUserName(profile.data?.user?.name ?? "");
        setUserId(profile.data?.user?.id ?? null);
        setTasks(assigned.data?.tasks ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  /*Variables utilisées pour le champ de recherche de tâche par titre ou description*/
  const query = search.trim().toLowerCase();
  /* L'API trie déjà par priorité puis par échéance*/
  const visibleTasks = sortTasksByUrgency(
    tasks.filter((task) =>
      `${task.title} ${task.description ?? ""}`.toLowerCase().includes(query)
    )
  );

  /*Variables utilisées pour gérer la modale Créer un projet*/
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  return (
    <>
      <title>Tableau de bord - Abricot</title>
      <Header userName={userName}/>

      <main id="main-content" className={styles.page}>
        <div className={styles.container}>
          <div className={styles.heading}>
            <div>
              <h1 className={styles.title}>Tableau de bord</h1>
              <p className={styles.intro}>
                Bonjour {userName}, voici un aperçu de vos projets et tâches
              </p>
            </div>
            
            <button
              type="button"
              className={styles.button}
              aria-haspopup="dialog"
              onClick={() => setIsModalOpen(true)}
            >
              + Créer un projet
            </button>
          
          </div>

          <nav aria-label="Affichage des tâches" className={styles.views}>
            <Link href="/dashboard/list" className={styles.view} aria-current="page">
              <img src="/images/list-icon-orange.svg" alt=""/> Liste 
            </Link>
            <Link href="/dashboard/kanban" className={styles.view}>
              <img src="/images/kanban-icon-orange.svg" alt=""/>Kanban
            </Link>
          </nav>

          <section className={styles.panel} aria-labelledby="tasks-title">
            <div className={styles.heading}>
              <div>
                <h2 id="tasks-title" className={styles.panelTitle}>
                  Mes tâches assignées
                </h2>
                <p className={styles.panelSubtitle}>Par ordre de priorité</p>
              </div>
              
              {/*Champ recherche des tâches*/}
              <div className={styles.taskSearch}>
                <label htmlFor="search" className={styles.srOnly}>
                  Rechercher une tâche
                </label>
                <input
                  id="search"
                  type="search"
                  className={styles.search}
                  placeholder="Rechercher une tâche"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <img aria-hidden="true" className={styles.loupe} src="/images/loupe-grey.svg" alt=""/>
              </div>
            </div>

            {error && <p role="alert">{error}</p>}
            <p role="status">
              {isLoading
                ? "Chargement des tâches…"
                : !error && visibleTasks.length === 0
                  ? "Aucune tâche à afficher."
                  : ""}
            </p>
            {/*Affichage des tâches filtrées selon le titre ou la description*/}
            <ul className={styles.list}>
              {visibleTasks.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </ul>
          </section>
        </div>

        {/*Modale Créer un projet*/}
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