/*Récupération de l'URL de l'API (défini dans .env.local).*/
const API_URL = "/api"

export async function apiFetch(path, options = {}) {
 
  let res;
  /*Le cookie httpOnly est ajouté dans les headers de la requête pour authentifier l'utilisateur auprès de l'API.*/
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    /* Serveur Next éteint, ou réseau coupé */
    throw new Error("Impossible de contacter le serveur.");
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    /* Session expirée ou absente : retour à la page de connexion.
    Le cookie a déjà été supprimé par le relais (api/[...path]/route.js). */
   if (
      res.status === 401 &&
      typeof window !== "undefined" &&
      !PUBLIC_PATHS.includes(window.location.pathname)
    ) {
      window.location.assign("/login");
    }

    /* Ajoute le détail des erreurs de validation, s'il y en a */
    const errors = data?.data?.errors;
    const details = Array.isArray(errors)
      ? errors.map((e) => e.message).join(". ")
      : "";

    throw new Error(
      [data?.message || `Erreur ${res.status}`, details]
        .filter(Boolean)
        .join(" : ")
    );
  }

  return data;
}