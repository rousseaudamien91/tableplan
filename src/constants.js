/* eslint-disable */

import { tr } from "./i18n";

// ═══════════════════════════════════════════════════════════════
// COLORS — palette principale
// ═══════════════════════════════════════════════════════════════
export const C = {
  dark:   "var(--tm-dark)",
  mid:    "var(--tm-mid)",
  card:   "var(--tm-card)",
  gold:   "#C9973A",
  gold2:  "#E8C46A",
  cream:  "var(--tm-cream)",
  light:  "var(--tm-light)",
  muted:  "#8A7355",
  red:    "#C0392B",
  green:  "#27AE60",
  blue:   "#2980B9",
  border: "rgba(201,151,58,0.2)",
};

// ═══════════════════════════════════════════════════════════════
// THEMES / TYPES D'ÉVÉNEMENT
// ═══════════════════════════════════════════════════════════════
export const THEMES_CONFIG = {
  mariage:      { label: tr("Mariage"),       icon: "💍", color: "#C9973A" },
  gala:         { label: tr("Gala / Soirée"), icon: "🥂", color: "#8B7EC8" },
  anniversaire: { label: tr("Anniversaire"),  icon: "🎂", color: "#E8845A" },
  conference:   { label: tr("Conférence"),    icon: "🎤", color: "#4A9B7F" },
  loto:         { label: tr("Loto / Quine"),  icon: "🎱", color: "#D35400" },
  autre:        { label: tr("Autre"),         icon: "🎊", color: "#C9973A" },
};

// ═══════════════════════════════════════════════════════════════
// LANGUAGES
// ═══════════════════════════════════════════════════════════════
export const LANG_FLAGS = {
  fr: "🇫🇷", en: "🇬🇧", es: "🇪🇸", de: "🇩🇪", it: "🇮🇹",
};

export const LANG_NAMES = {
  fr: "Français", en: "English", es: "Español", de: "Deutsch", it: "Italiano",
};

// ═══════════════════════════════════════════════════════════════
// DIET OPTIONS
// ═══════════════════════════════════════════════════════════════
export const DIET_OPTIONS = [
  { id: "standard",    label: tr("Standard"),    icon: "🍽️", color: "#8A7355" },
  { id: "vegetarien",  label: tr("Végétarien"),  icon: "🥗",  color: "#4CAF50" },
  { id: "vegan",       label: tr("Vegan"),       icon: "🌱",  color: "#8BC34A" },
  { id: "sans-gluten", label: tr("Sans gluten"), icon: "🌾",  color: "#FF9800" },
  { id: "halal",       label: tr("Halal"),       icon: "☪️",  color: "#2196F3" },
  { id: "kasher",      label: tr("Kasher"),      icon: "✡️",  color: "#9C27B0" },
];

// ═══════════════════════════════════════════════════════════════
// BUDGET CATEGORIES
// ═══════════════════════════════════════════════════════════════
export const BUDGET_CATEGORIES = [
  { id: "traiteur",    label: tr("Traiteur"),      icon: "🍽️" },
  { id: "salle",       label: tr("Salle"),         icon: "🏛️" },
  { id: "musique",     label: tr("Musique / DJ"),  icon: "🎵" },
  { id: "fleurs",      label: tr("Fleurs / Déco"), icon: "🌸" },
  { id: "photo",       label: tr("Photo / Vidéo"), icon: "📷" },
  { id: "transport",   label: tr("Transport"),     icon: "🚗" },
  { id: "invitations", label: tr("Invitations"),   icon: "💌" },
  { id: "tenue",       label: tr("Tenue"),         icon: "👗" },
  { id: "divers",      label: tr("Divers"),        icon: "📦" },
];

// ═══════════════════════════════════════════════════════════════
// PLANS / SUBSCRIPTIONS
// ═══════════════════════════════════════════════════════════════
export const PLANS = {
  free: { label: tr("Gratuit"), price: 0,  maxGuests: 30  },
  pro:  { label: tr("Pro"),     price: 19, maxGuests: 150 },
  full: { label: tr("Complet"), price: 29, maxGuests: 2000 },
};

export const SUBSCRIPTION_PLANS = {
  free:       { label: tr("Gratuit"),     price: 0,   color: "#8A7355" },
  starter:    { label: tr("Starter"),     price: 9,   color: "#2980B9" },
  pro:        { label: tr("Pro"),         price: 20,  color: "#C9973A" },
  enterprise: { label: tr("Enterprise"),  price: 39,  color: "#27AE60" },
};

export const PRICING_PLANS = {
  free:   { label: tr("Plan Gratuit"),   price: 0,  description: tr("Jusqu'à 30 invités") },
  medium: { label: tr("Plan Essentiel"), price: 19, description: tr("Jusqu'à 150 invités") },
  full:   { label: tr("Plan Complet"),   price: 29, description: tr("Invités illimités")   },
};

// Codes promo : plus jamais dans le code du site (lisible par tous). Voir src/offres.js et firestore.rules.
export const VOUCHERS = {};

export const INITIAL_USERS  = [];
export const INITIAL_EVENTS = [];
