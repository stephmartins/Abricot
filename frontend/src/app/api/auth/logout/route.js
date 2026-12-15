import { NextResponse } from "next/server";

/* Déconnexion : supprime le cookie contenant le token (sans transmission au backend) */
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("token");
  return response;
}