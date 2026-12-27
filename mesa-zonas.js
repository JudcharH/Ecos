/* Player view only. Camera, wheel and dock are local; zone and PA belong to the sheet. */
(()=>{
 "use strict";
 const names=["Perto","Central","Longo","Distante"];
 const zone=c=>Number.isInteger(c?.combatZone)&&c.combatZone>=0&&c.combatZone<4?c.combatZone:0;
 const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
 let rituals=false,wheel=false,targetId="",allyId="";
 const enabled=()=>typeof currentTableRole!=="undefined"&&currentTableRole==="player"&&(currentTableCampaign?.sceneMode||"combat")==="combat";
 const redraw=()=>document.dispatchEvent(new CustomEvent("eco:v3-render"));
 const enemies=()=> (currentTableCampaign.enemies||[]);
 const eid=e=>String(e?.enemyId||e?.id||"");
 const allies=()=> (currentTableCampaign.players||[]).filter(p=>p.characterId!==currentTableCharacter?.id&&p.name!==undefined);
 const specialIcons={furtivo:"🥷",atento:"👀",silenciado:"🤐",protetor:"🛡️",protegido:"☂️",morrendo:"💔",traumatizado:"⚠️",surdo:"👂",miragem:"🪞",transformado:"🦋",morto:"💀","reacao-esquiva":"💨","reacao-amparar":"🤲","reacao-contra-golpe":"⚔️"};
 function conditionIcons(conditions=[],actorId="",type="player",editable=false){
   const active=new Map();
   for(const entry of conditions||[]){
     if(!entry)continue;
     const raw=typeof entry==="string"?entry:entry.id||entry.name;
     const id=normalizeEnemyAbilityId(raw);
     if(!id)continue;
     const definition=ENEMY_CONDITION_CATALOG.find(item=>item.id===id);
     const name=definition?.name||entry.name||String(raw).replace(/-/g," ");
     const extra={miragem:"O próximo ataque erra e consome uma carga.",transformado:"+2 Corpo e Foco, 25 PV temporários ao transformar. Por turno, gasta 4 PM e regenera PV iguais ao Corpo.",morto:"O Coração chegou a zero."};
     const reaction=combatReactions.find(r=>r.id===id);
     const row=active.get(id)||{id,name,description:id==="furtivo"?"Furtividade "+entry.stealth+" • Percepção igual ou maior permite atacar.":definition?.description||reaction?.description||entry.description||extra[id]||name,icon:specialIcons[id]||definition?.icon||entry.icon||"◆",count:0};
     row.count+=Math.max(1,Number(entry.stacks)||1);
     active.set(id,row);
   }
   return '<span class="eco-condition-strip" role="list" aria-label="Condições ativas">'+[...active.values()].map(({id,name,description,icon,count})=>{
     const label=esc(name+(count>1?" ×"+count:""));
     return '<span class="eco-condition-symbol" role="listitem" tabindex="0" data-condition-key="'+esc(id)+'" data-owner="'+esc(actorId)+'" data-kind="'+esc(type)+'" data-edit="'+(editable?'1':'0')+'" data-description="'+esc(description)+'" aria-label="'+label+'">'+esc(icon)+(count>1?'<sup>'+count+'</sup>':'')+'</span>';
   }).join("")+'</span>';
 }
 let conditionPopup,hideTimer;
 function closeConditionPopup(){clearTimeout(hideTimer);conditionPopup?.remove();conditionPopup=null}
 function delayClose(){clearTimeout(hideTimer);hideTimer=setTimeout(closeConditionPopup,350)}
 function inspectCondition(icon){
   clearTimeout(hideTimer);
   const {conditionKey:key,owner,kind,edit,description}=icon.dataset;
   if(conditionPopup?.dataset.key===JSON.stringify([key,owner,kind]))return;
   closeConditionPopup();
   const popup=document.createElement("div");conditionPopup=popup;popup.className="eco-condition-detail";popup.dataset.key=JSON.stringify([key,owner,kind]);
   const heading=document.createElement("strong"),body=document.createElement("p");heading.textContent=icon.getAttribute("aria-label");body.textContent=description;popup.append(heading,body);
   const model=()=>currentTableRole==="master"?combatModel(kind,owner):currentTableCharacter?.id===owner?currentTableCharacter:null;
   const entries=actor=>(actor?.conditions||[]).filter(e=>normalizeEnemyAbilityId(typeof e==="string"?e:e?.id||e?.name)===key);
   if(edit==="1"&&model()){
     const remove=document.createElement("button");remove.type="button";const free=entries(model()).some(e=>!e.locked);
     remove.disabled=!free;remove.textContent=free?"Remover":"Condição vinculada";popup.append(remove);
     remove.onclick=()=>{
       const actor=model(),entry=entries(actor).find(e=>!e.locked);if(!entry)return;
       unlinkProtection(entry);
       if(entry.stacks>1){entry.stacks--;if(entry.weapons?.length)entry.weapons.pop()}
       else actor.conditions.splice(actor.conditions.indexOf(entry),1);
       if(currentTableRole==="master")saveConditionModel(actor,kind);else window.ECO_SHEET_V3.persist(actor);
       closeConditionPopup();document.dispatchEvent(new Event("eco:v3-render"));document.dispatchEvent(new Event("eco:campaign-render"));
     };
   }
   popup.onpointerenter=()=>clearTimeout(hideTimer);popup.onpointerleave=delayClose;popup.onfocusin=()=>clearTimeout(hideTimer);popup.onfocusout=delayClose;
   document.body.append(popup);const rect=icon.getBoundingClientRect(),box=popup.getBoundingClientRect();
   popup.style.left=Math.max(4,Math.min(rect.left,innerWidth-box.width-4))+"px";
   popup.style.top=(rect.top>box.height+6?rect.top-box.height-4:Math.min(innerHeight-box.height-4,rect.bottom+4))+"px";
 }
 for(const event of ["pointerover","focusin","click"])document.addEventListener(event,e=>{const icon=e.target.closest?.(".eco-condition-symbol");if(icon){inspectCondition(icon);if(event==="click")conditionPopup?.querySelector("button")?.focus()}});
 for(const event of ["pointerout","focusout"])document.addEventListener(event,e=>{if(e.target.closest?.(".eco-condition-symbol"))delayClose()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeConditionPopup();if(e.key==="Enter"&&e.target.closest?.(".eco-condition-symbol"))conditionPopup?.querySelector("button")?.focus()});
 document.addEventListener("pointerdown",e=>{if(!e.target.closest(".eco-condition-symbol,.eco-condition-detail"))closeConditionPopup()});
 function hud(c,{attackButtons,ritualButtons,pvLabel,temporary,wounded}){
   const targets=enemies(),target=targets.find(e=>eid(e)===targetId)||targets[0];targetId=eid(target);
   const ally=allies().find(v=>v.characterId===allyId),other=ally&&(currentTableCampaign.combat?.playerVitals?.[allyId]||ally.onlineVitals),status=c.status||{};
   const hp=ally?"?/?":pvLabel;
   const menu=[["powers","Teia"],["attributes","Atributos + nível"],["skills","Perícias"],["inventory","Inventário"],["dice","Dados"],["notes","Anotações"]];
   return `<div class="zone-hud"><div class="zone-stage"><button class="zone-actor" data-zone="art" aria-label="Arte do personagem">${media(ally?{...(typeof getLiveCharacter==="function"?getLiveCharacter(ally.sheetId||ally.characterId):{}),...ally}:c,true)}</button><button class="zone-actor threat" data-zone="target" aria-label="Selecionar ameaça">${target?media(typeof hydrateEnemyMedia==="function"?hydrateEnemyMedia(target):target,false):""}<strong>${esc(target?.name||"Sem ameaça")}</strong>${target?"<small>PV ?/? · PM ?/?</small>":""}</button>${target?`<div class="zone-threat-conditions">${conditionIcons(target.conditions,target.enemyId||target.id,"enemy",false)}</div>`:""}</div>
   ${wheel?`<nav class="zone-wheel" aria-label="Ficha">${menu.map(([key,label],i)=>`<button style="--i:${i}" ${i?'data-v3="'+key+'"':'disabled title="Em revisão"'}>${label}</button>`).join("")}<button class="hub" data-zone="wheel" aria-label="Fechar ficha">Voltar</button></nav>`:""}
   <div class="zone-status"><button data-zone="allies" aria-label="Alternar aliado">↻</button><button data-v3="pv" ${ally?"disabled":""} class="${ally?"":temporary?"temp":wounded?"hurt":"healthy"}">PV ${esc(hp)}</button>${ally?"":'<button data-zone="reaction">Reação</button>'}<b>PA ${esc(ally?other?.paAtual??"—":status.paAtual??0)}</b><div class="eco-status-top"><button data-v3="pm" ${ally?"disabled":""}>PM ${esc(ally?"?/?":status.pmAtual??0)}</button>${conditionIcons(ally?(other?.conditions||ally.conditions||(typeof getLiveCharacter==="function"&&getLiveCharacter(ally.sheetId||ally.characterId)?.conditions)||[]):c.conditions,ally?.characterId||c.id,"player",!ally)}<button class="shield" data-v3="attributes" ${ally?"disabled":""}>♢ DEF ${esc(ally?other?.defense??"—":c.defense?.total??0)}</button></div></div>
   <div class="zone-actions combat-tray"><button ${rituals?"data-v3-create-ritual":"data-v3-create-attack"} aria-label="Criar ${rituals?"ritual":"ataque"}">＋</button><div class="zone-cards">${rituals?ritualButtons:attackButtons}${'<i aria-hidden="true"></i>'.repeat(Math.max(0,4-(rituals?(c.ecoV3?.rituals||[]):(c.attacks||[]).filter(a=>!a.isHealing)).length))}</div>${rituals?'<button data-v3-learn-ritual title="Aprender palavras">Aprender</button>':'<button data-v3="attacks" '+((c.attacks||[]).some(a=>a.isHealing)?'':'disabled')+'>Cura</button>'}<button data-zone="mode">${rituals?"Ataques":"Rituais"}</button><button data-zone="range">Alcance: ${names[zone(c)]}</button><button data-pass-turn>Passar rodada</button></div></div>`;
 }
 function media(c,own){if(own)c=window.ECO_ONLINE_TABLE?.artFor?.(c)||c;const m=c?.combatMedia||{},src=(conditionStacks(c,"transformado")&&m.transformed)||(own&&m.back)||m.dialogue||m.idle||c?.photo||c?.image;if(!src)return '<span class="zone-placeholder">'+esc(c?.name||"Personagem")+'</span>';return (/^data:video\//i.test(src)||/\.(mp4|webm)(?:$|[?#])/i.test(src))?`<video src="${esc(src)}" autoplay muted loop playsinline></video>`:`<img src="${esc(src)}" alt="">`;}
 function rangePopup(anchor,model,save){
   document.getElementById("eco-range-popup")?.remove();const menu=document.createElement("div");menu.id="eco-range-popup";menu.popover="auto";menu.setAttribute("aria-label","Escolher alcance");
   names.forEach((name,i)=>{const button=document.createElement("button"),cost=Math.abs(i-zone(model)),pa=Number(model.status?.paAtual??model.paAtual??0);button.textContent=name+" · "+(cost?cost+" PA":"Atual");button.disabled=!cost||cost>pa;button.onclick=()=>{const d=Math.abs(i-zone(model)),available=Number(model.status?.paAtual??model.paAtual??0);if(!d||d>available)return;menu.hidePopover();model.combatZone=i;model.status||={};model.status.paAtual=available-d;save()};menu.append(button)});
   document.body.append(menu);menu.addEventListener("toggle",ev=>{if(ev.newState==="closed")menu.remove()});menu.showPopover();const r=anchor.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(innerWidth-menu.offsetWidth-4,r.right-menu.offsetWidth))+"px";menu.style.top=Math.max(4,r.top-menu.offsetHeight-6)+"px";menu.querySelector("button:not(:disabled)")?.focus();
 }
 function range(){
   const c=currentTableCharacter,origin=zone(c);
   openTablePanel("ALCANCE","Posição na cena",names.map((name,i)=>{const cost=Math.abs(i-origin), occupants=allies().filter(p=>{const v=currentTableCampaign.combat?.playerVitals?.[p.characterId]||p.onlineVitals||((typeof getLiveCharacter==="function")&&getLiveCharacter(p.characterId));return v && zone(v)===i}).map(p=>esc(p.name)).join(", ");return `<button class="table-panel-card" data-zone-to="${i}" ${!cost||cost>Number(c.status.paAtual)?"disabled":""}>${name} · ${cost?cost+" PA":"Atual"}${occupants?" · "+occupants:""}</button>`}).join(""));
   document.querySelectorAll("[data-zone-to]").forEach(b=>b.onclick=()=>{const to=Number(b.dataset.zoneTo),cost=Math.abs(to-zone(c));if(!cost||cost>c.status.paAtual)return;c.combatZone=to;c.status.paAtual-=cost;window.ECO_SHEET_V3.persist(c);closeCurrentPanel();});
 }
 document.addEventListener("contextmenu",e=>{if(enabled()&&e.target.closest(".table-play-area")&&!e.target.closest("input,textarea")){e.preventDefault();e.stopImmediatePropagation();wheel=!wheel;redraw()}},true);
 document.addEventListener("click",e=>{
   if(!enabled())return;
   if(conditionStacks(currentTableCharacter,"controlado")&&e.target.closest('.zone-actions button:not([data-zone="mode"]),[data-zone="reaction"],[data-zone="range"],[data-zone="target"]')){
       e.preventDefault();e.stopImmediatePropagation();addLocalAttackNotice("O mestre controla esta ficha.");return;
   }
   if(wheel&&e.target.closest(".zone-wheel [data-v3]")){wheel=false;requestAnimationFrame(redraw)}
   const b=e.target.closest("[data-zone]");if(!b)return;
   switch(b.dataset.zone){
     case "art":if(!allyId)window.ECO_SHEET_V3.openArtManager(currentTableCharacter);return;
     case "reaction":openPreparedReactions(currentTableCharacter);return;
     case "range":rangePopup(b,currentTableCharacter,()=>window.ECO_SHEET_V3.persist(currentTableCharacter));return;
     case "mode":rituals=!rituals;break;
     case "wheel":wheel=!wheel;break;
     case "allies":{const ids=["",...allies().map(v=>v.characterId)];allyId=ids[(ids.indexOf(allyId)+1)%ids.length];break}
     case "target":{const list=enemies(),i=list.findIndex(v=>eid(v)===targetId),t=list[i];if(!t)return;if(pendingAttackApplication){applyPendingAttackToTarget("enemy",t);return}if(pendingDamageApplication){applyPendingDamageToTarget("enemy",t);return}targetId=eid(list[(i+1)%list.length]);break}
   }redraw();
 });
 window.ECO_ZONES={conditionIcons,hud,zone,enabled,rangePopup,get targetId(){return targetId},get viewedPlayerId(){return allies().find(p=>p.characterId===allyId)?.characterId||currentTableCharacter?.id}};
})();
