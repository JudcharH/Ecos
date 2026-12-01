import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const htmlFiles=fs.readdirSync(".").filter(file=>file.endsWith(".html"));
for(const file of htmlFiles){
    const html=fs.readFileSync(file,"utf8");
    const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match=>match[1]);
    assert.equal(new Set(ids).size,ids.length,`${file} possui IDs HTML duplicados`);
    const assets=[...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/gi)].map(match=>match[1].split("?")[0]).filter(asset=>!/^https?:|^\/\//i.test(asset));
    for(const asset of assets){
        const local=asset.startsWith("/")?asset.slice(1):asset;
        if(!/\.(?:js|css)$/i.test(local))continue;
        assert.ok(fs.existsSync(path.normalize(local)),`${file} referencia arquivo ausente: ${asset}`);
    }
}
const campaignList=fs.readFileSync("campanhas.js","utf8");
const campaignEditor=fs.readFileSync("editor-campanha.js","utf8");
assert.match(campaignList,/editor-campanha\.html\?id=\$\{encodeURIComponent\(campaign\.id\)\}/,"Editar campanha deve abrir o editor completo com o ID existente");
assert.match(campaignEditor,/campaignMaxPlayers\.value\s*=\s*editingCampaign\.maxPlayers/,"Editor deve carregar o limite atual de jogadores");
assert.match(campaignEditor,/campaignMasterPassword\.value\s*=\s*editingCampaign\.masterPassword/,"Editor deve carregar a senha atual do mestre");
assert.match(campaignEditor,/editingCampaign\.maxPlayers\s*=\s*maxPlayers/,"Editor deve salvar o novo limite de jogadores");
assert.match(campaignEditor,/editingCampaign\.masterPassword\s*=\s*masterPassword/,"Editor deve salvar a nova senha do mestre");
console.log(JSON.stringify({ok:true,pages:htmlFiles.length,assets:true,duplicateIds:false},null,2));
