/* eslint-disable */
// Onglet « Réservations » : réglages du formulaire public, liste des réservations, placement des groupes.
import { useState, useEffect, useRef } from "react";
import { tr } from "../../../i18n";
import { db } from "../../../firebase";
import { doc, setDoc, updateDoc, deleteDoc, collection, onSnapshot } from "firebase/firestore";
import { bookingKey, bookingUrl, bookingConfig, publicPlan, placeBooking, seatsFor, totalSeats } from "../../../booking";

var box = { background:"var(--tm-card)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:14, padding:"16px 18px" };
var input = { width:"100%", boxSizing:"border-box", padding:"8px 10px", borderRadius:8, border:"1px solid rgba(var(--tm-ink),0.18)", background:"var(--tm-bg)", color:"var(--tm-strong)", fontSize:13.5, fontFamily:"inherit" };
var lbl = { display:"block", fontSize:12, fontWeight:700, color:"rgba(var(--tm-ink),0.7)", margin:"10px 0 4px" };
var btn = { padding:"6px 12px", borderRadius:8, border:"1px solid rgba(201,151,58,0.45)", background:"rgba(201,151,58,0.1)", color:"var(--tm-gold-text)", cursor:"pointer", fontSize:12.5, fontWeight:700, fontFamily:"inherit" };
var gold = { ...btn, background:"linear-gradient(135deg,#C9973A,#F0C97A)", color:"#0d0d14", border:"none" };

function fmtDate(d) {
  if (!d) return "";
  try { var x = new Date(d); if (isNaN(x)) return d; return x.toLocaleDateString(undefined, { weekday:"long", day:"numeric", month:"long", year:"numeric" }); } catch (e) { return d; }
}
function when(ts) { try { return ts && ts.toDate ? ts.toDate().toLocaleString(undefined, { day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" }) : ""; } catch (e) { return ""; } }

export default function TabResa({ ev, onUpdate, user, guestMode }) {
  var [entries, setEntries] = useState([]);
  var [msg, setMsg] = useState("");
  var [copied, setCopied] = useState(false);
  var [syncErr, setSyncErr] = useState("");
  var ownerId = user && user.id;
  var key = ownerId ? bookingKey(ownerId, ev.id) : null;
  var cfg = bookingConfig(ev);
  var enabled = !!ev.booking;

  // Liste des réservations en direct
  useEffect(function(){
    if (!key || guestMode || !enabled) return undefined;
    return onSnapshot(collection(db, "bookingEvents", key, "entries"), function(snap){
      var l = snap.docs.map(function(d){ return { id: d.id, ...d.data() }; });
      l.sort(function(a, b){ return ((a.createdAt && a.createdAt.seconds) || 0) - ((b.createdAt && b.createdAt.seconds) || 0); });
      setEntries(l);
    }, function(e){ console.error(e); setSyncErr(tr("Lecture des réservations impossible : ") + e.code); });
  }, [key, guestMode, enabled]);

  // Fiche publique : réglages + plan sans noms (mise à jour à chaque modification)
  var pubJson = enabled ? JSON.stringify({ c: cfg, p: publicPlan(ev), d: ev.date }) : "";
  var timer = useRef(null);
  useEffect(function(){
    if (!key || guestMode || !enabled) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(function(){
      setDoc(doc(db, "bookingEvents", key), {
        ownerId: ownerId, title: cfg.title, date: fmtDate(ev.date), intro: cfg.intro, info: cfg.info,
        maxPer: cfg.maxPer, contact: cfg.contact, zones: cfg.zones.map(function(z){ return z.trim(); }).filter(Boolean), open: cfg.open, capacity: cfg.capacity,
        plan: publicPlan(ev),
      }, { merge: true }).then(function(){ setSyncErr(""); }).catch(function(e){ console.error(e); setSyncErr(tr("Publication impossible : ") + e.code); });
    }, 700);
    return function(){ clearTimeout(timer.current); };
  }, [pubJson, key]);

  // Chaque participant voit ses places : on recopie le placement dans sa réservation
  useEffect(function(){
    if (!key || guestMode) return;
    entries.forEach(function(e){
      var s = seatsFor(ev, e.id);
      if (JSON.stringify(s) !== JSON.stringify(e.seats || [])) {
        updateDoc(doc(db, "bookingEvents", key, "entries", e.id), { seats: s }).catch(function(err){ console.error(err); });
      }
    });
  }, [entries, ev.guests, ev.tables]);

  if (guestMode || !ownerId) return (
    <div style={{ padding:24 }}><div style={{ ...box, maxWidth:560 }}>
      <div style={{ fontSize:32 }}>🎟️</div>
      <h3 style={{ color:"var(--tm-gold-text)", fontWeight:400 }}>{tr("Réservations en ligne")}</h3>
      <p style={{ fontSize:14, color:"rgba(var(--tm-ink),0.75)" }}>{tr("Connectez-vous avec un compte pour ouvrir les réservations en ligne : les participants réservent leurs places eux-mêmes et retrouvent leur table, sans voir le nom des autres.")}</p>
    </div></div>
  );

  function setCfg(k, v) { var b = { ...(ev.booking || {}) }; b[k] = v; onUpdate({ ...ev, booking: b }); }
  function enable() { onUpdate({ ...ev, booking: { open: true, title: ev.name || "", maxPer: 12, zones: cfg.zones, capacity: totalSeats(ev) || 100 } }); }

  var link = key ? bookingUrl(key) : "";
  var reservedPlaces = entries.reduce(function(s, e){ return s + (e.places || 0); }, 0);
  var placedIds = {};
  (ev.guests || []).forEach(function(g){ if (g.bookingId && g.tableId) placedIds[g.bookingId] = (placedIds[g.bookingId] || 0) + 1; });
  var unplaced = entries.filter(function(e){ return (placedIds[e.id] || 0) < (e.places || 1); });

  function place(e) {
    var r = placeBooking(ev, e);
    onUpdate(r.ev);
    setMsg(!r.complete ? tr("Pas assez de places libres pour tout le groupe : ") + r.placed + "/" + e.places + tr(" placés.")
      : r.split ? tr("Aucune table n'avait assez de places : le groupe est réparti sur des tables voisines.") : "");
  }
  function placeAll() {
    var cur = ev, split = 0, missing = 0;
    unplaced.forEach(function(e){ var r = placeBooking(cur, e); cur = r.ev; if (r.split) split++; if (!r.complete) missing++; });
    onUpdate(cur);
    setMsg(unplaced.length + tr(" réservations placées") + (split ? " — " + split + tr(" groupe(s) réparti(s) sur plusieurs tables") : "") + (missing ? " — " + missing + tr(" incomplète(s) : plus assez de places") : "") + ".");
  }
  async function remove(e) {
    if (!window.confirm(tr("Supprimer la réservation de ") + e.firstName + " " + e.lastName + " (" + e.places + ") ?")) return;
    onUpdate({ ...ev, guests: (ev.guests || []).filter(function(g){ return g.bookingId !== e.id; }) });
    await deleteDoc(doc(db, "bookingEvents", key, "entries", e.id));
    var rest = entries.filter(function(x){ return x.id !== e.id; }).reduce(function(s, x){ return s + (x.places || 0); }, 0);
    await updateDoc(doc(db, "bookingEvents", key), { reserved: rest });
  }
  function exportCSV() {
    var rows = [[tr("Date"), tr("Prénom"), tr("Nom"), tr("Téléphone"), tr("Email"), tr("Places"), tr("Emplacement"), tr("Accompagnants"), tr("Tables")]];
    entries.forEach(function(e){
      var t = seatsFor(ev, e.id).map(function(s){ return s.table; }).filter(function(x, i, a){ return x != null && a.indexOf(x) === i; }).join(" ");
      rows.push([when(e.createdAt), e.firstName, e.lastName, e.phone, e.email || "", e.places, e.zone || "", (e.companions || []).filter(Boolean).join(" / "), t]);
    });
    var csv = "﻿" + rows.map(function(r){ return r.map(function(c){ return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(";"); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type:"text/csv;charset=utf-8" }));
    a.download = (ev.name || "reservations") + " - reservations.csv"; a.click();
  }

  if (!enabled) return (
    <div style={{ padding:24 }}><div style={{ ...box, maxWidth:620 }}>
      <div style={{ fontSize:32 }}>🎟️</div>
      <h3 style={{ color:"var(--tm-gold-text)", fontWeight:400, margin:"6px 0" }}>{tr("Réservations en ligne")}</h3>
      <p style={{ fontSize:14, lineHeight:1.6, color:"rgba(var(--tm-ink),0.8)" }}>{tr("Partagez un lien : chaque participant indique son nom, son téléphone, le nombre de places et l'emplacement souhaité. Vous placez ensuite chaque groupe ensemble en un clic, et chacun retrouve sa table grâce à son lien personnel, sans voir le nom des autres.")}</p>
      <button onClick={enable} style={{ ...gold, padding:"10px 18px", fontSize:14, marginTop:8 }}>{tr("🎟️ Ouvrir les réservations")}</button>
    </div></div>
  );

  var full = cfg.capacity > 0 ? Math.min(100, Math.round(reservedPlaces / cfg.capacity * 100)) : 0;

  return (
    <div style={{ padding:"16px", display:"flex", gap:16, flexWrap:"wrap", alignItems:"flex-start" }}>
      {/* Réglages */}
      <div style={{ ...box, flex:"1 1 300px", maxWidth:420 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8 }}>
          <h3 style={{ margin:0, color:"var(--tm-gold-text)", fontWeight:400 }}>🎟️ {tr("Formulaire public")}</h3>
          <button onClick={function(){ setCfg("open", !cfg.open); }} style={cfg.open ? gold : btn}>{cfg.open ? tr("● Ouvert") : tr("○ Fermé")}</button>
        </div>
        <label style={lbl}>{tr("Lien à partager")}</label>
        <div style={{ display:"flex", gap:6 }}>
          <input readOnly value={link} style={{ ...input, fontSize:12 }} onFocus={function(e){ e.target.select(); }} />
          <button onClick={function(){ try { navigator.clipboard.writeText(link); setCopied(true); setTimeout(function(){ setCopied(false); }, 2000); } catch (e) {} }} style={btn}>{copied ? "✅" : "📋"}</button>
          <a href={link} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration:"none" }}>↗</a>
        </div>
        {syncErr ? <div style={{ fontSize:12, color:"#e07070", marginTop:6 }}>{syncErr}</div> : null}
        <label style={lbl}>{tr("Titre")}</label>
        <input style={input} value={cfg.title} onChange={function(e){ setCfg("title", e.target.value); }} />
        <label style={lbl}>{tr("Message d'accueil")}</label>
        <textarea style={{ ...input, minHeight:60 }} value={cfg.intro} placeholder={tr("Le club vous invite à son Grand Loto… Réservez vos places !")} onChange={function(e){ setCfg("intro", e.target.value); }} />
        <label style={lbl}>{tr("Informations pratiques (page suivante)")}</label>
        <textarea style={{ ...input, minHeight:80 }} value={cfg.info} placeholder={tr("Ouverture des portes : 18 h — Début des parties : 19 h 30 — Buvette sur place…")} onChange={function(e){ setCfg("info", e.target.value); }} />
        <div style={{ display:"flex", gap:8 }}>
          <div style={{ flex:1 }}>
            <label style={lbl}>{tr("Places à la réservation")}</label>
            <input style={input} type="number" min="1" value={cfg.capacity} onChange={function(e){ setCfg("capacity", Math.max(1, parseInt(e.target.value) || 1)); }} />
          </div>
          <div style={{ flex:1 }}>
            <label style={lbl}>{tr("Max. par réservation")}</label>
            <input style={input} type="number" min="1" max="50" value={cfg.maxPer} onChange={function(e){ setCfg("maxPer", Math.max(1, Math.min(50, parseInt(e.target.value) || 1))); }} />
          </div>
        </div>
        <label style={lbl}>{tr("Email de contact (au-delà du maximum)")}</label>
        <input style={input} type="email" value={cfg.contact} onChange={function(e){ setCfg("contact", e.target.value); }} />
        <label style={lbl}>{tr("Emplacements proposés (un par ligne)")}</label>
        <textarea style={{ ...input, minHeight:66 }} value={cfg.zones.join("\n")} onChange={function(e){ setCfg("zones", e.target.value.split("\n")); }} />
        <div style={{ fontSize:11.5, color:"rgba(var(--tm-ink),0.6)", marginTop:4 }}>{tr("« Podium / scène » et « entrée » se repèrent grâce aux éléments posés sur le plan (Scène, Entrée salle).")}</div>
      </div>

      {/* Réservations */}
      <div style={{ ...box, flex:"3 1 480px", minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", flexWrap:"wrap", gap:8 }}>
          <h3 style={{ margin:0, color:"var(--tm-gold-text)", fontWeight:400 }}>{entries.length} {tr("réservations")} · {reservedPlaces}/{cfg.capacity} {tr("places")}</h3>
          <span style={{ flex:1 }}/>
          {unplaced.length > 0 && <button onClick={placeAll} style={gold}>🪄 {tr("Placer les")} {unplaced.length} {tr("non placées")}</button>}
          {entries.length > 0 && <button onClick={exportCSV} style={btn}>⬇ {tr("Export Excel")}</button>}
        </div>
        <div style={{ height:6, background:"rgba(var(--tm-ink),0.08)", borderRadius:99, margin:"10px 0 12px" }}>
          <div style={{ height:"100%", width:full + "%", background:"linear-gradient(90deg,#C9973A,#F0C97A)", borderRadius:99 }}/>
        </div>
        {msg ? <div style={{ fontSize:13, color:"var(--tm-gold-text)", marginBottom:10 }}>{msg}</div> : null}
        {entries.length === 0 ? (
          <div style={{ textAlign:"center", padding:"40px 10px", color:"rgba(var(--tm-ink),0.6)", fontSize:14 }}>{tr("Aucune réservation pour l'instant. Partagez le lien !")}</div>
        ) : (
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead>
                <tr style={{ textAlign:"left", color:"rgba(var(--tm-ink),0.6)", fontSize:11.5, textTransform:"uppercase", letterSpacing:.5 }}>
                  <th style={{ padding:"6px 8px" }}>{tr("Date")}</th><th style={{ padding:"6px 8px" }}>{tr("Nom")}</th><th style={{ padding:"6px 8px" }}>{tr("Téléphone")}</th>
                  <th style={{ padding:"6px 8px" }}>{tr("Places")}</th><th style={{ padding:"6px 8px" }}>{tr("Emplacement")}</th><th style={{ padding:"6px 8px" }}>{tr("Tables")}</th><th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map(function(e){
                  var seats = seatsFor(ev, e.id);
                  var tbls = seats.map(function(s){ return s.table; }).filter(function(x, i, a){ return x != null && a.indexOf(x) === i; });
                  var ok = (placedIds[e.id] || 0) >= (e.places || 1);
                  var comp = (e.companions || []).filter(Boolean);
                  return (
                    <tr key={e.id} style={{ borderTop:"1px solid rgba(var(--tm-ink),0.08)" }}>
                      <td style={{ padding:"8px", whiteSpace:"nowrap", color:"rgba(var(--tm-ink),0.65)" }}>{when(e.createdAt)}</td>
                      <td style={{ padding:"8px" }}><strong>{e.firstName} {e.lastName}</strong>{comp.length ? <div style={{ fontSize:11.5, color:"rgba(var(--tm-ink),0.6)" }}>+ {comp.join(", ")}</div> : null}</td>
                      <td style={{ padding:"8px", whiteSpace:"nowrap" }}><a href={"tel:" + e.phone} style={{ color:"var(--tm-strong)" }}>{e.phone}</a></td>
                      <td style={{ padding:"8px", fontWeight:800, textAlign:"center" }}>{e.places}</td>
                      <td style={{ padding:"8px", color:"rgba(var(--tm-ink),0.75)" }}>{e.zone ? tr(e.zone) : "—"}</td>
                      <td style={{ padding:"8px", whiteSpace:"nowrap" }}>{tbls.length ? <span style={{ color: ok ? "#7BC67E" : "#E8845A", fontWeight:700 }}>{tr("Table")} {tbls.join(", ")}</span> : <span style={{ color:"#E8845A" }}>{tr("Non placé")}</span>}</td>
                      <td style={{ padding:"8px", whiteSpace:"nowrap", textAlign:"right" }}>
                        <button onClick={function(){ place(e); }} style={btn} title={tr("Place tout le groupe ensemble, au plus près de l'emplacement souhaité")}>{ok ? "↻" : "🪄"} {ok ? tr("Replacer") : tr("Placer")}</button>{" "}
                        <a href={bookingUrl(key, e.id)} target="_blank" rel="noreferrer" title={tr("Lien personnel du participant")} style={{ ...btn, textDecoration:"none", padding:"6px 9px" }}>🔗</a>{" "}
                        <button onClick={function(){ remove(e); }} style={{ ...btn, borderColor:"rgba(224,82,82,0.5)", color:"#e07070", background:"rgba(224,82,82,0.08)", padding:"6px 9px" }} title={tr("Supprimer")}>🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.6)", marginTop:12, lineHeight:1.5 }}>{tr("Les personnes placées apparaissent dans l'onglet Invités et sur le plan : vous pouvez les déplacer librement, leur lien personnel se met à jour tout seul.")}</div>
      </div>
    </div>
  );
}
