import React from "react";
import { tr } from "../../../i18n";
import Modal from "../../ui/Modal";
import Field from "../../ui/Field";
import Input from "../../ui/Input";
import Btn from "../../ui/Btn";

export default function AddSupplierModal({ open, onClose, newItem, setNewItem, addSupplier, t }) {
  return (
    <Modal open={open} onClose={onClose} title={tr("Ajouter un prestataire")}>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Field label={tr("NAME")}><Input value={newItem.name||""} onChange={e=>setNewItem({...newItem,name:e.target.value})} placeholder={tr("name")} /></Field>
        <Field label={tr("PHONE")}><Input value={newItem.phone||""} onChange={e=>setNewItem({...newItem,phone:e.target.value})} placeholder={tr("phone")} /></Field>
        <Field label={tr("EMAIL")}><Input value={newItem.email||""} onChange={e=>setNewItem({...newItem,email:e.target.value})} placeholder={tr("email")} /></Field>
        <Btn onClick={addSupplier} style={{marginTop:4}}>{tr("Ajouter")}</Btn>
      </div>
    </Modal>
  );
}
