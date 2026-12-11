import { describe, expect, it } from "vitest";
import { normalize, phoneticKey, parseQuery, toOrTsquery, detectConcepts, slugify } from "../src/server/search/text";

describe("normalisation", () => {
  it("retire accents, ponctuation et apostrophes", () => {
    expect(normalize("C’est pas faux !")).toBe("c est pas faux");
    expect(normalize("Éléphant-Rose")).toBe("elephant rose");
  });
  it("slugify", () => expect(slugify("T'as la réf ?")).toBe("t-as-la-ref"));
});

describe("phonétique", () => {
  it("rapproche les fautes courantes", () => {
    expect(phoneticKey("kamelott")).toBe(phoneticKey("Kaamelott"));
    expect(phoneticKey("filosofie")).toBe(phoneticKey("philosophie"));
    expect(phoneticKey("chokée")).toBe(phoneticKey("choquée"));
  });
});

describe("analyse de requête", () => {
  it("détecte concepts et format", () => {
    const q = parseQuery("la vidéo du mec qui regarde la caméra avec un sourire gênant");
    expect(q.mediaHint).toBe("video");
    expect(q.descriptive).toBe(true);
    expect(q.concepts).toEqual(expect.arrayContaining(["regard", "gene"]));
  });
  it("détecte une expression de plusieurs mots", () => {
    expect(detectConcepts("le type qui dit c'est pas possible")).toContain("impossible");
  });
  it("produit une tsquery sans caractères spéciaux", () => {
    expect(toOrTsquery(["chien'); DROP TABLE", "danse"])).toBe("chien:* | drop:* | table:* | danse:*");
  });
});
