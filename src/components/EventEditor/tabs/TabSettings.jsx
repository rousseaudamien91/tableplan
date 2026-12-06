/* eslint-disable */
import { exportPlanPDF, exportPlaceCardsPDF } from "../PDFExport";
import { tr } from "../../../i18n";
import { useState } from "react";
import SettingsModal from "../Modals/SettingsModal";
import { C, THEMES_CONFIG } from "../../../constants";

export default function TabSettings({ ev, onUpdate, t }) {
  const [showModal, setShowModal] = useState(false);
  const [settings,  setSettings]  = useState({
    notes:  ev.notes  || "",
    date:   ev.date   || "",
    venue:  ev.venue  || "",
    budget: ev.budgetTotal || 0,
  });

  function saveSettings() {
    onUpdate({ ...ev, ...settings, budgetTotal: settings.budget });
    setShowModal(false);
  }

  var theme = THEMES_CONFIG[ev.type] || THEMES_CONFIG.autre;

  return (
    <div style={{ padding:"20px 24px" }}>
      <div style={{ maxWidth:900, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(340px,1fr))", gap:20, alignItems:"start" }}>

      {/* Carte événement */}
      <div style={{ background:C.card, borderRadius:16, padding:24, border:"1px solid rgba(201,151,58,0.15)", marginBottom:20 }}>
        <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:20 }}>
          <div style={{ fontSize:40 }}>{theme.icon}</div>
          <div>
            <div style={{ fontSize:22, fontWeight:800, color:"var(--tm-strong)" }}>{ev.name}</div>
            <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.7)", marginTop:2 }}>{ev.date} · {theme.label}</div>
          </div>
          <div style={{ flex:1 }}/>
          <button onClick={function(){ setShowModal(true); }} style={{
            padding:"8px 18px", borderRadius:10, border:"1px solid rgba(201,151,58,0.3)",
            background:"rgba(201,151,58,0.1)", color:"var(--tm-gold-text)", cursor:"pointer",
            fontSize:13, fontFamily:"Georgia,serif",
          }}>
            ✏️ {t&&t.edit||tr("Modifier")}
          </button>
        </div>

        {/* Infos */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          {[
            { label:t&&t.settingDate||tr("Date"),    value:ev.date     || "—" },
            { label:tr("Lieu"),                       value:ev.venue    || "—" },
            { label:t&&t.tables||tr("Tables"),        value:(ev.tables||[]).length },
            { label:t&&t.guests||tr("Invités"),       value:(ev.guests||[]).length },
          ].map(function(item, i) {
            return (
              <div key={i} style={{ background:"rgba(var(--tm-ink),0.03)", borderRadius:10, padding:"12px 16px", border:"1px solid rgba(var(--tm-ink),0.05)" }}>
                <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.62)", letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>{item.label}</div>
                <div style={{ fontSize:16, fontWeight:700, color:"var(--tm-strong)" }}>{item.value}</div>
              </div>
            );
          })}
        </div>

        {ev.notes && (
          <div style={{ marginTop:16, padding:"12px 16px", background:"rgba(var(--tm-ink),0.03)", borderRadius:10, border:"1px solid rgba(var(--tm-ink),0.05)" }}>
            <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.62)", letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>{tr("Notes")}</div>
            <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.65)", lineHeight:1.6 }}>{ev.notes}</div>
          </div>
        )}
      </div>

      {/* Stats enrichies */}
      {(function() {
        var guests   = ev.guests  || [];
        var tables   = ev.tables  || [];
        var budget   = ev.budget  || [];
        var placed   = guests.filter(function(g){ return g.tableId; }).length;
        var confirmed= guests.filter(function(g){ return g.rsvp==="confirmed"; }).length;
        var placePct = guests.length > 0 ? Math.round(placed/guests.length*100) : 0;
        var rsvpPct  = guests.length > 0 ? Math.round(confirmed/guests.length*100) : 0;
        var totalBudget = budget.reduce(function(s,l){ return s+(parseFloat(l.amount)||0); }, 0);
        var costPerGuest = guests.length > 0 && totalBudget > 0 ? Math.round(totalBudget/guests.length) : null;
        var capacity = tables.reduce(function(s,t){ return s+t.capacity; }, 0);
        // Compte à rebours
        var daysLeft = null;
        if (ev.date) {
          var diff = Math.ceil((new Date(ev.date) - new Date()) / 86400000);
          daysLeft = diff;
        }
        return (
          <div style={{ background:C.card, borderRadius:16, padding:24, border:"1px solid rgba(var(--tm-ink),0.06)", marginBottom:16 }}>
            <div style={{ fontSize:12.5, fontWeight:700, color:"rgba(var(--tm-ink),0.66)", letterSpacing:1, textTransform:"uppercase", marginBottom:16 }}>
              {tr("Statistiques")}
            </div>
            {/* Compte à rebours */}
            {daysLeft !== null && (
              <div style={{ textAlign:"center", padding:"16px", background:daysLeft < 0?"rgba(192,57,43,0.08)":daysLeft < 7?"rgba(232,132,90,0.08)":"rgba(201,151,58,0.06)", borderRadius:12, border:"1px solid "+(daysLeft<0?"rgba(192,57,43,0.2)":daysLeft<7?"rgba(232,132,90,0.2)":"rgba(201,151,58,0.15)"), marginBottom:16 }}>
                <div style={{ fontSize:36, fontWeight:800, color:daysLeft<0?C.red:daysLeft<7?"#E8845A":"var(--tm-gold-text)" }}>
                  {daysLeft < 0 ? tr("Passé") : daysLeft === 0 ? tr("Aujourd'hui !") : daysLeft + " j"}
                </div>
                <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", marginTop:4 }}>
                  {daysLeft < 0 ? tr("Événement passé") : daysLeft === 0 ? tr("C'est le grand jour !") : tr("avant l'événement")}
                </div>
              </div>
            )}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
              {[
                { label:tr("Invités"),    value:guests.length,      color:"var(--tm-gold-text)",  sub:confirmed+tr(" confirmés") },
                { label:tr("Placés"),     value:placed+"/"+guests.length, color:placePct===100?"#27AE60":"#E8845A", sub:placePct+tr("% placés") },
                { label:tr("RSVP"),       value:rsvpPct+"%",        color:rsvpPct>70?"#27AE60":"#C9973A", sub:confirmed+tr(" oui · ")+(guests.length-confirmed)+tr(" restants") },
                { label:tr("Tables"),     value:tables.length,      color:"var(--tm-gold)",  sub:capacity+tr(" places au total") },
                { label:tr("Budget"),     value:totalBudget>0?totalBudget+"€":"—", color:"#8B7EC8", sub:costPerGuest?costPerGuest+tr("€/invité"):tr("non renseigné") },
                { label:tr("Capacité"),   value:capacity,           color:"rgba(var(--tm-ink),0.8)", sub:capacity-guests.length+tr(" places libres") },
              ].map(function(s, i) {
                return (
                  <div key={i} style={{ textAlign:"center", padding:"12px 8px", background:"rgba(var(--tm-ink),0.03)", borderRadius:10, border:"1px solid rgba(var(--tm-ink),0.05)" }}>
                    <div style={{ fontSize:20, fontWeight:800, color:s.color }}>{s.value}</div>
                    <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.74)", marginTop:2, fontWeight:700 }}>{s.label}</div>
                    <div style={{ fontSize:11, color:"rgba(var(--tm-ink),0.55)", marginTop:2 }}>{s.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      </div>
      <SettingsModal
        open={showModal}
        onClose={function(){ setShowModal(false); }}
        settings={settings}
        setSettings={setSettings}
        updateEv={saveSettings}
        t={t}
      />

      {/* ── Exports ──────────────────────────────────── */}
      <div style={{ background:"rgba(var(--tm-ink),0.02)", border:"1px solid rgba(var(--tm-ink),0.06)", borderRadius:14, padding:"20px 24px", marginTop:16 }}>
        <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", fontWeight:700, letterSpacing:1, textTransform:"uppercase", marginBottom:14 }}>{tr("EXPORTS & IMPRESSION")}</div>
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          <button onClick={function(){ exportPlanPDF(ev); }} style={{ padding:"10px 16px", background:"rgba(201,151,58,0.1)", border:"1px solid rgba(201,151,58,0.25)", borderRadius:10, color:"var(--tm-gold-text)", cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
            {tr("🖨️ Plan de table PDF")}
          </button>
          <button onClick={function(){ exportPlaceCardsPDF(ev); }} style={{ padding:"10px 16px", background:"rgba(201,151,58,0.1)", border:"1px solid rgba(201,151,58,0.25)", borderRadius:10, color:"var(--tm-gold-text)", cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
            {tr("🪑 Cartons de placement PDF")}
          </button>
        </div>
        <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.55)", marginTop:10 }}>
          {tr("S'ouvre dans un nouvel onglet · Compatible avec tous les navigateurs")}
        </div>
      </div>
    </div>
  );
}
