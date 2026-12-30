(function(){
"use strict";

let cinematicSelection=null;
let resultRenderFrame=0;
let resultResetBoundaryId=null;
let lastNarrativeSceneSignature="";
let masterPreviewIndex=0;
let masterControlledEnemyId=null;
const videoPattern=/\.(webm|mp4)(?:$|[?#])/i;

function esc(value){return String(value??"").replace(/[&<>'"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[char]))}
function liveCharacter(id){return typeof getLiveCharacter==="function"?getLiveCharacter(id):null}
function tokenPlayerModel(entry){
    const id=entry?.characterId||entry?.id,local=liveCharacter(id),base=local||entry||{};
    if(!entry?.onlinePresence)return base;
    const remote=window.ECO_ONLINE_TABLE?.getSheet?.(id),shared=currentTableCampaign?.combat?.playerVitals?.[String(id)];
    if(!remote&&!shared)return base;
    const baseStatus=base.status||{},remoteStatus=remote?.status||{},vitals=remote?{
        pvAtual:remoteStatus.pvAtual??shared?.pvAtual,
        pvMax:Number(remoteStatus.pvMax)>0?remoteStatus.pvMax:shared?.pvMax,
        pvTemp:remoteStatus.pvTemp??shared?.pvTemp,
        wounded:shared?.wounded
    }:shared;
    const remoteMax=Math.max(0,Number(vitals.pvMax)||0),baseMax=Math.max(0,Number(baseStatus.pvMax)||Number(base.pv)||0);
    return{
        ...base,
        name:remote?.name||base.name||entry.name,
        photo:base.photo||entry.photo||remote?.photo||"",
        status:{...baseStatus,...remoteStatus,pvAtual:vitals.pvAtual??baseStatus.pvAtual??base.pv??0,pvMax:remoteMax||baseMax,pvTemp:vitals.pvTemp??baseStatus.pvTemp??base.body?.temporaryPV??0},
        body:remote?.body||vitals?.body||base.body,
        bodyMaximums:remote?.bodyMaximums||vitals?.bodyMaximums||base.bodyMaximums,
        bodyState:remote?.bodyState||vitals?.bodyState||base.bodyState,
        conditions:remote?.conditions||base.conditions,
        onlineVitals:vitals,
        lifeMode:remote?.lifeMode||vitals?.lifeMode||base.lifeMode,
        heart:remote?.heart||vitals?.heart||base.heart
    };
}
function mediaNode(source,name,media={},portrait=false){
    if(!source)return `<span class="cinematic-fallback">${esc((name||"?").slice(0,1).toUpperCase())}</span>`;
    const style=`--media-scale:${Math.max(40,Math.min(200,Number(media.scale)||100))/100};--media-x:${Math.max(-200,Math.min(200,Number(media.offsetX)||0))}px;--media-y:${Math.max(-200,Math.min(200,Number(media.offsetY)||0))}px;--media-flip:${media.flip?-1:1}`;
    const className=portrait?"cinematic-entity-media cinematic-portrait-media":"cinematic-entity-media";
    return videoPattern.test(source)?`<video class="${className}" style="${style}" src="${esc(source)}" autoplay muted loop playsinline></video>`:`<img class="${className}" style="${style}" src="${esc(source)}" alt="${esc(name||"Personagem")}">`;
}
function sceneMode(){const mode=String(currentTableCampaign?.sceneMode||"combat");return["combat","dialogue","rest","region","map"].includes(mode)?mode:"combat"}
function narrativeMediaNode(source,name,scale=100,flip=false){const style=`--actor-scale:${Math.max(40,Math.min(200,Number(scale)||100))/100};--actor-flip:${flip?-1:1}`;if(!source)return`<span class="narrative-fallback">${esc((name||"?").slice(0,1).toUpperCase())}</span>`;return videoPattern.test(source)?`<video style="${style}" src="${esc(source)}" autoplay muted loop playsinline></video>`:`<img style="${style}" src="${esc(source)}" alt="${esc(name||"Personagem")}">`}
let narrativeLead=0,narrativePage=0,narrativeView="";
function renderNarrativeStage(){
    const root=document.getElementById("narrativeStage");
    if(!root||!currentTableCampaign)return;
    const mode=sceneMode();document.body.dataset.sceneMode=mode;
    if(!["rest","dialogue"].includes(mode)){root.replaceChildren();return}
    const view=currentTableCampaign.id+"/"+mode;
    if(view!==narrativeView){narrativeLead=0;narrativePage=0;narrativeView=view}
    const players=(currentTableCampaign.players||[]).filter(p=>p.characterId);
    const own=players.find(p=>String(p.characterId)===String(currentTableCharacter?.id)||String(p.sheetId)===String(currentTableCharacter?.id));
    const master=currentTableRole==="master";
    const lead=master?players[narrativeLead%players.length]:own||(currentTableCharacter&&{characterId:currentTableCharacter.id,name:currentTableCharacter.name});
    const cast=mode==="dialogue"?(currentTableCampaign.npcs||[]):players.filter(p=>p.characterId!==lead?.characterId);
    const pages=Math.max(1,Math.ceil(cast.length/3));narrativePage%=pages;
    function actor(entry,npc=false){
        if(!entry)return "";
        let model=npc?entry:entry.characterId===currentTableCharacter?.id?currentTableCharacter:tokenPlayerModel(entry);
        if(!npc)model=window.ECO_ONLINE_TABLE?.artFor?.({...model,sheetId:entry.sheetId||model.id||entry.characterId})||model;
        const media=model.combatMedia||{},legacy=mode==="rest"?model.restMedia:model.dialogueMedia;
        const src=media[mode]||legacy?.image||model.photo||entry.photo||media.idle||"";
        const name=model.name||entry.name||"Personagem";
        return '<div class="scene-portrait">'+narrativeMediaNode(src,name,legacy?.scale||100,legacy?.flip||false)+'<strong>'+esc(name)+'</strong></div>';
    }
    const model=lead&&(lead.characterId===currentTableCharacter?.id?currentTableCharacter:tokenPlayerModel(lead)),st=model?.status||{};
    const cycle=master&&players.length>1?'<button data-narrative="lead" aria-label="Trocar jogador">↻</button>':"";
    const stats=model?'<div class="scene-vitals">'+cycle+'<span>PM '+esc(st.pmAtual??model.pm??0)+'</span><span>♢ DEF '+esc(model.defense?.total??st.defense??0)+'</span><b>PV '+esc(st.pvAtual??model.pv??0)+'</b><span>PA '+esc(st.paAtual??0)+'</span></div>':"";
    const arrow=(dir,label)=>pages>1?'<button data-narrative="'+dir+'" aria-label="'+label+'">'+(dir==="prev"?"‹":"›")+'</button>':"";
    stableStageMarkup(root,'<div class="scene-lead">'+actor(lead)+'</div><div class="scene-cast">'+arrow("prev","Anteriores")+cast.slice(3*narrativePage,3*narrativePage+3).map(p=>actor(p,mode==="dialogue")).join("")+arrow("next","Próximos")+'</div>'+stats);
    root.onclick=e=>{
        const action=e.target.closest("[data-narrative]")?.dataset.narrative;
        if(!action)return;
        if(action==="lead"){narrativeLead++;narrativePage=0}
        else narrativePage=(narrativePage+pages+(action==="prev"?-1:1))%pages;
        renderNarrativeStage();
    };
}
function setSceneMode(mode){if(currentTableRole!=="master"||!["combat","dialogue","rest"].includes(mode))return;currentTableCampaign.sceneMode=mode;cinematicSelection=null;saveTableCampaign();refresh()}
function entityForSlot(slot){
    const position=Number(slot.dataset.position),type=slot.dataset.cinematicType;
    const list=type==="player"?currentTableCampaign?.players:currentTableCampaign?.enemies;
    const entity=slot.dataset.actorKey?(list||[]).find(item=>String(item.characterId||item.enemyId||item.id)===slot.dataset.actorKey):(list||[]).find(item=>Number(item.position)===position);
    return entity?{entity,type,position}:null;
}
function openTokenConditions(selection,x,y){
    document.getElementById("eco-token-conditions")?.remove();
    const {entity,type}=selection,id=entity.characterId||entity.enemyId||entity.id;
    const menu=document.createElement("div");
    menu.id="eco-token-conditions";menu.popover="auto";
    menu.setAttribute("aria-label","Condições de "+(entity.name||"participante"));
    const add=document.createElement("button");
    add.type="button";add.textContent="＋ Adicionar condição";menu.append(add);
    const place=()=>{
        const box=menu.getBoundingClientRect();
        menu.style.left=Math.max(6,Math.min(x,innerWidth-box.width-6))+"px";
        menu.style.top=Math.max(6,Math.min(y,innerHeight-box.height-6))+"px";
    };
    add.onclick=()=>{
        const title=document.createElement("strong");
        title.textContent=entity.name||"Adicionar condição";menu.replaceChildren(title);
        const list=document.createElement("div");list.className="eco-token-condition-list";menu.append(list);
        for(const definition of ENEMY_CONDITION_CATALOG){
            const choice=document.createElement("button");
            choice.type="button";choice.textContent=definition.icon+" "+definition.name;choice.title=definition.description;
            choice.onclick=()=>{
                if(currentTableRole!=="master")return;
                const actor=combatModel(type,id);if(!actor)return;
                menu.hidePopover();
                if(["protetor","protegido"].includes(definition.id)){chooseProtection(actor,type,definition.id);return;}
                if(type==="enemy")addConditionToEnemy(actor,definition);
                else appendTableCondition(actor,definition);
                saveConditionModel(actor,type);renderHud();focusMasterStage();
            };
            list.append(choice);
        }
        place();list.firstElementChild?.focus({preventScroll:true});
    };
    menu.addEventListener("toggle",()=>{if(!menu.matches(":popover-open"))menu.remove()});
    document.body.append(menu);menu.showPopover();place();add.focus({preventScroll:true});
}
function selectMasterPlayer(selection){
    const slots=[...document.querySelectorAll('#cinematicFormation .cinematic-slot[data-cinematic-type="player"]')];
    const i=slots.findIndex(slot=>slot.dataset.actorKey===String(selection.entity.characterId));
    if(i<0)return;masterCamera.side="player";masterCamera.player=i;cinematicSelection=null;
    closeCurrentPanel();renderHud();focusMasterStage();
}
function latestEntityRoll(model,type){
    const id=String(type==="player"?(model.characterId||model.id):(model.enemyId||model.id));
    return [...visibleCinematicRolls()].reverse().find(message=>(type==="player"?String(message.characterId||"")===id:String(message.enemyInstanceId||"")===id))||null;
}
function visibleCinematicRolls(){const rolls=(currentTableCampaign?.chatMessages||[]).filter(message=>message?.type==="roll");if(!resultResetBoundaryId)return rolls;const boundary=rolls.findIndex(message=>String(message.id)===String(resultResetBoundaryId));return boundary>=0?rolls.slice(boundary+1):rolls}
function entityResultHtml(model,type){const roll=latestEntityRoll(model,type);if(!roll)return"";const critical=roll.critical===true||roll.playerCritical===true||roll.enemyCritical===true||/CRÍTICO/i.test(String(roll.label||""));return`<span class="cinematic-entity-result ${critical?"critical":""}" title="${esc(roll.label||"Resultado")}"><small>${esc(String(roll.label||"Teste").split("•")[0].trim())}</small><strong>${Number(roll.total)||0}</strong></span>`}
function campaignPlayerFor(characterOrEntry){
    const id=characterOrEntry?.characterId??characterOrEntry?.id;
    return (currentTableCampaign?.players||[]).find(item=>String(item.characterId)===String(id))||null;
}
function openCinematicPlayerMovement(characterOrEntry){
    refreshCurrentTableCampaign?.();
    const entry=campaignPlayerFor(characterOrEntry);
    if(!entry)return;
    const own=String(entry.characterId)===String(currentTableCharacter?.id);
    if(currentTableRole!=="master"&&!own)return;
    const occupied=new Map((currentTableCampaign.players||[]).filter(item=>String(item.characterId)!==String(entry.characterId)&&Number(item.position)>=1).map(item=>[Number(item.position),item]));
    const character=liveCharacter(entry.characterId)||characterOrEntry,corpo=(window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.effectiveAttribute?.(character,"corpo")??Number(character?.attributes?.corpo))||0,bloodState=currentTableCampaign?.combat?.bloodAssimilations?.characters?.[character?.id]||{},movement=bloodState.active?.anseio?4:Math.max(1,Math.floor(corpo/2)),origin=Number(entry.position)||0;
    const buttons=Array.from({length:6},(_,index)=>index+1).map(position=>{
        const occupant=occupied.get(position),current=Number(entry.position)===position;
        const cost=origin?Math.max(1,Math.ceil(Math.abs(position-origin)/movement)):0;
        return `<button type="button" class="primary-button cinematic-move-player" data-position="${position}" data-cost="${cost}" ${occupant||current?"disabled":""}>Posição ${position}${current?" • atual":occupant?` • ${esc(occupant.name||"ocupada")}`:` • ${cost} PA`}</button>`;
    }).join("");
    openTablePanel("MOVIMENTO",entry.name||"Personagem",`<div class="table-panel-card"><p>Escolha uma posição livre entre 1 e 6.</p></div><div class="cinematic-position-grid">${buttons}</div>`);
    document.querySelectorAll(".cinematic-move-player").forEach(button=>button.onclick=()=>{
        const position=Number(button.dataset.position),cost=Math.max(0,Number(button.dataset.cost)||0),status=character.status||(character.status={}),available=Math.max(0,Number(status.paAtual)||0);if(available<cost){addSystemChatMessage(`PA insuficiente: mover até a posição ${position} custa ${cost} PA.`);return}status.paAtual=available-cost;persistCinematicCharacter(character,{rerender:false});
        closeCurrentPanel();
        if(currentTableRole==="master")moveCampaignPlayer(entry.characterId,position);else placeCurrentPlayer(position);
        refresh();
    });
}
function decorateTokens(){
    for(const [side,actors,selector] of [["player",currentTableCampaign?.players,".cinematic-players"],["enemy",currentTableCampaign?.enemies,".cinematic-enemies"]]){
        const container=document.querySelector("#cinematicFormation "+selector);if(!container)continue;
        const pool=new Map([...container.children].map(el=>[el.dataset.actorKey,el])),keep=new Set();
        for(const a of actors||[]){const key=String(a.characterId||a.enemyId||a.id||"");if(!key)continue;let el=pool.get(key);if(!el){el=document.createElement("div");el.className="cinematic-slot";el.dataset.cinematicType=side;el.dataset.actorKey=key;container.append(el)}el.dataset.position=String(a.position||0);keep.add(el)}
        for(const el of [...container.children])if(!keep.has(el))el.remove();
    }
    document.querySelectorAll(".cinematic-slot").forEach(slot=>{
        slot.classList.remove("occupied","covered","current-turn");
        const found=entityForSlot(slot);
        if(!found){
            slot.replaceChildren();
            slot.style.removeProperty("--entity-size");
            slot.dataset.cinematicSource="";slot.dataset.cinematicEntity="";
            slot.onclick=event=>{event.preventDefault();event.stopPropagation();if(pendingEnemyAbilityTarget||pendingAttackApplication||pendingDamageApplication)return;handleEmptyPosition(slot.dataset.cinematicType,Number(slot.dataset.position))};
            return;
        }
        let model=found.type==="enemy"&&typeof hydrateEnemyMedia==="function"?hydrateEnemyMedia(found.entity):found.entity;
        if(found.type==="player"){model=window.ECO_ONLINE_TABLE?.artFor?.({...tokenPlayerModel(model),sheetId:model.sheetId||model.characterId})||tokenPlayerModel(model);if(currentTableRole==="master"&&sceneMode()==="combat"&&model.combatMedia?.back)model={...model,combatMedia:{...model.combatMedia,idle:model.combatMedia.back}};}
        const wounded=model.onlineVitals?.wounded===true||(model.conditions||[]).some(condition=>String(typeof condition==="string"?condition:condition.id||condition.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()==="machucado");
        const media=model.combatMedia||{},enemySize=found.type==="enemy"?Math.max(1,Number(found.entity.size)||1):1,displayMedia={...media,scale:Number(media.scale)||100},source=(conditionStacks(model,"transformado")&&media.transformed)||(wounded&&(media.woundedIdle||model.woundedPhoto))||media.idle||model.photo||model.image||"",portrait=false;
        const latestRoll=latestEntityRoll(found.entity,found.type),vitalSignature=found.type==="player"?`${Number(model.status?.pvAtual)||0}:${Number(model.status?.pvMax)||0}:${Number(model.status?.pvTemp??model.body?.temporaryPV)||0}:${wounded}`:"",sourceSignature=`${source}:${portrait}:${displayMedia.scale}:${displayMedia.offsetX||0}:${displayMedia.offsetY||0}:${Boolean(displayMedia.flip)}:${latestRoll?.id||""}:${latestRoll?.total??""}:${vitalSignature}`;
        if(slot.dataset.cinematicSource!==sourceSignature||slot.dataset.cinematicEntity!==String(model.id||model.enemyId||model.npcId||found.entity.characterId||"")){
            const temporary=found.type==="player"?Math.max(0,Number(model.status?.pvTemp)||0,Number(model.body?.temporaryPV)||0):0,currentPV=found.type==="player"?Math.max(0,Number(model.status?.pvAtual??model.pv)||0):0,maximumPV=found.type==="player"?Math.max(1,Number(model.status?.pvMax)||currentPV||1):1,vital=found.type==="player"?`<span class="cinematic-player-vital ${temporary>0?"temporary":wounded?"wounded":""}"><i style="--pv-ratio:${Math.max(0,Math.min(1,currentPV/maximumPV))}"></i><b>${temporary>0?`TEMP ${temporary}`:`${currentPV}/${maximumPV}`}</b></span>`:"";
            const template=document.createElement("template");template.innerHTML=`<button type="button" class="cinematic-token" data-token-side="${found.type}" aria-label="${esc(model.name||"Entidade")}">${entityResultHtml(found.entity,found.type)}${mediaNode(source,model.name,displayMedia,portrait)}<span class="cinematic-token-name">${esc(model.name||"Sem nome")}</span>${vital}</button>`;
            if(slot.firstElementChild)syncStageNode(slot.firstElementChild,template.content.firstElementChild);else slot.append(template.content);
            slot.dataset.cinematicSource=sourceSignature;slot.dataset.cinematicEntity=String(model.id||model.enemyId||model.npcId||found.entity.characterId||"");
        }
        slot.classList.add("occupied");
        if(typeof isEntityCurrentTurn==="function"&&isEntityCurrentTurn(found.entity,found.type))slot.classList.add("current-turn");
        slot.style.setProperty("--entity-size",enemySize);
        slot.onclick=event=>{event.preventDefault();event.stopPropagation();const current=entityForSlot(slot);if(!current)return;const playArea=document.querySelector(".table-play-area");if(pendingEnemyAbilityTarget){resolveEnemyAbilityTargetRouter(current.type,current.entity);return}if(playArea?.classList.contains("selecting-damage-target")&&pendingDamageApplication){applyPendingDamageToTarget(current.type,current.entity);return}if(playArea?.classList.contains("selecting-attack-target")&&pendingAttackApplication){applyPendingAttackToTarget(current.type,current.entity);return}if(pendingDamageApplication){applyPendingDamageToTarget(current.type,current.entity);return}if(pendingAttackApplication){applyPendingAttackToTarget(current.type,current.entity);return}if(currentTableRole==="master"){if(current.type==="enemy"){const enemies=currentTableCampaign?.enemies||[],index=enemies.findIndex(enemy=>String(enemy.enemyId||enemy.id)===String(current.entity.enemyId||current.entity.id));if(index>=0)masterPreviewIndex=index;masterControlledEnemyId=current.entity.enemyId||current.entity.id;cinematicSelection=null;renderHud()}else if(current.type==="player"){selectMasterPlayer(current)}openTokenConditions(current,event.clientX,event.clientY);return}};
    });
    // Combatants occupy individual scene entries regardless of size.
}
const masterCamera={player:0,side:"enemy"};
let masterWheel=false;
function masterWheelHtml(){
 const sectors=[[["initiative","Iniciativa"],["next-round","Passar rodada"]],[["enemies","Ameaças"]],[["npcs","Aliados"]],[["dice","Dados"]],[["map","Cenário"],["music","Música"]],[["notes","Anotações"]]];
 return '<div class="zone-wheel master-wheel" aria-label="Roda do mestre">'+sectors.map((group,i)=>'<div class="master-sector" style="--i:'+i+'">'+group.map(([key,label])=>'<button data-wheel-action="'+key+'">'+label+'</button>').join("")+'</div>').join("")+'<button class="hub" data-wheel-action="back">Voltar</button></div>';
}
function editThreatHP(enemy){
 if(!enemy||currentTableRole!=="master")return;
 const id=String(enemy.enemyId||enemy.id),body=enemy.lifeMode==="body",parts=body?bodyDamageParts(enemy,"enemy"):[],status=enemy.status||{};
 const row=(key,label,value,max)=>'<label>'+esc(label)+'<input type="number" required min="0" max="'+max+'" value="'+value+'" data-hp="'+key+'"></label>';
 openTablePanel("AMEAÇA","PV · "+enemy.name,'<form id="masterHpEdit" class="v3-form">'+(body?parts.filter(p=>p.state.type!=="missing").map(p=>row(p.id,p.label,p.current,enemy.bodyMaximums[p.id])).join(""):row("current","PV atuais",status.pvAtual??enemy.pvAtual??enemy.pv??0,99999)+row("max","PV máximos",status.pvMax??enemy.pvMax??enemy.pv??1,99999))+'<button class="primary-button">Salvar PV</button></form>');
 document.getElementById("masterHpEdit").onsubmit=e=>{e.preventDefault();refreshCurrentTableCampaign();const live=currentTableCampaign.enemies.find(v=>String(v.enemyId||v.id)===id);if(!live||(live.lifeMode==="body")!==body)return;
 const vals=Object.fromEntries(Array.from(e.target.querySelectorAll("[data-hp]"),i=>[i.dataset.hp,Math.max(0,Math.trunc(i.valueAsNumber)||0)]));live.status||={};
 if(body){for(const part of bodyDamageParts(live,"enemy")){if(!(part.id in vals)||part.state.type==="missing")continue;const n=Math.min(live.bodyMaximums[part.id],vals[part.id]);if(part.state.type==="prosthetic")part.state.currentPV=n;else live.body[part.id]=n;}live.status.pvAtual=bodyDamageParts(live,"enemy").reduce((n,p)=>n+p.current,0);}
 else{live.status.pvMax=Math.max(1,vals.max);live.status.pvAtual=Math.min(vals.current,live.status.pvMax);}
 saveTableCampaign();closeCurrentPanel();renderCombatPositions();refresh();};
}
function toggleAtlasWheel(event){
 const area=event.target.closest(".table-play-area");
 const atlas=area?.querySelector(["rest","dialogue"].includes(sceneMode())?".table-scene":".eco-atlas.atlas-map");
 if(!atlas||!["region","map","rest","dialogue"].includes(sceneMode())||!["master","player"].includes(currentTableRole))return;
 if(event.target.closest("input,textarea,select,.table-panel-overlay,.table-side-panel"))return;
 event.preventDefault();
 event.stopImmediatePropagation();
 const existing=atlas.querySelector(".zone-wheel");
 if(existing){existing.remove();return}
 const master=currentTableRole==="master";
 const host=document.createElement("div");
 if(master)host.innerHTML=masterWheelHtml();
 else{
 const items=[["attributes","Atributos + nível"],["skills","Perícias"],["inventory","Inventário"],["dice","Dados"],["notes","Anotações"]];
 host.innerHTML='<div class="zone-wheel" aria-label="Ficha"><button style="--i:0" data-v3="powers">Teia</button>'+items.map(([key,label],i)=>'<button style="--i:'+(i+1)+'" data-v3="'+key+'">'+label+'</button>').join("")+'<button class="hub">Voltar</button></div>';
 }
 const wheel=host.firstElementChild;
 if(master)for(const button of wheel.querySelectorAll(".master-sector button"))Object.assign(button.style,{position:"static",transform:"none",maxWidth:"none"});
 wheel.onclick=e=>{
 const button=e.target.closest("button");
 if(!button)return;
 const action=button.dataset.wheelAction;
 if(action==="back")document.getElementById("leaveTable")?.click();
 else if(action)handleMenuAction(action);
 queueMicrotask(()=>wheel.remove());
 };
 if(!master)window.ECO_SHEET_V3?.bindHud(wheel,currentTableCharacter);
 wheel.dataset.sceneWheel=sceneMode();atlas.append(wheel);
}
document.addEventListener("contextmenu",toggleAtlasWheel,true);
document.addEventListener("contextmenu",e=>{if(currentTableRole!=="master"||sceneMode()!=="combat"||!e.target.closest(".table-play-area")||e.target.closest("input,textarea,select"))return;e.preventDefault();e.stopImmediatePropagation();masterWheel=!masterWheel;focusMasterStage()},true);
function focusMasterStage(){
 const formation=document.getElementById("cinematicFormation");if(!formation)return;
 formation.dataset.view="player";
 const creatures=currentTableCampaign?.enemies||[];
 let viewed=null;
 for(const side of ["player","enemy"]){
 const slots=[...formation.querySelectorAll('.cinematic-slot.occupied[data-cinematic-type="'+side+'"]')];
 slots.forEach((slot,i)=>{
   const entity=entityForSlot(slot)?.entity;
   const active=entity&&(side==="player"?i===masterCamera.player%slots.length:String(entity.enemyId||entity.id)===String(creatures[masterPreviewIndex]?.enemyId||creatures[masterPreviewIndex]?.id));
   slot.classList.toggle("zone-focus",!!active);
   if(active&&side===masterCamera.side)viewed=side==="player"?tokenPlayerModel(entity):entity;
 });
 }
 let nav=document.getElementById("zoneMasterCamera");
 if(!nav){nav=document.createElement("nav");nav.id="zoneMasterCamera";formation.after(nav);nav.onclick=e=>{
   const cmd=e.target.closest("[data-wheel-action]")?.dataset.wheelAction;
   if(cmd){masterWheel=false;focusMasterStage();if(cmd==="back")document.getElementById("leaveTable")?.click();else handleMenuAction(cmd);return}
   const action=e.target.closest("button")?.dataset.camera;if(!action)return;
   if(action==="control"){
       const id=e.target.closest("button").dataset.actor;
       const actor=combatModel("player",id);
       if(!conditionStacks(actor,"controlado"))return;
       const enemies=currentTableCampaign.enemies||[];
       openTablePanel("CONTROLADO",actor.name,'<label>Alvo<select id="controlledTarget">'+enemies.map((t,i)=>'<option value="'+i+'">'+esc(t.name)+'</option>').join("")+'</select></label>'+((actor.attacks||[]).map((a,i)=>a.isHealing?"":'<button data-controlled-strike="'+i+'">'+esc(a.name)+'</button>').join("")));
       document.querySelectorAll("[data-controlled-strike]").forEach(b=>b.onclick=()=>{
           const target=enemies[Number(document.getElementById("controlledTarget").value)],index=Number(b.dataset.controlledStrike);
           if(!target)return;
           closeCurrentPanel();
           if(!getLiveCharacter(id)){window.ECO_ONLINE_TABLE?.controlledStrike(id,index,target.enemyId||target.id);return;}
           currentTableCharacter=actor;
           const before=currentTableCampaign.chatMessages?.at(-1)?.id;
           rollQuickAttack(index,"attack");
           const msg=currentTableCampaign.chatMessages?.at(-1);
           if(msg&&msg.id!==before&&msg.rollKind==="attack"){startAttackTargetSelection(msg.id);applyPendingAttackToTarget("enemy",target);}
       });
       return;
   }
   if(action==="reaction"){openPreparedReactions(masterControlledEnemy(),true);return}
   if(action==="wheel"){masterWheel=!masterWheel;focusMasterStage();return}
   if(action==="defense"){openTablePanel("DEFESA","Defesa na cena",'<div class="table-panel-card">'+esc(e.target.closest("button").textContent)+'</div>');return}
   if(action==="hp"){editThreatHP(masterControlledEnemy());return}
   if(action==="flip")masterCamera.side=masterCamera.side==="enemy"?"player":"enemy";
   else if(masterCamera.side==="player")masterCamera.player++;
   else {const list=currentTableCampaign.enemies||[];if(list.length)masterPreviewIndex=(masterPreviewIndex+1)%list.length;}
   cinematicSelection=null;renderHud();focusMasterStage();
 }}
 const m=viewed||(masterCamera.side==="enemy"?creatures[masterPreviewIndex]:null),s=m?.status||{},v=m?.onlineVitals||{};
 const human=m?.isHuman||/human/i.test([m?.type,m?.category,m?.kind].join(" "));
 const temp=Number(s.pvTemp??v.pvTemp)||0,hp=temp?"TEMP "+temp:(s.pvAtual??m?.pvAtual??m?.pv??"—");
 nav.innerHTML='<button data-camera="cycle" aria-label="Alternar visão">↻</button><b class="read-pv">PV '+esc(hp)+'</b>'+(masterCamera.side==='enemy'&&m?'<button data-camera="reaction">Reação</button>':'')+'<b class="read-pa">PA '+esc(v.paAtual??s.paAtual??m?.paAtual??m?.pa??"—")+'</b>'+(masterCamera.side==='player'&&conditionStacks(m,"controlado")?'<button data-camera="control" data-actor="'+esc(m.characterId||m.id)+'">Controlar</button>':'')+'<div class="eco-status-top">'+((human||masterCamera.side==="player")?'<b class="read-pm">PM '+esc(v.pmAtual??s.pmAtual??m?.pmAtual??m?.pm??"—")+'</b>':'')+window.ECO_ZONES.conditionIcons(m?.conditions||v.conditions,m?.characterId||m?.enemyId||m?.id,masterCamera.side,true)+'<button class="shield" data-camera="defense">♢ DEF '+esc(v.defense??m?.defense?.total??m?.defense??"—")+'</button></div><button data-camera="flip">Inverter lado</button>';
 if(masterCamera.side==="enemy"&&m){const cell=nav.querySelector("b"),stack=document.createElement("div");stack.className="master-hp-stack";stack.innerHTML='<button data-camera="hp">PV '+esc(m.lifeMode==="body"?bodyDamageParts(m,"enemy").reduce((n,p)=>n+p.current,0):hp)+'</button><i data-eco-anchor hidden></i>';cell.replaceWith(stack);window.ECO_THREAT_AI?.mount(stack,m,focusMasterStage);}
 if(masterWheel)nav.insertAdjacentHTML("beforeend",masterWheelHtml());
 scheduleResultRender();
}
function portraitForParticipant(participant){
    const id=participant.characterId||participant.enemyId||participant.id;
    const character=liveCharacter(participant.characterId||id);
    const rawEnemy=(currentTableCampaign?.enemies||[]).find(item=>String(item.enemyId||item.id)===String(id)),enemy=rawEnemy&&typeof hydrateEnemyMedia==="function"?hydrateEnemyMedia(rawEnemy):rawEnemy;
    const model=character||enemy||participant;
    return {name:model.name||participant.name||"Participante",photo:model.photo||model.image||"",id};
}
function renderInitiative(){
    const root=document.getElementById("cinematicInitiative");if(!root)return;
    const combat=currentTableCampaign?.combat||{},order=Array.isArray(combat.turnOrder)?combat.turnOrder:[],index=Math.max(0,Number(combat.currentTurnIndex??combat.turnIndex)||0);
    root.innerHTML=`<span class="cinematic-round">RODADA <strong>${Math.max(1,Number(combat.round)||1)}</strong></span><div class="initiative-portraits">${order.map((item,i)=>{const p=portraitForParticipant(item);return `<div class="initiative-portrait ${i===index?"active":""}" title="${esc(p.name)}">${p.photo?`<img src="${esc(p.photo)}" alt="">`:`<span>${esc(p.name.slice(0,1))}</span>`}</div>`}).join("")||'<small>Iniciativa ainda não definida</small>'}</div>`;
}
function resource(model,key,fallback=0){return Math.max(0,Number(model?.status?.[key]??model?.[key]??fallback)||0)}
function resolvedCharacterFormula(formula,character){
    if(typeof resolveCharacterFormula==="function")return resolveCharacterFormula(formula,character);
    const attributes=character?.attributes||{},values={corpo:Number(attributes.corpo??attributes.for??attributes.vig)||0,foco:Number(attributes.foco??attributes.agi??attributes.pre)||0,nexo:Number(attributes.nexo??attributes.int)||0};
    return String(formula||"").replace(/\b(Corpo|Foco|Nexo)\b/gi,word=>values[word.toLowerCase()]);
}
function backButton(){return '<button type="button" class="hud-back" data-leave-table aria-label="Voltar para campanhas">↩ <span>Voltar</span></button>'}
function bodyHtml(model,includeHeart=true,hiddenValues=false,includeTemporary=false,editable=false){
    const body=model?.body||{},labels=[["head","Cabeça"],["chest","Torso"],["leftArm","Braço E."],["rightArm","Braço D."],["leftLeg","Perna E."],["rightLeg","Perna D."]];
    if(includeHeart)labels.push(["heart","Coração"]);
    if(includeTemporary)labels.push(["temporaryPV","PV Temp."]);
    return `<div class="hud-body">${labels.map(([key,label])=>{const raw=key==="heart"?(model.heart||body.heart):key==="temporaryPV"?(model.status?.pvTemp??body.temporaryPV):body[key];const value=typeof raw==="object"?(raw.current??raw.currentPV??raw.max):raw,numeric=Math.max(0,Number(value)||0),shown=hiddenValues?(numeric<=0?"0":"?"):numeric,field=key==="heart"?"heart.current":key==="temporaryPV"?"status.pvTemp":`body.${key}`,managed=editable&&!["heart","temporaryPV"].includes(key),maximum=key==="heart"?Math.max(0,Number(model.heart?.max??body.heart?.max)||numeric):key==="temporaryPV"?999:Math.max(0,Number(model.bodyMaximums?.[key]??body[`${key}Max`])||numeric);return `<div ${managed?`data-body-part="${key}" title="Clique duas vezes para gerenciar"`:""}><span>${label}</span>${editable?editableNumber(Math.min(numeric,maximum),field,0,maximum):`<strong>${shown}</strong>`}</div>`}).join("")}</div>`;
}
function openBodyPartManager(character,part){const labels={head:"Cabeça",chest:"Torso",leftArm:"Braço esquerdo",rightArm:"Braço direito",leftLeg:"Perna esquerda",rightLeg:"Perna direita"},state=character.bodyState?.[part]||{},hasGrowth=(character.assimilations||[]).some(item=>String(item.id||item.name).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-")==="crescimento");openTablePanel("MEMBRO",labels[part]||part,`<div class="table-panel-card"><p>Estado atual: <strong>${esc(state.type||"normal")}</strong></p></div><div class="table-panel-list"><button id="cinematicAmputate" class="table-panel-card"><h3>Decepar membro</h3><p>Zera e marca como inutilizado.</p></button><button id="cinematicProsthesis" class="table-panel-card"><h3>Adicionar prótese</h3></button>${hasGrowth?'<button id="cinematicRegrow" class="table-panel-card"><h3>Regenerar com Crescimento</h3></button>':""}</div>`);document.getElementById("cinematicAmputate")?.addEventListener("click",()=>{character.bodyState=character.bodyState||{};character.bodyState[part]={type:"missing"};character.body[part]=0;persistCinematicCharacter(character);closeCurrentPanel()});document.getElementById("cinematicProsthesis")?.addEventListener("click",()=>{const max=Math.max(1,Number(character.bodyMaximums?.[part]??character.body?.[`${part}Max`])||1);openTablePanel("PRÓTESE",labels[part],`<label>Nome<input id="cinematicProsthesisName" value="Prótese"></label><label>PV<input id="cinematicProsthesisPV" type="number" min="1" value="${max}"></label><button id="cinematicSaveProsthesis" class="primary-button full-button">Salvar prótese</button>`);document.getElementById("cinematicSaveProsthesis")?.addEventListener("click",()=>{const pv=Math.max(1,Number(document.getElementById("cinematicProsthesisPV")?.value)||max);character.bodyState=character.bodyState||{};character.bodyState[part]={type:"prosthetic",name:document.getElementById("cinematicProsthesisName")?.value||"Prótese",currentPV:pv,maxPV:pv};persistCinematicCharacter(character);closeCurrentPanel()})});document.getElementById("cinematicRegrow")?.addEventListener("click",()=>{character.bodyState=character.bodyState||{};character.bodyState[part]={type:"normal",regrown:true};character.body[part]=Math.max(1,Number(character.bodyMaximums?.[part]??character.body?.[`${part}Max`])||1);persistCinematicCharacter(character);closeCurrentPanel()})}
function classicVitalHtml(model,editable=false){const current=resource(model,"pvAtual",model.pv),maximum=resource(model,"pvMax",model.pv),temporary=resource(model,"pvTemp",model.body?.temporaryPV);return`<div class="hud-body hud-classic-vitals"><div><span>PV</span>${editable?`<div class="hud-paired-inputs">${editableNumber(current,"status.pvAtual")}${editableNumber(maximum,"status.pvMax",1)}</div>`:`<strong>${current}</strong><small>de ${maximum}</small>`}</div><div><span>PV Temp.</span>${editable?editableNumber(temporary,"status.pvTemp"):`<strong>${temporary}</strong>`}</div></div>`}
function saveCharacterModel(character){
    try{const key="ordem_characters",list=JSON.parse(localStorage.getItem(key)||"[]"),index=list.findIndex(item=>String(item.id)===String(character.id));if(index>=0)list[index]=character;localStorage.setItem(key,JSON.stringify(list));if(typeof tableCharacters!=="undefined"){const tableIndex=tableCharacters.findIndex(item=>String(item.id)===String(character.id));if(tableIndex>=0)tableCharacters[tableIndex]=character}}catch(error){console.error("Falha ao salvar personagem",error)}
}
function persistCinematicCharacter(character,{rerender=true}={}){
    if(!character?.id)return false;
    if(character.__ecoRemote)return window.ECO_ONLINE_TABLE?.saveRemoteSheet(character)||false;
    reconcileCinematicDefense(character);
    character.updatedAt=Date.now();
    const saved=typeof saveDamagedCharacter==="function"?saveDamagedCharacter(character):(saveCharacterModel(character),true);
    if(saved&&typeof saveTableCampaign==="function")saveTableCampaign();
    if(saved&&typeof refreshCurrentTableCharacter==="function")refreshCurrentTableCharacter();
    if(saved&&rerender)requestAnimationFrame(renderHud);
    return saved;
}
function reconcileCinematicDefense(character){
    if(!character)return 0;character.attributes=character.attributes||{};character.defense=character.defense||{};
    const guard=cinematicHasAbility(character,"guarda-rapida"),attribute=guard?"foco":"corpo",value=Number(character.attributes[attribute])||0,base=Math.max(0,5+value),bonus=Number(character.defense.bonus)||0;
    character.defense.base=base;character.defense.total=Math.max(0,base+bonus);character.defense.attribute=attribute;return character.defense.total;
}
function bodyMaximumsFor(level,corpo){const total=Math.max(1,(9*Math.max(1,Number(level)||1))+(2*Math.max(0,Number(corpo)||0))),baseHead=Math.round(total*.2),chest=Math.ceil(total*.25),remaining=Math.max(0,total-chest-baseHead),limb=Math.floor(remaining/4),head=baseHead+remaining-(limb*4);return{head,chest,leftArm:limb,rightArm:limb,leftLeg:limb,rightLeg:limb}}
function repairCharacterTorso(character){
    if(!character||character.lifeMode!=="body")return false;
    const corpo=Math.max(0,Number(character.attributes?.corpo??character.attributes?.for??character.attributes?.vig)||0),natural=bodyMaximumsFor(character.level,corpo).chest,deduction=(character.assimilations||[]).reduce((sum,item)=>sum+((item._ecoCostMode==="body"&&item._ecoCostPart==="chest")?Math.max(0,Number(item._ecoPermanentCost??item.permanentCost?.value)||0):0),0),expected=Math.max(1,natural-deduction);
    character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};const stored=Math.max(0,Number(character.bodyMaximums.chest??character.body.chestMax)||0),maximum=stored>0?Math.min(stored,expected):expected,current=Math.min(Math.max(0,Number(character.body.chest)||0),maximum),changed=stored!==maximum||Number(character.body.chest)!==current||Number(character.body.chestMax)!==maximum;
    character.bodyMaximums.chest=maximum;character.body.chestMax=maximum;character.body.chest=current;character.heart=character.heart||{};character.heart.max=maximum;character.heart.current=Math.min(Math.max(0,Number(character.heart.current)||0),maximum);if(changed)persistCinematicCharacter(character,{rerender:false});return changed;
}
function updateCurrentAndMaximum(current,oldMaximum,newMaximum){const oldMax=Math.max(0,Number(oldMaximum)||0),oldCurrent=Math.max(0,Number(current)||0),newMax=Math.max(0,Number(newMaximum)||0);return{max:newMax,current:oldMax>0&&oldCurrent>=oldMax?newMax:Math.min(oldCurrent,newMax)}}
function changeCharacterLevel(character,nextLevel){
    const oldLevel=Math.max(1,Number(character.level)||1),level=Math.max(1,Math.min(99,Number(nextLevel)||oldLevel));if(level===oldLevel)return;
    const corpo=Math.max(0,Number(character.attributes?.corpo??character.attributes?.for)||0),status=character.status||(character.status={}),oldPVBase=9*oldLevel+corpo*2,newPVBase=9*level+corpo*2,oldPMBase=6*oldLevel+Math.max(0,Number(character.attributes?.foco??character.attributes?.agi)||0)*2,newPMBase=6*level+Math.max(0,Number(character.attributes?.foco??character.attributes?.agi)||0)*2;
    const pv=updateCurrentAndMaximum(status.pvAtual,status.pvMax,Math.max(1,(Number(status.pvMax)||oldPVBase)+(newPVBase-oldPVBase))),pm=updateCurrentAndMaximum(status.pmAtual??status.pdAtual,status.pmMax??status.pdMax,Math.max(0,(Number(status.pmMax??status.pdMax)||oldPMBase)+(newPMBase-oldPMBase)));
    status.pvAtual=pv.current;status.pvMax=pv.max;status.pmAtual=pm.current;status.pmMax=pm.max;status.pdAtual=pm.current;status.pdMax=pm.max;
    const oldParts=bodyMaximumsFor(oldLevel,corpo),newParts=bodyMaximumsFor(level,corpo);character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};
    Object.keys(newParts).forEach(key=>{const oldMax=Number(character.bodyMaximums[key]??character.body[`${key}Max`]??oldParts[key])||oldParts[key],adjusted=updateCurrentAndMaximum(character.body[key],oldMax,Math.max(1,oldMax+(newParts[key]-oldParts[key])));character.body[key]=adjusted.current;character.body[`${key}Max`]=adjusted.max;character.bodyMaximums[key]=adjusted.max});
    const oldHeart=Number(character.heart?.max)||Math.ceil((Number(status.pvMax)||oldPVBase)/4),heartMax=character.lifeMode==="body"?character.bodyMaximums.chest:Math.ceil(status.pvMax/4),heart=updateCurrentAndMaximum(character.heart?.current,oldHeart,heartMax);character.heart={...(character.heart||{}),current:heart.current,max:heart.max};character.level=level;persistCinematicCharacter(character);
}
function editableNumber(value,field,min=0,max=999){return`<input class="hud-inline-number" type="number" inputmode="numeric" min="${min}" max="${max}" value="${Math.max(min,Number(value)||0)}" data-character-field="${field}" aria-label="${field}">`}
function openCinematicSkills(character){
    const skills=(Array.isArray(character?.skills)?character.skills:Object.values(character?.skills||{})).filter(s=>normalizeEnemyAbilityId(s.id||s.name)!=="percepcao");
    const trainingOptions=[['0','Destreinado'],['1d4','Treinado'],['1d8','Veterano'],['1d12','Especialista']];
    const bloodApi=window.ECO_BLOOD_ASSIMILATION_AUTOMATION;
    openTablePanel("PERÍCIAS",character?.name||"Personagem",`<div class="cinematic-skill-editor">${skills.length?skills.map((skill,index)=>{const training=String(skill.training||skill.treino||"0"),assimilationBonus=Number(bloodApi?.peekSkillBonus?.(character,skill.name))||0,abilityBonus=Number(window.ECO_GENERAL_ABILITY_SKILL_BONUS?.(character,skill.name))||0;return`<div class="cinematic-skill-row" data-index="${index}"><strong>${esc(skill.name||skill.id||"Perícia")}${assimilationBonus?` <small>Assimilação ${assimilationBonus>0?"+":""}${assimilationBonus}</small>`:""}${abilityBonus?` <small>Habilidade +${abilityBonus}</small>`:""}</strong><select data-skill-field="training" aria-label="Treino de ${esc(skill.name||"perícia")}">${trainingOptions.map(([value,label])=>`<option value="${value}" ${training.includes(value)||training===label?"selected":""}>${label}</option>`).join("")}</select><input type="number" data-skill-field="bonus" data-assimilation-bonus="${assimilationBonus}" data-ability-bonus="${abilityBonus}" value="${(Number(skill.bonus)||0)+assimilationBonus+abilityBonus}" aria-label="Bônus"><input type="number" data-skill-field="penalty" value="${Number(skill.penalty??skill.penalidade)||0}" aria-label="Penalidade"><button type="button" class="cinematic-skill-roll">Rolar</button></div>`}).join(""):"<div class='editor-empty-state'><p>Nenhuma perícia disponível.</p></div>"}</div>`);
    document.querySelectorAll(".cinematic-skill-row").forEach(row=>{const skill=skills[Number(row.dataset.index)];row.querySelectorAll("[data-skill-field]").forEach(input=>input.onchange=()=>{const key=input.dataset.skillField,value=key==="training"?input.value:(Number(input.value)||0)-(key==="bonus"?((Number(input.dataset.assimilationBonus)||0)+(Number(input.dataset.abilityBonus)||0)):0);skill[key]=value;if(key==="training")skill.treino=value;if(key==="penalty")skill.penalidade=value;persistCinematicCharacter(character,{rerender:false});openCinematicSkills(character)});row.querySelector(".cinematic-skill-roll")?.addEventListener("click",()=>{const attribute=skill.selectedAttribute||skill.attribute||enemySkillAttribute(skill.name),effective=bloodApi?.effectiveAttribute,attributeValue=effective?effective(character,attribute):Number(character.attributes?.[attribute]??character[attribute])||0,assimilationBonus=bloodApi?.skillBonus?.(character,skill.name)||0,abilityBonus=Number(window.ECO_GENERAL_ABILITY_SKILL_BONUS?.(character,skill.name))||0,modifier=attributeValue+(Number(skill.bonus)||0)+assimilationBonus+abilityBonus-Math.abs(Number(skill.penalty??skill.penalidade)||0),result=rollCharacterTrainedTest(skill.training||skill.treino||"0",modifier);if(result)addRollChatMessage(`${skill.name||"Perícia"} • ${character.name||"Personagem"}${result.critical?" • CRÍTICO":""}`,result.formula,result.total,enemyRollDetail(result),{rollKind:"skill",playerCritical:result.critical,characterId:character.id});openCinematicSkills(character)})});
}
function openCinematicAttributes(character){
    character.attributes=character.attributes||{};character.defense=character.defense||{};
    reconcileCinematicDefense(character);
    const api=window.ECO_BLOOD_ASSIMILATION_AUTOMATION,rdApi=window.ECO_CHARACTER_RD,rd=rdApi?.ensure?.(character)||(character.damageReduction={byType:{mundana:Number(character.damageReduction?.total)||0}}),rows=[["corpo","Corpo"],["foco","Foco"],["nexo","Nexo"]],rdRows=[["mundana","Mundana"],["balistico","Balístico"],["perfuracao","Perfuração"],["corte","Corte"],["impacto","Impacto"],["fogo","Fogo"],["sangue","Sangue"],["energia","Energia"],["morte","Morte"],["conhecimento","Conhecimento"],["medo","Medo"]];
    const defenseBase=Math.max(0,Number(character.defense.base??character.defense.total)||0),defenseBonus=Number(character.defense.bonus)||0,defenseTotal=Math.max(0,defenseBase+defenseBonus);
    openTablePanel("ATRIBUTOS, DEFESA E RD",character.name||"Personagem",`<div class="table-panel-card"><p>RD Mundana é somada apenas a dano Balístico, Perfuração, Corte e Impacto. Os demais tipos usam somente sua RD específica.</p></div><h3 class="table-panel-section-title">Atributos</h3><div class="cinematic-attribute-editor">${rows.map(([key,label])=>{const base=Math.max(0,Number(character.attributes[key])||0),effective=api?.effectiveAttribute?.(character,key)??base,bonus=effective-base;return`<label><span>${label}</span><input type="number" min="0" max="99" value="${base}" data-attribute-field="${key}"><strong>${effective}${bonus?` (${bonus>0?"+":""}${bonus})`:""}</strong></label>`}).join("")}</div><h3 class="table-panel-section-title">Defesa</h3><div class="cinematic-defense-editor"><label><span>Base • 5 + ${character.defense.attribute==="foco"?"Foco (Guarda Rápida)":"Corpo"}</span><strong>${defenseBase}</strong></label><label><span>Bônus</span><input type="number" min="-999" max="999" value="${defenseBonus}" data-defense-field="bonus"></label><label><span>Total</span><strong>${defenseTotal}</strong></label></div><h3 class="table-panel-section-title">Resistências a dano</h3><div class="cinematic-rd-editor">${rdRows.map(([key,label])=>{const value=Math.max(0,Number(key==="mundana"?rd.total:rd.byType?.[key])||0),effective=key!=="mundana"?rdApi?.effective?.(character,key)??value:value;return`<label><span>${label}</span><input type="number" min="0" max="999" value="${value}" data-rd-field="${key}"><strong>${key!=="mundana"&&effective!==value?`Total ${effective}`:""}</strong></label>`}).join("")}</div>`);
    document.querySelectorAll("[data-attribute-field]").forEach(input=>input.onchange=()=>{character.attributes[input.dataset.attributeField]=Math.max(0,Number(input.value)||0);persistCinematicCharacter(character,{rerender:false});openCinematicAttributes(character)});
    document.querySelectorAll("[data-defense-field]").forEach(input=>input.onchange=()=>{character.defense[input.dataset.defenseField]=Number(input.value)||0;character.defense.total=Math.max(0,(Number(character.defense.base)||0)+(Number(character.defense.bonus)||0));persistCinematicCharacter(character,{rerender:false});openCinematicAttributes(character)});
    document.querySelectorAll("[data-rd-field]").forEach(input=>input.onchange=()=>{rd.byType[input.dataset.rdField]=Math.max(0,Number(input.value)||0);if(input.dataset.rdField==="mundana"){rd.total=rd.byType.mundana;rd.base=rd.byType.mundana}persistCinematicCharacter(character,{rerender:false});openCinematicAttributes(character)});
}
function openAbilityPicker(character){
    const owned=new Set((character.abilities||[]).map(item=>String(item.id||item.name).toLowerCase())),catalog=Array.isArray(window.SYSTEM_BASE_V2_ABILITIES)?window.SYSTEM_BASE_V2_ABILITIES:[];
    openTablePanel("HABILIDADES","Adicionar habilidade",`<div class="table-panel-card"><p>Cada habilidade custa <strong>4 PM máximos permanentes</strong>.</p></div><div class="table-panel-list">${catalog.filter(item=>!owned.has(String(item.id||item.name).toLowerCase())).map((item,index)=>`<button class="table-panel-card cinematic-buy-ability" data-index="${index}" style="width:100%;text-align:left"><h3>${esc(item.name||"Habilidade")}</h3><p>${esc(item.description||item.effect||"")}</p></button>`).join("")||"<p>Todas as habilidades disponíveis já foram adquiridas.</p>"}</div>`);
    const available=catalog.filter(item=>!owned.has(String(item.id||item.name).toLowerCase()));document.querySelectorAll(".cinematic-buy-ability").forEach(button=>button.onclick=()=>{const ability=available[Number(button.dataset.index)],status=character.status||(character.status={}),maximum=Math.max(0,Number(status.pmMax??status.pdMax)||0),cost=4;if(!ability||maximum<cost){addSystemChatMessage("PM máximo insuficiente para adquirir esta habilidade.");return}status.pmMax=maximum-cost;status.pdMax=status.pmMax;status.pmAtual=Math.min(Math.max(0,Number(status.pmAtual??status.pdAtual)||0),status.pmMax);status.pdAtual=status.pmAtual;character.abilities=Array.isArray(character.abilities)?character.abilities:[];character.abilities.push({...structuredClone(ability),_ecoAcquisitionCostPM:cost});reconcileCinematicAbilityVitals(character);persistCinematicCharacter(character);openCinematicAbilities(character)});
}
function cinematicAbilityId(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
const CINEMATIC_REMOVED_ABILITY_IDS=new Set(["em-furia","golpe-arriscado","duplo-golpe","retribuir","tecnica-sublime","maquina-de-matar","lobo-solitario","incansavel","atirar-para-matar","determinacao-fisica","determinacao","levantar-escudo","escudo-de-emergencia","ultima-barreira","ancorado-corporal","dominio-de-terreno","inspirar-confianca","ordem-de-ataque","ordem-de-reacao","nos-olhos-do-monstro","canalizacao-profunda","eco-ritualistico","convergencia-elemental","reciclar-energia","coracao-resistente","socorro-urgente","reflexo-instantaneo","passo-lateral","avanco-coordenado","retirada-estrategica","salto-impulsivo"]);
function purgeRemovedCinematicAbilities(character){
    const list=Array.isArray(character?.abilities)?character.abilities:[];if(!list.length)return false;character._ecoRemovedAbilityRefunds=character._ecoRemovedAbilityRefunds||{};let refunded=0,changed=false;
    character.abilities=list.filter(item=>{const id=cinematicAbilityId(item.id||item.name);if(!CINEMATIC_REMOVED_ABILITY_IDS.has(id))return true;changed=true;if(!character._ecoRemovedAbilityRefunds[id]){refunded+=Math.max(0,Number(item._ecoAcquisitionCostPM)||4);character._ecoRemovedAbilityRefunds[id]=true}return false});
    if(refunded){character.status=character.status||{};character.status.pmMax=Math.max(0,Number(character.status.pmMax??character.status.pdMax)||0)+refunded;character.status.pdMax=character.status.pmMax;character.status.pmAtual=Math.min(character.status.pmMax,Math.max(0,Number(character.status.pmAtual??character.status.pdAtual)||0));character.status.pdAtual=character.status.pmAtual}
    return changed;
}
function reconcileCinematicAbilityVitals(character){
    if(!character)return false;character._ecoAbilityVitalBonuses=character._ecoAbilityVitalBonuses||{};const owned=new Set((character.abilities||[]).map(item=>cinematicAbilityId(item.id||item.name))),marker=character._ecoAbilityVitalBonuses;
    if(owned.has("casca-grossa")&&!marker.cascaGrossa){
        if(character.lifeMode==="body"){character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};["head","chest","leftArm","rightArm","leftLeg","rightLeg"].forEach(part=>{const maximum=Math.max(0,Number(character.bodyMaximums[part]??character.body[`${part}Max`]??character.body[part])||0);character.bodyMaximums[part]=maximum+2;character.body[`${part}Max`]=maximum+2;character.body[part]=Math.min(maximum+2,Math.max(0,Number(character.body[part])||0)+2)});if(character.heart){character.heart.max=Math.max(1,Number(character.bodyMaximums.chest)||1);character.heart.current=Math.min(Number(character.heart.current)||0,character.heart.max)}marker.cascaGrossa="body"}
        else{character.status=character.status||{};character.status.pvMax=Math.max(0,Number(character.status.pvMax)||0)+12;character.status.pvAtual=Math.min(character.status.pvMax,Math.max(0,Number(character.status.pvAtual)||0)+12);if(character.heart)character.heart.max=Math.ceil(character.status.pvMax/4);marker.cascaGrossa="classic"}
        return true;
    }
    if(!owned.has("casca-grossa")&&marker.cascaGrossa){
        if(marker.cascaGrossa==="body"){character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};["head","chest","leftArm","rightArm","leftLeg","rightLeg"].forEach(part=>{const maximum=Math.max(0,Number(character.bodyMaximums[part]??character.body[`${part}Max`]??character.body[part])||0),next=Math.max(1,maximum-2);character.bodyMaximums[part]=next;character.body[`${part}Max`]=next;character.body[part]=Math.min(next,Math.max(0,Number(character.body[part])||0))});if(character.heart){character.heart.max=Math.max(1,Number(character.bodyMaximums.chest)||1);character.heart.current=Math.min(Number(character.heart.current)||0,character.heart.max)}}
        else{character.status=character.status||{};character.status.pvMax=Math.max(1,(Number(character.status.pvMax)||0)-12);character.status.pvAtual=Math.min(character.status.pvMax,Math.max(0,Number(character.status.pvAtual)||0));if(character.heart){character.heart.max=Math.ceil(character.status.pvMax/4);character.heart.current=Math.min(Number(character.heart.current)||0,character.heart.max)}}
        delete marker.cascaGrossa;return true;
    }
    return false;
}
function openAbilityRemovalPicker(character){
    const owned=Array.isArray(character.abilities)?character.abilities:[];
    openTablePanel("HABILIDADES","Remover habilidade",`<div class="table-panel-card"><p>Escolha uma habilidade adquirida para remover. O custo permanente será devolvido.</p></div><div class="table-panel-list">${owned.map(item=>`<button type="button" class="table-panel-card cinematic-remove-owned-ability" data-id="${esc(cinematicAbilityId(item.id||item.name))}" style="width:100%;text-align:left"><h3>${esc(item.name||"Habilidade")}</h3><p>${esc(item.description||"")}</p></button>`).join("")||"<p>Nenhuma habilidade adquirida.</p>"}</div>`);
    document.querySelectorAll(".cinematic-remove-owned-ability").forEach(button=>button.onclick=()=>{if(typeof window.removeAbilityV2==="function"&&window.removeAbilityV2(button.dataset.id,character)){reconcileCinematicAbilityVitals(character);persistCinematicCharacter(character);openCinematicAbilities(character)}});
}
function openCinematicAbilities(character){
    currentTableCharacter=character;
    const purged=purgeRemovedCinematicAbilities(character),vitalsChanged=reconcileCinematicAbilityVitals(character);if(purged||vitalsChanged)persistCinematicCharacter(character,{rerender:false});
    if(typeof window.openSystemBaseAbilitiesPanel==="function")window.openSystemBaseAbilitiesPanel(character);else openTablePanel("HABILIDADES","Habilidades","");
    if(tablePanelContent)tablePanelContent.dataset.ecoPanelKind="abilities";
    if(!tablePanelContent?.querySelector(".cinematic-ability-management")){const controls=document.createElement("div");controls.className="table-panel-section cinematic-ability-management";controls.innerHTML='<button class="primary-button full-button cinematic-add-owned">＋ Adicionar habilidade</button><button class="secondary-button full-button cinematic-remove-owned">− Remover habilidade</button>';controls.querySelector(".cinematic-add-owned").onclick=()=>openAbilityPicker(character);controls.querySelector(".cinematic-remove-owned").onclick=()=>openAbilityRemovalPicker(character);tablePanelContent?.prepend(controls)}
}
function removeCinematicAssimilation(character,index){
    const list=Array.isArray(character?.assimilations)?character.assimilations:[],assimilation=list[index];if(!assimilation)return false;
    const cost=Math.max(0,Number(assimilation._ecoPermanentCost??assimilation.permanentCost?.value)||0),status=character.status||(character.status={});
    if((assimilation.permanentCost?.type||"pv")==="pv"&&cost){
        if((assimilation._ecoCostMode||character.lifeMode)==="body"){
            const part=assimilation._ecoCostPart||"chest";character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};
            const maximum=Math.max(0,Number(character.bodyMaximums[part]??character.body[`${part}Max`]??character.body[part])||0)+cost;character.bodyMaximums[part]=maximum;character.body[`${part}Max`]=maximum;
            if(part==="chest"&&character.heart)character.heart.max=maximum;
        }else{status.pvMax=Math.max(0,Number(status.pvMax)||0)+cost;if(character.heart)character.heart.max=Math.ceil(status.pvMax/4)}
    }
    list.splice(index,1);persistCinematicCharacter(character);openCinematicAssimilations(character);return true;
}
function assimilationCatalog(){return [...(window.ECO_BLOOD_ASSIMILATIONS||[]),...(window.ECO_DEATH_ASSIMILATIONS||[])]}
function acquireAssimilation(character,assimilation,bodyPart=""){
    if(!character||!assimilation)return false;
    const cost=Math.max(0,Number(assimilation.permanentCost?.value)||0),status=character.status||(character.status={});
    if((assimilation.permanentCost?.type||"pv")==="pv"){
        if(character.lifeMode==="body"){
            const labels={head:"Cabeça",chest:"Torso",leftArm:"Braço esquerdo",rightArm:"Braço direito",leftLeg:"Perna esquerda",rightLeg:"Perna direita"};
            if(!labels[bodyPart])return false;
            character.body=character.body||{};character.bodyMaximums=character.bodyMaximums||{};
            const maximum=Math.max(0,Number(character.bodyMaximums[bodyPart]??character.body[`${bodyPart}Max`]??character.body[bodyPart])||0);
            if(maximum<=cost){addSystemChatMessage(`PV máximo de ${labels[bodyPart]} insuficiente para esta assimilação.`);return false}
            const nextMaximum=maximum-cost;
            character.bodyMaximums[bodyPart]=nextMaximum;character.body[`${bodyPart}Max`]=nextMaximum;character.body[bodyPart]=Math.min(Math.max(0,Number(character.body[bodyPart])||0),nextMaximum);
            if(bodyPart==="chest"&&character.heart){character.heart.max=nextMaximum;character.heart.current=Math.min(Number(character.heart.current)||0,nextMaximum)}
        }else{
            const maximum=Math.max(0,Number(status.pvMax)||0);if(maximum<=cost){addSystemChatMessage("PV máximo insuficiente para esta assimilação.");return false}
            status.pvMax=maximum-cost;status.pvAtual=Math.min(Math.max(0,Number(status.pvAtual)||0),status.pvMax);
            if(character.heart){character.heart.max=Math.ceil(status.pvMax/4);character.heart.current=Math.min(Number(character.heart.current)||0,character.heart.max)}
        }
    }
    character.assimilations=Array.isArray(character.assimilations)?character.assimilations:[];character.assimilations.push({...structuredClone(assimilation),_ecoPermanentCost:cost,_ecoCostMode:character.lifeMode,_ecoCostPart:bodyPart||null});persistCinematicCharacter(character);openCinematicAssimilations(character);return true;
}
function chooseAssimilationBodyPart(character,assimilation){
    const labels=[["head","Cabeça"],["chest","Torso"],["leftArm","Braço esquerdo"],["rightArm","Braço direito"],["leftLeg","Perna esquerda"],["rightLeg","Perna direita"]],cost=Math.max(0,Number(assimilation.permanentCost?.value)||0),body=character.body||{},maximums=character.bodyMaximums||{};
    openTablePanel("ASSIMILAÇÕES","Escolher membro",`<div class="table-panel-card"><h3>${esc(assimilation.name)}</h3><p>Escolha o membro que perderá <strong>${cost} PV máximos permanentes</strong>.</p></div><div class="table-panel-list">${labels.map(([key,label])=>{const maximum=Math.max(0,Number(maximums[key]??body[`${key}Max`]??body[key])||0);return`<button type="button" class="table-panel-card cinematic-assimilation-part" data-part="${key}" ${maximum<=cost?"disabled":""} style="width:100%;text-align:left"><h3>${label}</h3><p>Máximo atual: ${maximum} • após aquisição: ${Math.max(0,maximum-cost)}</p></button>`}).join("")}</div>`);
    document.querySelectorAll(".cinematic-assimilation-part").forEach(button=>button.onclick=()=>acquireAssimilation(character,assimilation,button.dataset.part));
}
function openAssimilationPicker(character){
    const owned=new Set((character.assimilations||[]).map(item=>String(item.id||item.name).toLowerCase())),available=assimilationCatalog().filter(item=>!owned.has(String(item.id||item.name).toLowerCase()));
    openTablePanel("ASSIMILAÇÕES","Adicionar assimilação",`<div class="table-panel-list">${available.map((item,index)=>`<button class="table-panel-card cinematic-buy-assimilation" data-index="${index}" style="width:100%;text-align:left"><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p><small>Custo permanente: ${Number(item.permanentCost?.value)||0} ${(item.permanentCost?.type||"pv").toUpperCase()}</small></button>`).join("")||"<p>Todas as assimilações disponíveis já foram adquiridas.</p>"}</div>`);
    document.querySelectorAll(".cinematic-buy-assimilation").forEach(button=>button.onclick=()=>{const assimilation=available[Number(button.dataset.index)];if(!assimilation)return;if(character.lifeMode==="body"&&(assimilation.permanentCost?.type||"pv")==="pv")chooseAssimilationBodyPart(character,assimilation);else acquireAssimilation(character,assimilation)});
}
function openAssimilationRemovalPicker(character){
    const owned=Array.isArray(character.assimilations)?character.assimilations:[];
    openTablePanel("ASSIMILAÇÕES","Remover assimilação",`<div class="table-panel-card"><p>Escolha uma assimilação adquirida para remover. Os PV máximos pagos serão restaurados.</p></div><div class="table-panel-list">${owned.map((item,index)=>`<button type="button" class="table-panel-card cinematic-remove-owned-assimilation" data-index="${index}" style="width:100%;text-align:left"><h3>${esc(item.name||"Assimilação")}</h3><p>${esc(item.description||"")}</p></button>`).join("")||"<p>Nenhuma assimilação adquirida.</p>"}</div>`);
    document.querySelectorAll(".cinematic-remove-owned-assimilation").forEach(button=>button.onclick=()=>removeCinematicAssimilation(character,Number(button.dataset.index)));
}
function openCinematicAssimilations(character){
    if(currentTableRole==="master")currentTableCharacter=character;
    const owned=Array.isArray(character.assimilations)?character.assimilations:[];
    openTablePanel("ASSIMILAÇÕES","Assimilações",`<div class="table-panel-section cinematic-assimilation-management"><button id="cinematicAddAssimilation" class="primary-button full-button">＋ Adicionar assimilação</button><button id="cinematicRemoveAssimilation" class="secondary-button full-button">− Remover assimilação</button></div><div class="table-panel-section cinematic-owned-assimilations"><h3 class="table-panel-section-title">Assimilações aprendidas</h3><div class="table-panel-list">${owned.map(item=>`<div class="table-panel-card"><h3>${esc(item.name||"Assimilação")}</h3><p>${esc(item.description||"")}</p><div class="ability-card-footer"><span>${Number(item._ecoPermanentCost??item.permanentCost?.value)||0} PV permanentes</span></div></div>`).join("")||"<div class='editor-empty-state'><p>Nenhuma assimilação adquirida.</p></div>"}</div></div>`);
    if(tablePanelContent)tablePanelContent.dataset.ecoPanelKind="assimilations";
    document.getElementById("cinematicAddAssimilation")?.addEventListener("click",()=>openAssimilationPicker(character));
    document.getElementById("cinematicRemoveAssimilation")?.addEventListener("click",()=>openAssimilationRemovalPicker(character));
}
function openCinematicPlayerConditions(character){
    character=liveCharacter(character?.id||character?.characterId)||character;if(!character)return;
    const conditions=Array.isArray(character.conditions)?character.conditions:[];
    openTablePanel("ESTADO",`Condições • ${character.name||"Personagem"}`,`<button id="cinematicPlayerAddCondition" class="primary-button full-button">＋ Adicionar condição</button><div class="table-panel-list">${conditions.map((item,index)=>`<div class="table-panel-card"><h3>${esc(typeof item==="string"?item:item.name||"Condição")}${item?.stacks>1?" ×"+Number(item.stacks):""}</h3><button type="button" class="secondary-button cinematic-player-remove-condition" data-index="${index}" ${typeof item==="object"&&item.locked?"disabled":""}>${typeof item==="object"&&item.locked?"Vinculada":"Remover"}</button></div>`).join("")||"<p>Nenhuma condição ativa.</p>"}</div>`);
    document.getElementById("cinematicPlayerAddCondition")?.addEventListener("click",()=>{openTablePanel("ESTADO","Adicionar condição",`<div class="table-panel-list">${ENEMY_CONDITION_CATALOG.map(item=>`<button type="button" class="table-panel-card cinematic-player-condition-choice" data-condition="${esc(item.id)}" style="width:100%;text-align:left"><h3>${esc(item.icon||"")} ${esc(item.name)}</h3><p>${esc(item.description||"")}</p></button>`).join("")}</div>`);document.querySelectorAll(".cinematic-player-condition-choice").forEach(button=>button.onclick=()=>{const definition=ENEMY_CONDITION_CATALOG.find(item=>item.id===button.dataset.condition);if(!definition)return;if(["protetor","protegido"].includes(definition.id)){chooseProtection(character,"player",definition.id);return;}appendTableCondition(character,definition);saveDamagedCharacter(character);openCinematicPlayerConditions(character);renderHud()})});
    document.querySelectorAll(".cinematic-player-remove-condition").forEach(button=>button.onclick=()=>{const condition=character.conditions[Number(button.dataset.index)];if(typeof condition==="object"&&condition.locked)return;unlinkProtection(condition);character.conditions.splice(Number(button.dataset.index),1);saveDamagedCharacter(character);openCinematicPlayerConditions(character);renderHud()});
}
function rollCinematicPlayer(index,type){
    rollQuickAttack(index,type);
    refreshCurrentTableCharacter?.();
    renderHud();
    if(type!=="attack"&&type!=="damage")return;
    refreshCurrentTableCampaign();
    const message=[...(currentTableCampaign?.chatMessages||[])].reverse().find(item=>item.type==="roll"&&item.rollKind===type&&Number(item.attackIndex)===Number(index)&&item.applied!==true);
    if(message){if(type==="attack")startAttackTargetSelection(message.id);else startDamageTargetSelection(message.id)}
}
function splitLegacyQuickFormula(formula){
    const source=String(formula||"").trim(),dice=(source.match(/\d*d\d+/gi)||[]).map(value=>value.replace(/^d/i,"1d")),hasBody=/\b(?:corpo|for|vig)\b/i.test(source),withoutDice=source.replace(/\d*d\d+/gi," ").replace(/\b(?:corpo|foco|nexo|for|agi|int|vig|pre)\b/gi," "),numbers=withoutDice.match(/[+-]?\s*\d+(?:\.\d+)?/g)||[],flat=numbers.reduce((sum,value)=>sum+(Number(String(value).replace(/\s/g,""))||0),0);
    return{dice:dice.join(" + ")||"1d12",attribute:hasBody?"corpo":"corpo",ability:flat,assimilation:0};
}
function quickAttackAttribute(attack){
    const skill=String(attack?.skill||attack?.skillName||"Luta").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    return skill==="pontaria"?"foco":"corpo";
}
function quickAttackPositions(attack){
    const saved=Array.isArray(attack?.targetPositions)?attack.targetPositions.map(Number).filter(value=>value>=1&&value<=6):[];
    if(saved.length)return [...new Set(saved)].sort((a,b)=>a-b);
    return quickAttackAttribute(attack)==="foco"?[1,2,3,4,5,6]:[1,2];
}
function rangeToPositions(value,fallback=[]){
    if(Array.isArray(value))return [...new Set(value.map(Number).filter(position=>position>=1&&position<=6))].sort((a,b)=>a-b);
    const numbers=String(value||"").match(/\d+/g)?.map(Number).filter(position=>position>=1&&position<=6)||[];
    if(numbers.length===2&&/[–-]/.test(String(value))){const result=[];for(let position=Math.min(...numbers);position<=Math.max(...numbers);position++)result.push(position);return result}
    return numbers.length?[...new Set(numbers)].sort((a,b)=>a-b):fallback;
}
function positionsToRange(positions){const list=rangeToPositions(positions);if(!list.length)return"";const sequential=list.every((value,index)=>index===0||value===list[index-1]+1);return sequential&&list.length>1?`${list[0]}–${list.at(-1)}`:list.join(", ")}
function ensureQuickFormulaParts(attack){
    attack.formulaParts=attack.formulaParts&&typeof attack.formulaParts==="object"?attack.formulaParts:{};
    attack.formulaParts.attack={...splitLegacyQuickFormula(attack.roll||attack.attack||"1d12"),...(attack.formulaParts.attack||{})};
    attack.formulaParts.damage={...splitLegacyQuickFormula(attack.damage||attack.dano||"1d4"),...(attack.formulaParts.damage||{})};
    const attribute=quickAttackAttribute(attack);
    attack.formulaParts.attack.attribute=attribute;
    attack.formulaParts.damage.attribute=attribute;
    attack.targetPositions=quickAttackPositions(attack);
    return attack.formulaParts;
}
function composeQuickFormula(part){
    const attribute=String(part?.attribute||"corpo").toLowerCase()==="foco"?"Foco":"Corpo";
    const pieces=[String(part?.dice||"").trim()||"1d12",attribute],ability=Number(part?.ability)||0,assimilation=Number(part?.assimilation)||0;
    if(ability)pieces.push(String(ability));if(assimilation)pieces.push(String(assimilation));return pieces.join(" + ").replace(/\+\s*-/g,"- ");
}
function increaseQuickMainDie(formula,count){return String(formula||"").replace(/(\d*)d(\d+)/i,(match,quantity,sides)=>`${(Number(quantity)||1)+Math.max(0,Number(count)||0)}d${sides}`)}
function stepCinematicMainDie(formula,steps=1){const order=[4,6,8,10,12];return String(formula||"").replace(/(\d*)d(\d+)/i,(match,quantity,sides)=>{const index=order.indexOf(Number(sides));return index<0?match:`${quantity||1}d${order[Math.min(order.length-1,index+Math.max(0,Number(steps)||0))]}`})}
function cinematicHasAbility(character,id){const wanted=cinematicAbilityId(id),list=[character?.abilities,character?.acquiredAbilities,character?.habilidades,character?.systemData?.abilities].find(Array.isArray)||[];return list.some(item=>cinematicAbilityId(typeof item==="string"?item:item?.id||item?.abilityId||item?.name)===wanted)}
function cinematicTrainingDie(character,attack){const wanted=normalizeEnemyAbilityId(attack?.skill||attack?.skillName||"Luta"),skills=Array.isArray(character?.skills)?character.skills:[],skill=skills.find(item=>normalizeEnemyAbilityId(item?.id||item?.name)===wanted),training=String(skill?.training||skill?.treino||"0");return /^1d(?:4|8|12)$/i.test(training)?training.toLowerCase():""}
function includeCinematicTraining(dice,character,attack){const training=cinematicTrainingDie(character,attack),list=String(dice||"").match(/\d*d\d+/gi)||[];return training&&list.length<2?`${dice} + ${training}`:String(dice||"")}
function quickAbilityStateModifier(character,kind,index){
    const combat=currentTableCampaign?.combat||{},advanced=combat.advancedAbilities||{},general=combat.abilityState||{},finalState=combat.finalAbilityState||{};
    let dice=0,bonus=0;
    if(kind==="attack"){
        if(advanced.arriscado?.active&&advanced.arriscado.characterId===character?.id)bonus+=Number(advanced.arriscado.attackBonus)||0;
        if(general.nextAttack&&!general.nextAttack.attackConsumed&&(!general.nextAttack.characterId||general.nextAttack.characterId===character?.id)&&(general.nextAttack.attackIndex==null||Number(general.nextAttack.attackIndex)===Number(index)))bonus+=Number(general.nextAttack.attackBonus)||0;
        bonus+=Number(finalState.attackOrders?.[character?.id]?.bonus)||0;
        const assist=combat.npcAssists?.[character?.id];if(assist&&Number(assist.round)===Number(combat.round))bonus+=Number(assist.attackBonus)||0;
    }else if(kind==="damage"){
        if(advanced.executor?.active&&advanced.executor.characterId===character?.id)dice+=Number(advanced.executor.stacks)||0;
        if(advanced.furia?.active&&advanced.furia.characterId===character?.id)dice+=Number(advanced.furia.extraDice)||0;
        if(advanced.demolidor?.active&&advanced.demolidor.characterId===character?.id)dice+=Number(advanced.demolidor.extraDice)||0;
        if(general.nextAttack&&!general.nextAttack.damageConsumed&&(!general.nextAttack.characterId||general.nextAttack.characterId===character?.id)&&(general.nextAttack.attackIndex==null||Number(general.nextAttack.attackIndex)===Number(index)))bonus+=Number(general.nextAttack.damageBonus)||0;
        if(general.pendingDamageBonus&&(!general.pendingDamageBonus.characterId||general.pendingDamageBonus.characterId===character?.id)&&(general.pendingDamageBonus.attackIndex==null||Number(general.pendingDamageBonus.attackIndex)===Number(index)))bonus+=Number(general.pendingDamageBonus.amount)||0;
        const assist=combat.npcAssists?.[character?.id];if(assist&&Number(assist.round)===Number(combat.round))dice+=Number(assist.damageDice)||0;
    }
    return{dice,bonus};
}
function quickFormulaBreakdown(character,index,kind){
    const attack=[character?.attacks,character?.quickAttacks,character?.ataquesRapidos].find(Array.isArray)?.[index];if(!attack)return null;
    const part=ensureQuickFormulaParts(attack)[kind],blood=window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.attackModifierSummary?.(character,index)?.[kind]||{},bridge=window.ECO_COMBAT_FORMULAS?.previewModifiers?.(character,index,kind)||{},abilities=quickAbilityStateModifier(character,kind,index),attribute=quickAttackAttribute(attack),attributeValue=window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.effectiveAttribute?.(character,attribute)??(Number(character?.attributes?.[attribute]??character?.[attribute])||0),skill=normalizeEnemyAbilityId(attack.skill||attack.skillName||"Luta");
    let dice=increaseQuickMainDie(part.dice,(Number(blood.dice)||0)+(Number(bridge.dice)||0)+(Number(abilities.dice)||0));
    if(kind==="attack")dice=includeCinematicTraining(dice,character,attack);
    if(kind==="damage"&&skill==="luta"&&cinematicHasAbility(character,"golpe-pesado"))dice=stepCinematicMainDie(dice,1);
    let ability=(Number(part.ability)||0)+(Number(bridge.bonus)||0)+(Number(abilities.bonus)||0);
    if(kind==="attack"&&skill==="pontaria"&&cinematicHasAbility(character,"disparo-surpresa"))ability+=5;
    if(kind==="damage"&&skill==="pontaria"&&cinematicHasAbility(character,"tiro-certeiro"))ability+=Number(attributeValue)||0;
    return{dice,attribute,attributeValue:Number(attributeValue)||0,ability,assimilation:(Number(part.assimilation)||0)+(Number(blood.bonus)||0),extraFormulas:bridge.formulas||[]};
}
function quickFormulaSummary(character,index,kind){const part=quickFormulaBreakdown(character,index,kind);if(!part)return"";const extras=part.extraFormulas.length?` + ${part.extraFormulas.join(" + ")}`:"",attributeCode=part.attribute==="foco"?"F":"C";return`F1 ${part.dice}${extras} | F2 ${attributeCode}(${part.attributeValue}) + H(${part.ability}) + A(${part.assimilation})`}
function openQuickAttackEditor(character,index){
    window.ECO_TABLE_INVENTORY?.syncAttack?.(character,index);
    character.attacks=Array.isArray(character.attacks)?character.attacks:structuredClone([character.quickAttacks,character.ataquesRapidos].find(Array.isArray)||[]);const attack=character.attacks[index]||{id:`attack_${Date.now()}`,name:index===3?"Cura rápida":`Ataque ${index+1}`,roll:"1d12 + Corpo",damage:"",skill:index===3?"Medicina":"Luta"},healing=index===3;
    const rawRoll=String(attack.roll||attack.attack||""),rawEffect=String(attack.damage||attack.healing||""),shownRoll=resolvedCharacterFormula(rawRoll,character),shownEffect=resolvedCharacterFormula(rawEffect,character);
    const selectedSkill=String(attack.skill||attack.skillName||(healing?"Medicina":"Luta")).toLowerCase(),selectedType=String(attack.damageType||attack.type||"impacto").toLowerCase();
    const skillField=healing?`<input id="cinematicAttackSkill" value="${esc(attack.skill||attack.skillName||"Medicina")}">`:`<select id="cinematicAttackSkill"><option value="Luta" ${selectedSkill==="luta"?"selected":""}>Luta</option><option value="Pontaria" ${selectedSkill==="pontaria"?"selected":""}>Pontaria</option></select>`;
    const damageTypes=[["perfuracao","Perfuração"],["impacto","Impacto"],["balistico","Balístico"],["fogo","Fogo"],["corte","Corte"],["energia","Energia"],["sangue","Sangue"],["morte","Morte"],["conhecimento","Conhecimento"],["medo","Medo"]];
    const parts=healing?null:ensureQuickFormulaParts(attack),effectiveAttack=healing?null:quickFormulaBreakdown(character,index,"attack"),effectiveDamage=healing?null:quickFormulaBreakdown(character,index,"damage"),attributeLabel=quickAttackAttribute(attack)==="foco"?"Foco":"Corpo",positions=healing?[]:quickAttackPositions(attack),linked=Boolean(attack.linkedWeaponId),formulaFields=healing?`<label>Teste<input id="cinematicAttackRoll" value="${esc(shownRoll)}" data-source-formula="${esc(rawRoll)}"></label><label>Fórmula de cura<input id="cinematicAttackDamage" value="${esc(shownEffect)}" data-source-formula="${esc(rawEffect)}"></label>`:`<section class="quick-formula-editor"><h3>Ataque</h3><label>Fórmula 1 — Dados efetivos<input value="${esc(effectiveAttack?.dice||parts.attack.dice)}" readonly></label><label>Dados base<input id="quickAttackDice" value="${esc(parts.attack.dice)}" placeholder="1d12 + 1d8" ${linked?"readonly":""}></label><h4>Fórmula 2 — Bônus</h4><div class="quick-bonus-grid"><label><span class="quick-attribute-label">${attributeLabel}</span><input value="Automático" disabled></label><label>Habilidade<input id="quickAttackAbility" type="number" value="${Number(effectiveAttack?.ability??parts.attack.ability)||0}" ${linked?"readonly":""}></label><label>Assimilação<input value="${Number(effectiveAttack?.assimilation)||0}" readonly></label></div><h3>Dano</h3><label>Fórmula 1 — Dados efetivos<input value="${esc(effectiveDamage?.dice||parts.damage.dice)}" readonly></label><label>Dados base<input id="quickDamageDice" value="${esc(parts.damage.dice)}" placeholder="1d8 + 1d6" ${linked?"readonly":""}></label><h4>Fórmula 2 — Bônus</h4><div class="quick-bonus-grid"><label><span class="quick-attribute-label">${attributeLabel}</span><input value="Automático" disabled></label><label>Habilidade<input id="quickDamageAbility" type="number" value="${Number(effectiveDamage?.ability??parts.damage.ability)||0}" ${linked?"readonly":""}></label><label>Assimilação<input value="${Number(effectiveDamage?.assimilation)||0}" readonly></label></div><h3>Distância — posições de alvo</h3><div class="quick-position-grid">${[1,2,3,4,5,6].map(position=>`<label><input type="checkbox" name="quickTargetPosition" value="${position}" ${positions.includes(position)?"checked":""} ${linked?"disabled":""}>${position}</label>`).join("")}</div><p>${linked?"Os dados base e a distância vêm do item vinculado. Bônus temporários aparecem nos campos efetivos.":"O primeiro dado é o principal. Os demais são dados secundários."}</p></section>`;
    openTablePanel(healing?"CURA":"ATAQUE RÁPIDO",attack.name||`Ataque ${index+1}`,`<div class="cinematic-attack-editor"><label>Nome<input id="cinematicAttackName" value="${esc(attack.name||"")}"></label><label>Perícia${skillField}</label>${formulaFields}${healing?"":`<label>Margem de crítico<input id="quickCriticalMargin" type="number" min="0" max="10" value="${Math.max(0,Number(attack.criticalMargin)||0)}"></label><small>0: crítico no 12 • 1: 11–12 • 2: 10–12</small><label>Tipo de dano<select id="cinematicAttackType">${damageTypes.map(([value,label])=>`<option value="${value}" ${selectedType===value?"selected":""}>${label}</option>`).join("")}</select></label>`}<button id="saveCinematicAttack" class="primary-button full-button">Salvar ataque</button></div>`);
    if(!healing){const baseMargin=Math.max(0,Number(attack.criticalMargin)||0),specialist=selectedSkill==="luta"&&cinematicHasAbility(character,"especialista-em-criticos")?1:0,effective=baseMargin+specialist,info=document.createElement("div");info.className="table-panel-card";info.id="quickCriticalEffective";info.innerHTML=`<strong>Margem efetiva: ${effective}</strong><p>Crítico com ${Math.max(2,12-effective)}–12 no dado principal${specialist?" • Especialista em Críticos +1":""}.</p>`;document.getElementById("quickCriticalMargin")?.closest("label")?.after(info)}
    document.getElementById("cinematicAttackSkill")?.addEventListener("change",event=>{const label=String(event.target.value).toLowerCase()==="pontaria"?"Foco":"Corpo";document.querySelectorAll(".quick-attribute-label").forEach(element=>element.textContent=label)});
    document.getElementById("quickCriticalMargin")?.addEventListener("change",event=>{attack.criticalMargin=Math.max(0,Math.min(10,Number(event.target.value)||0));});
    document.getElementById("saveCinematicAttack")?.addEventListener("click",()=>{let updated={...attack,id:attack.id||`attack_${Date.now()}`,name:document.getElementById("cinematicAttackName")?.value.trim()||attack.name,skill:document.getElementById("cinematicAttackSkill")?.value.trim()||(healing?"Medicina":"Luta")};if(healing){const rollInput=document.getElementById("cinematicAttackRoll"),effectInput=document.getElementById("cinematicAttackDamage"),rollValue=rollInput?.value.trim()||"1d12",effectValue=effectInput?.value.trim()||"";updated.roll=rollValue===shownRoll?rawRoll||rollValue:rollValue;updated.damage=effectValue===shownEffect?rawEffect:effectValue;updated.healing=updated.damage}else if(!linked){const attribute=quickAttackAttribute(updated);updated.formulaParts={attack:{dice:document.getElementById("quickAttackDice")?.value.trim()||"1d12",attribute,ability:Number(document.getElementById("quickAttackAbility")?.value)||0,assimilation:Number(parts.attack.assimilation)||0},damage:{dice:document.getElementById("quickDamageDice")?.value.trim()||"1d4",attribute,ability:Number(document.getElementById("quickDamageAbility")?.value)||0,assimilation:Number(parts.damage.assimilation)||0}};updated.targetPositions=[...document.querySelectorAll('input[name="quickTargetPosition"]:checked')].map(input=>Number(input.value)).filter(Boolean);if(!updated.targetPositions.length){addSystemChatMessage("Escolha ao menos uma posição de alvo para este ataque.");return}updated.roll=composeQuickFormula(updated.formulaParts.attack);updated.damage=composeQuickFormula(updated.formulaParts.damage);updated.damageType=document.getElementById("cinematicAttackType")?.value.trim()||""}character.attacks[index]=updated;character.quickAttacks=character.attacks;character.ataquesRapidos=character.attacks;persistCinematicCharacter(character);closeCurrentPanel();});
}
const CINEMATIC_INVENTORY_CATALOG={
    "Corpo a corpo":{"Desarmado":{kind:"melee",damage:"1d4 + Corpo",type:"Impacto",ep:0,noSpace:true,skill:"Luta"},"Faca":{kind:"melee",damage:"1d4 + Corpo",type:"Corte",ep:1},"Adaga":{kind:"melee",damage:"1d6 + Corpo",type:"Corte",ep:1},"Taco":{kind:"melee",damage:"1d6 + Corpo",type:"Impacto",ep:2},"Lança":{kind:"melee",damage:"1d6 + Corpo",type:"Perfuração",ep:2},"Marreta":{kind:"melee",damage:"2d8 + Corpo",type:"Impacto",ep:3},"Bastão":{kind:"melee",damage:"1d6 + Corpo",type:"Impacto",ep:2},"Nunchaku":{kind:"melee",damage:"1d6 + Corpo",type:"Impacto",ep:2},"Machadinha":{kind:"melee",damage:"1d6 + Corpo",type:"Corte",ep:2},"Machado":{kind:"melee",damage:"1d8 + Corpo",type:"Corte",ep:3},"Espada":{kind:"melee",damage:"1d10 + Corpo",type:"Corte",ep:3},"Maça":{kind:"melee",damage:"2d6 + Corpo",type:"Impacto",ep:2},"Florete":{kind:"melee",damage:"1d6 + Corpo",type:"Corte",ep:2},"Katana":{kind:"melee",damage:"1d10 + Corpo",type:"Corte",ep:3},"Acha":{kind:"melee",damage:"1d12 + Corpo",type:"Corte",ep:3},"Gadanho":{kind:"melee",damage:"2d4 + Corpo",type:"Corte",ep:2},"Motosserra":{kind:"melee",damage:"3d6 + Corpo",type:"Corte",ep:3},"Montante":{kind:"melee",damage:"2d8 + Corpo",type:"Corte",ep:2},"Corrente":{kind:"melee",damage:"1d8 + Corpo",type:"Impacto",ep:1}},
    "À distância":{"Arco curto":{kind:"ranged",damage:"1d6 + 1",type:"Perfuração",ep:2},"Arco composto":{kind:"ranged",damage:"1d8 + 2",type:"Perfuração",ep:3},"Arco refinado":{kind:"ranged",damage:"1d10 + 2",type:"Perfuração",ep:4},"Besta":{kind:"ranged",damage:"1d6 + 2",type:"Perfuração",ep:2},"Besta refinada":{kind:"ranged",damage:"1d8 + 3",type:"Perfuração",ep:3},"Pistola":{kind:"ranged",damage:"1d8",type:"Balístico",ep:2},"Revólver":{kind:"ranged",damage:"1d8 + 2",type:"Balístico",ep:2},"Fuzil de caça":{kind:"ranged",damage:"2d8",type:"Balístico",ep:3},"Submetralhadora":{kind:"ranged",damage:"2d6",type:"Balístico",ep:3},"Espingarda":{kind:"ranged",damage:"4d6",type:"Balístico",ep:4},"Fuzil de assalto":{kind:"ranged",damage:"2d8",type:"Balístico",ep:4},"Fuzil de precisão":{kind:"ranged",damage:"2d10",type:"Balístico",ep:4},"Metralhadora":{kind:"ranged",damage:"2d12",type:"Balístico",ep:4},"Lança-chamas":{kind:"ranged",damage:"6d6",type:"Fogo",ep:5},"Bazuca":{kind:"ranged",damage:"10d8",type:"Fogo",ep:5}},
    "Defensivos":{"Proteção Leve":{kind:"defense",defense:3,ep:2},"Proteção Pesada":{kind:"defense",defense:5,ep:4},"Escudo":{kind:"defense",defense:2,ep:2},"Escudo Grande":{kind:"defense",defense:4,ep:3}},
    "Itens gerais":{"Vestimenta":{kind:"general",description:"+2 em uma perícia permitida",ep:1},"Soqueira":{kind:"general",description:"+2 em dano desarmado",ep:.5},"Kit Médico":{kind:"general",description:"Auxilia Medicina e cura",ep:2,uses:5,maxUses:5},"Kit de Reparos":{kind:"general",description:"Restaura durabilidade",ep:2,uses:5,maxUses:5},"Cicatrizante":{kind:"general",description:"Restaura 2d6 + 2 PV",ep:1,uses:1,maxUses:1},"Binóculos":{kind:"general",description:"+3 em Percepção",ep:1},"Pé de Cabra":{kind:"general",description:"+3 para arrombar portas",ep:1},"Mochila":{kind:"general",description:"+4 EP",ep:0},"Bolsa":{kind:"general",description:"+2 EP",ep:0}},
    "Consumíveis":{"Lanchinho":{kind:"food",description:"Recupera 3 PV e 1 PM",healPV:3,healPM:1,ep:.5},"Lanche":{kind:"food",description:"Recupera 5 PV e 2 PM",healPV:5,healPM:2,ep:1},"Marmita":{kind:"food",description:"Recupera 7 PV e 3 PM",healPV:7,healPM:3,ep:2},"Banquete":{kind:"food",description:"Recupera 10 PV e 4 PM",healPV:10,healPM:4,ep:3}}
};
const CINEMATIC_WEAPON_RULES={
    "Desarmado":{critical:"x2",range:"1–2"},"Faca":{critical:"x2",range:"1–2"},"Adaga":{critical:"x2",range:"1–2"},"Taco":{critical:"x2",range:"1–2"},"Lança":{critical:"x2",range:"1–3"},"Marreta":{critical:"x3",range:"1–2"},"Bastão":{critical:"x2",range:"1–2"},"Nunchaku":{critical:"x2",range:"1–2"},"Machadinha":{critical:"x3",range:"1–2"},"Machado":{critical:"x3",range:"1–2"},"Espada":{critical:"x2",range:"1–2"},"Maça":{critical:"x2",range:"1–2"},"Florete":{critical:"x3",range:"1–2"},"Katana":{critical:"x2",range:"1–2"},"Acha":{critical:"x2",range:"1–2"},"Gadanho":{critical:"x4",range:"1–2"},"Motosserra":{critical:"x3",range:"1–2"},"Montante":{critical:"x2",range:"1–2"},"Corrente":{critical:"x2",range:"1–3"},
    "Arco curto":{critical:"x2",range:"1–4"},"Arco composto":{critical:"x2",range:"1–5"},"Arco refinado":{critical:"x3",range:"1–6"},"Besta":{critical:"x2",range:"1–4"},"Besta refinada":{critical:"x2",range:"1–5"},"Pistola":{critical:"x3",range:"1–5"},"Revólver":{critical:"x3",range:"1–4"},"Fuzil de caça":{critical:"x2",range:"1–5"},"Submetralhadora":{critical:"x2",range:"1–4"},"Espingarda":{critical:"x3",range:"1–3"},"Fuzil de assalto":{critical:"x3",range:"1–5"},"Fuzil de precisão":{critical:"x3",range:"1–6"},"Metralhadora":{critical:"x3",range:"1–5"},"Lança-chamas":{critical:"x2",range:"1–3"},"Bazuca":{critical:"x2",range:"1–6"}
};
const CINEMATIC_MELEE_MODS={"Certeira":"+2 Ataque","Cruel":"+2 Dano","Discreta":"+3 Ocultar","Perigosa":"+1 Margem de crítico","Eletrificada":"+1d6 Energia","Espinhosa":"+1d4 Perfuração","Resistente":"+3 Durabilidade","Pesada":"+2 dados de dano / +1 PA","Perfurante":"Ignora 5 RD"};
const CINEMATIC_RANGED_MODS={"Alongada":"+2 Ataque","Calibre Grosso":"+1 dado de dano","Pente Rápido":"Anula Fardo","Discreta":"+3 Ocultar","Mira Laser":"+1 Margem de crítico","Mira Telescópica":"+1 posição de alcance","Visão de Calor":"Ignora camuflagem","Silenciador":"Remove penalidade de Discreto","Explosiva":"+2d6 no primeiro disparo","Letal":"+1 multiplicador crítico"};
function cinematicItemEP(item){if(item?.noSpace)return 0;let value=Math.max(0,Number(item?.ep??item?.space??item?.weight)||0);if(item?.kind==="defense"){if(item.mods?.includes("Blindada")||item.mods?.includes("Reforçada"))value+=1;if(item.mods?.includes("Discreta"))value=Math.max(0,value-1)}return value}
function cinematicInventoryCapacity(character){const corpo=(window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.effectiveAttribute?.(character,"corpo")??Number(character?.attributes?.corpo??character?.corpo))||0,items=Array.isArray(character?.inventory)?character.inventory:[],bonus=items.reduce((sum,item)=>sum+(item.equipped&&item.name==="Mochila"?4:item.equipped&&item.name==="Bolsa"?2:0),0);return Math.max(5,5+(Number(corpo)||0)*2+bonus)}
function cinematicInventoryUsed(character){return(Array.isArray(character?.inventory)?character.inventory:[]).reduce((sum,item)=>sum+cinematicItemEP(item),0)}
function cinematicWeaponPositions(item){let positions=rangeToPositions(item?.targetPositions||item?.range,item?.kind==="ranged"?[1,2,3,4,5,6]:[1,2]);if(item?.mods?.includes("Mira Telescópica")){const maximum=Math.min(6,Math.max(...positions,0)+1);for(let position=1;position<=maximum;position++)if(!positions.includes(position))positions.push(position)}return positions.sort((a,b)=>a-b)}
function cinematicWeaponStats(item){
    const mods=Array.isArray(item?.mods)?item.mods:[],parsed=splitLegacyQuickFormula(item?.damage||"1d4"),attackBonus=(mods.includes("Certeira")||mods.includes("Alongada"))?2:0;
    let dice=parsed.dice,damageBonus=Number(parsed.ability)||0;
    if(mods.includes("Calibre Grosso"))dice=increaseQuickMainDie(dice,1);if(mods.includes("Pesada"))dice=increaseQuickMainDie(dice,2);if(mods.includes("Cruel"))damageBonus+=2;
    if(mods.includes("Eletrificada"))dice+=` + 1d6`;if(mods.includes("Espinhosa"))dice+=` + 1d4`;if(mods.includes("Explosiva"))dice+=` + 2d6`;
    const criticalBonus=(mods.includes("Perigosa")||mods.includes("Mira Laser"))?1:0,criticalMultiplier=(Number(String(item?.critical||"x2").replace(/\D/g,""))||2)+(mods.includes("Letal")?1:0);
    return{dice,attackBonus,damageBonus,criticalOn:Math.max(2,12-criticalBonus),criticalMultiplier,ignoreRD:mods.includes("Perfurante")?5:0,extraPA:mods.includes("Pesada")?1:0,targetPositions:cinematicWeaponPositions(item)};
}
function syncLinkedCinematicAttack(character,index){
    const attacks=[character?.attacks,character?.quickAttacks,character?.ataquesRapidos].find(Array.isArray),attack=attacks?.[index];if(!attack?.linkedWeaponId)return attack||null;
    const item=(character.inventory||[]).find(entry=>String(entry.id)===String(attack.linkedWeaponId));if(!item){delete attack.linkedWeaponId;delete attack.weaponId;return attack}
    const stats=cinematicWeaponStats(item),skill=item.kind==="ranged"?"Pontaria":"Luta",attribute=item.kind==="ranged"?"foco":"corpo";
    attack.name=item.name||attack.name;attack.skill=skill;attack.damageType=String(item.damageType||item.type||"impacto").toLowerCase();attack.targetPositions=stats.targetPositions;attack.weaponMods=[...(item.mods||[])];attack.criticalOn=stats.criticalOn;attack.criticalMultiplier=stats.criticalMultiplier;attack.ignoreRD=stats.ignoreRD;attack.extraPA=stats.extraPA;attack.range=positionsToRange(stats.targetPositions);
    attack.formulaParts=attack.formulaParts||{};attack.formulaParts.attack={dice:"1d12",attribute,ability:stats.attackBonus,assimilation:Number(attack.formulaParts.attack?.assimilation)||0};attack.formulaParts.damage={dice:stats.dice,attribute,ability:stats.damageBonus,assimilation:Number(attack.formulaParts.damage?.assimilation)||0};attack.roll=composeQuickFormula(attack.formulaParts.attack);attack.damage=composeQuickFormula(attack.formulaParts.damage);return attack;
}
function linkCinematicWeapon(character,index,item){character.attacks=Array.isArray(character.attacks)?character.attacks:structuredClone([character.quickAttacks,character.ataquesRapidos].find(Array.isArray)||[]);character.attacks[index]=character.attacks[index]||{id:`attack_${Date.now()}`,name:`Ataque ${index+1}`};character.attacks[index].linkedWeaponId=item.id;character.attacks[index].weaponId=item.id;syncLinkedCinematicAttack(character,index);character.quickAttacks=character.attacks;character.ataquesRapidos=character.attacks;persistCinematicCharacter(character)}
function openCinematicWeaponLinker(character,index){const weapons=(character.inventory||[]).filter(item=>item.kind==="melee"||item.kind==="ranged");openTablePanel("ATAQUE RÁPIDO",`Linkar item • Ataque ${index+1}`,`<div class="table-panel-list">${weapons.map(item=>{const stats=cinematicWeaponStats(item);return`<button class="table-panel-card cinematic-link-weapon" data-item-id="${esc(item.id)}" style="width:100%;text-align:left"><h3>${esc(item.name)}</h3><p>${esc(stats.dice)} • ${item.kind==="ranged"?"Pontaria / Foco":"Luta / Corpo"} • posições ${esc(positionsToRange(stats.targetPositions))}</p></button>`}).join("")||"<p>Adicione uma arma ao inventário primeiro.</p>"}</div>${character.attacks?.[index]?.linkedWeaponId?'<button id="cinematicUnlinkWeapon" class="secondary-button full-button">Desvincular item</button>':""}`);document.querySelectorAll(".cinematic-link-weapon").forEach(button=>button.onclick=()=>{const item=weapons.find(entry=>String(entry.id)===String(button.dataset.itemId));if(item)linkCinematicWeapon(character,index,item)});document.getElementById("cinematicUnlinkWeapon")?.addEventListener("click",()=>{delete character.attacks[index].linkedWeaponId;delete character.attacks[index].weaponId;persistCinematicCharacter(character)})}
function cinematicModsEditor(item){const catalog=item.kind==="ranged"?CINEMATIC_RANGED_MODS:CINEMATIC_MELEE_MODS;return`<div class="cinematic-item-mods">${Object.entries(catalog).map(([name,effect])=>`<label><input type="checkbox" name="cinematicItemMod" value="${esc(name)}" ${(item.mods||[]).includes(name)?"checked":""}><span><strong>${esc(name)}</strong><small>${esc(effect)}</small></span></label>`).join("")}</div>`}
function openCinematicItemEditor(character,item){
    const weapon=item.kind==="melee"||item.kind==="ranged",positions=weapon?cinematicWeaponPositions(item):[];
    openTablePanel("INVENTÁRIO",`Editar • ${item.name}`,`<div class="cinematic-item-editor"><label>Nome<input id="cinematicItemName" value="${esc(item.name||"")}"></label><label>EP ocupados<input id="cinematicItemEP" type="number" min="0" step="0.5" value="${cinematicItemEP(item)}" ${item.noSpace?"disabled":""}></label>${weapon?`<label>Dano inicial<input id="cinematicItemDamage" value="${esc(item.damage||"1d4")}"></label><label>Tipo de dano<select id="cinematicItemDamageType">${[["impacto","Impacto"],["corte","Corte"],["perfuracao","Perfuração"],["balistico","Balístico"],["fogo","Fogo"],["energia","Energia"],["sangue","Sangue"],["morte","Morte"],["conhecimento","Conhecimento"],["medo","Medo"]].map(([value,label])=>`<option value="${value}" ${String(item.damageType||item.type).toLowerCase()===value?"selected":""}>${label}</option>`).join("")}</select></label><label>Crítico<input id="cinematicItemCritical" value="${esc(item.critical||"x2")}"></label><h3>Distância</h3><div class="quick-position-grid">${[1,2,3,4,5,6].map(position=>`<label><input type="checkbox" name="cinematicItemPosition" value="${position}" ${positions.includes(position)?"checked":""}>${position}</label>`).join("")}</div><h3>Modificações</h3>${cinematicModsEditor(item)}`:`<label>Descrição<textarea id="cinematicItemDescription">${esc(item.description||"")}</textarea></label>`}<button id="saveCinematicItem" class="primary-button full-button">Salvar item</button></div>`);
    document.getElementById("saveCinematicItem")?.addEventListener("click",()=>{const oldEP=cinematicItemEP(item);item.name=document.getElementById("cinematicItemName")?.value.trim()||item.name;if(!item.noSpace)item.ep=Math.max(0,Number(document.getElementById("cinematicItemEP")?.value)||0);if(weapon){item.damage=document.getElementById("cinematicItemDamage")?.value.trim()||"1d4";item.damageType=document.getElementById("cinematicItemDamageType")?.value||"impacto";item.type=item.damageType;item.critical=document.getElementById("cinematicItemCritical")?.value.trim()||"x2";item.targetPositions=[...document.querySelectorAll('input[name="cinematicItemPosition"]:checked')].map(input=>Number(input.value));if(!item.targetPositions.length){addSystemChatMessage("Escolha ao menos uma posição de distância.");return}item.range=positionsToRange(item.targetPositions);item.mods=[...document.querySelectorAll('input[name="cinematicItemMod"]:checked')].map(input=>input.value)}else item.description=document.getElementById("cinematicItemDescription")?.value.trim()||"";if(cinematicInventoryUsed(character)>cinematicInventoryCapacity(character)){item.ep=oldEP;addSystemChatMessage("O item ultrapassaria o limite de EP do personagem.");return}(character.attacks||[]).forEach((attack,index)=>{if(String(attack.linkedWeaponId)===String(item.id))syncLinkedCinematicAttack(character,index)});persistCinematicCharacter(character);openCinematicInventory(character)});
}
function openCinematicInventoryPicker(character){openTablePanel("INVENTÁRIO","Adicionar item",`<div class="table-panel-list">${Object.entries(CINEMATIC_INVENTORY_CATALOG).map(([group,items])=>`<section class="table-panel-section"><h3 class="table-panel-section-title">${esc(group)}</h3>${Object.entries(items).map(([name,item])=>`<button class="table-panel-card cinematic-pick-item" data-group="${esc(group)}" data-name="${esc(name)}" style="width:100%;text-align:left"><h3>${esc(name)}</h3><p>${esc(item.damage?resolvedCharacterFormula(item.damage,character):item.description||`${item.defense||0} Defesa`)}${item.noSpace?" • 0 EP":` • ${item.ep||0} EP`}</p></button>`).join("")}</section>`).join("")}</div>`);document.querySelectorAll(".cinematic-pick-item").forEach(button=>button.onclick=()=>{const base=CINEMATIC_INVENTORY_CATALOG[button.dataset.group]?.[button.dataset.name];if(!base)return;character.inventory=Array.isArray(character.inventory)?character.inventory:[];if(base.noSpace&&character.inventory.some(item=>String(item.name).toLowerCase()===button.dataset.name.toLowerCase())){addSystemChatMessage(`${button.dataset.name} já está no inventário.`);return}const rules=CINEMATIC_WEAPON_RULES[button.dataset.name]||{},item={id:`item_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,name:button.dataset.name,mods:[],equipped:false,...structuredClone(base),...rules};item.damageType=String(item.type||item.damageType||"impacto").toLowerCase();item.targetPositions=rangeToPositions(item.range,item.kind==="ranged"?[1,2,3,4,5,6]:[1,2]);if(cinematicInventoryUsed(character)+cinematicItemEP(item)>cinematicInventoryCapacity(character)){addSystemChatMessage(`Espaço insuficiente: ${button.dataset.name} ultrapassaria o limite de EP.`);return}character.inventory.push(item);persistCinematicCharacter(character,{rerender:false});openCinematicInventory(character)})}
function openCinematicInventory(character){const items=Array.isArray(character.inventory)?character.inventory:[],used=cinematicInventoryUsed(character),capacity=cinematicInventoryCapacity(character);openTablePanel("INVENTÁRIO",character.name||"Personagem",`<div class="cinematic-ep-bar"><strong>EP ${used} / ${capacity}</strong><span>5 + Corpo × 2${capacity>5+(Number(character.attributes?.corpo??character.corpo)||0)*2?" + itens":""}</span><progress max="${capacity}" value="${Math.min(used,capacity)}"></progress></div><button id="cinematicAddItem" class="primary-button full-button">＋ Adicionar item</button><div class="table-panel-list">${items.map((item,index)=>{const weapon=item.kind==="melee"||item.kind==="ranged",stats=weapon?cinematicWeaponStats(item):null;return`<div class="table-panel-card cinematic-inventory-item" data-index="${index}" title="Clique duas vezes para editar"><h3>${esc(item.name||"Item")}</h3><p>${weapon?`${esc(stats.dice)} • ${esc(String(item.damageType||item.type||"Impacto"))} • posições ${esc(positionsToRange(stats.targetPositions))}`:esc(item.description||item.type||"")}${item.noSpace?" • Sem espaço":` • ${cinematicItemEP(item)} EP`}</p><div class="cinematic-inventory-actions">${["Mochila","Bolsa"].includes(item.name)?`<button class="secondary-button cinematic-equip-item" data-index="${index}">${item.equipped?"Desequipar":"Equipar"}</button>`:""}<button class="secondary-button cinematic-edit-item" data-index="${index}">Editar</button><button class="secondary-button cinematic-remove-item" data-index="${index}">Remover</button></div></div>`}).join("")||"<div class='editor-empty-state'><p>Nenhum item no inventário.</p></div>"}</div>`);document.getElementById("cinematicAddItem")?.addEventListener("click",()=>openCinematicInventoryPicker(character));document.querySelectorAll(".cinematic-inventory-item").forEach(card=>card.ondblclick=event=>{if(event.target.closest("button"))return;openCinematicItemEditor(character,items[Number(card.dataset.index)])});document.querySelectorAll(".cinematic-edit-item").forEach(button=>button.onclick=()=>openCinematicItemEditor(character,items[Number(button.dataset.index)]));document.querySelectorAll(".cinematic-equip-item").forEach(button=>button.onclick=()=>{items[Number(button.dataset.index)].equipped=!items[Number(button.dataset.index)].equipped;persistCinematicCharacter(character,{rerender:false});openCinematicInventory(character)});document.querySelectorAll(".cinematic-remove-item").forEach(button=>button.onclick=()=>{const removed=items[Number(button.dataset.index)];character.inventory.splice(Number(button.dataset.index),1);(character.attacks||[]).forEach(attack=>{if(String(attack.linkedWeaponId)===String(removed.id)){delete attack.linkedWeaponId;delete attack.weaponId}});persistCinematicCharacter(character,{rerender:false});openCinematicInventory(character)})}
window.ECO_TABLE_INVENTORY={capacity:cinematicInventoryCapacity,used:cinematicInventoryUsed,weaponStats:cinematicWeaponStats,syncAttack:syncLinkedCinematicAttack,openLinker:openCinematicWeaponLinker};
function playerHud(model,masterViewing=false){
    if(window.ECO_SHEET_V3)return window.ECO_SHEET_V3.playerHud(model,masterViewing);
    repairCharacterTorso(model);
    const status=model.status||{},pmNow=resource(model,"pmAtual",model.pm),pmMax=resource(model,"pmMax",model.pm),paNow=resource(model,"paAtual",model.pa),paMax=resource(model,"paMax",model.paMax??model.pa);
    const entries=Array.isArray(model.attacks)?model.attacks:([model.quickAttacks,model.ataquesRapidos].find(Array.isArray)||[]),attacks=entries.slice(0,3),healing=entries[3];
    attacks.forEach((attack,index)=>{if(attack)syncLinkedCinematicAttack(model,index)});
    const quick=`<div class="hud-quick-attacks">${[0,1,2].map(index=>{const attack=attacks[index];return `<div class="hud-quick-card" data-edit-quick="${index}" title="Clique duas vezes ou use ✎ para editar"><button class="hud-edit-quick" data-edit-quick-button="${index}" aria-label="Editar ataque">✎</button><strong>${esc(attack?.name||`Ataque ${index+1}`)}</strong>${attack?.linkedWeaponId?'<span class="hud-linked-weapon">VINCULADO</span>':""}<div>${attack?`<button data-quick="${index}" data-roll="attack">Ataque</button><button data-quick="${index}" data-roll="damage">Dano</button>`:"<small>Vazio</small>"}</div><button class="hud-link-quick" data-link-quick="${index}">${attack?.linkedWeaponId?"🔗":"＋ Linkar"}</button></div>`}).join("")}<div class="hud-quick-card hud-healing-card" data-edit-quick="3"><button class="hud-edit-quick" data-edit-quick-button="3" aria-label="Editar cura">✎</button><strong>${esc(healing?.name||"Cura rápida")}</strong><div>${healing?'<button data-quick="3" data-roll="healing-test">Testar</button><button data-quick="3" data-roll="healing">Curar</button>':"<small>Vazio</small>"}</div></div></div>`;
    const pmEditor=`<div class="hud-resource-editor"><span>PM</span>${editableNumber(pmNow,"status.pmAtual")}<b>/</b>${editableNumber(pmMax,"status.pmMax")}</div>`;
    return `<div class="hud-identity"><span>${masterViewing?"FICHA SELECIONADA":"JOGADOR"}</span><strong>${esc(model.name||"Personagem")}</strong>${pmEditor}<small>PA ${paNow}/${paMax}</small>${masterViewing?'<button type="button" class="hud-master-return" data-master-reset>♛ Controles do mestre</button>':backButton()}<label class="hud-pa">NV ${editableNumber(model.level||1,"level",1,99)}</label></div>${quick}${model.lifeMode==="body"?bodyHtml(model,true,false,true,true):classicVitalHtml(model,true)}<div class="hud-resources"><button data-menu="character">Perícias</button><button data-menu="inventory">Inventário</button><button data-menu="notes">Anotações</button><button data-menu="dice">Dados</button><button data-player-move>Mover</button><button data-player-conditions>Condições</button></div><div class="hud-actions"><button data-open="abilities">Habilidades</button><button data-open="assimilations">Assimilações</button><button data-menu="grimoire">Rituais</button><button data-open="attributes">Atributos</button><button data-menu="allies">Aliados</button></div>`;
}
function enemyHud(enemy){
    if(enemy?.lifeMode==="body"&&typeof initializeEnemyBody==="function")initializeEnemyBody(enemy);
    const hp=resource(enemy,"pvAtual",enemy.pv),max=resource(enemy,"pvMax",enemy.pv),pa=resource(enemy,"paAtual",enemy.pa),paMax=resource(enemy,"paMax",enemy.pa);
    const attack=(kind,label)=>`<div class="hud-quick-card"><strong>${label}</strong><div><button data-enemy-roll="attack" data-enemy-kind="${kind}">Ataque</button><button data-enemy-roll="damage" data-enemy-kind="${kind}">Dano</button></div></div>`;
    const lifeLabel=enemy.lifeMode==="body"?"Usar PV clássico":"Usar membros";
    return `<div class="hud-identity"><span>CONTROLANDO AMEAÇA</span><strong>${esc(enemy.name||"Criatura")}</strong><small>PV ${hp}/${max} • PA ${pa}/${paMax} • DEF ${Number(enemy.defense)||0} • RD ${Number(enemy.rd)||0}</small><button type="button" class="hud-master-return" data-master-reset>♛ Controles do mestre</button></div><div class="hud-quick-attacks">${attack("basic","Ataque básico")}${attack("strong","Ataque forte")}</div>${enemy.lifeMode==="body"?bodyHtml(enemy,false,true):`<div class="hud-vital"><span>PV</span><strong>${hp}</strong><small>de ${max}</small></div>`}<div class="hud-resources"><button data-enemy-panel="skills">Perícias</button><button data-enemy-panel="conditions">Condições</button><button data-enemy-panel="move">Mover</button><button data-enemy-panel="remove">Remover</button></div><div class="hud-actions"><button data-enemy-panel="abilities">Habilidades</button><button data-enemy-panel="life-mode">${lifeLabel}</button><button data-enemy-panel="rituals">Rituais</button><button data-master="dice">Dados</button></div>`;
}
function liveEnemyFromSelection(){const id=cinematicSelection?.entity?.enemyId||cinematicSelection?.entity?.id;return(currentTableCampaign?.enemies||[]).find(item=>String(item.enemyId||item.id)===String(id))||cinematicSelection?.entity||masterControlledEnemy()}
function masterControlledEnemy(){const enemies=currentTableCampaign?.enemies||[];return enemies.find(enemy=>String(enemy.enemyId||enemy.id)===String(masterControlledEnemyId))||enemies[masterPreviewIndex]||null}
function beginLatestTarget(kind,index){refreshCurrentTableCampaign();const message=[...(currentTableCampaign?.chatMessages||[])].reverse().find(item=>item.type==="roll"&&item.rollKind===kind&&item.applied!==true&&(index==null||item.attackVariant===index));if(message){closeCurrentPanel();if(kind==="attack")startAttackTargetSelection(message.id);else startDamageTargetSelection(message.id)}}
function rollCinematicEnemy(enemy,kind,rollType,autoTarget=null,counter=false){
    const latestId=(currentTableCampaign?.chatMessages||[]).at(-1)?.id;
    const chooseTarget=()=>{if(!autoTarget){beginLatestTarget(rollType,kind);return;}refreshCurrentTableCampaign();const message=(currentTableCampaign?.chatMessages||[]).at(-1);if(!message||message.id===latestId||message.rollKind!==rollType||String(message.enemyInstanceId)!==String(enemy.enemyId||enemy.id))return;if(rollType==="attack"){startAttackTargetSelection(message.id);applyPendingAttackToTarget("player",autoTarget);}else{startDamageTargetSelection(message.id);applyPendingDamageToTarget("player",autoTarget);window.ECO_THREAT_AI?.allocateBodyDamage();}};
    const attackName=counter?"Contra-ataque":kind.startsWith("custom:")?enemy.dockStrikes?.[Number(kind.slice(7))]?.name:kind==="strong"?"Ataque forte":"Ataque básico",position=cinematicSelection?.position||enemy.position,enemyInstanceId=enemy.enemyId||enemy.id;
    if(rollType==="attack"){if(!counter&&!spendEnemyActionPoints(enemy,1))return;const secondPhase=enemyHasAbility(enemy,"segunda-fase")&&(enemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado");rollEnemySkill(enemy,"Luta",{label:`Ataque • ${attackName} • ${enemy.name||"Criatura"}`,rollKind:"attack",attackName,enemyInstanceId,attackVariant:kind,flatBonus:secondPhase?3:0,applied:false});chooseTarget();renderHud();return}
    const state=enemyAbilityState(enemy),raw=kind.startsWith("custom:")?enemy.dockStrikes?.[Number(kind.slice(7))]?.formula:kind==="strong"?enemy.strongAttack:enemy.basicAttack,critical=state.criticalDamageDice&&(!state.criticalAttackVariant||state.criticalAttackVariant===kind)?Number(state.criticalDamageDice)||0:0,investida=state.investidaArmed?1:0,secondPhase=enemyHasAbility(enemy,"segunda-fase")&&(enemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado"),phaseDice=secondPhase?1:0,extraDice=critical+investida+phaseDice+(!enemy.ferocityApplied&&enemyHasAbility(enemy,"ferocidade")?1:0),formula=String(extraDice?addEnemyDamageDice(raw,extraDice):raw||"").replace(/Corpo/gi,Number(enemy.corpo)||0),result=rollDiceExpression(formula);if(!result)return;if(investida)state.investidaArmed=false;if(critical){state.criticalDamageDice=0;state.criticalAttackVariant=null}saveTableCampaign();addRollChatMessage(`Dano • ${attackName} • ${enemy.name}${secondPhase?" • Segunda Fase +1 dado":""}`,formula,result.total,enemyRollDetail(result),{rollKind:"damage",attackName,enemyInstanceId,attackVariant:kind,applied:false});chooseTarget();renderHud();
}
function openCinematicEnemyPanel(enemy,type){
    const position=cinematicSelection?.position||enemy.position;
    if(type==="abilities"){openTablePanel("AMEAÇA",`Habilidades • ${enemy.name}`,renderEnemyAbilityCards(enemy));document.querySelectorAll(".enemy-use-ability").forEach(button=>button.onclick=()=>{if(!useNewEnemyAbility(enemy,button.dataset.ability,position))useEnemyAbility(enemy,button.dataset.ability,position)});return}
    if(type==="skills"){const skills=enemy.skills&&typeof enemy.skills==="object"?Object.keys(enemy.skills):[];openTablePanel("AMEAÇA",`Perícias • ${enemy.name}`,`<div class="table-panel-list">${skills.map(name=>`<button class="table-panel-card cinematic-enemy-skill" data-skill="${esc(name)}" style="width:100%;text-align:left"><h3>${esc(name)}</h3><p>Clique para rolar</p></button>`).join("")||"<p>Nenhuma perícia.</p>"}</div>`);document.querySelectorAll(".cinematic-enemy-skill").forEach(button=>button.onclick=()=>rollEnemySkill(enemy,button.dataset.skill));return}
    if(type==="conditions"){const conditions=enemy.conditions||[];openTablePanel("AMEAÇA",`Condições • ${enemy.name}`,`<button id="cinematicEnemyAddCondition" class="primary-button full-button">＋ Adicionar condição</button><div class="table-panel-list">${conditions.map(item=>`<div class="table-panel-card"><h3>${esc(typeof item==="string"?item:item.name||"Condição")}</h3></div>`).join("")||"<p>Nenhuma condição ativa.</p>"}</div>`);document.getElementById("cinematicEnemyAddCondition")?.addEventListener("click",()=>openEnemyConditionSelector(enemy,position));return}
    if(type==="life-mode"){if(enemy.lifeMode==="body")enemy.lifeMode="classic";else initializeEnemyBody(enemy);saveTableCampaign();renderHud();return}
    if(type==="rituals"){const reason=ritualBlock(enemy);if(reason)return showRitualBlock(reason);if(typeof window.openEnemyGrimoireV25==="function")window.openEnemyGrimoireV25(enemy);else openEnemyGrimoire(enemy);return}
    if(type==="move"){startMoveEntity("enemy",enemy);return}if(type==="remove"){removeEntityFromScene("enemy",enemy);cinematicSelection=null;renderHud()}
}
function masterHud(){const enemies=currentTableCampaign?.enemies||[];if(masterPreviewIndex>=enemies.length)masterPreviewIndex=0;const raw=enemies[masterPreviewIndex],enemy=raw&&typeof hydrateEnemyMedia==="function"?hydrateEnemyMedia(raw):raw;if(enemy)masterControlledEnemyId=enemy.enemyId||enemy.id;const media=enemy?.combatMedia||{},source=(conditionStacks(enemy,"transformado")&&media.transformed)||media.idle||enemy?.photo||enemy?.image||"",abilities=(enemy?.abilities||enemy?.habilidades||[]).slice(0,8),art=source?(videoPattern.test(source)?`<video src="${esc(source)}" autoplay muted loop playsinline></video>`:`<img src="${esc(source)}" alt="${esc(enemy?.name||"Ameaça")}">`):`<span class="master-empty-art">${enemy?esc((enemy.name||"?").slice(0,1)):"♛"}</span>`,hp=Math.max(0,Number(enemy?.status?.pvAtual??enemy?.pvAtual??enemy?.pv)||0),hpMax=Math.max(hp,Number(enemy?.status?.pvMax??enemy?.pvMax??enemy?.pv)||0),pa=Math.max(0,Number(enemy?.status?.paAtual??enemy?.paAtual??enemy?.pa)||0),paMax=Math.max(pa,Number(enemy?.status?.paMax??enemy?.paMax??enemy?.pa)||0),human=Boolean(enemy?.isHuman||/humana|humano|human/.test(String(enemy?.type||enemy?.category||enemy?.kind||"").toLowerCase())),pm=Math.max(0,Number(enemy?.status?.pmAtual??enemy?.pmAtual??enemy?.pm)||0),pmMax=Math.max(pm,Number(enemy?.status?.pmMax??enemy?.pmMax??enemy?.pm)||0);return `<div class="master-sheet"><section class="master-power-wing"><header><span>PODERES</span><strong>${enemy?`Habilidades de ${esc(enemy.name)}`:"Habilidades das ameaças"}</strong></header><div class="master-power-web">${abilities.map((ability,index)=>{const name=typeof ability==="string"?ability:ability.name||ability.id||"Habilidade";return`<button class="master-power-node node-${index+1} v3-has-tooltip" data-master-enemy-abilities data-tooltip-title="${esc(name)}" data-tooltip="Clique para abrir as habilidades desta ameaça.">${esc(name.slice(0,2).toUpperCase())}</button>`}).join("")||'<small>Adicione uma ameaça para visualizar suas habilidades.</small>'}<button class="master-power-core" data-master-enemy-abilities aria-label="Abrir habilidades">＋</button></div></section><section class="master-character-core"><button class="master-cycle previous" data-master-cycle="-1" ${enemies.length<2?"disabled":""}>‹</button><div class="master-enemy-preview"><strong>${esc(enemy?.name||"Controle do Mestre")}</strong><span>${enemy?`NA ${Number(enemy.na)||0} • Nível ${Number(enemy.level)||1}`:"Gerencie a cena de combate"}</span><button data-master-control-enemy ${enemy?"":"disabled"}>${art}</button><small>${enemy?"Ameaça selecionada":"Nenhuma ameaça na cena"}</small></div><button class="master-cycle next" data-master-cycle="1" ${enemies.length<2?"disabled":""}>›</button><div class="master-vitals"><button><span>PV</span><strong>${enemy?`${hp}/${hpMax}`:"—"}</strong></button><button><span>PA</span><strong>${enemy?`${pa}/${paMax}`:"—"}</strong></button><button class="${human?"":"empty"}"><span>PM</span><strong>${human?`${pm}/${pmMax}`:""}</strong></button></div></section><nav class="master-sheet-nav"><button data-master="initiative">◈<span>Iniciativa</span></button><button data-master="dice">⬡<span>Dados</span></button><button data-master="enemies">◆<span>Ameaças</span></button><button data-master="npcs">♟<span>Aliados</span></button><button data-master="map">▣<span>Cenário</span></button><button data-master="music">♪<span>Música</span></button><button data-master="notes">✎<span>Anotações</span></button><button data-leave-table>↩<span>Voltar</span></button><button class="master-next-round" data-master="next-round">✓<span>Passar rodada</span></button></nav></div><div class="master-scene-dock"><div class="v3-dock-attacks"><div class="v3-dock-attack"><button class="v3-dock-icon" data-enemy-roll="attack" data-enemy-kind="basic"><span>AB</span></button><small>Ataque básico</small></div><div class="v3-dock-attack"><button class="v3-dock-icon" data-enemy-roll="damage" data-enemy-kind="basic"><span>DB</span></button><small>Dano básico</small></div><div class="v3-dock-attack"><button class="v3-dock-icon" data-enemy-roll="attack" data-enemy-kind="strong"><span>AF</span></button><small>Ataque forte</small></div><div class="v3-dock-attack"><button class="v3-dock-icon" data-enemy-roll="damage" data-enemy-kind="strong"><span>DF</span></button><small>Dano forte</small></div></div><div class="v3-dock-turn"><button data-master-enemy-abilities>✦<span>Habilidades</span></button><button data-enemy-panel="rituals">◌<span>Rituais</span></button><button data-enemy-panel="move">◇<span>Mover</span></button><button data-pass-turn>✓<span>Passar turno</span></button></div></div>`}
function narrativeHud(){const mode=sceneMode(),label=mode==="dialogue"?"CENÁRIO DE DIÁLOGO":"CENÁRIO DE DESCANSO",description=mode==="dialogue"?"Interpretação com jogadores e NPCs":"Cena livre para repouso e interpretação";if(currentTableRole==="master")return`<div class="narrative-hud-copy"><span>MESTRE • ${label}</span><strong>${description}</strong><small>Este cenário não possui ações ou regras de combate.</small>${backButton()}</div><div class="hud-actions"><button data-master="map">Cenário</button><button data-master="npcs">NPCs</button><button data-master="music">Música</button><button data-master="notes">Anotações</button><button data-master="dice">Dados</button></div>`;return`<div class="narrative-hud-copy"><span>${label}</span><strong>${esc(currentTableCharacter?.name||"Personagem")}</strong><small>${description}. Nenhuma ação de combate está disponível.</small>${backButton()}</div><div class="hud-actions"><button data-master="notes">Anotações</button><button data-master="dice">Dados</button>${mode==="dialogue"?'<button data-master="allies">NPCs presentes</button>':""}</div>`}
function clearCinematicResults(){
    if(!currentTableCampaign)return false;const rolls=(currentTableCampaign.chatMessages||[]).filter(message=>message?.type==="roll");resultResetBoundaryId=rolls.at(-1)?.id||null;
    if(resultRenderFrame){cancelAnimationFrame(resultRenderFrame);resultRenderFrame=0}
    [["cinematicResult","RESULTADO"],["cinematicPreviousResult","ANTERIOR"]].forEach(([id,label])=>{const root=document.getElementById(id);if(!root)return;root.removeAttribute("data-signature");root.removeAttribute("data-history-signature");root.classList.remove("critical-result","result-flash");root.innerHTML=`<span>${label}</span><strong>—</strong><small></small>`});
    document.querySelectorAll(".cinematic-slot").forEach(slot=>{slot.dataset.cinematicSource=""});decorateTokens();renderHud();return true;
}
function removeMasterSelectedEntity(){
    if(currentTableRole!=="master"||sceneMode()!=="combat"||!currentTableCampaign)return false;
    const selection=cinematicSelection?.type==="player"||cinematicSelection?.type==="enemy"
        ?cinematicSelection
        :masterControlledEnemy()?{type:"enemy",entity:masterControlledEnemy()}:null;
    if(!selection)return false;
    const entity=selection.type==="player"
        ?(currentTableCampaign.players||[]).find(item=>String(item.characterId)===String(selection.entity.characterId))||selection.entity
        :(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(selection.entity.enemyId||selection.entity.id))||selection.entity;
    const label=selection.type==="player"?"remover este personagem da mesa":"remover esta ameaça do cenário";
    if(!window.confirm(`Deseja ${label}?`))return true;
    removeEntityFromScene(selection.type,entity);
    cinematicSelection=null;
    if(selection.type==="enemy"){
        const enemies=currentTableCampaign.enemies||[];
        masterPreviewIndex=Math.max(0,Math.min(masterPreviewIndex,enemies.length-1));
        masterControlledEnemyId=enemies[masterPreviewIndex]?.enemyId||enemies[masterPreviewIndex]?.id||null;
    }
    refresh();
    return true;
}
function redirectLegacyEnemySheet(enemy,position){
    if(!enemy)return;
    closeCurrentPanel();
    const enemies=currentTableCampaign?.enemies||[],index=enemies.findIndex(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id));if(index>=0)masterPreviewIndex=index;masterControlledEnemyId=enemy.enemyId||enemy.id;cinematicSelection=null;
    renderHud();
}
// Patch stage contents in place: detached video elements restart even with identical URLs.
function syncStageNode(old,next){
 if(old.isEqualNode(next))return;
 if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(next);return}
 if(old.nodeType!==1){old.nodeValue=next.nodeValue;return}
 for(const attr of [...old.attributes])if(!next.hasAttribute(attr.name))old.removeAttribute(attr.name);
 for(const attr of next.attributes)if(old.getAttribute(attr.name)!==attr.value)old.setAttribute(attr.name,attr.value);
 const before=[...old.childNodes],after=[...next.childNodes];
 after.forEach((node,i)=>before[i]?syncStageNode(before[i],node):old.append(node));
 before.slice(after.length).forEach(node=>node.remove());
}
function stableStageMarkup(root,html){
 const template=document.createElement("template");template.innerHTML=html;
 const stage=root.querySelector(".zone-stage"),next=template.content.querySelector(".zone-stage");
 if(!stage||!next){root.innerHTML=html;return}
 syncStageNode(stage,next);for(const child of [...stage.parentElement.children])if(child!==stage)child.remove();
 stage.after(...[...next.parentElement.children].filter(n=>n!==next));
}
let masterRitualDock=false;
const extraDockModes=new Map();
function mountCombatTabs(dock,actor,enemy){
    if(!dock||!actor)return;
    const key=[currentTableCampaign.id,enemy?"enemy":"player",actor.enemyId||actor.id||actor.characterId].join(":");
    const toggle=dock.querySelector("[data-zone=mode],[data-master-mode],[data-v3-toggle-dock]");
    if(!toggle)return;
    const utility=toggle.previousElementSibling;
    const ritualGroup=utility?.textContent.trim()==="Aprender";
    const extra=extraDockModes.get(key);
    const mode=ritualGroup?(extra==="abilities"?"abilities":"rituals"):(extra==="healing"?"healing":"attacks");
    function tab(label,target){
        const button=document.createElement("button");
        button.type="button";
        button.textContent=label;
        toggle.before(button);
        button.onclick=()=>{
            extraDockModes.set(key,target);
            if(ritualGroup!==["rituals","abilities"].includes(target))toggle.click();
            else renderHud();
        };
    }
    tab(mode==="attacks"?"Cura":"Ataques",mode==="attacks"?"healing":"attacks");
    tab(mode==="rituals"?"Habilidades":"Rituais",mode==="rituals"?"abilities":"rituals");
    toggle.style.display="none";
    if(!ritualGroup||mode==="abilities")utility.remove();
    if(mode!=="attacks")dock.querySelector("[data-pass-turn]")?.remove();
    if(mode==="rituals"){
        const reason=ritualBlock(actor);
        if(reason){
            const slots=dock.querySelector(".zone-cards");
            const add=dock.querySelector("button");
            for(const el of [add,...(slots?.children||[])]){
                if(!el)continue;
                el.classList.add("eco-chain-lock");
                el.setAttribute("aria-disabled","true");
                el.title=reason;
                if(el.tagName==="BUTTON")el.disabled=true;
            }
            if(utility)utility.disabled=true;
        }
        return;
    }
    if(mode==="attacks")return;
    const cards=dock.querySelector(".zone-cards"),add=dock.querySelector("button");
    if(!cards||!add)return;
    cards.replaceChildren();
    if(mode==="abilities"){
        const catalog=window.SYSTEM_BASE_V2_ABILITIES||[];
        for(const owned of actor.abilities||actor.habilidades||[]){
            const id=typeof owned==="string"?owned:owned.id||owned.name;
            const definition=catalog.find(item=>item.id===id||item.name===id);
            const ability=typeof owned==="string"?definition:{...definition,...owned};
            if(ability?.abilityType!=="active"&&!/ativaç[aã]o/i.test(ability?.rules?.Tipo||""))continue;
            const button=document.createElement("button");
            button.textContent=ability.name;
            button.onclick=()=>openTablePanel("HABILIDADE",esc(ability.name),"<p>"+esc(ability.description||"")+"</p>");
            cards.append(button);
        }
        while(cards.children.length<4)cards.append(document.createElement("i"));
        add.remove();
        return;
    }
    const entries=enemy?(actor.dockHeals||[]):(actor.ecoV3?.dockHeals||[]);
    const skills=[...(actor.attacks||[]).filter(a=>a.isHealing),...entries];
    for(const item of skills){const b=document.createElement("button");b.textContent=item.name;b.onclick=()=>openTablePanel("CURA",esc(item.name),"<p>Cura cadastrada. Nenhum recurso ou PV é alterado.</p>");cards.append(b)}
    while(cards.children.length<4)cards.append(document.createElement("i"));
    const create=document.createElement("button");create.textContent="＋";create.setAttribute("aria-label","Criar cura");add.replaceWith(create);
    create.onclick=()=>{openTablePanel("CURA","Criar cura",'<form id="ecoCreateHealing"><label>Nome da cura <input name="name" required maxlength="64"></label><button>Salvar cura</button></form>');
        document.getElementById("ecoCreateHealing").onsubmit=e=>{e.preventDefault();const name=String(new FormData(e.target).get("name")||"").trim();if(!name)return;
            const data=enemy?actor:(actor.ecoV3||={});(data.dockHeals||=[]).push({name});
            if(enemy)saveTableCampaign();else window.ECO_SHEET_V3.persist(actor);
            closeCurrentPanel();renderHud()};
    };
}
function renderHud(){
    const root=document.getElementById("cinematicHud");if(!root||!currentTableCampaign)return;
    root.className="cinematic-hud";
    if(sceneMode()==="combat"&&currentTableRole==="master"&&cinematicSelection?.type==="player"&&cinematicSelection.entity.onlinePresence&&!liveCharacter(cinematicSelection.entity.characterId)){
        const {characterId,name}=cinematicSelection.entity,sheet=window.ECO_ONLINE_TABLE?.getSheet(characterId);
        root.classList.add("hud-layout-player","eco-remote-player-hud");
        cinematicSelection.remoteCharacter={...sheet,id:characterId,__ecoRemote:true};
        root.innerHTML=sheet&&window.ECO_SHEET_V3
            ?window.ECO_SHEET_V3.playerHud(cinematicSelection.remoteCharacter,true,false)
            :`<div class="hud-identity"><strong>${esc(name)}</strong><p>Aguardando a ficha do jogador.</p><button data-master-reset>Controles do mestre</button></div>`;
        root.querySelector("[data-v3-art]")?.removeAttribute("title");
        root.querySelector("[data-master-reset]").onclick=()=>{cinematicSelection=null;renderHud();};
    }
    else if(sceneMode()!=="combat"){root.classList.add("hud-layout-master","hud-layout-narrative");root.innerHTML=narrativeHud()}
    else if(currentTableRole==="player"){root.classList.add("hud-layout-player");stableStageMarkup(root,playerHud(currentTableCharacter||{}))}
    else if(currentTableRole!=="master"&&cinematicSelection?.type==="enemy"){const enemy=liveEnemyFromSelection();if(enemy)cinematicSelection.entity=enemy;root.classList.add("hud-layout-enemy");root.innerHTML=enemyHud(enemy||cinematicSelection.entity)}
    else if(cinematicSelection?.type==="player"){
        root.classList.add("hud-layout-player");
        const character=liveCharacter(cinematicSelection.entity.characterId);
        try{if(!character)throw new Error("Ficha indisponível");root.innerHTML=playerHud(character,true);}
        catch(error){
            console.error("Não foi possível abrir a ficha selecionada",error);
            root.innerHTML=`<div class="hud-identity"><strong>${esc(cinematicSelection.entity.name||"Personagem")}</strong><p>Não foi possível carregar os dados desta ficha.</p><button data-master-reset>Controles do mestre</button></div>`;
            root.querySelector("[data-master-reset]").onclick=()=>{cinematicSelection=null;renderHud();};
            return;
        }
    }
    else{root.classList.add("hud-layout-master");root.innerHTML=masterHud();
        const dock=root.querySelector(".master-scene-dock"),attacks=dock.querySelector(".v3-dock-attacks"),controls=dock.querySelector(".v3-dock-turn");
        const subject=masterControlledEnemy(),book=subject?.grimoireV2||subject?.grimoire||{},entries=Array.isArray(book)?book:book.rituals||[];
        dock.classList.add("combat-tray");attacks.classList.add("zone-cards");
        const add=document.createElement("button");add.textContent="＋";add.disabled=!subject;add.setAttribute("aria-label",masterRitualDock?"Criar ritual":"Adicionar ataque");dock.prepend(add);
        const grimoire=()=>openCinematicEnemyPanel(subject,"rituals");
        add.onclick=()=>{if(masterRitualDock){grimoire();document.getElementById("g25CreateRitual")?.click();return}
          openTablePanel("ATAQUES","Adicionar ataque",'<form id="ecoThreatStrike"><label>Nome <input name="name" required maxlength="64"></label><label>Dano <input name="formula" required placeholder="2d8 + Corpo" maxlength="80"></label><button>Salvar</button></form>');
          document.getElementById("ecoThreatStrike").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),name=String(f.get("name")).trim(),formula=String(f.get("formula")).trim();if(!name||!formula)return;(subject.dockStrikes||=[]).push({name,formula});saveTableCampaign();closeCurrentPanel();renderHud()};};
        if(masterRitualDock){attacks.innerHTML=entries.map((r,i)=>'<button data-book-slot="'+i+'">'+esc(r.name||"Ritual")+'</button>').join("")+'<i aria-hidden="true"></i>'.repeat(Math.max(0,4-entries.length));
          attacks.querySelectorAll("[data-book-slot]").forEach(b=>b.onclick=()=>{grimoire();const r=entries[Number(b.dataset.bookSlot)],card=[...document.querySelectorAll("[data-conjure]")].find(el=>el.dataset.conjure===String(r.id))?.closest(".table-panel-card");if(card){card.scrollIntoView({block:"center"});card.querySelector("button")?.focus()}});}
        else (subject?.dockStrikes||[]).forEach((a,i)=>{const b=document.createElement("button");b.textContent=a.name;attacks.append(b);b.onclick=()=>{openTablePanel("ATAQUE",a.name,'<button id="ecoThreatHit">Acertar</button><button id="ecoThreatDamage">Dano</button>');for(const [id,type] of [["ecoThreatHit","attack"],["ecoThreatDamage","damage"]])document.getElementById(id).onclick=()=>{closeCurrentPanel();rollCinematicEnemy(subject,"custom:"+i,type)}}});
        const utility=controls.querySelector("[data-master-enemy-abilities]");utility.removeAttribute("data-master-enemy-abilities");utility.textContent=masterRitualDock?"Aprender":"Cura";utility.disabled=!masterRitualDock||!subject;utility.onclick=()=>{grimoire();document.getElementById("g25LearnWords")?.click()};
        controls.querySelector('[data-enemy-panel="rituals"]').outerHTML='<button data-master-mode>⇄ '+(masterRitualDock?'Ataques':'Rituais')+'</button>';
        controls.querySelector("[data-master-mode]").onclick=()=>{masterRitualDock=!masterRitualDock;renderHud()};
        const range=controls.querySelector('[data-enemy-panel="move"]');range.removeAttribute("data-enemy-panel");
        const zones=["Perto","Central","Longo","Distante"];const enemy=masterControlledEnemy();range.textContent="Alcance: "+zones[enemy?.combatZone??0];
        range.onclick=()=>{if(enemy)window.ECO_ZONES.rangePopup(range,enemy,()=>{saveTableCampaign();renderHud();focusMasterStage()})};
        window.ECO_THREAT_AI?.mount(root,masterControlledEnemy(),renderHud)}
    if(currentTableRole==="master"&&masterCamera.side==="player"&&root.querySelector(".master-scene-dock")){
        const slots=[...document.querySelectorAll('#cinematicFormation .cinematic-slot[data-cinematic-type="player"]')],slot=slots[masterCamera.player%slots.length],entry=slot&&entityForSlot(slot)?.entity;
        const local=entry&&liveCharacter(entry.characterId),remote=entry&&!local&&window.ECO_ONLINE_TABLE?.getSheet?.(entry.characterId),actor=local||(remote?{...remote,id:entry.characterId,__ecoRemote:true}:null);
        const dock=root.querySelector(".master-scene-dock");dock.replaceChildren();
        if(actor){const template=document.createElement("template");template.innerHTML=window.ECO_SHEET_V3.playerHud(actor,true);
            const old=template.content.querySelector(".v3-scene-dock");if(old){const saved=actor.ecoV3?.dockMode==="rituals";
            const buttons=old.querySelector(".v3-dock-attacks");buttons.classList.add("zone-cards");while(buttons.children.length<4)buttons.append(document.createElement("i"));
            dock.append(old.querySelector(".v3-dock-add"),buttons);
            dock.insertAdjacentHTML("beforeend",saved?'<button data-v3-learn-ritual>Aprender</button>':'<button data-v3="attacks">Cura</button>');
            dock.append(old.querySelector("[data-v3-toggle-dock]"));const b=document.createElement("button");b.textContent="Alcance: "+["Perto","Central","Longo","Distante"][actor.combatZone||0];b.onclick=()=>window.ECO_ZONES.rangePopup(b,actor,()=>{window.ECO_SHEET_V3.persist(actor);renderHud()});dock.append(b,old.querySelector("[data-pass-turn]"));
            dock.addEventListener("click",()=>{currentTableCharacter=actor},true);window.ECO_SHEET_V3.bindHud(dock,actor,true);mountCombatTabs(dock,actor,false);}
        }else dock.textContent="Nenhuma ficha de jogador disponível";
    }
    if(sceneMode()==="combat"&&(currentTableRole==="player"||cinematicSelection?.type==="enemy")){
        const actions=root.querySelector(".hud-actions");
        if(actions&&!actions.querySelector("[data-pass-turn]")){const button=document.createElement("button");button.type="button";button.dataset.passTurn="";button.textContent="Passar turno";actions.appendChild(button)}
    }
    const selectedCharacter=()=>currentTableRole==="player"?currentTableCharacter:(cinematicSelection?.type==="player"?(liveCharacter(cinematicSelection.entity.characterId||cinematicSelection.entity.id)||cinematicSelection.remoteCharacter||null):null);
    const v3Character=selectedCharacter();
    if(v3Character&&window.ECO_SHEET_V3)window.ECO_SHEET_V3.bindHud(root,v3Character,currentTableRole!=="player");
    root.querySelectorAll("[data-menu]").forEach(button=>button.onclick=()=>{const character=selectedCharacter();if(button.dataset.menu==="character"){if(character)openCinematicSkills(character);return}if(button.dataset.menu==="inventory"){if(character)openCinematicInventory(character);return}handleMenuAction(button.dataset.menu)});
    root.querySelectorAll("[data-quick]").forEach(button=>button.onclick=()=>rollCinematicPlayer(Number(button.dataset.quick),button.dataset.roll));
    root.querySelectorAll("[data-edit-quick]").forEach(card=>card.ondblclick=event=>{if(event.target.closest("button"))return;const character=selectedCharacter();if(character)openQuickAttackEditor(character,Number(card.dataset.editQuick))});
    root.querySelectorAll("[data-edit-quick-button]").forEach(button=>button.onclick=event=>{event.preventDefault();event.stopPropagation();const character=selectedCharacter();if(character)openQuickAttackEditor(character,Number(button.dataset.editQuickButton))});
    root.querySelectorAll("[data-link-quick]").forEach(button=>button.onclick=event=>{event.preventDefault();event.stopPropagation();const character=selectedCharacter();if(character)openCinematicWeaponLinker(character,Number(button.dataset.linkQuick))});
    root.querySelectorAll("[data-character-field]").forEach(input=>input.onchange=()=>{const character=selectedCharacter();if(!character)return;const field=input.dataset.characterField,minimum=Number(input.min)||0,maximum=input.max!==""?Number(input.max):Infinity,value=Math.min(maximum,Math.max(minimum,Number(input.value)||0));if(field==="level"){changeCharacterLevel(character,value);return}character.status=character.status||{};character.body=character.body||{};character.heart=character.heart||{};if(field.startsWith("status.")){const key=field.split(".")[1];character.status[key]=value;if(key==="pmAtual")character.status.pdAtual=value;if(key==="pmMax"){character.status.pdMax=value;character.status.pmAtual=Math.min(Number(character.status.pmAtual)||0,value);character.status.pdAtual=character.status.pmAtual}if(key==="pvMax")character.status.pvAtual=Math.min(Number(character.status.pvAtual)||0,value);if(key==="pvTemp")character.body.temporaryPV=value}else if(field.startsWith("body.")){character.body[field.split(".")[1]]=value}else if(field==="heart.current")character.heart.current=Math.min(value,Math.max(value,Number(character.heart.max)||value));input.value=String(value);persistCinematicCharacter(character)});
    root.querySelectorAll("[data-body-part]").forEach(card=>card.ondblclick=event=>{if(event.target.closest("input"))return;const character=selectedCharacter();if(character)openBodyPartManager(character,card.dataset.bodyPart)});
    root.querySelectorAll("[data-master]").forEach(button=>button.onclick=()=>handleMenuAction(button.dataset.master));
    root.querySelectorAll("[data-master-cycle]").forEach(button=>button.onclick=()=>{const total=currentTableCampaign?.enemies?.length||0;if(!total)return;masterPreviewIndex=(masterPreviewIndex+Number(button.dataset.masterCycle)+total)%total;renderHud()});
    root.querySelector("[data-master-control-enemy]")?.addEventListener("click",()=>{const enemy=currentTableCampaign?.enemies?.[masterPreviewIndex];if(!enemy)return;masterControlledEnemyId=enemy.enemyId||enemy.id;cinematicSelection=null;renderHud()});
    root.querySelectorAll("[data-master-enemy-abilities]").forEach(button=>button.onclick=()=>{const enemy=masterControlledEnemy();if(enemy)openCinematicEnemyPanel(enemy,"abilities")});
    root.querySelectorAll("[data-pass-turn]").forEach(button=>button.onclick=()=>{if(typeof passCurrentCombatTurn==="function")passCurrentCombatTurn();renderHud()});
    root.querySelectorAll("[data-leave-table]").forEach(button=>button.onclick=()=>document.getElementById("leaveTable")?.click());
    root.querySelectorAll("[data-master-reset]").forEach(button=>button.onclick=()=>{cinematicSelection=null;renderHud()});
    root.querySelector("[data-reset-results]")?.addEventListener("click",clearCinematicResults);
    root.querySelectorAll("[data-player-move]").forEach(button=>button.onclick=()=>{const model=currentTableRole==="player"?currentTableCharacter:(cinematicSelection?.type==="player"?cinematicSelection.entity:null);if(model)openCinematicPlayerMovement(model)});
    root.querySelectorAll("[data-player-conditions]").forEach(button=>button.onclick=()=>{const model=currentTableRole==="player"?currentTableCharacter:(cinematicSelection?.type==="player"?liveCharacter(cinematicSelection.entity.characterId):null);if(model)openCinematicPlayerConditions(model)});
    root.querySelector('[data-open="abilities"]')?.addEventListener("click",()=>{const character=currentTableRole==="player"?currentTableCharacter:(cinematicSelection?.type==="player"?liveCharacter(cinematicSelection.entity.characterId):null);if(character)openCinematicAbilities(character)});
    root.querySelector('[data-open="assimilations"]')?.addEventListener("click",()=>{const character=currentTableRole==="player"?currentTableCharacter:(cinematicSelection?.type==="player"?liveCharacter(cinematicSelection.entity.characterId):null);if(character)openCinematicAssimilations(character)});
    root.querySelector('[data-open="attributes"]')?.addEventListener("click",()=>{const character=selectedCharacter();if(character)openCinematicAttributes(character)});
    root.querySelectorAll("[data-enemy-roll]").forEach(button=>button.onclick=()=>{const enemy=currentTableRole==="master"?masterControlledEnemy():liveEnemyFromSelection();if(enemy)rollCinematicEnemy(enemy,button.dataset.enemyKind,button.dataset.enemyRoll)});
    root.querySelectorAll("[data-enemy-panel]").forEach(button=>button.onclick=()=>{const enemy=currentTableRole==="master"?masterControlledEnemy():liveEnemyFromSelection();if(enemy)openCinematicEnemyPanel(enemy,button.dataset.enemyPanel)});
    if(sceneMode()==="combat"){
        if(currentTableRole==="player")mountCombatTabs(root.querySelector(".zone-actions"),currentTableCharacter,false);
        else if(masterCamera.side!=="player")mountCombatTabs(root.querySelector(".master-scene-dock"),masterControlledEnemy(),true);
    }
}
function resultView(message){
    if(!message)return null;
    let success=null,caption=message.label||"Resultado";
    if(typeof message.attackApplication?.hit==="boolean")success=message.attackApplication.hit;
    else if(typeof message.testSuccess==="boolean")success=message.testSuccess;
    else if(typeof message.success==="boolean")success=message.success;
    const target=Number(message.attackApplication?.finalDefense??message.dt??message.resistanceDT),comparison=Number.isFinite(target)&&target>0?` contra ${target}`:"",critical=message.critical===true||message.playerCritical===true||message.enemyCritical===true||/CRÍTICO/i.test(String(message.label||""));
    return{caption,total:Number(message.total)||0,success,comparison,critical,signature:`${message.id}:${message.total}:${success}:${target}:${critical}`};
}
function paintResult(root,view,animate=false){
    if(!root||!view)return;
    root.dataset.signature=view.signature;
    if(animate){root.classList.remove("result-flash");void root.offsetWidth;root.classList.add("result-flash")}
    root.innerHTML=`<span>${esc(view.caption)}</span><strong>${view.total}</strong><small class="${view.success===true?"success":view.success===false?"failure":""}">${view.success===true?"SUCESSO":view.success===false?"FALHA":""}${view.comparison}</small>`;
    root.classList.toggle("critical-result",view.critical);
}
function renderResult(){
    let duel=document.getElementById("ecoDuelResults");
    const slot=currentTableRole==="master"&&document.querySelector('#cinematicFormation .zone-focus[data-cinematic-type="player"]');
    const id=currentTableRole==="master"?(slot&&entityForSlot(slot)?.entity?.characterId):window.ECO_ZONES?.viewedPlayerId;
    const entry=id&&currentTableCampaign?.players?.find(p=>p.characterId===id);
    const ids=new Set([id,entry?.sheetId,entry?.remoteCharacterId,currentTableRole==="player"&&id===currentTableCharacter?.id&&window.ECO_ONLINE_TABLE?.ownRollAlias?.()].filter(Boolean).map(String));
    const history=visibleCinematicRolls(),player=history.findLast(m=>!m.enemyInstanceId&&ids.has(String(m.characterId))),enemy=history.findLast(m=>m.enemyInstanceId);
    if(sceneMode()==="combat"&&(player||enemy)){
        if(!duel){duel=document.createElement("div");duel.id="ecoDuelResults";duel.setAttribute("aria-live","polite");document.querySelector(".table-play-area")?.append(duel)}
        const now=Date.now();
        const html=[[player,"Jogador"],[enemy,"Ameaça"]].map(([roll,label])=>{
            if(!roll)return "<div></div>";
            const remaining=Number(roll.createdAt)+900-now;
            if(remaining>0&&remaining<=900){
                if(duel.dataset[label]!==String(roll.id)){
                    duel.dataset[label]=String(roll.id);
                    setTimeout(renderResult,remaining+10);
                }
                return '<div><small>'+label+'</small><strong class="eco-rolling-die" aria-label="Rolando">⚄</strong></div>';
            }
            return '<div><small>'+label+'</small><strong>'+esc(roll.total)+'</strong></div>';
        }).join("");
        if(duel.innerHTML!==html)duel.innerHTML=html;
    }else duel?.remove();
    const root=document.getElementById("cinematicResult"),previousRoot=document.getElementById("cinematicPreviousResult");if(!root)return;
    const rolls=visibleCinematicRolls(),last=rolls.at(-1),previous=rolls.at(-2);if(!last)return;
    const currentView=resultView(last),previousView=resultView(previous),signature=`${currentView.signature}|${previousView?.signature||""}`;if(root.dataset.historySignature===signature)return;root.dataset.historySignature=signature;
    paintResult(root,currentView,true);
    if(previousView)paintResult(previousRoot,previousView,false);
}
function scheduleResultRender(refreshCampaign=false){
    if(resultRenderFrame)return;
    resultRenderFrame=requestAnimationFrame(()=>{resultRenderFrame=0;if(refreshCampaign)refreshCurrentTableCampaign?.();renderResult()});
}
function refresh(){document.querySelectorAll("[data-scene-wheel]").forEach(w=>{if(w.dataset.sceneWheel!==sceneMode())w.remove()});window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.processPendingHealing?.();const mode=sceneMode(),background=currentTableCampaign?.sceneBackgrounds?.[mode]||(mode==="combat"?currentTableCampaign?.scene||currentTableCampaign?.background||"":""),signature=`${mode}:${background}`;if(signature!==lastNarrativeSceneSignature){lastNarrativeSceneSignature=signature;loadScene?.()}decorateTokens();if(currentTableRole==='master'&&mode==='combat')focusMasterStage();renderNarrativeStage();renderInitiative();renderHud();renderResult();document.body.classList.toggle("cinematic-master",currentTableRole==="master");document.body.classList.toggle("cinematic-player",currentTableRole==="player")}

window.openCinematicAbilities=openCinematicAbilities;
window.ECO_CINEMATIC_SHEET={version:2,bodyMaximumsFor,repairCharacterTorso,changeCharacterLevel,openQuickAttackEditor,openCinematicSkills,openCinematicInventory,acquireAssimilation,removeAssimilation:removeCinematicAssimilation,clearResults:clearCinematicResults,persist:persistCinematicCharacter,splitQuickFormula:splitLegacyQuickFormula,ensureQuickFormulaParts,composeQuickFormula,quickFormulaBreakdown};

document.addEventListener("DOMContentLoaded",()=>{
    const hiddenKey=()=>`eco_sheet_hidden_${currentTableCampaign?.id||currentTableCampaign?.code||"table"}_${currentTableCharacter?.id||"player"}`;
    const masterHiddenKey=()=>`eco_master_sheet_hidden_${currentTableCampaign?.id||currentTableCampaign?.code||"table"}`;
    const restoreSheetPreference=()=>{document.body.classList.toggle("eco-sheet-hidden",currentTableRole==="player"&&localStorage.getItem(hiddenKey())==="1");document.body.classList.toggle("eco-master-sheet-hidden",currentTableRole==="master"&&localStorage.getItem(masterHiddenKey())==="1")};
    restoreSheetPreference();
    document.addEventListener("keydown",event=>{
        if(event.key!=="Delete"||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
        const target=event.target;
        if(target instanceof Element&&target.closest("input,textarea,select,[contenteditable='true'],[role='textbox'],.table-panel-overlay:not(.hidden),.position-modal:not(.hidden)"))return;
        if(!document.body.classList.contains("cinematic-master"))return;
        if(removeMasterSelectedEntity())event.preventDefault();
    });
    document.querySelector(".table-play-area")?.addEventListener("contextmenu",event=>{if(!["player","master"].includes(currentTableRole)||event.target.closest("input,textarea,select,.table-panel-overlay,.table-side-panel"))return;event.preventDefault();if(currentTableRole==="master"){const hidden=!document.body.classList.contains("eco-master-sheet-hidden");document.body.classList.toggle("eco-master-sheet-hidden",hidden);localStorage.setItem(masterHiddenKey(),hidden?"1":"0")}else{const hidden=!document.body.classList.contains("eco-sheet-hidden");document.body.classList.toggle("eco-sheet-hidden",hidden);localStorage.setItem(hiddenKey(),hidden?"1":"0")}renderHud()});
    window.openEnemyControlSheet=redirectLegacyEnemySheet;
    try{openEnemyControlSheet=redirectLegacyEnemySheet}catch(error){}
    const original=window.renderCombatPositions;
    if(typeof original==="function")window.renderCombatPositions=function(){const value=original.apply(this,arguments);requestAnimationFrame(refresh);return value};
    const originalQuick=window.rollQuickAttack;
    if(typeof originalQuick==="function")window.rollQuickAttack=function(index,type){
        if(window.ECO_ZONES?.enabled() && Number(currentTableCharacter?.combatZone)>0 && String(currentTableCharacter?.attacks?.[index]?.skill||"Luta").toLowerCase()==="luta"){addSystemChatMessage("Aproxime-se até Perto para atacar corpo a corpo.");return}
        if(window.ECO_ONLINE_TABLE?.chooseStrike(index,type))return;
        originalQuick.apply(this,arguments);
        refreshCurrentTableCampaign();
        const messages=currentTableCampaign?.chatMessages||[],message=[...messages].reverse().find(item=>item.type==="roll"&&item.rollKind===type&&Number(item.attackIndex)===Number(index)&&item.applied!==true);
        if(message){closeCurrentPanel();if(type==="attack")startAttackTargetSelection(message.id);else if(type==="damage")startDamageTargetSelection(message.id)}
        requestAnimationFrame(refresh);
    };
    const originalRollMessage=window.addRollChatMessage;
    if(typeof originalRollMessage==="function")window.addRollChatMessage=function(){const value=originalRollMessage.apply(this,arguments);scheduleResultRender(false);return value};
    const originalSaveCampaign=window.saveTableCampaign;
    if(typeof originalSaveCampaign==="function")window.saveTableCampaign=function(){const value=originalSaveCampaign.apply(this,arguments);scheduleResultRender(false);return value};
    try{saveTableCampaign=window.saveTableCampaign}catch(error){}
    document.addEventListener("eco:campaign-render",()=>{refreshCurrentTableCampaign?.();refresh()});
    document.addEventListener("eco:sheet",()=>{decorateTokens();if(cinematicSelection?.entity?.onlinePresence)renderHud();});
    document.addEventListener("eco:v3-render",()=>{refreshCurrentTableCampaign?.();refreshCurrentTableCharacter?.();refresh()});
    document.addEventListener("eco:roll-render",()=>{refreshCurrentTableCampaign?.();decorateTokens();scheduleResultRender(false)});
    requestAnimationFrame(refresh);
    window.setInterval(renderInitiative,800);
    window.ECO_THREAT_AI?.install(rollCinematicEnemy);
});
})();
