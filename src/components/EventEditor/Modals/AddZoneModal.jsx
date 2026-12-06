import React from "react";
import { tr } from "../../../i18n";
import Modal from "../../ui/Modal";
import Field from "../../ui/Field";
import Input from "../../ui/Input";
import Btn from "../../ui/Btn";

export default function AddZoneModal({ open, onClose, newItem, setNewItem, addZone, t }) {
  return (
    <Modal open={open} onClose={onClose} title={tr("Ajouter une zone")}>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Field label={tr("LABEL")}><Input value={newItem.label||""} onChange={e=>setNewItem({...newItem,label:e.target.value})} placeholder={tr("label")} /></Field>
        <Field label={tr("COLOR")}><Input value={newItem.color||""} onChange={e=>setNewItem({...newItem,color:e.target.value})} placeholder={tr("color")} /></Field>
        <Btn onClick={addZone} style={{marginTop:4}}>{tr("Ajouter")}</Btn>
      </div>
    </Modal>
  );
}
