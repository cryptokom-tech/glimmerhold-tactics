// Glimmerhold Tactics — all canvas drawing: title, board, units, overlays,
// side panel, turn order and end screens. No assets: every glyph is drawn.
import {
  COLS, GRID_H, GRID_W, GRID_X, GRID_Y, ROWS, TILE, VIEW_H, VIEW_W,
} from './config.js';
import { LEVELS } from './levels.js';
import {
  aliveUnits, attackableTargets, hitChance, reachableTiles, selectedUnit, terrainAt, turnOrder,
} from './game.js';

const PANEL_X = GRID_X + GRID_W + 24;
const PANEL_W = VIEW_W - PANEL_X - 24;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileXY(x, y) {
  return { px: GRID_X + x * TILE, py: GRID_Y + y * TILE };
}

/** Draw one unit's class glyph in white at (cx, cy), size s. */
function drawGlyph(ctx, glyph, cx, cy, s) {
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const h = s / 2;
  if (glyph === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx + h * 0.8, cy - h * 0.55);
    ctx.lineTo(cx + h * 0.8, cy + h * 0.1);
    ctx.quadraticCurveTo(cx + h * 0.8, cy + h * 0.7, cx, cy + h);
    ctx.quadraticCurveTo(cx - h * 0.8, cy + h * 0.7, cx - h * 0.8, cy + h * 0.1);
    ctx.lineTo(cx - h * 0.8, cy - h * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c2733';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.4);
    ctx.lineTo(cx, cy + h * 0.5);
    ctx.stroke();
  } else if (glyph === 'bow') {
    ctx.beginPath();
    ctx.arc(cx, cy, h, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.7, cy - h * 0.7);
    ctx.lineTo(cx + h * 0.7, cy + h * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.4, cy);
    ctx.lineTo(cx + h * 0.95, cy);
    ctx.stroke();
  } else if (glyph === 'cross') {
    const w = h * 0.45;
    ctx.fillRect(cx - w, cy - h, w * 2, h * 2);
    ctx.fillRect(cx - h, cy - w, h * 2, w * 2);
  } else if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.bezierCurveTo(cx + h * 0.9, cy - h * 0.2, cx + h * 0.7, cy + h * 0.7, cx, cy + h * 0.8);
    ctx.bezierCurveTo(cx - h * 0.7, cy + h * 0.7, cx - h * 0.9, cy - h * 0.2, cx, cy - h);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(cx, cy + h * 0.35, h * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'husk') {
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.1, h * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1a2e';
    ctx.beginPath();
    ctx.arc(cx - h * 0.3, cy - h * 0.2, h * 0.16, 0, Math.PI * 2);
    ctx.arc(cx + h * 0.3, cy - h * 0.2, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - h * 0.4, cy + h * 0.45, h * 0.8, h * 0.18);
  } else if (glyph === 'spitter') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx + h, cy);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx - h, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1a2e';
    ctx.beginPath();
    ctx.arc(cx - h * 0.3, cy - h * 0.15, h * 0.13, 0, Math.PI * 2);
    ctx.arc(cx + h * 0.3, cy - h * 0.15, h * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'brute') {
    ctx.fillRect(cx - h * 0.85, cy - h * 0.7, h * 1.7, h * 1.4);
    ctx.fillStyle = '#1c1a2e';
    ctx.fillRect(cx - h * 0.55, cy - h * 0.35, h * 0.35, h * 0.16);
    ctx.fillRect(cx + h * 0.2, cy - h * 0.35, h * 0.35, h * 0.16);
    ctx.fillRect(cx - h * 0.4, cy + h * 0.35, h * 0.8, h * 0.14);
  } else if (glyph === 'king') {
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.9, cy + h * 0.7);
    ctx.lineTo(cx - h * 0.9, cy - h * 0.2);
    ctx.lineTo(cx - h * 0.45, cy + h * 0.2);
    ctx.lineTo(cx, cy - h * 0.7);
    ctx.lineTo(cx + h * 0.45, cy + h * 0.2);
    ctx.lineTo(cx + h * 0.9, cy - h * 0.2);
    ctx.lineTo(cx + h * 0.9, cy + h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d7c26d';
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.7, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHpBar(ctx, x, y, w, hp, maxHp, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, (w * hp) / maxHp), 6);
}

function drawUnit(ctx, unit, ghost = false) {
  const { px, py } = tileXY(unit.x, unit.y);
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.45;
  if (unit.acted && unit.side === 'hero') ctx.globalAlpha = 0.55;
  // shadow + base disc
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + TILE * 0.32, TILE * 0.3, TILE * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = unit.color;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = unit.side === 'hero' ? 3 : 2;
  ctx.strokeStyle = unit.side === 'hero' ? '#e8f0ff' : '#1c1a2e';
  ctx.stroke();
  if (unit.braced) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, TILE * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawGlyph(ctx, unit.glyph, cx, cy, TILE * 0.52);
  drawHpBar(ctx, px + 8, py + 4, TILE - 16, unit.hp, unit.maxHp, unit.side === 'hero' ? '#7fe08a' : '#ff8a7a');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}/${unit.maxHp}`, cx, py + TILE - 5);
  ctx.restore();
}

function drawTerrain(ctx, state) {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const { px, py } = tileXY(x, y);
      const t = state.terrain[y][x];
      if (t === 'grass') ctx.fillStyle = (x + y) % 2 === 0 ? '#2f4d2a' : '#2a4526';
      else if (t === 'forest') ctx.fillStyle = '#1f3d22';
      else if (t === 'rock') ctx.fillStyle = '#4a4f57';
      else if (t === 'rubble') ctx.fillStyle = '#3d3a33';
      else ctx.fillStyle = '#5a2c14';
      ctx.fillRect(px, py, TILE, TILE);
      if (t === 'forest') {
        ctx.fillStyle = '#3f7a3a';
        ctx.beginPath();
        ctx.moveTo(px + TILE / 2, py + 10);
        ctx.lineTo(px + TILE - 14, py + TILE - 12);
        ctx.lineTo(px + 14, py + TILE - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5a3a22';
        ctx.fillRect(px + TILE / 2 - 3, py + TILE - 16, 6, 12);
      } else if (t === 'rock') {
        ctx.fillStyle = '#6a707a';
        ctx.beginPath();
        ctx.moveTo(px + 10, py + TILE - 10);
        ctx.lineTo(px + TILE / 2, py + 12);
        ctx.lineTo(px + TILE - 10, py + TILE - 10);
        ctx.closePath();
        ctx.fill();
      } else if (t === 'rubble') {
        ctx.fillStyle = '#6b6252';
        ctx.fillRect(px + 12, py + TILE - 18, 16, 10);
        ctx.fillRect(px + TILE - 30, py + TILE - 14, 18, 8);
        ctx.fillRect(px + TILE / 2 - 6, py + 14, 12, 8);
      } else if (t === 'ember') {
        ctx.fillStyle = 'rgba(255,150,50,0.55)';
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffb02e';
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    }
  }
}

function drawOverlays(ctx, state, ui) {
  const sel = selectedUnit(state);
  if (!sel || state.phase !== 'player' || state.screen !== 'play') return;
  if (!sel.moved && !state.targeting) {
    ctx.fillStyle = 'rgba(79,140,255,0.35)';
    for (const t of reachableTiles(state, sel)) {
      const { px, py } = tileXY(t.x, t.y);
      ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  // attack range: red ring on every valid target
  const targets = sel.acted ? [] : attackableTargets(state, sel);
  for (const t of targets) {
    const { px, py } = tileXY(t.x, t.y);
    ctx.strokeStyle = '#ff5a4a';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = 'rgba(255,90,74,0.18)';
    ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
  // Ember Burst 3x3 preview
  if (state.targeting === 'burst' && state.hover) {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const tx = state.hover.x + dx;
        const ty = state.hover.y + dy;
        if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) continue;
        const { px, py } = tileXY(tx, ty);
        ctx.fillStyle = 'rgba(255,107,74,0.4)';
        ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      }
    }
  }
  // selected ring
  const { px, py } = tileXY(sel.x, sel.y);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  // hover tile outline + damage preview
  if (state.hover) {
    const h = tileXY(state.hover.x, state.hover.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(h.px + 1, h.py + 1, TILE - 2, TILE - 2);
    const foe = targets.find((t) => t.x === state.hover.x && t.y === state.hover.y);
    if (foe) {
      const pierce = !!state.pierceNext[sel.uid];
      const chance = hitChance(state, sel, foe, { pierce });
      const dmg = sel.damage + (pierce ? 4 : 0);
      const label = sel.healer
        ? `${sel.name} heals ${foe.name}: +${5}–7 HP`
        : `${sel.name} attacks ${foe.name}: ${dmg} dmg · ${chance}% hit${pierce ? ' · pierces cover' : ''}`;
      ctx.font = 'bold 15px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 20;
      // Anchor the tooltip to the target tile, not the mouse: staged
      // screenshots have no mouse position, and it must never cover the bar
      // or slide under the side panel — keep it inside the board.
      const tp = tileXY(foe.x, foe.y);
      let bx = Math.max(GRID_X, Math.min(tp.px, GRID_X + GRID_W - w - 8));
      let by = tp.py + TILE + 8;
      if (by + 30 > GRID_Y + GRID_H - 8) by = tp.py - 38;
      ctx.fillStyle = 'rgba(10,14,22,0.92)';
      rr(ctx, bx, by, w, 30, 6);
      ctx.fill();
      ctx.fillStyle = chance >= 85 ? '#7fe08a' : chance >= 65 ? '#ffd23e' : '#ff8a7a';
      ctx.textAlign = 'left';
      ctx.fillText(label, bx + 10, by + 20);
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#141a26';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GLIMMERHOLD TACTICS', 24, 36);
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '15px system-ui, sans-serif';
  const level = LEVELS[state.levelIndex];
  ctx.fillText(level.name, 340, 35);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Round ${state.round}   Score ${state.campaignScore + state.mapScore}   Kills ${state.kills}`, VIEW_W - 24, 35);
  // turn order strip
  ctx.fillStyle = '#1c2434';
  ctx.fillRect(0, 56, VIEW_W, 48);
  ctx.fillStyle = '#9fb0c8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER', 24, 86);
  const order = turnOrder(state);
  let x = 130;
  for (const u of order) {
    const acted = u.side === 'hero' && u.acted;
    ctx.save();
    if (acted) ctx.globalAlpha = 0.4;
    ctx.fillStyle = u.color;
    ctx.beginPath();
    ctx.arc(x + 16, 80, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.selectedId === u.uid ? '#ffd23e' : u.side === 'hero' ? '#e8f0ff' : '#1c1a2e';
    ctx.lineWidth = state.selectedId === u.uid ? 3 : 1.5;
    ctx.stroke();
    drawGlyph(ctx, u.glyph, x + 16, 80, 16);
    ctx.restore();
    ctx.fillStyle = acted ? '#6b7a90' : '#e8f0ff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(u.side === 'hero' ? u.name : u.name.split(' ').pop(), x + 16, 101);
    x += 52;
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = state.phase === 'enemy' ? '#ff9a3d' : '#7fe08a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(state.phase === 'enemy' ? 'The Hollow act…' : 'Your turn — click a keeper', VIEW_W - 24, 86);
}

function drawSidePanel(ctx, state, ui) {
  ctx.fillStyle = '#1c2434';
  rr(ctx, PANEL_X, GRID_Y, PANEL_W, GRID_H, 10);
  ctx.fill();
  let y = GRID_Y + 28;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', PANEL_X + 16, y);
  y += 22;
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '14px system-ui, sans-serif';
  const foesLeft = aliveUnits(state, 'foe').length;
  ctx.fillText(`Defeat every Hollow — ${foesLeft} left.`, PANEL_X + 16, y);
  y += 20;
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Oldwood hides you (+20 evade). Embers burn (4 dmg).', PANEL_X + 16, y);
  y += 34;
  const sel = selectedUnit(state);
  if (sel) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('SELECTED', PANEL_X + 16, y);
    y += 26;
    ctx.fillStyle = sel.color;
    ctx.beginPath();
    ctx.arc(PANEL_X + 36, y + 8, 20, 0, Math.PI * 2);
    ctx.fill();
    drawGlyph(ctx, sel.glyph, PANEL_X + 36, y + 8, 22);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`${sel.name} ${sel.title}`, PANEL_X + 64, y + 14);
    y += 34;
    ctx.fillStyle = '#9fb0c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${sel.cls}   HP ${sel.hp}/${sel.maxHp}   Move ${sel.move}   Range ${sel.range}   Dmg ${sel.damage}`, PANEL_X + 16, y);
    y += 8;
    drawHpBar(ctx, PANEL_X + 16, y, PANEL_W - 32, sel.hp, sel.maxHp, '#7fe08a');
    y += 30;
    if (sel.ability) {
      const ready = sel.abilityCd === 0 && !sel.acted;
      const label = ready ? sel.ability.name : `${sel.ability.name} (${sel.abilityCd} rounds)`;
      ctx.fillStyle = ready ? '#2f6b3a' : '#2a3345';
      rr(ctx, PANEL_X + 16, y, PANEL_W - 32, 34, 6);
      ctx.fill();
      ctx.strokeStyle = ready ? '#7fe08a' : '#4a5568';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = ready ? '#c9f5cf' : '#8a94a6';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Ability (Q): ${label}`, PANEL_X + PANEL_W / 2, y + 22);
      ctx.textAlign = 'left';
      y += 52;
      ctx.fillStyle = '#9fb0c8';
      ctx.font = '12px system-ui, sans-serif';
      wrapText(ctx, sel.ability.desc, PANEL_X + 16, y, PANEL_W - 32, 16);
      y += 40;
    }
    ctx.fillStyle = sel.acted ? '#ff8a7a' : '#7fe08a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(sel.acted ? 'Has acted this round' : sel.moved ? 'Moved — can still act' : 'Ready: move + act', PANEL_X + 16, y);
    y += 26;
  } else {
    ctx.fillStyle = '#9fb0c8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Click one of your lantern-keepers', PANEL_X + 16, y);
    y += 22;
    ctx.fillText('to move and attack.', PANEL_X + 16, y);
    y += 30;
  }
  // battle log
  y += 14;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('BATTLE LOG', PANEL_X + 16, y);
  y += 20;
  ctx.fillStyle = '#c8d2e0';
  ctx.font = '12.5px system-ui, sans-serif';
  const lines = state.log.slice(-7);
  for (const line of lines) {
    y += wrapText(ctx, line, PANEL_X + 16, y, PANEL_W - 32, 16);
  }
  // End Turn button
  const btnY = GRID_Y + GRID_H - 52;
  ctx.fillStyle = state.phase === 'player' ? '#2f6b3a' : '#2a3345';
  rr(ctx, PANEL_X + 16, btnY, PANEL_W - 32, 40, 8);
  ctx.fill();
  ctx.strokeStyle = '#7fe08a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.phase === 'enemy' ? 'The Hollow act…' : 'END TURN  (Space)', PANEL_X + PANEL_W / 2, btnY + 26);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines += 1;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lines * lineH);
    lines += 1;
  }
  return lines * lineH;
}

function drawBottomBar(ctx, state) {
  const y = GRID_Y + GRID_H + 16;
  ctx.fillStyle = '#1c2434';
  rr(ctx, GRID_X, y, GRID_W, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click: select / move / attack      Q: ability      Tab: next keeper      Space: end turn      M: mute', GRID_X + 16, y + 28);
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const f of state.floats) {
    const { px, py } = tileXY(f.x, f.y);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.ttl));
    ctx.fillStyle = f.color;
    // Rise from the top edge of the tile so the number never covers the unit.
    ctx.fillText(f.text, px + TILE / 2, py + 4 - (1.1 - f.ttl) * 30);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // ember glow
  const grad = ctx.createRadialGradient(VIEW_W / 2, 300, 40, VIEW_W / 2, 300, 420);
  grad.addColorStop(0, 'rgba(255,150,50,0.35)');
  grad.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLIMMERHOLD', VIEW_W / 2, 220);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('TACTICS', VIEW_W / 2, 272);
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Four lantern-keepers. One last lit town. The Hollow are coming.', VIEW_W / 2, 322);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('A complete turn-based tactics game — move, attack, use abilities,', VIEW_W / 2, 400);
  ctx.fillText('and clear all three maps to keep Glimmerhold’s light alive.', VIEW_W / 2, 424);
  // mini squad preview
  let x = VIEW_W / 2 - 3 * 52;
  const heroes = state.units.filter((u) => u.side === 'hero');
  for (const h of heroes) {
    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.arc(x + 26, 500, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8f0ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGlyph(ctx, h.glyph, x + 26, 500, 28);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(h.name, x + 26, 548);
    x += 104;
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', VIEW_W / 2, 620);
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Mouse + keyboard  ·  Click a keeper, then a blue tile to move, a red-ringed foe to attack  ·  Q ability  ·  Space end turn', VIEW_W / 2, 660);
  ctx.textAlign = 'left';
}

function drawEndPanel(ctx, state, title, lines, cta) {
  ctx.fillStyle = 'rgba(8,10,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#1c2434';
  rr(ctx, VIEW_W / 2 - 320, 200, 640, 360, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 268);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '16px system-ui, sans-serif';
  let y = 318;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 28;
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(cta, VIEW_W / 2, 510);
  ctx.textAlign = 'left';
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Draw the whole frame. `ui` carries the live mouse position. */
export function draw(ctx, state, ui) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawTerrain(ctx, state);
  drawOverlays(ctx, state, ui);
  for (const u of state.units) if (u.alive) drawUnit(ctx, u);
  drawFloats(ctx, state);
  drawSidePanel(ctx, state, ui);
  drawBottomBar(ctx, state);
  if (state.screen === 'mapclear') {
    const level = LEVELS[state.levelIndex];
    drawEndPanel(ctx, state, `${level.name} is clear!`, [
      `The Hollow are driven from this ground.`,
      `Map score: ${state.mapScore}   ·   Campaign score: ${state.campaignScore + state.mapScore}`,
      `Kills so far: ${state.kills}`,
    ], 'Press Enter — on to the next map');
  } else if (state.screen === 'victory') {
    drawEndPanel(ctx, state, 'GLIMMERHOLD STANDS', [
      'The Hollow King is broken. The lanterns stay lit.',
      `Final score: ${state.campaignScore}   ·   Kills: ${state.kills}   ·   Keepers lost: ${state.heroesLost}`,
      `Cleared in ${state.round} rounds across all three maps.`,
    ], 'Press Enter — play again');
  } else if (state.screen === 'defeat') {
    drawEndPanel(ctx, state, 'THE LIGHT GOES OUT', [
      'Every lantern-keeper has fallen. The Hollow take the town…',
      `Score: ${state.campaignScore + state.mapScore}   ·   Kills: ${state.kills}`,
    ], 'Press Enter — try again');
  }
}
