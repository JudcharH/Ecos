import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("./editor-campanha.js",import.meta.url),"utf8");
const helper=source.match(/function applyCampaignEditorSettings\(campaign,settings\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(helper,"Editor deve mesclar configurações sem substituir o registro inteiro");

const sandbox={};
vm.runInNewContext(`${helper}\nthis.apply=applyCampaignEditorSettings;`,sandbox);
const original={
    id:"campaign-1",
    players:[{characterId:"sentinela",name:"Sentinela",position:2}],
    enemies:[{enemyId:"wolf",position:4}],
    npcs:[{id:"ally"}],
    scene:"data:image/png;base64,scene",
    combat:{round:3},
    name:"Antes",
    maxPlayers:4
};
const updated=sandbox.apply(original,{name:"Depois",maxPlayers:6,masterPassword:"nova-senha"});
assert.deepEqual(JSON.parse(JSON.stringify(updated.players)),original.players,"Edição deve preservar jogadores e suas fichas da mesa");
assert.deepEqual(JSON.parse(JSON.stringify(updated.enemies)),original.enemies,"Edição deve preservar ameaças");
assert.deepEqual(JSON.parse(JSON.stringify(updated.npcs)),original.npcs,"Edição deve preservar NPCs aliados");
assert.equal(updated.scene,original.scene,"Edição deve preservar o cenário");
assert.equal(updated.combat.round,3,"Edição deve preservar o estado de combate");
assert.equal(updated.name,"Depois");
assert.equal(updated.maxPlayers,6);
assert.equal(updated.masterPassword,"nova-senha");
assert.match(source,/JSON\.parse\(localStorage\.getItem\(STORAGE_KEY\)\|\|"null"\)/,"Ao salvar, editor deve reler a versão mais recente do armazenamento");
assert.match(source,/campaigns\[latestIndex\]=editingCampaign/,"Registro atualizado deve substituir somente a mesma campanha");

console.log("Edição de campanha preserva jogadores, fichas e estado da mesa.");
