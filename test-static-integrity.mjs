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
assert.match(campaignEditor,/applyCampaignEditorSettings\(latestCampaign,\{[\s\S]*?maxPlayers,[\s\S]*?masterPassword,/,"Editor deve salvar limite e senha sobre a versão mais recente da campanha");
const loginHtml=fs.readFileSync("mesa-login.html","utf8");
const loginScript=fs.readFileSync("mesa-login.js","utf8");
assert.match(loginHtml,/firebase-config\.js[\s\S]*?eco-campaign-invites\.js[\s\S]*?mesa-login\.js/,"Tela de seleção deve carregar Firebase antes da restauração das fichas");
assert.match(loginScript,/restoreCloudCharacters[\s\S]*?localData\?\.\[CHARACTER_STORAGE\]/,"Seletor deve restaurar fichas do próprio usuário entre navegadores");
assert.match(loginScript,/characterAvailableForCampaign\(character,currentCampaign\)/,"Seletor deve respeitar vínculo de campanha também para convidados");
assert.doesNotMatch(loginScript,/currentCampaign\.sharedGuest\s*\|\|/,"Campanha convidada não deve exibir fichas vinculadas a outras campanhas");
assert.match(loginScript,/sharedCampaignCharacter&&String\(item\.campaignId\)===String\(currentCampaign\.id\)/,"Cópias locais da campanha devem ser reconciliadas com a lista canônica remota");
assert.match(loginScript,/mergeCharacterLocalMedia\(item,local\)/,"Restauração da nuvem não deve apagar artes locais de personagem");
assert.match(loginScript,/mergeCharacterLocalMedia\(shared,local\)/,"Carregamento da campanha não deve apagar artes locais de personagem");
assert.match(loginScript,/function openPlayerPanel\(\)[\s\S]*?loadCampaignCharacters\(\)\.then\([\s\S]*?renderAvailableCharacters\(\)/,"Seletor atualiza a lista compartilhada toda vez que é aberto");
const onlineTable=fs.readFileSync("eco-online-table.js","utf8");
assert.match(onlineTable,/canonicalRevision>=incomingRevision/,"Uma ficha canônica mais nova não deve ser sobrescrita por snapshot antigo");
assert.match(onlineTable,/mergeCharacterArtwork\(sheet,currentTableCharacter\)/,"Atualização canônica online não deve apagar artes locais da ficha aberta");
console.log(JSON.stringify({ok:true,pages:htmlFiles.length,assets:true,duplicateIds:false},null,2));
