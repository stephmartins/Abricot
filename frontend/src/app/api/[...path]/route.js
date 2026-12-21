import { NextResponse } from "next/server";

/*[...path] : relai vers le backend (toutes les adresses sous /api/), avec gestion du token dans un cookie HttpOnly */
const API_URL = process.env.API_URL ?? "http://localhost:8000";

/* Relaie les requêtes vers l'API et remplace le token par un cookie HttpOnly */
async function handler(request) {
  const path = request.nextUrl.pathname.replace(/^\/api/, "");
  const token = request.cookies.get("token")?.value;
  const hasBody = !["GET", "HEAD"].includes(request.method);

  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`; /* Ajoute l'en-tête authorization dans les headers pour authentifier l'utilisateur auprès de l'API */

  let apiResponse;
  try {
    apiResponse = await fetch(`${API_URL}${path}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Serveur injoignable" }, { status: 502 });
  }

  if (apiResponse.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const payload = await apiResponse.json().catch(() => ({}));

  /* Le token est retiré de la réponse : le navigateur ne le voit jamais en JS */
  const newToken = payload.data?.token;
  if (newToken) delete payload.data.token;

  const response = NextResponse.json(payload, { status: apiResponse.status });

  if (newToken) {
    response.cookies.set("token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, /* Durée de vie du cookie en secondes : 7 jours (conforme à backend/src/utils/jwt.js) */
    });
  }

  return response;
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
};