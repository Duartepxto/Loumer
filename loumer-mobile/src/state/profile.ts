import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";

/* O teu perfil (nome, zona, texto), guardado no telemóvel. Sem conta, fica só aqui. */

export type Profile = { name: string; zone: string; bio: string; disciplines: string[]; public: boolean };

let profile: Profile = { name: "Duarte", zone: "Braga", bio: "", disciplines: ["DH"], public: true, ...kvGet<Partial<Profile>>("profile", {}) };
const subs = new Set<() => void>();

export const getProfile = () => profile;

export function saveProfile(p: Partial<Profile>) {
  profile = { ...profile, ...p };
  kvSet("profile", profile);
  subs.forEach((f) => f());
}

export const initialsOf = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

export function useProfile(): Profile {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => profile,
  );
}
