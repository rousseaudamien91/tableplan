import { tr } from "../../i18n";

// Rôles par type d'événement
export var ROLES_BY_TYPE = {
  mariage: [
    { id:"marie1",        icon:"💍", label:tr("Marié(e) 1"),       color:"#F0C97A" },
    { id:"marie2",        icon:"💍", label:tr("Marié(e) 2"),       color:"#F0C97A" },
    { id:"temoin1",       icon:"🎖", label:tr("Témoin 1"),          color:"#C9973A" },
    { id:"temoin2",       icon:"🎖", label:tr("Témoin 2"),          color:"#C9973A" },
    { id:"famille_marie1",icon:"👨‍👩‍👧", label:tr("Famille Marié(e) 1"), color:"#8B7EC8" },
    { id:"famille_marie2",icon:"👨‍👩‍👧", label:tr("Famille Marié(e) 2"), color:"#E8845A" },
    { id:"ami_proche",    icon:"⭐", label:tr("Ami proche"),        color:"#4CAF50" },
    { id:"enfant",        icon:"🧒", label:tr("Enfant"),            color:"#29B6F6" },
    { id:"vip",           icon:"🌟", label:tr("VIP"),               color:"#FFD700" },
    { id:"prestataire",   icon:"🔧", label:tr("Prestataire"),       color:"rgba(255,255,255,0.35)" },
  ],
  gala: [
    { id:"vip",           icon:"🌟", label:tr("VIP"),               color:"#FFD700" },
    { id:"intervenant",   icon:"🎤", label:tr("Intervenant"),       color:"#F0C97A" },
    { id:"sponsor",       icon:"💼", label:tr("Sponsor"),           color:"#C9973A" },
    { id:"presse",        icon:"📰", label:tr("Presse"),            color:"#8B7EC8" },
    { id:"staff",         icon:"🔧", label:tr("Staff"),             color:"rgba(255,255,255,0.35)" },
  ],
  anniversaire: [
    { id:"fete",          icon:"🎂", label:tr("Fêté(e)"),           color:"#F0C97A" },
    { id:"famille",       icon:"👨‍👩‍👧", label:tr("Famille"),           color:"#8B7EC8" },
    { id:"ami_proche",    icon:"⭐", label:tr("Ami proche"),        color:"#4CAF50" },
    { id:"enfant",        icon:"🧒", label:tr("Enfant"),            color:"#29B6F6" },
  ],
  conference: [
    { id:"intervenant",   icon:"🎤", label:tr("Intervenant"),       color:"#F0C97A" },
    { id:"moderateur",    icon:"🎯", label:tr("Modérateur"),        color:"#C9973A" },
    { id:"vip",           icon:"🌟", label:tr("VIP"),               color:"#FFD700" },
    { id:"participant",   icon:"👤", label:tr("Participant"),       color:"rgba(255,255,255,0.45)" },
    { id:"presse",        icon:"📰", label:tr("Presse"),            color:"#8B7EC8" },
    { id:"staff",         icon:"🔧", label:tr("Staff"),             color:"rgba(255,255,255,0.35)" },
  ],
  autre: [
    { id:"vip",           icon:"🌟", label:tr("VIP"),               color:"#FFD700" },
    { id:"famille",       icon:"👨‍👩‍👧", label:tr("Famille"),           color:"#8B7EC8" },
    { id:"ami_proche",    icon:"⭐", label:tr("Ami proche"),        color:"#4CAF50" },
    { id:"enfant",        icon:"🧒", label:tr("Enfant"),            color:"#29B6F6" },
    { id:"staff",         icon:"🔧", label:tr("Staff"),             color:"rgba(255,255,255,0.35)" },
  ],
};

export function getRolesForType(type) {
  return ROLES_BY_TYPE[type] || ROLES_BY_TYPE.autre;
}
