import React from "react";
import { tr } from "../../../i18n";
import Modal from "../../ui/Modal";
import Field from "../../ui/Field";
import Input from "../../ui/Input";
import Btn from "../../ui/Btn";

export default function AddProgramItemModal({ open, onClose, newItem, setNewItem, addItem, t }) {
  return (
    <Modal open={open} onClose={onClose} title={tr("Ajouter un élément")}>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Field label={tr("TIME")}><Input value={newItem.time||""} onChange={e=>setNewItem({...newItem,time:e.target.value})} placeholder={tr("time")} /></Field>
        <Field label={tr("LABEL")}><Input value={newItem.label||""} onChange={e=>setNewItem({...newItem,label:e.target.value})} placeholder={tr("label")} /></Field>
        <Field label={tr("NOTES")}><Input value={newItem.notes||""} onChange={e=>setNewItem({...newItem,notes:e.target.value})} placeholder={tr("notes")} /></Field>
        <Btn onClick={addItem} style={{marginTop:4}}>{tr("Ajouter")}</Btn>
      </div>
    </Modal>
  );
}
