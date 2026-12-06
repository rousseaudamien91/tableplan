import React from "react";
import { tr } from "../../../i18n";
import Modal from "../../ui/Modal";
import Field from "../../ui/Field";
import Input from "../../ui/Input";
import Btn from "../../ui/Btn";
import { C } from "../../../constants";

export default function ConstraintModal({ open, onClose, newConstraint, setNewConstraint, updateEv, ev, t }) {
  var guests = ev && ev.guests ? ev.guests : [];
  return (
    <Modal open={open} onClose={onClose} title={t&&t.constraints||tr("Contraintes de placement")}>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Field label={tr("TYPE")}>
          <div style={{ display:"flex", gap:8 }}>
            {[["apart",tr("🚫 Séparer")],["together",tr("❤️ Ensemble")]].map(([v,l])=>(
              <button key={v} onClick={()=>setNewConstraint({...newConstraint,type:v})} style={{ flex:1, padding:"8px", borderRadius:8, border:`2px solid ${newConstraint.type===v?C.gold:C.border}`, background:newConstraint.type===v?C.gold+"22":C.mid, cursor:"pointer", fontSize:12, fontWeight:700, fontFamily:"inherit", color:newConstraint.type===v?C.gold:"rgba(255,255,255,0.45)" }}>
                {l}
              </button>
            ))}
          </div>
        </Field>
        <Field label={tr("INVITÉ A")}>
          <select value={newConstraint.guestA} onChange={e=>setNewConstraint({...newConstraint,guestA:e.target.value})} style={{ width:"100%", padding:"8px 12px", background:"#13131e", border:`1px solid ${C.border}`, borderRadius:8, color:"#fff", fontSize:13, fontFamily:"inherit" }}>
            <option value="">{tr("— Choisir —")}</option>
            {guests.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label={tr("INVITÉ B")}>
          <select value={newConstraint.guestB} onChange={e=>setNewConstraint({...newConstraint,guestB:e.target.value})} style={{ width:"100%", padding:"8px 12px", background:"#13131e", border:`1px solid ${C.border}`, borderRadius:8, color:"#fff", fontSize:13, fontFamily:"inherit" }}>
            <option value="">{tr("— Choisir —")}</option>
            {guests.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label={tr("NOTE (optionnel)")}>
          <Input value={newConstraint.note} onChange={e=>setNewConstraint({...newConstraint,note:e.target.value})} placeholder={tr("Raison de la contrainte…")} />
        </Field>
        <Btn onClick={updateEv} disabled={!newConstraint.guestA||!newConstraint.guestB}>{tr("Ajouter")}</Btn>
      </div>
    </Modal>
  );
}
