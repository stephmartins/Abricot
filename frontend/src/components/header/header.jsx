"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./header.module.css";
import { useEffect, useState } from "react"; /*Pour récupérer les initiales de l'utilisateur connecté via l'API*/
import { apiFetch } from "@/lib/api"; /* Pour récupérer les initiales de l'utilisateur connecté via l'API */

const navItems = [
  {
    label: "Tableau de bord",
    href: "/dashboard/list",
    basePath: "/dashboard",
    iconActive: "/images/dashboard-icon-white.svg",
    iconInactive: "/images/dashboard-icon-orange.svg",
  },
  {
    label: "Projets",
    href: "/projects",
    basePath: "/projects",
    iconActive: "/images/projects-icon-white.svg",
    iconInactive: "/images/projects-icon-orange.svg",
  },
];

/* Initiales de l'utilisateur connecté.*/
function getInitials(name) {
  return (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toLocaleUpperCase("fr-FR"))
    .join("");
}

export default function Header() {
  const pathname = usePathname();
  /*Récupération des initiales de l'utilisateur connecté via l'API*/
  const [userInitials, setUserInitials] = useState("?");
    
  useEffect(() => {
  let cancelled = false;

  apiFetch("/auth/profile")
    .then(({ data }) => {
      if (!cancelled) setUserInitials(getInitials(data?.user?.name));
    })
    .catch((error) => {
      if (!cancelled) console.error("Impossible de charger le profil :", error);
    });
    return () => {
    cancelled = true;
    };
    }, []);

  return (
    <>
      {/* Lien d'évitement : premier élément atteint avec la touche Tab */}
      <a href="#main-content" className={styles.skipLink}>
        Aller au contenu principal
      </a>

      <header className={styles.header}>
        {/* Logo */}
        <Link href="/dashboard/list" className={styles.logo}>
            <Image
                className={styles.logoDefault}
                src="/images/logo-abricot-orange.svg"
                alt="Abricot, retour à l'accueil"
                width={133}
                height={18}
            />
            <Image
                className={styles.logoHover}
                src="/images/logo-abricot-black.svg"
                alt=""
                aria-hidden="true"
                width={133}
                height={18}
                loading="eager"
            />
        </Link>

        {/* Navigation principale */}
        <nav className={styles.nav} aria-label="Navigation principale">
          <ul className={styles.list}>
            {navItems.map(({ label, href, basePath, iconActive, iconInactive }) => {
              const isActive = pathname.startsWith(basePath);

              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={`${styles.link} ${
                      isActive ? styles.active : ""
                    }`}
                  >
                    {/* Icône décorative : le texte du lien suffit */}
                    <Image
                        className={styles.iconDefault}
                        src={iconInactive}
                        alt=""
                        width={24}
                        height={24}
                        aria-hidden="true"
                        />
                    <Image
                        className={styles.iconHover}
                        src={iconActive}
                        alt=""
                        width={24}
                        height={24}
                        aria-hidden="true"
                        loading="eager"
                    />

                    <span className={styles.label}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Avatar utilisateur */}
        <Link
          href="/account"
          aria-label={`Mon compte (${userInitials})`}
          className={styles.avatar}
        >
          {userInitials}
        </Link>
      </header>
    </>
  );
}

