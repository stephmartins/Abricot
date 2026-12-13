"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function Home() {
  const [result, setResult] = useState("Chargement...");

  useEffect(() => {
    apiFetch("/health")
      .then((data) => setResult(JSON.stringify(data)))
      .catch((err) => setResult(err.message));
  }, []);

  return (
    <main>
      <p>{result}</p>
    </main>
  );
}