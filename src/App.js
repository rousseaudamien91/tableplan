/* eslint-disable */
import { useState, useEffect } from "react";
import { tr } from "./i18n";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "firebase/auth";
import { db } from "./firebase";
import { collection, onSnapshot, setDoc, deleteDoc, doc } from "firebase/firestore";
import { useEntitlement, useEvenementsPayes, offreDe, planEvenement, confirmerPaiement } from "./offres";
import PricingPage from "./components/PricingPage";

import Dashboard   from "./components/Dashboard";
import EventEditor from "./components/EventEditor/EventEditor";
import LoginScreen from "./components/LoginScreen";
import { useI18n } from "./i18n";
import GuestJoinPage from "./components/GuestJoinPage";
import BookingPage from "./components/BookingPage";

const SUPERADMIN_EMAIL = "rousseau.damien.91@gmail.com";

export default function App() {
  const [fbUser,          setFbUser]          = useState(undefined);
  const [user,            setUser]            = useState(null);
  const [events,          setEvents]          = useState([]);
  const [eventsLoaded,    setEventsLoaded]    = useState(false);
  const [view,            setView]            = useState("dashboard");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [guestMode,       setGuestMode]       = useState(false);
  const [lightMode,       setLightMode]       = useState(() => { try { return localStorage.getItem("tableMaitreTheme") === "light"; } catch (e) { return false; } });

  // Thème clair / sombre : variables CSS (src/index.css) sur <html data-theme>
  useEffect(() => {
    document.documentElement.dataset.theme = lightMode ? "light" : "dark";
    try { localStorage.setItem("tableMaitreTheme", lightMode ? "light" : "dark"); } catch (e) {}
  }, [lightMode]);

  const { t, lang, setLang } = useI18n();

  // ── Route publique /join/:eventId ──────────────────────
  // Détectée AVANT auth — l'invité n'a pas besoin de compte
  var _path = typeof window !== "undefined" ? window.location.pathname : "";
  var _joinMatch = _path.match(/^\/join\/(.+)$/);
  var _joinEventId = _joinMatch ? _joinMatch[1] : null;
  var _resaMatch = _path.match(/^\/resa\/([^/]+)(?:\/([^/]+))?\/?$/);

  // ── Auth Firebase ──
  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (fu) => {
      if (fu) {
        setFbUser(fu);
        setUser({
          id:       fu.uid,
          name:     fu.displayName || fu.email,
          email:    fu.email,
          photoURL: fu.photoURL || null,
          avatar:   (fu.displayName || fu.email || "U")[0].toUpperCase(),
          role:     fu.email === SUPERADMIN_EMAIL ? "superadmin" : "admin",
          plan:     "free",
          subscriptionStatus: "active",
        });
      } else {
        setFbUser(null);
        setUser(null);
        setEvents([]);
        setEventsLoaded(false);
      }
    });
    return unsub;
  }, []);

  // ── Chargement Firestore ──
  useEffect(() => {
    if (!fbUser || guestMode) return;
    // Chemin protégé par firestore.rules : chacun ne lit que ses propres événements
    const unsub = onSnapshot(
      collection(db, "users", fbUser.uid, "events"),
      (snap) => {
        setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setEventsLoaded(true);
      },
      (err) => {
        console.warn("Firestore:", err.code, err.message);
        setEventsLoaded(true); // débloquer même en cas d'erreur
      }
    );
    return unsub;
  }, [fbUser, guestMode]);

  const entitlement = useEntitlement(fbUser && !guestMode ? fbUser.uid : null);
  const payes       = useEvenementsPayes(fbUser && !guestMode ? fbUser.uid : null);
  const offre       = offreDe(entitlement.plan);            // formule du compte (codes promo)
  const offreEv     = (id) => offreDe(planEvenement(entitlement, payes, id));
  const [saveError, setSaveError] = useState("");
  const [paywall,   setPaywall]   = useState(null);        // { eventId, name, guestCount } : page des formules
  const [infoPaiement, setInfoPaiement] = useState("");

  // Retour de la page de paiement Stripe
  useEffect(() => {
    if (!fbUser || fbUser.uid === "guest") return;
    const q = new URLSearchParams(window.location.search);
    const etat = q.get("paiement");
    if (!etat) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (etat === "annule") { setInfoPaiement(tr("Paiement annulé : rien n'a été débité.")); return; }
    setInfoPaiement(tr("⏳ Paiement reçu, activation de la formule…"));
    confirmerPaiement(q.get("session"))
      .then(r => setInfoPaiement(r.plan
        ? tr("✅ Merci ! Formule ") + offreDe(r.plan).label + tr(" activée pour votre événement.")
        : tr("⏳ Paiement en cours de validation par la banque : la formule s'activera toute seule.")))
      .catch(e => setInfoPaiement("⚠️ " + e.message + tr(" — si vous avez été débité, écrivez-nous : nous activerons la formule à la main.")));
  }, [fbUser]);

  async function saveEvent(ev) {
    if (!fbUser || guestMode) return;
    try {
      await setDoc(doc(db, "users", fbUser.uid, "events", String(ev.id)), { ...ev, ownerId: fbUser.uid });
      setSaveError("");
    } catch(e) {
      console.error("Save error:", e);
      setSaveError(e.code === "permission-denied"
        ? tr("Enregistrement refusé : la limite de votre formule est atteinte.")
        : "Enregistrement impossible (connexion ?). Vos dernières modifications ne sont pas sauvegardées.");
    }
  }

  async function deleteEvent(ev) {
    if (!fbUser || guestMode) return;
    try {
      await deleteDoc(doc(db, "users", fbUser.uid, "events", String(ev.id)));
      setEvents(prev => prev.filter(e => e.id !== ev.id));
    } catch(e) {
      console.error("Delete error:", e);
      setSaveError(tr("Suppression impossible (connexion ?)."));
    }
  }

  async function handleGoogleLogin() {
    try { await signInWithPopup(getAuth(), new GoogleAuthProvider()); }
    catch(e) { console.error("Login:", e); }
  }

  function handleGuestLogin() {
    const gev = {
      id: "guest-demo", ownerId: "guest", name: "Mon événement démo",
      date: new Date().toISOString().slice(0,10), type: "mariage", plan: "guest",
      roomShape: [{x:60,y:60},{x:740,y:60},{x:740,y:520},{x:60,y:520}],
      tables: [{id:"t1",number:1,capacity:5,shape:"round",label:tr("Table 1"),x:300,y:280,guests:[]}],
      guests: [], constraints: [], menu: null,
    };
    setUser({ id:"guest", name:tr("Visiteur"), email:"", photoURL:null, avatar:"👤", role:"guest", plan:"guest", subscriptionStatus:"guest" });
    setFbUser({ uid:"guest" });
    setEvents([gev]);
    setEventsLoaded(true);
    setGuestMode(true);
  }

  async function handleLogout() {
    if (guestMode) {
      setGuestMode(false); setFbUser(null); setUser(null);
      setEvents([]); setEventsLoaded(false);
      setView("dashboard"); setSelectedEventId(null);
      return;
    }
    await signOut(getAuth());
    setView("dashboard"); setSelectedEventId(null);
  }

  function handleUpdateEvent(updatedEv) {
    var nbInvites = (updatedEv.guests || []).length;
    var avant     = events.find(e => e.id === updatedEv.id);
    var nbAvant   = avant ? (avant.guests || []).length : 0;
    // Même logique que firestore.rules : au-delà de la formule, on peut modifier mais pas ajouter d'invités
    var o = offreEv(updatedEv.id);
    if (!guestMode && nbInvites > o.maxGuests && nbInvites > nbAvant) {
      setPaywall({ eventId: updatedEv.id, name: updatedEv.name, guestCount: nbInvites, limite: o.maxGuests });
      return;
    }
    setEvents(prev => prev.map(e => e.id === updatedEv.id ? updatedEv : e));
    if (fbUser && !guestMode) saveEvent(updatedEv);
  }

  function handleOpenEvent(id) { setSelectedEventId(id); setView("event"); }

  const selectedEvent = events.find(e => e.id === selectedEventId) || null;

  // ── Route publique invité ──
  if (_resaMatch) return <BookingPage bookingKey={_resaMatch[1]} entryId={_resaMatch[2] || null} />;
  if (_joinEventId) return (
    <GuestJoinPage eventId={_joinEventId} />
  );

  // ── États ──
  if (fbUser === undefined) return (
    <div style={{minHeight:"100vh",background:"var(--tm-dark)",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{color:"rgba(var(--tm-ink),0.58)",fontSize:14}}>{tr("⏳ Chargement...")}</div>
    </div>
  );

  if (!fbUser) return (
    <LoginScreen onLogin={handleGoogleLogin} onGuestLogin={handleGuestLogin} />
  );

  if (!eventsLoaded && !guestMode) return (
    <div style={{minHeight:"100vh",background:"var(--tm-dark)",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{color:"rgba(var(--tm-ink),0.58)",fontSize:14}}>{tr("⏳ Chargement des événements...")}</div>
    </div>
  );

  const fenetrePaiement = paywall ? (
    <PricingPage eventId={paywall.eventId} eventName={paywall.name} guestCount={paywall.guestCount}
      limite={paywall.limite} planActuel={planEvenement(entitlement, payes, paywall.eventId)}
      onClose={() => setPaywall(null)} />
  ) : null;
  const bandeauInfo = infoPaiement ? (
    <div role="status" onClick={() => setInfoPaiement("")} style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",zIndex:10001,
      background:"var(--tm-card)",border:"1px solid var(--tm-gold)",color:"var(--tm-strong)",padding:"12px 18px",borderRadius:10,fontSize:14,maxWidth:"90vw",cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,.4)"}}>
      {infoPaiement} <span style={{opacity:.6,marginLeft:8}}>✕</span>
    </div>
  ) : null;

  const bandeauErreur = saveError ? (
    <div role="alert" onClick={() => setSaveError("")} style={{position:"fixed",bottom:16,left:"50%",transform:"translateX(-50%)",zIndex:10000,
      background:"#7f1d1d",color:"var(--tm-strong)",padding:"12px 18px",borderRadius:10,fontSize:14,maxWidth:"90vw",cursor:"pointer",boxShadow:"0 4px 20px rgba(0,0,0,.4)"}}>
      ⚠️ {saveError} <span style={{opacity:.6,marginLeft:8}}>✕</span>
    </div>
  ) : null;

  if (view === "event" && selectedEvent) return (
    <>{bandeauErreur}{bandeauInfo}{fenetrePaiement}<EventEditor
      ev={selectedEvent} onUpdate={handleUpdateEvent}
      onBack={() => setView("dashboard")}
      user={user} t={t} guestMode={guestMode} offre={offreEv(selectedEvent.id)}
    /></>
  );

  return (
    <>{bandeauErreur}{bandeauInfo}{fenetrePaiement}<Dashboard
      user={user} events={events} setEvents={setEvents}
      entitlement={entitlement} offre={offre} onSaveEvent={saveEvent} onDeleteEvent={deleteEvent}
      offreEv={offreEv} onUpgrade={(ev) => setPaywall({ eventId: ev.id, name: ev.name, guestCount: (ev.guests || []).length })}
      onLogout={handleLogout} onOpenEvent={handleOpenEvent}
      lightMode={lightMode} onToggleTheme={() => setLightMode(m => !m)}
      t={t} lang={lang} setLang={setLang} guestMode={guestMode}
    /></>
  );
}
