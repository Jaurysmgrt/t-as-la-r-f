import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

/** Toute adresse inconnue affiche la page 404 du site, avec son en-tête et sa recherche. */
export default function Introuvable() {
  notFound();
}
