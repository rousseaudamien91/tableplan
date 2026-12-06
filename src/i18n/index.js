/* eslint-disable */
import { useState, useEffect } from "react";
import fr from "./fr.js";
import en from "./en.js";
import es from "./es.js";
import de from "./de.js";
import it from "./it.js";
import EN_DICT from "./dict-en.js";

export const TRANSLATIONS = { fr, en, es, de, it };

function detectLang() {
  try {
    const saved = localStorage.getItem("tableMaitreLang");
    if (saved && TRANSLATIONS[saved]) return saved;
  } catch (e) {}
  const nav = (navigator.language || "").slice(0, 2).toLowerCase();
  return TRANSLATIONS[nav] ? nav : "en";
}

// Langue partagée par tous les composants : changer de langue n'importe où
// (écran de connexion, tableau de bord…) met à jour toute l'appli.
let currentLang = detectLang();
const listeners = new Set();
if (typeof document !== "undefined") document.documentElement.lang = currentLang;

// Clés manquantes en ES / DE / IT : repli sur l'anglais. Une clé absente reste vide,
// ce qui laisse s'afficher le texte de secours du composant (t.x || tr("…")).
const resolved = {};
function translationsFor(l) {
  if (!resolved[l]) resolved[l] = l === "fr" ? fr : { ...en, ...(TRANSLATIONS[l] || {}) };
  return resolved[l];
}

// Textes écrits en français dans les composants : tr("Texte") renvoie la version
// de la langue courante (français tel quel, sinon dictionnaire anglais).
export function tr(s) {
  if (currentLang === "fr") return s;
  return Object.prototype.hasOwnProperty.call(EN_DICT, s) ? EN_DICT[s] : s;
}

export function useI18n() {
  const [lang, setLangState] = useState(currentLang);
  useEffect(() => {
    listeners.add(setLangState);
    setLangState(currentLang);
    return () => listeners.delete(setLangState);
  }, []);
  const setLang = (l) => {
    if (!TRANSLATIONS[l] || l === currentLang) return;
    try { localStorage.setItem("tableMaitreLang", l); } catch (e) {}
    currentLang = l;
    document.documentElement.lang = l;
    listeners.forEach((fn) => fn(l));
    // Certains libellés (rôles, catégories, types d'événement…) sont calculés au chargement :
    // on recharge la page pour que tout passe dans la nouvelle langue.
    if (typeof window !== "undefined") window.location.reload();
  };
  // t est l'objet de traduction — accès par t.maClé
  const t = translationsFor(lang);
  return { t, lang, setLang };
}

export const LANG_FLAGS = { fr:"🇫🇷", en:"🇬🇧", es:"🇪🇸", de:"🇩🇪", it:"🇮🇹" };
export const LANG_NAMES = { fr:"Français", en:"English", es:"Español", de:"Deutsch", it:"Italiano" };
