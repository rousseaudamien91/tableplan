import React from "react";
import { tr } from "../../../i18n";
import Modal from "../../ui/Modal";
import Field from "../../ui/Field";
import Input from "../../ui/Input";
import Btn from "../../ui/Btn";

export default function AddFurnitureModal({ open, onClose, newItem, setNewItem, addFurniture, t }) {
  return (
    <Modal open={open} onClose={onClose} title={tr("Ajouter un meuble")}>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        <Field label={tr("LABEL")}><Input value={newItem.label||""} onChange={e=>setNewItem({...newItem,label:e.target.value})} placeholder={tr("label")} /></Field>
        <Field label={tr("QUANTITY")}><Input value={newItem.quantity||""} onChange={e=>setNewItem({...newItem,quantity:e.target.value})} placeholder={tr("quantity")} /></Field>
        <Btn onClick={addFurniture} style={{marginTop:4}}>{tr("Ajouter")}</Btn>
      </div>
    </Modal>
  );
}
