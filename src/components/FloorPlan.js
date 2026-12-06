/* eslint-disable */
import { useState, useRef, useEffect, useCallback } from "react";
import { tr } from "../i18n";
import { C } from "../theme";
import { DIET_OPTIONS, THEMES_CONFIG } from "../constants";
import { dietInfo } from "../utils";
import { Btn } from "./UI";

// ═══════════════════════════════════════════════════════════════
// FLOOR PLAN — Éditeur de salle et plan de table
// ═══════════════════════════════════════════════════════════════

// Tailles de salle proposées (unités du plan). 800×560 = ~35 tables de 8 (≈280 places).
const PLAN_SIZES = [
  { id:"S",  label:tr("Salle normale"),      W:800,  H:560  },
  { id:"M",  label:tr("Grande salle"),       W:1200, H:840  },
  { id:"L",  label:tr("Très grande salle"),  W:1600, H:1120 },
  { id:"XL", label:tr("Salle géante"),       W:2200, H:1540 },
];
function planSize(ev) {
  return { W: (ev && ev.planW) || 800, H: (ev && ev.planH) || 560 };
}

function RoomShapeEditor({ shape, onChange, width, height }) {
  const CANVAS_W = width || 800, CANVAS_H = height || 560;
  const svgRef = useRef(null);
  const [mode, setMode] = useState("view"); // view | draw | edit
  const [drawing, setDrawing] = useState([]);
  const [dragging, setDragging] = useState(null); // index of point being dragged

  const getSVGPoint = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    };
  }, [CANVAS_W, CANVAS_H]);

  const handleSVGClick = useCallback((e) => {
    if (mode !== "draw") return;
    const pt = getSVGPoint(e);
    // Close polygon if clicking near first point
    if (drawing.length >= 3) {
      const first = drawing[0];
      if (Math.abs(pt.x - first.x) < 20 && Math.abs(pt.y - first.y) < 20) {
        onChange(drawing);
        setDrawing([]);
        setMode("view");
        return;
      }
    }
    setDrawing(prev => [...prev, pt]);
  }, [mode, drawing, getSVGPoint, onChange]);

  const handlePointMouseDown = (e, idx) => {
    if (mode !== "edit") return;
    e.stopPropagation();
    setDragging(idx);
  };

  const handleMouseMove = useCallback((e) => {
    if (dragging === null) return;
    const pt = getSVGPoint(e);
    const newShape = shape.map((p, i) => i === dragging ? pt : p);
    onChange(newShape);
  }, [dragging, shape, getSVGPoint, onChange]);

  const handleMouseUp = useCallback(() => setDragging(null), []);

  const polyPoints = (pts) => pts.map(p => `${p.x},${p.y}`).join(" ");

  const presetRectangle = () => {
    onChange([{x:60,y:60},{x:740,y:60},{x:740,y:520},{x:60,y:520}]);
    setMode("view");
  };
  const presetL = () => {
    onChange([{x:60,y:60},{x:740,y:60},{x:740,y:300},{x:450,y:300},{x:450,y:520},{x:60,y:520}]);
    setMode("view");
  };
  const presetU = () => {
    onChange([{x:60,y:60},{x:280,y:60},{x:280,y:300},{x:520,y:300},{x:520,y:60},{x:740,y:60},{x:740,y:520},{x:60,y:520}]);
    setMode("view");
  };
  const presetHex = () => {
    const cx=400, cy=290, r=230;
    const pts = Array.from({length:6},(_,i)=>{
      const a = (i*60-30)*Math.PI/180;
      return {x:Math.round(cx+r*Math.cos(a)), y:Math.round(cy+r*Math.sin(a))};
    });
    onChange(pts); setMode("view");
  };

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display:"flex", gap:8, marginBottom:12, flexWrap:"wrap", alignItems:"center" }}>
        <span style={{color:"rgba(var(--tm-ink),0.7)",fontSize:12,letterSpacing:.5}}>{tr("FORME DE LA SALLE")}</span>
        <div style={{flex:1}}/>
        <Btn small variant={mode==="draw"?"primary":"ghost"} onClick={()=>{setMode(mode==="draw"?"view":"draw");setDrawing([])}}>
          {mode==="draw" ? tr("✏️ Annuler dessin") : tr("✏️ Dessiner")}
        </Btn>
        <Btn small variant={mode==="edit"?"primary":"ghost"} onClick={()=>setMode(mode==="edit"?"view":"edit")}>
          {mode==="edit" ? tr("✔ Terminer") : tr("⦿ Modifier points")}
        </Btn>
        <div style={{width:1,height:20,background:C.border}}/>
        <span style={{color:"rgba(var(--tm-ink),0.7)",fontSize:12}}>{tr("Présets :")}</span>
        <Btn small variant="muted" onClick={presetRectangle}>{tr("▭ Rect")}</Btn>
        <Btn small variant="muted" onClick={presetL}>⌐ L</Btn>
        <Btn small variant="muted" onClick={presetU}>U</Btn>
        <Btn small variant="muted" onClick={presetHex}>{tr("⬡ Hex")}</Btn>
      </div>

      {mode === "draw" && (
        <div style={{background:C.gold+"18",border:`1px solid ${C.gold}44`,borderRadius:8,padding:"8px 14px",marginBottom:10,fontSize:12,color:"#C9973A"}}>
          {tr("Cliquez pour ajouter des points · Cliquez près du premier point pour fermer la forme (")}{drawing.length}{" "}{tr("points placés)")}
        </div>
      )}
      {mode === "edit" && (
        <div style={{background:C.blue+"18",border:`1px solid ${C.blue}44`,borderRadius:8,padding:"8px 14px",marginBottom:10,fontSize:12,color:C.blue}}>
          {tr("Glissez les points dorés pour modifier la forme de la salle")}
        </div>
      )}

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        style={{
          width:"100%", display:"block", background:"var(--tm-plan)",
          borderRadius:12, border:"1px solid rgba(201,151,58,0.15)",
          cursor: mode==="draw" ? "crosshair" : mode==="edit" ? "default" : "default",
        }}
        onClick={handleSVGClick}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Grid */}
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke={C.muted} strokeWidth=".3" strokeOpacity=".2"/>
          </pattern>
        </defs>
        <rect width={CANVAS_W} height={CANVAS_H} fill="url(#grid)" />

        {/* Room polygon */}
        {shape.length >= 3 && (
          <polygon
            points={polyPoints(shape)}
            fill={C.gold + "0e"}
            stroke={C.gold}
            strokeWidth="2"
            strokeDasharray={mode==="draw"?"6,3":"none"}
          />
        )}

        {/* Drawing preview */}
        {mode === "draw" && drawing.length > 0 && (
          <>
            <polyline points={polyPoints(drawing)} fill="none" stroke={C.gold} strokeWidth="2" strokeDasharray="6,3" strokeOpacity=".6"/>
            {drawing.map((p,i) => (
              <circle key={i} cx={p.x} cy={p.y} r="5" fill={i===0?C.gold:C.gold2} style={{stroke:C.dark}} strokeWidth="1.5"/>
            ))}
          </>
        )}

        {/* Edit handles */}
        {mode === "edit" && shape.map((p,i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="12" fill="transparent" style={{cursor:"grab"}} onMouseDown={e=>handlePointMouseDown(e,i)}/>
            <circle cx={p.x} cy={p.y} r="6" fill={C.gold} strokeWidth="2" style={{stroke:C.dark, cursor:"grab", pointerEvents:"none"}}/>
          </g>
        ))}

        {shape.length >= 3 && mode === "view" && shape.map((p,i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill={C.gold} opacity=".5"/>
        ))}
      </svg>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// INTERACTIVE FLOOR PLAN
// ═══════════════════════════════════════════════════════════════

const TABLE_R = 44;
const TABLE_RECT_W = 80;
const TABLE_RECT_H = 44;

// Obstacles et repères posables sur le plan (taille de base en unités du plan)
const OBSTACLE_TYPES = [
  { id:"stage",    icon:"🎤", label:"Scène",          w:220, h:90,  color:"#8B7EC8" },
  { id:"dance",    icon:"💃", label:"Piste de danse", w:170, h:170, color:"#E8845A" },
  { id:"bar",      icon:"🍸", label:"Bar",            w:160, h:50,  color:"#2980B9" },
  { id:"buffet",   icon:"🍽️", label:"Buffet",         w:180, h:50,  color:"#27AE60" },
  { id:"dj",       icon:"🎧", label:"DJ",             w:90,  h:60,  color:"#C9973A" },
  { id:"pillar",   icon:"⬛", label:"Pilier",         w:40,  h:40,  color:"#8A7355" },
  { id:"entrance", icon:"🚶", label:"Entrée salle",   w:90,  h:30,  color:"#27AE60" },
  { id:"exit",     icon:"🚪", label:"Sortie",         w:90,  h:30,  color:"#e05252" },
  { id:"wc",       icon:"🚻", label:"Toilettes",      w:80,  h:60,  color:"#5DADE2" },
  { id:"photo",    icon:"📸", label:"Photobooth",     w:80,  h:80,  color:"#D35FA0" },
  { id:"gifts",    icon:"🎁", label:"Cadeaux",        w:80,  h:60,  color:"#C9973A" },
];
function obstacleType(id) { return OBSTACLE_TYPES.find(function(o){ return o.id === id; }) || OBSTACLE_TYPES[0]; }

// Places autour d'une table : cercle pour les rondes, deux rangées pour les rectangulaires
function seatRadius(tbl) {
  var cap = Math.max(1, tbl.capacity || 1);
  if (tbl.shape === "rect") return Math.max(4, Math.min(8, (TABLE_RECT_W + 10) / Math.ceil(cap / 2) / 2 - 1));
  var ring = 2 * Math.PI * (TABLE_R + 11);
  return Math.max(3.5, Math.min(8, ring / cap / 2 - 1.2));
}
function seatPositions(tbl) {
  var cap = Math.max(0, tbl.capacity || 0), pts = [];
  if (tbl.shape === "rect") {
    var top = Math.ceil(cap / 2), bottom = cap - top, w = TABLE_RECT_W + 10;
    for (var i = 0; i < top; i++) pts.push({ x: tbl.x - w/2 + w * (i + 0.5) / top, y: tbl.y - TABLE_RECT_H/2 - 11 });
    for (var j = 0; j < bottom; j++) pts.push({ x: tbl.x - w/2 + w * (j + 0.5) / bottom, y: tbl.y + TABLE_RECT_H/2 + 11 });
    return pts;
  }
  for (var k = 0; k < cap; k++) {
    var a = (k / cap) * 2 * Math.PI - Math.PI / 2;
    pts.push({ x: tbl.x + (TABLE_R + 11) * Math.cos(a), y: tbl.y + (TABLE_R + 11) * Math.sin(a) });
  }
  return pts;
}
function initials(name) {
  var parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0] || "")[0] || "").toUpperCase() + ((parts[1] || "")[0] || "").toUpperCase();
}

function FloorPlan({ ev, onUpdateTables, onSelectTable, selectedTable, highlightAvailable, onDropGuestToTable, onTableClick, conflictTableIds, showNames, onUpdateObstacles, selectedObstacle, onSelectObstacle }) {
  const { W: CANVAS_W, H: CANVAS_H } = planSize(ev);
  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [editingLabel, setEditingLabel] = useState(null); // tableId en cours d'édition
  const [editLabelVal, setEditLabelVal] = useState(""); // { tableId, offsetX, offsetY }

  const getSVGPoint = useCallback((e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }, [CANVAS_W, CANVAS_H]);

  const obstacles = ev.obstacles || [];
  const handleObstacleDown = (e, id) => {
    e.stopPropagation();
    const pt = getSVGPoint(e);
    const o = obstacles.find(function(x){ return x.id === id; });
    if (onSelectObstacle) onSelectObstacle(id);
    setDragging({ obstacleId: id, offsetX: pt.x - o.x, offsetY: pt.y - o.y });
  };

  const handleMouseDown = (e, tableId) => {
    e.stopPropagation();
    const pt = getSVGPoint(e);
    const table = ev.tables.find(function(tbl2){ return tbl2.id === tableId; });
    setDragging({ tableId, offsetX: pt.x - table.x, offsetY: pt.y - table.y });
  };

  const handleMouseMove = useCallback((e) => {
    if (!dragging) return;
    const pt = getSVGPoint(e);
    if (dragging.obstacleId) {
      if (onUpdateObstacles) onUpdateObstacles(obstacles.map(function(o){
        return o.id === dragging.obstacleId
          ? { ...o, x: Math.round(Math.max(20, Math.min(CANVAS_W-20, pt.x - dragging.offsetX))), y: Math.round(Math.max(20, Math.min(CANVAS_H-20, pt.y - dragging.offsetY))) }
          : o;
      }));
      return;
    }
    onUpdateTables(ev.tables.map(function(tbl){
      if (tbl.id === dragging.tableId) {
        return { ...tbl, x: Math.max(50, Math.min(CANVAS_W-50, pt.x - dragging.offsetX)), y: Math.max(50, Math.min(CANVAS_H-50, pt.y - dragging.offsetY)) };
      }
      return tbl;
    }));
  }, [dragging, ev.tables, obstacles, getSVGPoint, onUpdateTables, onUpdateObstacles, CANVAS_W, CANVAS_H]);

  const handleMouseUp = useCallback(() => setDragging(null), []);

  const polyPoints = (pts) => pts.map(p => `${p.x},${p.y}`).join(" ");
  var theme = THEMES_CONFIG[ev.type] || THEMES_CONFIG.autre;

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label={`Plan de table de l'événement. ${ev.tables.length} tables, ${ev.guests.filter(g=>g.tableId).length} invités placés sur ${ev.guests.length} au total.`}
      viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      style={{ width:"100%", display:"block", background:"var(--tm-plan)", borderRadius:12, border:"1px solid rgba(201,151,58,0.15)", cursor:"default", userSelect:"none" }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <defs>
        <pattern id="fp-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={C.muted} strokeWidth=".3" strokeOpacity=".15"/>
        </pattern>
      </defs>
      <rect width={CANVAS_W} height={CANVAS_H} fill="url(#fp-grid)" onClick={function(){ if (onSelectObstacle) onSelectObstacle(null); }} />

      {/* Room */}
      {ev.roomShape?.length >= 3 && (
        <polygon points={polyPoints(ev.roomShape)} fill={theme.color + "08"} stroke={theme.color} strokeWidth="2"/>
      )}

      {/* Obstacles et repères */}
      {obstacles.map(function(o) {
        var ty = obstacleType(o.type);
        var sc = o.scale || 1, w = ty.w * sc, h = ty.h * sc;
        var sel = selectedObstacle === o.id;
        var label = o.label || tr(ty.label);
        var fs = Math.max(9, Math.min(16, Math.min(w, h) * 0.28));
        return (
          <g key={o.id} transform={"rotate(" + (o.rot || 0) + " " + o.x + " " + o.y + ")"} style={{ cursor:"move" }}
            onMouseDown={function(e){ handleObstacleDown(e, o.id); }}
            onClick={function(e){ e.stopPropagation(); }}>
            <title>{label}</title>
            <rect x={o.x - w/2} y={o.y - h/2} width={w} height={h} rx={o.type === "pillar" ? 4 : o.type === "dance" ? 18 : 10}
              fill={ty.color + "2e"} stroke={ty.color} strokeWidth={sel ? 3 : 1.5} strokeDasharray={o.type === "dance" ? "6,4" : "none"}/>
            {sel && <rect x={o.x - w/2 - 6} y={o.y - h/2 - 6} width={w + 12} height={h + 12} rx="12" fill="none" stroke={ty.color} strokeDasharray="4,3" opacity=".7"/>}
            <text x={o.x} y={o.y + (h > 44 ? -2 : fs * 0.35)} textAnchor="middle" fontSize={h > 44 ? fs * 1.5 : fs} style={{ pointerEvents:"none" }}>{h > 44 ? ty.icon : ty.icon + " " + label}</text>
            {h > 44 && <text x={o.x} y={o.y + fs * 1.3} textAnchor="middle" fontSize={fs} fontWeight="700" fontFamily="Georgia,serif" style={{ fill: ty.color, pointerEvents:"none" }}>{label}</text>}
          </g>
        );
      })}

      {/* Tables */}
      {ev.tables.map(function(tbl) {
        const seated = ev.guests.filter(g => g.tableId === tbl.id);
        const full = seated.length >= tbl.capacity;
        const sel = selectedTable === tbl.id;
        const available = highlightAvailable && !full;
        var isConflict = conflictTableIds && conflictTableIds.has(tbl.id);
        const col = isConflict ? "#e05252" : sel ? C.gold : full ? C.green : available ? "#4CAF50" : (tbl.color && tbl.color.trim() ? tbl.color : theme.color);
        const glowStyle = available ? { filter:"drop-shadow(0 0 8px #4CAF5066)" } : {};
        const diets = seated.filter(g => g.diet !== "standard");
        const fillPct = tbl.capacity > 0 ? seated.length / tbl.capacity : 0;
        const fillAlpha = fillPct === 0 ? "14" : fillPct >= 1 ? "40" : fillPct > 0.5 ? "30" : "22";

        return (
          <g key={tbl.id} style={{ cursor: "grab", ...glowStyle }} onMouseDown={e => handleMouseDown(e, tbl.id)} onClick={function(e) {
            onSelectTable(tbl.id === selectedTable ? null : tbl.id);
            if (onTableClick) {
              onTableClick(tbl, { x: e.clientX + 10, y: e.clientY + 10 });
            }
          }}
            onDragOver={function(e){ e.preventDefault(); e.currentTarget.style.filter="drop-shadow(0 0 12px #C9973A88)"; }}
            onDragLeave={function(e){ e.currentTarget.style.filter=""; }}
            onDrop={function(e){ e.preventDefault(); e.currentTarget.style.filter=""; var gId=e.dataTransfer.getData("guestId"); if(gId && onDropGuestToTable) onDropGuestToTable(gId, tbl.id); }}>
            <title>{`Table ${tbl.number}${tbl.label ? " — " + tbl.label : ""}
${seated.map(g=>g.name).join(", ") || "Vide"}
${seated.length}/${tbl.capacity} places`}</title>
            {tbl.shape === "rect" ? (
              <rect
                x={tbl.x - TABLE_RECT_W/2} y={tbl.y - TABLE_RECT_H/2}
                width={TABLE_RECT_W} height={TABLE_RECT_H}
                rx="8" fill={col + fillAlpha} stroke={col} strokeWidth={sel?3:1.5}
              />
            ) : (
              <circle cx={tbl.x} cy={tbl.y} r={TABLE_R} fill={col + fillAlpha} stroke={col} strokeWidth={sel?3:1.5}/>
            )}
            {sel && <circle cx={tbl.x} cy={tbl.y} r={TABLE_R+8} fill="none" stroke={col} strokeWidth="1" strokeDasharray="4,3" opacity=".5"/>}

            {/* Chaises : une pastille par place (initiales si occupée) */}
            {seatPositions(tbl).map(function(p, i) {
              var g = seated[i];
              var rr = seatRadius(tbl);
              return g ? (
                <g key={"s"+i} className="tm-seat-taken" style={{pointerEvents:"none"}}>
                  <circle cx={p.x} cy={p.y} r={rr} fill={col} stroke={col} strokeWidth="1"/>
                  {rr >= 6 && <text x={p.x} y={p.y + rr*0.38} textAnchor="middle" fontSize={rr*1.05} fontWeight="700" fontFamily="Arial,sans-serif" style={{fill:"var(--tm-seat-text)"}}>{initials(g.name)}</text>}
                  <title>{g.name}</title>
                </g>
              ) : (
                <circle key={"s"+i} cx={p.x} cy={p.y} r={rr} style={{fill:"var(--tm-seat-free)", stroke: col, strokeOpacity:.45, pointerEvents:"none"}} strokeWidth="1" strokeDasharray="2,2"/>
              );
            })}
            <text x={tbl.x} y={tbl.y-4} textAnchor="middle" fill={col} fontSize="15" fontWeight="700" fontFamily="Georgia,serif" style={{pointerEvents:"none"}}>{tbl.number}{isConflict?"⚠":""}</text>
            <text x={tbl.x} y={tbl.y+13} textAnchor="middle" fill={col} fontSize="10" fontFamily="Georgia,serif" opacity=".8" style={{pointerEvents:"none"}}>{seated.length}/{tbl.capacity}</text>
            {tbl.label && <text x={tbl.x} y={tbl.y+27} textAnchor="middle" fill={col} fontSize="9" fontFamily="Georgia,serif" opacity=".6" style={{pointerEvents:"none"}}>{tbl.label}</text>}
            {/* Zone double-clic pour éditer le label */}
            <text x={tbl.x} y={tbl.y+40} textAnchor="middle" fill="transparent" fontSize="9" style={{cursor:"pointer"}}
              onDoubleClick={function(e){ e.stopPropagation(); setEditingLabel(tbl.id); setEditLabelVal(tbl.label||""); }}>
              ✏
            </text>

            {/* Noms des invités */}
            {showNames && seated.slice(0,6).map((g,i) => {
              var angle = (i / Math.max(seated.length, 6)) * 2 * Math.PI - Math.PI/2;
              var r2 = tbl.shape === "rect" ? 40 : TABLE_R - 8;
              return (
                <text key={"n"+g.id}
                  x={tbl.x + (tbl.shape==="rect"?0:r2*0.7*Math.cos(angle))}
                  y={tbl.y + (tbl.shape==="rect"?(i-2)*12:r2*0.7*Math.sin(angle))}
                  textAnchor="middle" style={{fill:"rgba(var(--tm-ink),0.8)", pointerEvents:"none"}} fontSize="7"
                  fontFamily="Georgia,serif">
                  {g.name.split(" ")[0]}
                </text>
              );
            })}

            {/* Diet dots */}
            {diets.slice(0,4).map((g,i) => {
              const d = dietInfo(g.diet);
              const a = (i/4)*2*Math.PI - Math.PI/2;
              return <circle key={g.id} cx={tbl.x + (TABLE_R+10)*Math.cos(a)} cy={tbl.y + (TABLE_R+10)*Math.sin(a)} r="5" fill={d.color} style={{stroke:C.dark}} strokeWidth="1"/>;
            })}
          {/* Édition inline du label */}
            {editingLabel === tbl.id && (
              <foreignObject x={tbl.x-60} y={tbl.y+30} width="120" height="28">
                <input
                  value={editLabelVal}
                  onChange={function(e){ setEditLabelVal(e.target.value); }}
                  onKeyDown={function(e) {
                    if (e.key==="Enter") {
                      onUpdateTables(ev.tables.map(function(t2){ return t2.id===tbl.id?{...t2,label:editLabelVal}:t2; }));
                      setEditingLabel(null);
                    }
                    if (e.key==="Escape") setEditingLabel(null);
                  }}
                  onBlur={function() {
                    onUpdateTables(ev.tables.map(function(t2){ return t2.id===tbl.id?{...t2,label:editLabelVal}:t2; }));
                    setEditingLabel(null);
                  }}
                  autoFocus
                  placeholder={tr("Label...")}
                  style={{ width:"100%", boxSizing:"border-box", padding:"3px 6px", background:"var(--tm-surface2)", border:"1px solid #C9973A", borderRadius:4, color:"var(--tm-strong)", fontSize:12.5, fontFamily:"Georgia,serif", outline:"none" }}
                />
              </foreignObject>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════
// PLACE CARD (CHEVALET) PRINT
// ═══════════════════════════════════════════════════════════════


export { RoomShapeEditor, FloorPlan, PLAN_SIZES, planSize, OBSTACLE_TYPES };
