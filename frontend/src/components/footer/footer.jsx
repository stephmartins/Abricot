import Image from "next/image";
import styles from "./footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <Image
        src="/images/logo-abricot-black.svg"
        alt="Abricot"
        width={100}
        height={14}
        preload
      />
      <p className={styles.copyright}>Abricot 2025</p>
    </footer>
  );
}
