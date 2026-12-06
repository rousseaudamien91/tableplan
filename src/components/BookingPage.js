/* eslint-disable */
// Page publique de réservation : /resa/{clé} (formulaire) et /resa/{clé}/{id} (ma réservation).
// Le participant ne voit jamais le nom des autres : seulement le plan, les places libres et SES places.
import { useState, useEffect } from "react";
import { tr } from "../i18n";
import { db } from "../firebase";
import { doc, getDoc, collection, runTransaction, serverTimestamp } from "firebase/firestore";
import { bookingUrl } from "../booking";

var GOLD = "linear-gradient(135deg,#C9973A,#F0C97A)";
var card = { background:"var(--tm-surface)", border:"1px solid rgba(201,151,58,0.25)", borderRadius:18, padding:"26px 24px", boxShadow:"0 12px 40px rgba(0,0,0,0.25)" };
var input = { width:"100%", boxSizing:"border-box", padding:"11px 12px", borderRadius:10, border:"1px solid rgba(var(--tm-ink),0.2)", background:"var(--tm-bg)", color:"var(--tm-strong)", fontSize:15, fontFamily:"inherit" };
var lbl = { display:"block", fontSize:13, fontWeight:700, color:"var(--tm-gold-text)", margin:"14px 0 6px" };
function goldBtn(disabled) { return { width:"100%", padding:"13px 16px", borderRadius:12, border:"none", background: disabled ? "rgba(var(--tm-ink),0.15)" : GOLD, color:"#0d0d14", fontWeight:800, fontSize:15, letterSpacing:1, cursor: disabled ? "default" : "pointer", fontFamily:"inherit", marginTop:18 }; }

function myBookings(key) { try { return JSON.parse(localStorage.getItem("tableMaitreResa_" + key) || "[]"); } catch (e) { return []; } }
function rememberBooking(key, item) { try { var l = myBookings(key).filter(function(x){ return x.id !== item.id; }); l.unshift(item); localStorage.setItem("tableMaitreResa_" + key, JSON.stringify(l.slice(0, 20))); } catch (e) {} }

// Plan sans noms : numéros de table, places libres, et les tables du participant en surbrillance
function MiniPlan({ plan, highlight, showFree }) {
  if (!plan || !plan.tables || !plan.tables.length) return null;
  var hl = highlight || [];
  return (
    <svg viewBox={"0 0 " + plan.W + " " + plan.H} style={{ width:"100%", height:"auto", background:"var(--tm-plan)", borderRadius:12, border:"1px solid rgba(201,151,58,0.2)", display:"block" }}>
      {plan.room && plan.room.length > 2 && (
        <polygon points={plan.room.map(function(p){ return p.x + "," + p.y; }).join(" ")} fill="rgba(201,151,58,0.04)" stroke="#C9973A" strokeOpacity=".5" strokeWidth="2"/>
      )}
      {(plan.obstacles || []).map(function(o, i){
        return (
          <g key={"o" + i} transform={"rotate(" + (o.rot || 0) + " " + o.x + " " + o.y + ")"}>
            <rect x={o.x - o.w / 2} y={o.y - o.h / 2} width={o.w} height={o.h} rx="8" fill={o.color + "33"} stroke={o.color} strokeWidth="1.5"/>
            <text x={o.x} y={o.y + 6} textAnchor="middle" fontSize="18">{o.icon}</text>
            {o.w >= 80 && <text x={o.x} y={o.y + o.h / 2 - 6} textAnchor="middle" fontSize="11" style={{ fill:"var(--tm-strong)" }} opacity=".75">{tr(o.label)}</text>}
          </g>
        );
      })}
      {plan.tables.map(function(t){
        var mine = hl.indexOf(t.id) >= 0;
        var full = t.free <= 0;
        var stroke = mine ? "#F0C97A" : full ? "#8A7355" : "#C9973A";
        var fill = mine ? "rgba(240,201,122,0.45)" : full ? "rgba(138,115,85,0.18)" : "rgba(201,151,58,0.12)";
        return (
          <g key={t.id} opacity={hl.length && !mine ? 0.55 : 1}>
            {t.shape === "rect"
              ? <rect x={t.x - 45} y={t.y - 26} width="90" height="52" rx="8" fill={fill} stroke={stroke} strokeWidth={mine ? 4 : 2}/>
              : <circle cx={t.x} cy={t.y} r="40" fill={fill} stroke={stroke} strokeWidth={mine ? 4 : 2}/>}
            <text x={t.x} y={t.y + (showFree ? 0 : 7)} textAnchor="middle" fontSize="20" fontWeight="800" style={{ fill:"var(--tm-strong)" }}>{t.n}</text>
            {showFree && <text x={t.x} y={t.y + 18} textAnchor="middle" fontSize="12" style={{ fill: full ? "#8A7355" : "#7BC67E" }}>{full ? tr("complet") : t.free + " " + tr("libres")}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function Shell({ children }) {
  return (
    <div style={{ minHeight:"100vh", background:"var(--tm-bg)", color:"var(--tm-strong)", fontFamily:"Georgia,serif", padding:"28px 14px 60px", boxSizing:"border-box" }}>
      <div style={{ maxWidth:560, margin:"0 auto" }}>
        {children}
        <div style={{ textAlign:"center", marginTop:28, fontSize:12, color:"rgba(var(--tm-ink),0.5)" }}>{tr("Propulsé par TableMaître 🪑")}</div>
      </div>
    </div>
  );
}

export default function BookingPage({ bookingKey, entryId }) {
  var [bk, setBk] = useState(null);
  var [entry, setEntry] = useState(null);
  var [state, setState] = useState("loading"); // loading | missing | ready | error
  var [step, setStep] = useState(0);            // 0 accueil, 1 infos, 2 formulaire, 3 confirmé
  var [form, setForm] = useState({ firstName:"", lastName:"", phone:"", email:"", places:1, zone:"", companions:[] });
  var [sending, setSending] = useState(false);
  var [err, setErr] = useState("");
  var [done, setDone] = useState(null);
  var [copied, setCopied] = useState(false);

  useEffect(function(){
    (async function(){
      try {
        var s = await getDoc(doc(db, "bookingEvents", bookingKey));
        if (!s.exists()) { setState("missing"); return; }
        setBk(s.data());
        if (entryId) {
          var e = await getDoc(doc(db, "bookingEvents", bookingKey, "entries", entryId));
          if (!e.exists()) { setState("missing"); return; }
          setEntry({ id: e.id, ...e.data() });
        }
        setState("ready");
      } catch (e) { console.error(e); setState("error"); }
    })();
  }, [bookingKey, entryId]);

  if (state === "loading") return <Shell><div style={{ textAlign:"center", color:"var(--tm-gold)", marginTop:80 }}>{tr("🪑 Chargement…")}</div></Shell>;
  if (state !== "ready") return (
    <Shell><div style={{ ...card, textAlign:"center" }}>
      <div style={{ fontSize:42 }}>🔍</div>
      <h2 style={{ color:"var(--tm-gold)", fontWeight:400 }}>{state === "error" ? tr("Impossible de charger la page") : tr("Réservation introuvable")}</h2>
      <p style={{ color:"rgba(var(--tm-ink),0.7)" }}>{tr("Le lien est peut-être expiré ou invalide.")}</p>
    </div></Shell>
  );

  var remaining = Math.max(0, (bk.capacity || 0) - (bk.reserved || 0));
  var mine = myBookings(bookingKey);

  // ── Ma réservation : uniquement mes places ──
  if (entry) {
    var seats = entry.seats || [];
    var myTables = seats.map(function(s){ return s.tableId; }).filter(Boolean);
    var byTable = {};
    seats.forEach(function(s){ if (s.table != null) { (byTable[s.table] = byTable[s.table] || []).push(s.name); } });
    return (
      <Shell>
        <div style={card}>
          <div style={{ fontSize:12, letterSpacing:2, color:"var(--tm-gold)", textTransform:"uppercase", textAlign:"center" }}>{tr("Ma réservation")}</div>
          <h1 style={{ textAlign:"center", fontWeight:400, color:"var(--tm-gold-text)", margin:"6px 0 4px", fontSize:26 }}>{bk.title}</h1>
          {bk.date && <div style={{ textAlign:"center", color:"rgba(var(--tm-ink),0.7)", fontSize:14 }}>{bk.date}</div>}
          <div style={{ marginTop:18, padding:"14px 16px", borderRadius:12, background:"rgba(201,151,58,0.08)", fontSize:15 }}>
            <strong>{entry.firstName} {entry.lastName}</strong> — {entry.places} {entry.places > 1 ? tr("places") : tr("place")}
            {entry.zone ? <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.7)", marginTop:4 }}>{tr("Emplacement souhaité")} : {tr(entry.zone)}</div> : null}
          </div>
          {Object.keys(byTable).length ? (
            <div style={{ marginTop:16 }}>
              {Object.keys(byTable).map(function(n){
                return (
                  <div key={n} style={{ display:"flex", gap:14, alignItems:"center", padding:"12px 14px", borderRadius:12, border:"1px solid rgba(201,151,58,0.45)", marginBottom:8 }}>
                    <div style={{ minWidth:64, textAlign:"center", fontSize:12, color:"var(--tm-gold)" }}>{tr("Table")}<div style={{ fontSize:30, fontWeight:800, color:"var(--tm-gold-text)" }}>{n}</div></div>
                    <div style={{ fontSize:14, lineHeight:1.6 }}>{byTable[n].join(", ")}</div>
                  </div>
                );
              })}
              <div style={{ marginTop:12 }}><MiniPlan plan={bk.plan} highlight={myTables} /></div>
            </div>
          ) : (
            <p style={{ marginTop:18, color:"#E8845A", textAlign:"center" }}>{tr("Votre placement n'est pas encore défini : revenez sur ce lien un peu plus tard.")}</p>
          )}
        </div>
      </Shell>
    );
  }

  function set(k, v) { setForm(function(f){ var n = { ...f }; n[k] = v; return n; }); }
  var maxPlaces = Math.max(1, Math.min(bk.maxPer || 12, remaining));
  var phoneOk = form.phone.replace(/[^0-9+]/g, "").length >= 8;
  var formOk = form.firstName.trim() && form.lastName.trim() && phoneOk && form.places >= 1 && form.places <= maxPlaces;

  async function submit() {
    if (!formOk || sending) return;
    setSending(true); setErr("");
    try {
      var bkRef = doc(db, "bookingEvents", bookingKey);
      var newRef = doc(collection(db, "bookingEvents", bookingKey, "entries"));
      var places = Number(form.places);
      await runTransaction(db, async function(tx){
        var cur = await tx.get(bkRef);
        var d = cur.data();
        if (!d.open) throw new Error("closed");
        if ((d.reserved || 0) + places > d.capacity) throw new Error("full");
        tx.set(newRef, {
          firstName: form.firstName.trim().slice(0, 60), lastName: form.lastName.trim().slice(0, 60),
          phone: form.phone.trim().slice(0, 25), email: form.email.trim().slice(0, 120),
          places: places, zone: form.zone || "",
          companions: form.companions.slice(0, places - 1).map(function(c){ return (c || "").trim().slice(0, 80); }),
          createdAt: serverTimestamp(), seats: [],
        });
        tx.update(bkRef, { reserved: (d.reserved || 0) + places, lastBooking: newRef.id });
      });
      rememberBooking(bookingKey, { id: newRef.id, name: form.firstName.trim() + " " + form.lastName.trim(), places: places });
      setDone({ id: newRef.id, places: places });
      setStep(3);
    } catch (e) {
      console.error(e);
      setErr(e.message === "full" ? tr("Désolé, il ne reste plus assez de places.") : e.message === "closed" ? tr("Les réservations sont fermées.") : tr("La réservation n'a pas pu être enregistrée. Réessayez."));
    }
    setSending(false);
  }

  var header = (
    <div style={{ textAlign:"center" }}>
      <h1 style={{ fontWeight:400, color:"var(--tm-gold-text)", margin:"0 0 6px", fontSize:28 }}>{bk.title}</h1>
      {bk.date && <div style={{ color:"rgba(var(--tm-ink),0.7)", fontSize:14 }}>{bk.date}</div>}
    </div>
  );

  var myList = mine.length > 0 && (
    <div style={{ ...card, marginTop:16, padding:"16px 20px" }}>
      <div style={{ fontSize:13, fontWeight:700, color:"var(--tm-gold-text)", marginBottom:8 }}>{tr("Mes réservations sur cet appareil")}</div>
      {mine.map(function(m){
        return <a key={m.id} href={bookingUrl(bookingKey, m.id)} style={{ display:"block", color:"var(--tm-strong)", fontSize:14, padding:"4px 0" }}>🎟️ {m.name} — {m.places} {m.places > 1 ? tr("places") : tr("place")} →</a>;
      })}
    </div>
  );

  if (step === 3 && done) {
    var link = bookingUrl(bookingKey, done.id);
    return (
      <Shell>
        <div style={{ ...card, textAlign:"center" }}>
          <div style={{ fontSize:46 }}>🎉</div>
          <h2 style={{ color:"var(--tm-gold-text)", fontWeight:400, margin:"8px 0" }}>{tr("Réservation enregistrée !")}</h2>
          <p style={{ fontSize:15 }}>{done.places} {done.places > 1 ? tr("places réservées") : tr("place réservée")} — {bk.title}</p>
          <p style={{ fontSize:14, color:"rgba(var(--tm-ink),0.75)", lineHeight:1.5 }}>{tr("Gardez ce lien : il vous permettra de retrouver vos places. Il est personnel, ne le partagez qu'avec les personnes de votre réservation.")}</p>
          <div style={{ ...input, fontSize:13, wordBreak:"break-all", textAlign:"left" }}>{link}</div>
          <button onClick={function(){ try { navigator.clipboard.writeText(link); setCopied(true); } catch (e) {} }} style={goldBtn(false)}>{copied ? tr("✅ Lien copié") : tr("📋 Copier mon lien")}</button>
          <a href={link} style={{ display:"block", marginTop:14, color:"var(--tm-gold-text)", fontSize:14 }}>{tr("Voir ma réservation →")}</a>
        </div>
      </Shell>
    );
  }

  if (!bk.open || remaining <= 0) return (
    <Shell>
      <div style={{ ...card, textAlign:"center" }}>
        {header}
        <p style={{ marginTop:18, fontSize:16, color:"#E8845A" }}>{!bk.open ? tr("Les réservations sont fermées.") : tr("Complet ! Il n'y a plus de place disponible.")}</p>
        {bk.contact ? <p style={{ fontSize:14 }}>{tr("Contact")} : <a href={"mailto:" + bk.contact} style={{ color:"var(--tm-gold-text)" }}>{bk.contact}</a></p> : null}
      </div>
      {myList}
    </Shell>
  );

  if (step === 0) return (
    <Shell>
      <div style={{ ...card, textAlign:"center" }}>
        {header}
        {bk.intro ? <p style={{ fontSize:15, lineHeight:1.6, whiteSpace:"pre-line", marginTop:16 }}>{bk.intro}</p> : null}
        <div style={{ margin:"16px 0 6px", fontSize:15 }}><strong style={{ color:"var(--tm-gold-text)", fontSize:22 }}>{remaining}</strong> {remaining > 1 ? tr("places disponibles") : tr("place disponible")}</div>
        <MiniPlan plan={bk.plan} showFree />
        <button onClick={function(){ setStep(bk.info ? 1 : 2); }} style={goldBtn(false)}>{tr("JE RÉSERVE →")}</button>
      </div>
      {myList}
    </Shell>
  );

  if (step === 1) return (
    <Shell>
      <div style={card}>
        {header}
        <p style={{ fontSize:15, lineHeight:1.7, whiteSpace:"pre-line", marginTop:16 }}>{bk.info}</p>
        <button onClick={function(){ setStep(2); }} style={goldBtn(false)}>{tr("SUIVANT →")}</button>
      </div>
    </Shell>
  );

  // step 2 : formulaire
  var n = Number(form.places) || 1;
  return (
    <Shell>
      <div style={card}>
        {header}
        <label style={lbl}>{tr("Nom du participant")} *</label>
        <div style={{ display:"flex", gap:8 }}>
          <input style={input} placeholder={tr("Prénom")} value={form.firstName} onChange={function(e){ set("firstName", e.target.value); }} autoComplete="given-name" />
          <input style={input} placeholder={tr("Nom de famille")} value={form.lastName} onChange={function(e){ set("lastName", e.target.value); }} autoComplete="family-name" />
        </div>
        <label style={lbl}>{tr("Téléphone")} *</label>
        <input style={input} type="tel" placeholder="06 12 34 56 78" value={form.phone} onChange={function(e){ set("phone", e.target.value); }} autoComplete="tel" />
        {form.phone && !phoneOk ? <div style={{ fontSize:12, color:"#e07070", marginTop:4 }}>{tr("Merci de saisir un numéro de téléphone valide.")}</div> : null}
        <label style={lbl}>{tr("Email (facultatif)")}</label>
        <input style={input} type="email" value={form.email} onChange={function(e){ set("email", e.target.value); }} autoComplete="email" />
        <label style={lbl}>{tr("Nombre de places à réserver")} *</label>
        <select style={input} value={form.places} onChange={function(e){ set("places", Number(e.target.value)); }}>
          {Array.from({ length: maxPlaces }, function(_, i){ return <option key={i} value={i + 1}>{i + 1}</option>; })}
        </select>
        {bk.contact ? <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.65)", marginTop:4 }}>{tr("Pour réserver plus de")} {bk.maxPer || 12} {tr("places, contactez")} {bk.contact}</div> : null}
        {n > 1 && (
          <>
            <label style={lbl}>{tr("Personnes inscrites avec vous (facultatif)")}</label>
            {Array.from({ length: n - 1 }, function(_, i){
              return <input key={i} style={{ ...input, marginBottom:6 }} placeholder={tr("Prénom et nom — personne") + " " + (i + 2)} value={form.companions[i] || ""}
                onChange={function(e){ var c = form.companions.slice(); c[i] = e.target.value; set("companions", c); }} />;
            })}
          </>
        )}
        {(bk.zones || []).length > 0 && (
          <>
            <label style={lbl}>{tr("Emplacement souhaité (sous réserve de disponibilité)")}</label>
            {bk.zones.map(function(z){
              return (
                <label key={z} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:10, border:"1px solid " + (form.zone === z ? "#C9973A" : "rgba(var(--tm-ink),0.15)"), marginBottom:6, cursor:"pointer", fontSize:15 }}>
                  <input type="radio" name="zone" checked={form.zone === z} onChange={function(){ set("zone", z); }} /> {tr(z)}
                </label>
              );
            })}
          </>
        )}
        {err ? <div style={{ marginTop:12, color:"#e07070", fontSize:14 }}>{err}</div> : null}
        <button onClick={submit} disabled={!formOk || sending} style={goldBtn(!formOk || sending)}>{sending ? tr("Envoi…") : tr("VALIDER MA RÉSERVATION")}</button>
        <button onClick={function(){ setStep(0); }} style={{ width:"100%", marginTop:10, background:"none", border:"none", color:"rgba(var(--tm-ink),0.6)", cursor:"pointer", fontFamily:"inherit", fontSize:13 }}>{tr("← Retour")}</button>
      </div>
    </Shell>
  );
}
