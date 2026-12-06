/* eslint-disable */
// Réservations en ligne : données publiques d'un événement et placement automatique des groupes.
//
// Firestore (voir firestore.rules) :
//   bookingEvents/{clé}                 → fiche publique (lisible par tous, sans aucun nom d'invité)
//   bookingEvents/{clé}/entries/{id}    → une réservation ; lisible seulement par qui connaît son id
//                                         (lien privé donné au participant) et par l'organisateur.
import { uid } from "./utils";
import { planSize, OBSTACLE_TYPES } from "./components/FloorPlan";

export function bookingKey(ownerId, evId) { return ownerId + "_" + evId; }

export function bookingUrl(key, entryId) {
  var base = typeof window !== "undefined" ? window.location.origin : "";
  return base + "/resa/" + key + (entryId ? "/" + entryId : "");
}

export var DEFAULT_ZONES = ["Proche du podium", "Au centre de la salle", "Proche des entrées"];

export function bookingConfig(ev) {
  var b = ev.booking || {};
  return {
    open:     !!b.open,
    title:    b.title != null ? b.title : (ev.name || ""),
    intro:    b.intro != null ? b.intro : "",
    info:     b.info != null ? b.info : "",
    maxPer:   b.maxPer || 12,
    contact:  b.contact || "",
    zones:    b.zones && b.zones.length ? b.zones : DEFAULT_ZONES,
    capacity: b.capacity || totalSeats(ev),
  };
}

export function totalSeats(ev) {
  return (ev.tables || []).reduce(function(s, t){ return s + (t.capacity || 0); }, 0);
}

// Plan sans aucun nom : tables (numéro, places libres) et repères, pour la page publique
export function publicPlan(ev) {
  var size = planSize(ev);
  var guests = ev.guests || [];
  return {
    W: size.W, H: size.H,
    room: ev.roomShape || null,
    tables: (ev.tables || []).map(function(t){
      var seated = guests.filter(function(g){ return g.tableId === t.id; }).length;
      return { id: String(t.id), n: t.number, label: t.label || "", shape: t.shape || "round", x: t.x, y: t.y, cap: t.capacity || 0, free: Math.max(0, (t.capacity || 0) - seated) };
    }),
    obstacles: (ev.obstacles || []).map(function(o){
      var ty = OBSTACLE_TYPES.find(function(x){ return x.id === o.type; }) || OBSTACLE_TYPES[0];
      var sc = o.scale || 1;
      return { type: o.type, icon: ty.icon, label: ty.label, color: ty.color, x: o.x, y: o.y, w: Math.round(ty.w * sc), h: Math.round(ty.h * sc), rot: o.rot || 0 };
    }),
  };
}

// Point du plan qui correspond à l'emplacement souhaité (« proche du podium », « au centre »…)
export function zoneAnchor(ev, zone) {
  var z = (zone || "").toLowerCase();
  var obs = ev.obstacles || [];
  function near(types) {
    var o = obs.find(function(x){ return types.indexOf(x.type) >= 0; });
    return o ? { x: o.x, y: o.y } : null;
  }
  if (/podium|sc[eè]ne|stage|estrade|animateur/.test(z)) return near(["stage", "dj"]);
  if (/entr[ée]e|porte|entrance|accueil/.test(z)) return near(["entrance", "exit"]);
  if (/bar|buvette|buffet/.test(z)) return near(["bar", "buffet"]);
  if (/piste|danse|dance/.test(z)) return near(["dance"]);
  if (/toilette|wc/.test(z)) return near(["wc"]);
  if (/centre|center|milieu/.test(z)) {
    var tbls = ev.tables || [];
    if (!tbls.length) { var s = planSize(ev); return { x: s.W / 2, y: s.H / 2 }; }
    var sx = 0, sy = 0; tbls.forEach(function(t){ sx += t.x; sy += t.y; });
    return { x: sx / tbls.length, y: sy / tbls.length };
  }
  return null;
}

export function bookingNames(entry) {
  var main = ((entry.firstName || "") + " " + (entry.lastName || "")).trim() || "Réservation";
  var names = [main];
  var comp = entry.companions || [];
  for (var i = 1; i < (entry.places || 1); i++) {
    var c = (comp[i - 1] || "").trim();
    names.push(c || (main + " +" + i));
  }
  return names;
}

// Place tout le groupe ensemble, à la table libre la plus proche de l'emplacement souhaité.
// S'il n'existe aucune table avec assez de places, le groupe est réparti sur les tables voisines (split = true).
export function placeBooking(ev, entry) {
  var n = entry.places || 1;
  var names = bookingNames(entry);
  var guests = (ev.guests || []).slice();
  var mine = guests.filter(function(g){ return g.bookingId === entry.id; });
  // complète ou réduit le groupe si le nombre de places a changé
  while (mine.length < n) {
    var g = { id: uid(), name: names[mine.length], email: "", phone: entry.phone || "", diet: "standard", rsvp: "confirmed", notes: "", tableId: null, bookingId: entry.id };
    guests.push(g); mine.push(g);
  }
  var mineIds = mine.slice(0, n).map(function(g){ return g.id; });
  guests = guests.filter(function(g){ return g.bookingId !== entry.id || mineIds.indexOf(g.id) >= 0; });

  var tables = ev.tables || [];
  function free(t) {
    return (t.capacity || 0) - guests.filter(function(g){ return g.tableId === t.id && mineIds.indexOf(g.id) < 0; }).length;
  }
  var anchor = zoneAnchor(ev, entry.zone);
  function dist(t) { return anchor ? Math.hypot(t.x - anchor.x, t.y - anchor.y) : (t.number || 0); }
  var sorted = tables.slice().sort(function(a, b){ return dist(a) - dist(b); });

  var assign = {}; // guestId -> tableId
  var whole = sorted.find(function(t){ return free(t) >= n; });
  var split = false;
  if (whole) {
    mineIds.forEach(function(id){ assign[id] = whole.id; });
  } else {
    split = true;
    var k = 0;
    sorted.forEach(function(t){
      var f = free(t);
      while (f > 0 && k < mineIds.length) { assign[mineIds[k]] = t.id; k++; f--; }
    });
  }
  var placed = Object.keys(assign).length;
  guests = guests.map(function(g){ return mineIds.indexOf(g.id) >= 0 ? { ...g, tableId: assign[g.id] || null } : g; });
  return { ev: { ...ev, guests: guests }, split: split, complete: placed === n, placed: placed };
}

// Ce que le participant a le droit de voir : ses propres places, rien d'autre
export function seatsFor(ev, entryId) {
  var tables = ev.tables || [];
  return (ev.guests || []).filter(function(g){ return g.bookingId === entryId; }).map(function(g){
    var t = tables.find(function(x){ return x.id === g.tableId; });
    return { name: g.name, table: t ? t.number : null, tableId: t ? String(t.id) : null, label: t && t.label ? t.label : "" };
  });
}
