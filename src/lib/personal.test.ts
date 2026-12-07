import { describe, expect, it } from "vitest";
import { personalAsNominee, titleKey } from "./personal";

describe("titleKey", () => {
  it("ignores case, accents, spaces and punctuation", () => {
    expect(titleKey("Hollow Knight: Silksong")).toBe(titleKey("hollow knight silksong"));
    expect(titleKey("Pokémon Pokopia")).toBe(titleKey("POKEMON  pokopia!"));
    expect(titleKey("Clair Obscur - Expedition 33")).toBe("clairobscurexpedition33");
  });

  it("keeps different games apart", () => {
    expect(titleKey("Witcher 3")).not.toBe(titleKey("Witcher 4"));
  });
});

describe("personalAsNominee", () => {
  it("points the cover to the image route only when there is an image", () => {
    expect(personalAsNominee({ id: "a", title: "Hades II", developer: "Supergiant", imageVersion: 5 })).toEqual({
      id: "a",
      title: "Hades II",
      subtitle: "Supergiant",
      image: "/api/meu-jogo/a?v=5",
    });
    expect(personalAsNominee({ id: "b", title: "Balatro", developer: "", imageVersion: null }).image).toBeUndefined();
  });
});
