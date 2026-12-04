#!/usr/bin/env node
// JUNTAR: antes de enviar um mapa novo, traz do mapa que está NO AR o que é das pessoas.
//
// O envio troca o sede.wam inteiro. Sem isto, cada mapa novo apagaria as mesas que as pessoas
// tomaram para si e tudo o que elas puseram em cima. Então, do .wam que está no ar, vêm:
//   - o dono e o nome de cada mesa pessoal que continua no mesmo lugar (o id sai da posição)
//   - toda decoração cujo canto está dentro de uma mesa que tem dono
// O resto (áreas, salas, palco) é sempre o do gerador: mude a planta, não o editor do jogo.
//
// Uso: node juntar.mjs <no-ar.wam> <novo.wam>      (reescreve o novo)
import { readFileSync, writeFileSync } from "node:fs";
const [arqNoAr, arqNovo] = process.argv.slice(2);
const noAr = JSON.parse(readFileSync(arqNoAr, "utf8")), novo = JSON.parse(readFileSync(arqNovo, "utf8"));
const pessoal = a => a.properties?.find(p => p.type === "personalAreaPropertyData");
const antigas = new Map((noAr.areas ?? []).filter(pessoal).map(a => [a.id, a]));
let mesas = 0, perdidas = 0;
const comDono = [];
for (const a of novo.areas) {
    const p = pessoal(a), velha = p && antigas.get(a.id);
    if (!velha) continue;
    const dono = pessoal(velha).ownerId;
    if (!dono) continue;
    p.ownerId = dono; a.name = velha.name; mesas++; comDono.push(a);
    antigas.delete(a.id);
}
for (const a of antigas.values()) if (pessoal(a).ownerId) perdidas++;
const dentro = (e, a) => e.x >= a.x && e.y >= a.y && e.x <= a.x + a.width && e.y <= a.y + a.height;
let enfeites = 0;
for (const [id, e] of Object.entries(noAr.entities ?? {})) if (comDono.some(a => dentro(e, a))) { novo.entities[id] = e; enfeites++; }
writeFileSync(arqNovo, JSON.stringify(novo, null, 2));
console.log(`juntado: ${mesas} mesa(s) com dono e ${enfeites} enfeite(s) preservados${perdidas ? `; ⚠ ${perdidas} mesa(s) com dono não existem mais no mapa novo (o lugar mudou)` : ""}`);
