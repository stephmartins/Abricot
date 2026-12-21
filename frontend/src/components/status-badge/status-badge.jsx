import styles from "./status-badge.module.css";

/*Badges de statuts : libellé et couleur*/
export const STATUS = {
  TODO: { label: "À faire", className: "todo" },
  IN_PROGRESS: { label: "En cours", className: "inProgress" },
  DONE: { label: "Terminée", className: "done" },
  CANCELLED: { label: "Annulée", className: "cancelled" },
};

/*
  - status : TODO | IN_PROGRESS | DONE | CANCELLED
  - as : balise utilisée ("span" par défaut, "label" pour les choix de la modale)
  - className : classe supplémentaire éventuelle
*/
export default function StatusBadge({ status, as: Tag = "span", className = "", ...props }) {
  const { label, className: color } = STATUS[status] ?? STATUS.TODO;

  return (
    <Tag className={`${styles.badge} ${styles[color]} ${className}`} {...props}>
      {label}
    </Tag>
  );
}