"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Icon } from "../Icon";
import { toast } from "./toast";

interface Suggestion {
  label: string;
  slug: string;
  kind: string;
  count?: number;
}

const KIND_LABEL: Record<string, string> = { titre: "Référence", alias: "Autre nom", quote: "Réplique", work: "Œuvre", character: "Personnage" };

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> & { length: number } }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognizer(): SpeechRec | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
}

/**
 * Champ de recherche universel : suggestions instantanées (clavier complet),
 * dictée vocale si le navigateur la permet, accès à la recherche par image.
 */
export function SearchBox({
  variant = "compact",
  initial = "",
  placeholders,
  autoFocus = false,
}: {
  variant?: "big" | "compact";
  initial?: string;
  placeholders?: string[];
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [listening, setListening] = useState(false);
  const [phIndex, setPhIndex] = useState(0);
  const recRef = useRef<SpeechRec | null>(null);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // Exemples de souvenirs flous qui défilent dans le champ vide (désactivé si mouvement réduit)
  useEffect(() => {
    if (!placeholders?.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setPhIndex((i) => (i + 1) % placeholders.length), 3200);
    return () => clearInterval(t);
  }, [placeholders]);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (res.ok) {
          const data = (await res.json()) as { items: Suggestion[] };
          setItems(data.items);
          setActive(-1);
        }
      } catch {
        /* requête annulée */
      }
    }, 140);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value]);

  const go = useCallback(
    (q: string) => {
      const query = q.trim();
      if (!query) {
        inputRef.current?.focus();
        return;
      }
      setOpen(false);
      router.push(`/recherche?q=${encodeURIComponent(query)}`);
    },
    [router],
  );

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || !visible.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? visible.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      setOpen(false);
      const it = visible[active];
      router.push(it.slug ? `/ref/${it.slug}` : `/recherche?q=${encodeURIComponent(it.label)}`);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function toggleVoice() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognizer();
    if (!rec) {
      toast("La dictée n'est pas disponible sur ce navigateur. Essaie Chrome, Edge ou Safari, ou le micro de ton clavier.");
      return;
    }
    rec.lang = navigator.language?.startsWith("en") ? "en-US" : "fr-FR";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setValue(text);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") toast("Autorise le micro pour dicter ta recherche.");
      else if (e.error !== "aborted") toast("Je n'ai rien entendu. Réessaie en parlant près du micro.");
    };
    rec.onend = () => {
      setListening(false);
      const q = inputRef.current?.value ?? "";
      if (q.trim().length > 1) go(q);
    };
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  const visible = value.trim().length >= 2 ? items : [];
  const placeholder = placeholders?.length ? placeholders[phIndex] : "Une réplique, une scène, un souvenir…";
  const big = variant === "big";

  return (
    <form
      role="search"
      className={big ? "bigsearch" : "searchbar"}
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">
        Rechercher une référence
      </label>
      {!big && <Icon name="search" size={18} />}
      <input
        ref={inputRef}
        id={`${listId}-input`}
        className={big ? "bigsearch-input" : undefined}
        type="search"
        name="q"
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open && visible.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        maxLength={300}
      />
      {big ? (
        <div className="bigsearch-tools">
          <button type="submit" className="btn btn-primary">
            <Icon name="search" size={18} /> Retrouver
          </button>
          <button type="button" className="btn" onClick={toggleVoice} aria-pressed={listening}>
            <Icon name="mic" size={18} /> {listening ? "J'écoute…" : "Dicter"}
          </button>
          <Link href="/recherche/image" className="btn">
            <Icon name="camera" size={18} /> Par image
          </Link>
          <span className="spacer" />
          <Link href="/hasard" className="btn btn-ghost" prefetch={false}>
            <Icon name="shuffle" size={18} /> Au hasard
          </Link>
        </div>
      ) : (
        <>
          <button type="button" className="btn btn-ghost btn-icon" onClick={toggleVoice} aria-pressed={listening} aria-label={listening ? "Arrêter la dictée" : "Dicter la recherche"}>
            <Icon name="mic" size={18} />
          </button>
          <Link href="/recherche/image" className="btn btn-ghost btn-icon" aria-label="Rechercher avec une image">
            <Icon name="camera" size={18} />
          </Link>
        </>
      )}
      {open && visible.length > 0 && (
        <ul className="suggest" id={listId} role="listbox" aria-label="Suggestions">
          {visible.map((s, i) => (
            <li key={`${s.slug}-${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <Link href={s.slug ? `/ref/${s.slug}` : `/recherche?q=${encodeURIComponent(s.label)}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}>
                <span>{s.label}</span>
                <span className="kind">{s.count ? `${s.count} réfs` : (KIND_LABEL[s.kind] ?? "Référence")}</span>
              </Link>
            </li>
          ))}
          <li role="option" aria-selected={false}>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(value)}>
              <Icon name="search" size={16} /> <span>Chercher « {value.trim()} » partout</span>
            </button>
          </li>
        </ul>
      )}
    </form>
  );
}
