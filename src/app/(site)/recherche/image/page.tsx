import type { Metadata } from "next";
import { ImageSearch } from "./ImageSearch";

export const metadata: Metadata = { title: "Recherche par image" };

export default function Page() {
  return (
    <div className="container">
      <header className="page-head">
        <h1>Retrouver à partir d&apos;une image</h1>
        <p>
          Dépose une capture d&apos;écran ou une image. On compare son empreinte visuelle au catalogue et on lit le texte incrusté pour retrouver la
          réplique. L&apos;image n&apos;est pas conservée.
        </p>
      </header>
      <ImageSearch />
    </div>
  );
}
