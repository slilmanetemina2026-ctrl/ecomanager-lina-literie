import rawCommunes from "@/data/communes.json";
import rawWilayas from "@/data/wilayas.json";
import type { Commune, Wilaya } from "./types";

/**
 * Grille livreurs : 58 wilayas et 1 541 communes (noms FR/AR).
 * Source : https://github.com/DZBuild-com/dzship (découpage utilisé par les sociétés de livraison).
 * Les codes 01–58 restent la référence COD / stop-desk même après les réformes administratives.
 */
type RawWilaya = { code: number; name: string; nameAr: string };
type RawCommune = { wilayaCode: number; name: string; nameAr: string };

export const wilayas: Wilaya[] = (rawWilayas as RawWilaya[]).map((wilaya) => ({
  code: String(wilaya.code).padStart(2, "0"),
  name: wilaya.name,
  nameAr: wilaya.nameAr
}));

export const communes: Commune[] = (rawCommunes as RawCommune[]).map((commune) => ({
  wilayaCode: String(commune.wilayaCode).padStart(2, "0"),
  name: commune.name,
  nameAr: commune.nameAr
}));

export function normPlace(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .trim();
}

export function wilayaByCode(code: string) {
  return wilayas.find((wilaya) => wilaya.code === code.padStart(2, "0"));
}

export function communesOf(code: string) {
  const padded = code.padStart(2, "0");
  return communes.filter((commune) => commune.wilayaCode === padded);
}

export function matchCommune(wilayaCode: string, name: string) {
  const needle = normPlace(name);
  return communesOf(wilayaCode).find((commune) => normPlace(commune.name) === needle) ?? null;
}

export function requireCommune(wilayaCode: string, fragment: string) {
  const needle = normPlace(fragment);
  const hit = communesOf(wilayaCode).find((commune) => normPlace(commune.name).includes(needle));
  if (!hit) throw new Error(`Commune introuvable: ${wilayaCode} / ${fragment}`);
  return hit.name;
}
