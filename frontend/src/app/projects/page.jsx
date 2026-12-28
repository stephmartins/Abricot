"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/header/header";
import Footer from "@/components/footer/footer";
import ProjectModal from "@/components/modals/project-modal";
import { apiFetch } from "@/lib/api";
import styles from "./projects.module.css";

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

/* Ajoute à un projet ses tâches (null si elles n'ont pas pu être chargées)*/
async function addTasks(project) {
  try {
    const { data } = await apiFetch(`/projects/${project.id}/tasks`);
    return { ...project, tasks: data?.tasks ?? [] };
  } catch {
    return { ...project, tasks: null };
  }
}

function ProjectCard({ project }) {
  /*Définition du % de progression*/
  const total = project.tasks?.length ?? 0;
  const done = project.tasks?.filter((task) => task.status === "DONE").length ?? 0;
  const percent = total ? Math.round((done / total) * 100) : 0;

  /* Le propriétaire est affiché à part, on l'exclut des autres membres*/
  const others = (project.members ?? []).filter(
    (member) => member.userId !== project.ownerId
  );

  return (
    <li className={styles.card}>
      <h2 className={styles.cardTitle}>
        <Link href={`/projects/${project.id}`} className={styles.cardLink}>
          {project.name}
        </Link>
      </h2>
      <p className={styles.description}>{project.description}</p>

      {project.tasks ? (
        <div className={styles.progression}>
          <div className={styles.progressHeader}>
            <span>Progression</span>
            <span className={styles.percent}>{percent}%</span>
          </div>
          <progress /*barre de progression*/
            className={styles.progress}
            value={percent}
            max="100"
            aria-label={`Progression du projet ${project.name}`}
          />
          <p className={styles.small}>
            {done}/{total} tâches terminées
          </p>
        </div>
      ) : (
        <p className={styles.progression}>Progression indisponible</p>
      )}

      <p className={styles.teamTitle}>
        <img src="/images/team-icon-grey.svg" alt="" />
        Équipe ({others.length + 1})
      </p>
      <ul className={styles.team}>
        <li className={`${styles.avatar} ${styles.ownerAvatar}`} title={project.owner?.name}>
          <span aria-hidden="true">{getInitials(project.owner)}</span>
          <span className={styles.srOnly}>{project.owner?.name}</span>
        </li>
        <li className={styles.ownerBadge}>Propriétaire</li>
        {others.map((member) => (
          <li
            key={member.userId}
            className={`${styles.avatar} ${styles.memberAvatar}`}
            title={member.user?.name}
          >
            <span aria-hidden="true">{getInitials(member.user)}</span>
            <span className={styles.srOnly}>{member.user?.name}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    apiFetch("/projects")
      .then(({ data }) => Promise.all((data?.projects ?? []).map(addTasks)))
      .then(setProjects)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const [userName, setUserName] = useState("");
  /*Récupération initiales utilisateur connecté*/
  useEffect(() => {
    apiFetch("/auth/profile")
      .then(({ data }) => {
        setUserName(data?.user?.name ?? "");
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <title>Mes projets - Abricot</title>
      <Header userName={userName}/>

      <main id="main-content" className={styles.page}>
        <div className={styles.container}>
          <div className={styles.heading}>
            <div>
              <h1 className={styles.title}>Mes projets</h1>
              <p className={styles.intro}>Gérez vos projets</p>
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

          {/*Gestion des erreurs (serveur inaccessible ou péponse d'erreur renvoyée par l'API)*/}
          {error && <p role="alert">{error}</p>}
          <p role="status">
            {isLoading
              ? "Chargement des projets…"
              : !error && projects.length === 0
                ? "Aucun projet pour le moment."
                : ""}
          </p>

          <ul className={styles.grid}>
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </ul>
        </div>

        {isModalOpen && (
          <ProjectModal
            onClose={() => setIsModalOpen(false)}
            onSaved={(project) => setProjects((current) => [...current, { ...project, tasks: [] }])}
          />
        )}

      </main>

      <Footer />
    </>
  );
}