/* eslint-disable */
import { useState } from "react";
import { tr } from "../../../i18n";
import { C, BUDGET_CATEGORIES } from "../../../constants";
import { uid } from "../../../utils";

var WEDDING_TEMPLATES = [
  { category:"lieu",        label:tr("Location du lieu"),      amount:5000 },
  { category:"traiteur",    label:tr("Traiteur / Repas"),       amount:8000 },
  { category:"traiteur",    label:tr("Boissons"),               amount:1500 },
  { category:"decoration",  label:tr("Fleurs & décoration"),    amount:2000 },
  { category:"musique",     label:tr("DJ / Orchestre"),         amount:1800 },
  { category:"photo",       label:tr("Photographe"),            amount:2500 },
  { category:"photo",       label:tr("Vidéaste"),               amount:1500 },
  { category:"tenues",      label:tr("Robe de mariée"),         amount:2000 },
  { category:"tenues",      label:tr("Costume marié"),          amount:800  },
  { category:"transport",   label:tr("Voiture cortège"),        amount:600  },
  { category:"papeterie",   label:tr("Invitations / faire-part"), amount:400 },
  { category:"divers",      label:tr("Animation & cadeaux"),    amount:1000 },
];

export default function TabBudget({ ev, onUpdate, t }) {
  var [showAdd,    setShowAdd]    = useState(false);
  var [showTemplates, setShowTemplates] = useState(false);
  var [sortBy,     setSortBy]     = useState("category");
  var [editId,     setEditId]     = useState(null);
  var [newLine, setNewLine] = useState({ category:"traiteur", label:"", amount:"", paid:false, notes:"" });

  var budget    = ev.budget || [];
  var total     = budget.reduce(function(s,l){ return s+(parseFloat(l.amount)||0); }, 0);
  var totalPaid = budget.reduce(function(s,l){ return s+(l.paid?(parseFloat(l.amount)||0):0); }, 0);
  var pct       = total>0 ? Math.round(totalPaid/total*100) : 0;
  var nbGuests  = (ev.guests||[]).length;
  var costPer   = nbGuests>0 && total>0 ? Math.round(total/nbGuests) : null;

  function addLine() {
    if (!newLine.label || !newLine.amount) return;
    var line = { id:uid(), ...newLine, amount:parseFloat(newLine.amount)||0 };
    onUpdate({ ...ev, budget:[...budget, line] });
    setShowAdd(false);
    setNewLine({ category:"traiteur", label:"", amount:"", paid:false, notes:"" });
  }

  function togglePaid(id) {
    onUpdate({ ...ev, budget:budget.map(function(l){ return l.id===id?{...l,paid:!l.paid}:l; }) });
  }

  function removeLine(id) {
    onUpdate({ ...ev, budget:budget.filter(function(l){ return l.id!==id; }) });
  }

  function addTemplate(tpl) {
    var line = { id:uid(), ...tpl, paid:false, notes:"" };
    onUpdate({ ...ev, budget:[...budget, line] });
  }

  function addAllTemplates() {
    var existing = budget.map(function(l){ return l.label.toLowerCase(); });
    var toAdd = WEDDING_TEMPLATES
      .filter(function(t){ return !existing.includes(t.label.toLowerCase()); })
      .map(function(t){ return { id:uid(), ...t, paid:false, notes:"" }; });
    onUpdate({ ...ev, budget:[...budget, ...toAdd] });
    setShowTemplates(false);
  }

  // Grouper par catégorie
  var byCategory = {};
  budget.forEach(function(l) {
    if (!byCategory[l.category]) byCategory[l.category]=[];
    byCategory[l.category].push(l);
  });

  // Données graphique
  var chartData = Object.entries(byCategory).map(function([cat, lines]) {
    var catInfo = BUDGET_CATEGORIES.find(function(c){ return c.id===cat; }) || { label:cat, icon:"📦", color:"var(--tm-gold)" };
    var catTotal = lines.reduce(function(s,l){ return s+(parseFloat(l.amount)||0); }, 0);
    var catPaid  = lines.reduce(function(s,l){ return s+(l.paid?(parseFloat(l.amount)||0):0); }, 0);
    return { cat, label:catInfo.label, icon:catInfo.icon, color:catInfo.color||"#C9973A", total:catTotal, paid:catPaid };
  }).sort(function(a,b){ return b.total-a.total; });
  var maxVal = chartData.length>0 ? Math.max(...chartData.map(function(d){ return d.total; })) : 1;

  return (
    <div style={{ padding:"20px 24px", maxWidth:900, fontFamily:"Georgia,serif" }}>

      {/* ── KPIs ─────────────────────────────────────────── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:12, marginBottom:24 }}>
        {[
          { label:tr("Budget total"),  value:total.toLocaleString("fr-FR")+" €",    color:"var(--tm-gold-text)", sub: costPer ? costPer+tr("€/invité") : "" },
          { label:tr("Payé"),          value:totalPaid.toLocaleString("fr-FR")+" €", color:"#27AE60", sub:pct+tr("% réglé") },
          { label:tr("Restant"),       value:(total-totalPaid).toLocaleString("fr-FR")+" €", color:total-totalPaid>0?"#E8845A":"rgba(var(--tm-ink),0.58)", sub:tr("à payer") },
          { label:tr("Postes"),        value:budget.length,                           color:"rgba(var(--tm-ink),0.8)", sub:Object.keys(byCategory).length+tr(" catégories") },
        ].map(function(s,i) {
          return (
            <div key={i} style={{ background:C.card, borderRadius:12, padding:"14px 18px", border:"1px solid rgba(var(--tm-ink),0.06)" }}>
              <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>{s.label}</div>
              <div style={{ fontSize:22, fontWeight:800, color:s.color }}>{s.value}</div>
              {s.sub && <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.55)", marginTop:2 }}>{s.sub}</div>}
            </div>
          );
        })}
      </div>

      {/* ── Barre de progression ─────────────────────────── */}
      {total > 0 && (
        <div style={{ marginBottom:24, background:C.card, borderRadius:12, padding:"14px 18px", border:"1px solid rgba(var(--tm-ink),0.06)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", marginBottom:8 }}>
            <span>{tr("Progression du paiement")}</span>
            <span style={{ color:"#27AE60", fontWeight:700 }}>{pct}{tr("% réglé")}</span>
          </div>
          <div style={{ height:8, background:"rgba(var(--tm-ink),0.06)", borderRadius:99 }}>
            <div style={{ height:"100%", width:pct+"%", background:"linear-gradient(90deg,#27AE60,#2ecc71)", borderRadius:99, transition:"width .5s" }}/>
          </div>
        </div>
      )}

      {/* ── Graphique barres par catégorie ───────────────── */}
      {chartData.length > 0 && (
        <div style={{ background:C.card, borderRadius:12, padding:"16px 20px", border:"1px solid rgba(var(--tm-ink),0.06)", marginBottom:24 }}>
          <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", letterSpacing:1, textTransform:"uppercase", marginBottom:16 }}>{tr("Répartition par poste")}</div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {chartData.map(function(d) {
              var pctBar = maxVal>0 ? (d.total/maxVal*100) : 0;
              var pctPaid = d.total>0 ? (d.paid/d.total*100) : 0;
              return (
                <div key={d.cat} style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:24, textAlign:"center", fontSize:14, flexShrink:0 }}>{d.icon}</div>
                  <div style={{ width:100, fontSize:12.5, color:"rgba(var(--tm-ink),0.8)", flexShrink:0, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{d.label}</div>
                  <div style={{ flex:1, height:14, background:"rgba(var(--tm-ink),0.04)", borderRadius:99, position:"relative", overflow:"hidden" }}>
                    <div style={{ position:"absolute", left:0, top:0, height:"100%", width:pctBar+"%", background:d.color+"33", borderRadius:99 }}/>
                    <div style={{ position:"absolute", left:0, top:0, height:"100%", width:(pctBar*pctPaid/100)+"%", background:d.color, borderRadius:99, transition:"width .5s" }}/>
                  </div>
                  <div style={{ width:80, textAlign:"right", fontSize:12, fontWeight:700, color:"var(--tm-gold-text)", flexShrink:0 }}>{d.total.toLocaleString("fr-FR")} €</div>
                  {d.paid>0 && <div style={{ width:60, textAlign:"right", fontSize:12, color:"#27AE60", flexShrink:0 }}>✓ {d.paid.toLocaleString("fr-FR")}</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Actions ──────────────────────────────────────── */}
      <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap" }}>
        <button onClick={function(){ setShowAdd(true); }} style={{ padding:"9px 18px", borderRadius:10, border:"1px solid rgba(201,151,58,0.3)", background:"rgba(201,151,58,0.1)", color:"var(--tm-gold-text)", cursor:"pointer", fontSize:13, fontFamily:"inherit", fontWeight:700 }}>
          {tr("+ Ajouter une dépense")}
        </button>
        <button onClick={function(){ setShowTemplates(function(v){ return !v; }); }} style={{ padding:"9px 18px", borderRadius:10, border:"1px solid rgba(201,151,58,0.2)", background:showTemplates?"rgba(201,151,58,0.1)":"none", color:"rgba(var(--tm-ink),0.78)", cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>
          {tr("✨ Modèle mariage")}
        </button>
      </div>

      {/* ── Modèle mariage ───────────────────────────────── */}
      {showTemplates && (
        <div style={{ background:"rgba(201,151,58,0.05)", border:"1px solid rgba(201,151,58,0.15)", borderRadius:12, padding:"16px 20px", marginBottom:20 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ fontSize:12, fontWeight:700, color:"var(--tm-gold-text)" }}>{tr("💍 Postes typiques d un mariage")}</div>
            <button onClick={addAllTemplates} style={{ padding:"6px 14px", borderRadius:8, border:"none", background:"linear-gradient(135deg,#C9973A,#F0C97A)", color:"#0d0d14", cursor:"pointer", fontSize:12.5, fontFamily:"inherit", fontWeight:800 }}>
              {tr("Tout ajouter")}
            </button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:6 }}>
            {WEDDING_TEMPLATES.map(function(tpl, i) {
              var already = budget.find(function(l){ return l.label.toLowerCase()===tpl.label.toLowerCase(); });
              return (
                <button key={i} onClick={function(){ if(!already) addTemplate(tpl); }} style={{
                  padding:"7px 10px", borderRadius:8, textAlign:"left", fontFamily:"inherit",
                  border:"1px solid "+(already?"rgba(39,174,96,0.3)":"rgba(var(--tm-ink),0.06)"),
                  background:already?"rgba(39,174,96,0.08)":"rgba(var(--tm-ink),0.02)",
                  color:already?"#27AE60":"rgba(var(--tm-ink),0.6)", cursor:already?"default":"pointer",
                  fontSize:12.5,
                }}>
                  <div style={{ fontWeight:600 }}>{tpl.label}</div>
                  <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.58)", marginTop:1 }}>{already?tr("✓ Ajouté"):tpl.amount.toLocaleString("fr-FR")+tr(" € estimé")}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Formulaire ajout inline ───────────────────────── */}
      {showAdd && (
        <div style={{ background:C.card, border:"1px solid rgba(201,151,58,0.2)", borderRadius:12, padding:"16px 20px", marginBottom:20 }}>
          <div style={{ fontSize:12, fontWeight:700, color:"rgba(var(--tm-ink),0.74)", marginBottom:12, textTransform:"uppercase", letterSpacing:1 }}>{tr("Nouvelle dépense")}</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
            <div>
              <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", marginBottom:4, textTransform:"uppercase", letterSpacing:.5 }}>{tr("Catégorie")}</div>
              <select value={newLine.category} onChange={function(e){ setNewLine({...newLine,category:e.target.value}); }}
                style={{ width:"100%", padding:"8px 10px", background:"var(--tm-surface)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit", outline:"none", colorScheme:"var(--tm-scheme)" }}>
                {BUDGET_CATEGORIES.map(function(c){ return <option key={c.id} value={c.id}>{c.icon} {c.label}</option>; })}
              </select>
            </div>
            <div>
              <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", marginBottom:4, textTransform:"uppercase", letterSpacing:.5 }}>Montant (€)</div>
              <input type="number" value={newLine.amount} onChange={function(e){ setNewLine({...newLine,amount:e.target.value}); }}
                placeholder="0" onFocus={function(e){ e.target.select(); }}
                style={{ width:"100%", boxSizing:"border-box", padding:"8px 10px", background:"var(--tm-surface)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit", outline:"none", colorScheme:"var(--tm-scheme)" }}/>
            </div>
          </div>
          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", marginBottom:4, textTransform:"uppercase", letterSpacing:.5 }}>{tr("Libellé *")}</div>
            <input value={newLine.label} onChange={function(e){ setNewLine({...newLine,label:e.target.value}); }}
              placeholder={tr("Ex: Traiteur Dupont")} onKeyDown={function(e){ if(e.key==="Enter") addLine(); }}
              style={{ width:"100%", boxSizing:"border-box", padding:"8px 10px", background:"var(--tm-surface)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit", outline:"none" }}/>
          </div>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:12, color:"rgba(var(--tm-ink),0.66)", marginBottom:4, textTransform:"uppercase", letterSpacing:.5 }}>{tr("Notes")}</div>
            <input value={newLine.notes} onChange={function(e){ setNewLine({...newLine,notes:e.target.value}); }}
              placeholder={tr("Optionnel...")}
              style={{ width:"100%", boxSizing:"border-box", padding:"8px 10px", background:"var(--tm-surface)", border:"1px solid rgba(201,151,58,0.2)", borderRadius:8, color:"var(--tm-strong)", fontSize:12, fontFamily:"inherit", outline:"none" }}/>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={function(){ setShowAdd(false); }} style={{ padding:"8px 14px", border:"1px solid rgba(var(--tm-ink),0.08)", borderRadius:8, background:"none", color:"rgba(var(--tm-ink),0.66)", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>{tr("Annuler")}</button>
            <button onClick={addLine} disabled={!newLine.label||!newLine.amount} style={{ padding:"8px 18px", border:"none", borderRadius:8, background:newLine.label&&newLine.amount?"linear-gradient(135deg,#C9973A,#F0C97A)":"rgba(var(--tm-ink),0.05)", color:newLine.label&&newLine.amount?"#0d0d14":"rgba(var(--tm-ink),0.5)", cursor:newLine.label&&newLine.amount?"pointer":"not-allowed", fontWeight:800, fontSize:12, fontFamily:"inherit" }}>
              {tr("Ajouter")}
            </button>
          </div>
        </div>
      )}

      {/* ── Liste vide ───────────────────────────────────── */}
      {budget.length === 0 && !showAdd && !showTemplates && (
        <div style={{ textAlign:"center", padding:"48px 20px", color:"rgba(var(--tm-ink),0.58)" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>💰</div>
          <div style={{ fontSize:15, marginBottom:8, color:"rgba(var(--tm-ink),0.66)" }}>{tr("Aucune dépense enregistrée")}</div>
          <div style={{ fontSize:13, color:"rgba(var(--tm-ink),0.55)", marginBottom:20 }}>{tr("Commencez par ajouter vos postes budgétaires")}</div>
          <button onClick={function(){ setShowTemplates(true); }} style={{ padding:"9px 20px", borderRadius:10, border:"1px solid rgba(201,151,58,0.3)", background:"rgba(201,151,58,0.1)", color:"var(--tm-gold-text)", cursor:"pointer", fontSize:13, fontFamily:"inherit" }}>
            {tr("✨ Utiliser le modèle mariage")}
          </button>
        </div>
      )}

      {/* ── Liste par catégorie ──────────────────────────── */}
      {Object.entries(byCategory).map(function([cat, lines]) {
        var catInfo = BUDGET_CATEGORIES.find(function(c){ return c.id===cat; }) || { label:cat, icon:"📦", color:"var(--tm-gold)" };
        var catTotal = lines.reduce(function(s,l){ return s+(parseFloat(l.amount)||0); }, 0);
        var catPaid  = lines.reduce(function(s,l){ return s+(l.paid?(parseFloat(l.amount)||0):0); }, 0);
        return (
          <div key={cat} style={{ marginBottom:20 }}>
            <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.66)", letterSpacing:1, textTransform:"uppercase", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span>{catInfo.icon} {catInfo.label}</span>
              <span style={{ color:"var(--tm-gold-text)" }}>{catTotal.toLocaleString("fr-FR")} € <span style={{ color:"rgba(var(--tm-ink),0.55)", fontWeight:400, fontSize:12 }}>({Math.round(catTotal/total*100)}%)</span></span>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {lines.map(function(line) {
                return (
                  <div key={line.id} style={{ background:C.card, border:"1px solid rgba(var(--tm-ink),0.06)", borderRadius:10, padding:"11px 16px", display:"flex", alignItems:"center", gap:12, opacity:line.paid?0.65:1 }}>
                    <button onClick={function(){ togglePaid(line.id); }} style={{ width:22, height:22, borderRadius:6, border:"2px solid", borderColor:line.paid?"#27AE60":"rgba(var(--tm-ink),0.2)", background:line.paid?"#27AE60":"transparent", cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {line.paid && <span style={{ color:"var(--tm-strong)", fontSize:12 }}>✓</span>}
                    </button>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:700, color:"var(--tm-strong)", textDecoration:line.paid?"line-through":"none" }}>{line.label}</div>
                      {line.notes && <div style={{ fontSize:12.5, color:"rgba(var(--tm-ink),0.62)", marginTop:2 }}>{line.notes}</div>}
                    </div>
                    <div style={{ fontSize:16, fontWeight:800, color:line.paid?"#27AE60":"var(--tm-gold-text)", flexShrink:0 }}>{parseFloat(line.amount).toLocaleString("fr-FR")} €</div>
                    <button onClick={function(){ removeLine(line.id); }} style={{ background:"none", border:"none", color:"rgba(var(--tm-ink),0.15)", cursor:"pointer", fontSize:18, padding:0, flexShrink:0 }}>×</button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
