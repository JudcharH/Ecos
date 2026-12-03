import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync(new URL("./eco-online-table.js",import.meta.url),"utf8");
const rules=fs.readFileSync(new URL("./firestore.rules",import.meta.url),"utf8");
assert.match(source,/view\.playerVitals=playerVitalIndex\(s\.sheets,s\.roster\)/,"Mestre deve projetar PV a partir das fichas e da lista de membros da campanha");
assert.match(source,/s\.sheets=sheets;[\s\S]*?sync\(\);/,"Atualização de ficha deve republicar os valores para os demais navegadores");
assert.match(source,/api\.onSnapshot\(api\.collection\(db,"ecoCampaigns",id,"presence"\),snap=>\{[\s\S]*?apply\(s\);[\s\S]*?if\(s\.owner\)sync\(\);/,"Quando a presença chega depois das fichas, o mestre publica os PV sem aguardar o heartbeat");
assert.match(source,/players:\(c\.players\|\|\[\]\)\.filter\(v=>v\.characterId\)/,"A ponte deve publicar também posições dos jogadores conectados");
assert.match(source,/kind==="move"[\s\S]*?issuedAt>[\s\S]*?player\.position=position;player\.onlinePresence=true;/,"A movimentação remota deve ser validada e aplicada pelo mestre");
assert.match(source,/function getSheet\(id\)[\s\S]*?s\.api\.getDoc\(s\.api\.doc\(s\.db,"ecoCampaigns",s\.sharedId,"sheets",uid\)\)/,"Se o listener atrasar, o mestre busca a ficha compartilhada diretamente pelo UID");
assert.match(source,/await s\.api\.setDoc\(ref,\{characterId:String\(character\.id\),controllerUid:uid,sheet:JSON\.stringify\(\{\.\.\.sheet,photo:asset\(sheet\.photo\)\}\),position:pos\(presence\?\.position\),updatedAt:sheet\.updatedAt\},\{merge:true\}\);[\s\S]{0,180}sync\(\);/,"Edições do mestre devem atualizar a ficha canônica da campanha e as barras compartilhadas");
assert.match(source,/"characters",projected\.id/,"Fichas de personagens entram no registro canônico da campanha");
assert.match(rules,/match \/characters\/\{characterId\}[\s\S]*?allow get, list: if ownsCampaign\(\) \|\| isMember\(\);[\s\S]*?allow create, update: if ownsCampaign\(\)/,"Membros podem ler fichas canônicas e somente o mestre as publica");
assert.match(rules,/match \/masterSheetEdits\/\{uid\}[\s\S]*?allow create, update: if ownsCampaign\(\)/,"As regras não podem bloquear a edição remota do mestre");
assert.match(rules,/request\.resource\.data\.kind == 'move'[\s\S]*?request\.resource\.data\.value <= 6/,"O Firestore aceita comandos de movimento enviados por jogadores");
const box={window:{}};
vm.runInNewContext(source,box);
const campaign={
 masterPassword:"secret",chatMessages:[{text:"private"}],combat:{round:8},
 players:[{characterId:"hero",name:"Sentinela",position:2,photo:"data:image/png;base64,private",journal:"private"},{characterId:"cached",onlinePresence:true}],
 enemies:[{id:"wolf",name:"Lobisomem",position:1,size:2,photo:"assets/wolf.webp",description:"secret",status:{pvAtual:32}},{id:"hidden",name:"Oculto"}],
 npcs:[{id:"ally-1",name:"Médica",npcRole:"support",npcLevel:2,position:4,photo:"assets/medica.webp",status:{pvAtual:32,pvMax:50},helpState:{used:true,usedRound:3,action:"heal"},secret:"private"}]
};
const result=JSON.parse(JSON.stringify(box.window.ECO_ONLINE_TABLE.project(campaign)));
assert.deepEqual(result.players,[{characterId:"hero",name:"Sentinela",position:2,photo:"",sheetId:""},{characterId:"cached",name:"Personagem",position:0,photo:"",sheetId:""}]);
assert.deepEqual(result.enemies,[{enemyId:"wolf",name:"Lobisomem",position:1,size:2,photo:"assets/wolf.webp",type:""}]);
assert.deepEqual(result.npcs,[{npcId:"ally-1",templateId:"",name:"Médica",photo:"assets/medica.webp",npcRole:"support",npcLevel:2,status:{pvAtual:32,pvMax:50},helpState:{usedRound:3,used:true,action:"heal"}}]);
const select=box.window.ECO_ONLINE_TABLE.projectSheet;
const characterArt="data:image/webp;base64,"+"a".repeat(500);
const sheet=select({name:"Sentinela",level:4,status:{pvAtual:16,pvMax:20,pvTemp:3},attributes:{corpo:2},notes:"privado",photo:characterArt,attacks:[{name:"Teste",roll:"1d12",damage:"1d6",image:"dados privados"}]});
assert.equal(sheet.status.pvAtual,16);
assert.equal(sheet.status.pvMax,20);
assert.equal(sheet.status.pvTemp,3);
assert.equal(sheet.attributes.corpo,2);
assert.equal(sheet.attacks[0].attack,"1d12");
assert.deepEqual(JSON.parse(JSON.stringify(select(sheet))),JSON.parse(JSON.stringify(sheet)));
assert.equal(sheet.photo,"");
assert.deepEqual(JSON.parse(JSON.stringify(sheet.onlineRolls)),[]);
assert.doesNotMatch(JSON.stringify(sheet),/dados privados/);
assert.equal(select({photo:"data:image/png;base64,"+"a".repeat(900000)}).photo,"");
const api=box.window.ECO_ONLINE_TABLE;
const indexedVitals=api.playerVitalIndex(new Map([["eco-player-guest",{id:"sentinela",lifeMode:"body",status:{pvAtual:8,pvMax:26,pvTemp:3},body:{head:5,chest:8,leftArm:3,rightArm:4,leftLeg:4,rightLeg:4,temporaryPV:3},bodyMaximums:{head:5,chest:10,leftArm:5,rightArm:5,leftLeg:5,rightLeg:5},heart:{current:10,max:10},conditions:["Machucado"]}]]),[{uid:"guest",characterId:"sentinela"}]);
assert.equal(indexedVitals["eco-player-guest"].pvAtual,8);
assert.equal(indexedVitals.sentinela.pvTemp,3,"Mestre publica a mesma barra por UID e ID da ficha para suportar os formatos de token");
assert.equal(indexedVitals.sentinela.wounded,true);
assert.equal(indexedVitals.sentinela.body.leftArm,3,"Ficha com PV por membros também compartilha cada membro e coração");
assert.equal(indexedVitals.sentinela.heart.current,10);
const combat=api.projectCombat({
    round:2,active:true,onlineEncounterId:"fight",currentTurnIndex:1,
    playerVitals:{"eco-player-guest":{pvAtual:8,pvMax:26,pvTemp:3,wounded:true,combatZone:2,defense:12,pmAtual:7,paAtual:3,secret:"private"}},
    turnOrder:[{type:"enemy",enemyId:"wolf"},{type:"player",characterId:"eco-player-guest",name:"Sentinela",rolled:true,result:15}],
    pendingAttack:{id:"private"},initiativeRequest:null
},[{id:"roll-1",type:"roll",author:"Sentinela",characterId:"eco-player-guest",label:"Ataque • Sentinela",formula:"1d12+4",total:13,detail:"dado principal 9",rollKind:"attack",playerCritical:false,createdAt:123,privateNote:"não compartilhar"},{id:"message-1",type:"message",text:"privada"}]);
assert.equal(combat.turnOrder[1].characterId,"eco-player-guest");
assert.equal(combat.turnOrder[1].result,15);
assert.deepEqual(JSON.parse(JSON.stringify(combat.playerVitals)),{"eco-player-guest":{pvAtual:8,pvMax:26,pvTemp:3,wounded:true,combatZone:2,defense:12,pmAtual:7,paAtual:3,lifeMode:"classic",body:{},bodyMaximums:{},bodyState:{},heart:{current:0,max:0}}},"Canal de combate compartilha somente os valores necessários para barras de PV");
const expandedVitals=api.projectCombat({playerVitals:Object.fromEntries(Array.from({length:24},(_,index)=>[`player-${index}`,{pvAtual:index,pvMax:20}]))});
assert.equal(Object.keys(expandedVitals.playerVitals).length,24,"A projeção não pode truncar as chaves duplicadas de até 12 jogadores");
assert.deepEqual(JSON.parse(JSON.stringify(combat.publicRolls)),[{id:"roll-1",type:"roll",author:"Sentinela",role:"",characterId:"eco-player-guest",label:"Ataque • Sentinela",formula:"1d12+4",total:13,detail:"dado principal 9",rollKind:"attack",attackName:"",attackSkill:"",element:"",isRitual:false,isCounterAttack:false,enemyInstanceId:"",attackVariant:"",enemyCritical:false,playerCritical:false,success:null,testSuccess:null,dt:0,resistanceDT:0,createdAt:123}],"Somente resultados públicos de rolagem são transmitidos");
assert.equal(api.bridgeOnline(1000,46000),true,"Ponte permanece online dentro do limite de heartbeat");
assert.equal(api.bridgeOnline(1000,46001),false,"Cliente detecta quando o mestre fechou ou perdeu a conexão");
assert.equal(api.turnKey(combat),"fight:2:1");
assert.equal(api.turnKey({...combat,waitingNextRound:true}),"");
assert.doesNotMatch(JSON.stringify(combat),/private|pendingAttack/);
const victim={status:{paAtual:3,pvAtual:9,pvTemp:2},heart:{current:4},body:{temporaryPV:2}};
const receipt={id:"atk-1",hit:true,damage:15,blockBonus:1,paCost:1};
assert.equal(api.applyReceipt(victim,receipt,1),true);
assert.equal(victim.status.paAtual,2);
assert.equal(victim.status.pvTemp,0);
assert.equal(victim.status.pvAtual,0);
assert.equal(victim.heart.current,2);
assert.equal(api.safeDamageFormula(" 2d8 + 3 "),"2d8+3");
assert.equal(api.safeDamageFormula("100d999"),"");
const body={lifeMode:"body",status:{pvAtual:12,paAtual:2},heart:{current:4},body:{leftArm:2,rightArm:2,chest:12}};
assert.equal(api.applyReceipt(body,{...receipt,id:"atk-body",damage:3,blockBonus:0},0),true);
assert.equal(body.body.leftArm,0);
assert.equal(body.body.rightArm,1);
assert.equal(body.status.pvAtual,9);
assert.equal(api.applyReceipt(victim,receipt,1),false);
assert.equal(victim.heart.current,2);
const mergeBox={window:{},currentTableCampaign:{chatMessages:[]},renderPublicChat(){}};
vm.runInNewContext(source,mergeBox);
const mergeApi=mergeBox.window.ECO_ONLINE_TABLE;
assert.equal(mergeApi.mergePublicRolls(combat.publicRolls),true);
assert.equal(mergeBox.currentTableCampaign.chatMessages.length,1);
assert.equal(mergeApi.mergePublicRolls(combat.publicRolls),false,"Resultados repetidos não duplicam ao reconectar/reler o snapshot");
console.log("Presença: somente nomes, posições e ameaças visíveis entram no quadro.");
