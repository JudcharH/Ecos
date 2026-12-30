(function(){
"use strict";
const str=(v,n=100)=>typeof v==="string"?v.slice(0,n):"";
const pos=v=>Number.isInteger(v)&&v>=1&&v<=6?v:0;
const art=v=>typeof v==="string"&&(/^\/?assets\/[a-z0-9_./-]+$/i.test(v)||v.length<=900000&&/^data:image\/(?:webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(v))?v.slice(0,900000):"";
const asset=v=>typeof v==="string"&&/^\/?assets\/[a-z0-9_./-]+$/i.test(v)?v.slice(0,240):"";
const player=(v,id)=>({characterId:id,name:str(v.name)||"Personagem",position:pos(v.position),photo:asset(v.photo)});
const integer=(v,max=100000)=>Math.min(max,Math.max(0,Math.trunc(Number(v)||0)));
const MEDIA_SLOTS=new Set(["back","idle","rest","dialogue","woundedIdle","transformed","attack","damage","movement","ability","dying","death"]);
function applyCampaignMedia(s,character){
    if(!s||!character)return character;
    const rawId=String(character.sheetId||character.id||character.characterId||"");
    const characterId=s.roster?.find(v=>"eco-player-"+v.uid===rawId)?.characterId||rawId;
    if(!characterId)return character;
    for(const media of s.media?.values?.()||[]){
        if(String(media.characterId)!==characterId||!MEDIA_SLOTS.has(media.slot)||!media.content)continue;
        character.combatMedia=character.combatMedia&&typeof character.combatMedia==="object"?character.combatMedia:{};
        character.combatMedia[media.slot]=media.content;
        if(media.slot==="idle")character.photo=media.content;
        if(media.slot==="woundedIdle")character.woundedPhoto=media.content;
    }
    return character;
}
function sharedMedia(s,characterId,slot){
    return [...(s?.media?.values?.()||[])].find(media=>String(media.characterId)===String(characterId)&&media.slot===slot)?.content||"";
}
function publicRoll(v){
    if(!v||v.type!=="roll"||!str(v.id,100))return null;
    return {
        id:str(v.id,100),type:"roll",author:str(v.author,80),role:str(v.role,20),characterId:str(v.characterId,100),
        label:str(v.label,140),formula:str(v.formula,120),total:Number.isFinite(Number(v.total))?Math.trunc(Number(v.total)):0,
        detail:str(v.detail,180),rollKind:str(v.rollKind,30),attackName:str(v.attackName,80),attackSkill:str(v.attackSkill,40),
        damageType:str(v.damageType,40),element:str(v.element,30),isRitual:v.isRitual===true,isCounterAttack:v.isCounterAttack===true,
        enemyInstanceId:str(v.enemyInstanceId,100),attackVariant:str(v.attackVariant,20),enemyCritical:v.enemyCritical===true,
        playerCritical:v.playerCritical===true,success:typeof v.success==="boolean"?v.success:null,
        testSuccess:typeof v.testSuccess==="boolean"?v.testSuccess:null,dt:integer(v.dt,1000),resistanceDT:integer(v.resistanceDT,1000),
        createdAt:integer(v.createdAt,Number.MAX_SAFE_INTEGER)
    };
}
function publicRolls(list,limit=20){
    return (Array.isArray(list)?list:[]).filter(v=>v?.type==="roll").slice(-limit).map(publicRoll).filter(Boolean);
}
function projectBody(source={}){
    const parts=["head","chest","leftArm","rightArm","leftLeg","rightLeg"],body=source.body||{};
    return {
        body:Object.fromEntries([...parts,...parts.map(key=>key+"Max"),"temporaryPV"].filter(key=>body[key]!=null).map(key=>[key,integer(body[key])])),
        bodyMaximums:Object.fromEntries(parts.filter(key=>source.bodyMaximums?.[key]!=null).map(key=>[key,integer(source.bodyMaximums[key])])),
        bodyState:Object.fromEntries(parts.filter(key=>source.bodyState?.[key]&&typeof source.bodyState[key]==="object").map(key=>[key,{type:str(source.bodyState[key].type,20),name:str(source.bodyState[key].name,60),currentPV:integer(source.bodyState[key].currentPV),maxPV:integer(source.bodyState[key].maxPV)}])),
        heart:{current:integer(source.heart?.current),max:integer(source.heart?.max)}
    };
}
function projectSheet(c){
    const status=c.status||{},attributes=c.attributes||{};
    const skills=Array.isArray(c.skills)?c.skills:[];
    const attacks=[c.attacks,c.quickAttacks,c.ataquesRapidos].find(Array.isArray)||[];
    const projectedBody=projectBody(c);
    return {
        id:str(c.id,100),updatedAt:integer(c.updatedAt,Number.MAX_SAFE_INTEGER),name:str(c.name)||"Personagem",title:str(c.title),photo:asset(c.photo),level:Math.max(1,integer(c.level,100)),lifeMode:c.lifeMode==="body"?"body":"classic",
        age:integer(c.age,99999),atlasInterest:scope&&!scope.owner?(sessionStorage.getItem("eco-interest-"+scope.sharedId)||""):"",
        ...projectedBody, combatZone:Math.min(3,integer(c.combatZone,3)),
        damageReduction:{...Object.fromEntries(["total","general","manual","itemBonus",...CHARACTER_RD_TYPES].filter(key=>c.damageReduction?.[key]!=null).map(key=>[key,integer(c.damageReduction[key])])),
            typedVersion:integer(c.damageReduction?.typedVersion,2),
            byType:Object.fromEntries(Object.entries(c.damageReduction?.byType||{}).map(([key,value])=>[key,c.damageReduction?.typedVersion===2?(["half","immune"].includes(value)?value:"none"):integer(value)]))},
        ecoV3:{fortificationEncounter:str(c.ecoV3?.fortificationEncounter,100),trueDamage:integer(c.ecoV3?.trueDamage,99999),version:integer(c.ecoV3?.version,100),pvAdjustment:Number(c.ecoV3?.pvAdjustment)||0,pmAdjustment:Number(c.ecoV3?.pmAdjustment)||0,
            ...(c.ecoV3?.experience?{experience:{
                ...(c.ecoV3.experience.base?{base:{
                    attributes:Object.fromEntries(["corpo","foco","nexo"].map(k=>[k,integer(c.ecoV3.experience.base.attributes?.[k],99)])),
                    pvAdjustment:Number(c.ecoV3.experience.base.pvAdjustment)||0,
                    pmAdjustment:Number(c.ecoV3.experience.base.pmAdjustment)||0,
                    skills:Object.fromEntries(Object.entries(c.ecoV3.experience.base.skills||{}).map(([k,n])=>[str(k,100),integer(n,3)])),
                    powers:(c.ecoV3.experience.base.powers||[]).map(id=>str(id,100))
                }}:{}),
                initialGrant:!!c.ecoV3.experience.initialGrant,balance:integer(c.ecoV3.experience.balance,1000),highest:integer(c.ecoV3.experience.highest,99),
                startingLevel:integer(c.ecoV3.experience.startingLevel,99),flatPM:!!c.ecoV3.experience.flatPM,
                traits:(c.ecoV3.experience.traits||[]).map(t=>({name:str(t.name,60),rank:integer(t.rank,1000)}))
            }}:{}),powers:(Array.isArray(c.ecoV3?.powers)?c.ecoV3.powers:[]).slice(0,256).map(v=>({id:str(v?.id,100),activation:str(v?.activation,30),specialistSkill:str(v?.specialistSkill,60),immuneCondition:str(v?.immuneCondition,50),name:str(v?.name),description:str(v?.description,160),category:str(v?.category,30),element:str(v?.element,30)}))},
        attributes:Object.fromEntries(["corpo","foco","nexo","presteza","vig"].filter(key=>attributes[key]!=null).map(key=>[key,integer(attributes[key],100)])),
        defense:{total:integer(c.defense?.total??status.defense)},
        combatPressure:integer(c.combatPressure),
        status:Object.fromEntries(["pvAtual","pvMax","pmAtual","pmMax","paAtual","paMax","defense","rd","pvTemp"].map(key=>[key,integer(status[key])])),
        perceptionBonus:Number(c.perceptionBonus)||0,
        conditions:(Array.isArray(c.conditions)?c.conditions:[]).slice(0,40).map(v=>typeof v==="string"?str(v):{id:str(v?.id),name:str(v?.name),stacks:Math.max(1,integer(v?.stacks,100)),stealth:Number(v?.stealth)||0,expiresRound:integer(v?.expiresRound),source:str(v?.source),locked:!!v?.locked,pairId:str(v?.pairId),partnerType:str(v?.partnerType),partnerId:str(v?.partnerId),weapons:(Array.isArray(v?.weapons)?v.weapons:[]).slice(0,100).map(w=>({name:str(w.name),damage:str(w.damage),skill:str(w.skill),damageType:str(w.damageType)}))}).filter(Boolean),
        skills:skills.slice(0,50).map(v=>({name:str(v?.name||v?.id),training:str(v?.training||v?.treino,24),bonus:integer(v?.bonus,100),penalty:integer(v?.penalty??v?.penalidade,100)})),
        attacks:attacks.slice(0,30).map(v=>({
            damageType:str(v?.damageType,40),name:str(v?.name),attack:str(v?.attack||v?.roll,100),damage:str(v?.damage||v?.dano,100),
            skill:str(v?.skill||v?.skillName,30),isHealing:v?.isHealing===true,extraPA:integer(v?.extraPA,5),
            ignoreRD:integer(v?.ignoreRD,100),targetPositions:Array.isArray(v?.targetPositions)?v.targetPositions.map(pos).filter(Boolean).slice(0,6):[]
        })),
        onlineRolls:publicRolls(c.onlineRolls,12)
    };
}
function mergeCharacterArtwork(incoming,local){
    if(!local||typeof local!=="object")return incoming;
    const merged={...local,...incoming};
    for(const key of ["photo","image","woundedPhoto"]){
        if(!merged[key])merged[key]=local[key]||"";
    }
    for(const key of ["combatMedia","restMedia"]){
        const localMedia=local[key]&&typeof local[key]==="object"?local[key]:{};
        const incomingMedia=incoming[key]&&typeof incoming[key]==="object"?incoming[key]:{};
        merged[key]={...localMedia,...incomingMedia};
        for(const [mediaKey,mediaValue] of Object.entries(localMedia)){
            if(!merged[key][mediaKey])merged[key][mediaKey]=mediaValue;
        }
    }
    return merged;
}
function project(c){
    return {
        atlas:c.atlas||null,
        atlasInterests:scope?.interests||[],
        players:(c.players||[]).filter(v=>v.characterId).slice(0,12).map(v=>({...player(v,str(v.characterId)),sheetId:str(v.sheetId||v.remoteCharacterId,100)})),
        enemies:(c.enemies||[]).filter(v=>pos(v.position)&&(v.enemyId||v.id)).slice(0,12).map(v=>({
            enemyId:str(v.enemyId||v.id),name:str(v.name)||"Ameaça",position:pos(v.position),conditions:visibleConditions(v.conditions),
            size:Math.max(1,Math.min(6,Math.trunc(Number(v.size)||1))),photo:asset(v.photo),type:str(v.type,20)
        })),
        npcs:(c.npcs||[]).slice(0,12).map(v=>({
            npcId:str(v.npcId||v.id),templateId:str(v.templateId,100),name:str(v.name)||"Aliado",
            photo:asset(v.photo),npcRole:str(v.npcRole,30),npcLevel:Math.max(1,Math.min(3,integer(v.npcLevel,3))),
            status:{pvAtual:integer(v.status?.pvAtual??v.pv),pvMax:integer(v.status?.pvMax??v.pv)},helpState:v.helpState&&typeof v.helpState==="object"?{
                usedRound:integer(v.helpState.usedRound,100000),used:!!v.helpState.used,action:str(v.helpState.action,30)
            }:{}
        })).filter(v=>v.npcId)
    };
}
function visibleConditions(list){
    return (Array.isArray(list)?list:[]).slice(0,40).filter(Boolean).map(entry=>typeof entry==="string"?str(entry):{id:str(entry.id),name:str(entry.name),stealth:Number(entry.stealth)||0,expiresRound:integer(entry.expiresRound),stacks:Math.max(1,integer(entry.stacks,100))});
}
function projectCombat(combat={},rollMessages=[]){
    const participants=list=>(Array.isArray(list)?list:[]).slice(0,24).filter(v=>["player","enemy"].includes(v?.type)).map(v=>{
        const id=str(v.type==="player"?v.characterId:v.enemyId||v.id);
        return {id,type:v.type,[v.type==="player"?"characterId":"enemyId"]:id,name:str(v.name),position:pos(v.position),rolled:v.rolled===true,result:v.rolled===true&&Number.isFinite(v.result)?v.result:null};
    }).filter(v=>v.id);
    const request=combat.initiativeRequest;
    const attack=combat.pendingAttack,receipt=combat.onlineDamage;
    // Até 12 participantes podem ter duas chaves (UID e ID da ficha), para
    // que todos os clientes resolvam a mesma barra sem depender do cache local.
    const playerVitals=Object.fromEntries(Object.entries(combat.playerVitals||{}).slice(0,24).map(([id,v])=>[
        str(id,100),
        {fortificationEncounter:str(v?.fortificationEncounter,100),conditions:visibleConditions(v?.conditions),combatZone:integer(v?.combatZone,3),pmAtual:integer(v?.pmAtual),paAtual:integer(v?.paAtual),defense:integer(v?.defense),pvAtual:integer(v?.pvAtual),pvMax:integer(v?.pvMax),pvTemp:integer(v?.pvTemp),wounded:v?.wounded===true,lifeMode:v?.lifeMode==="body"?"body":"classic",...projectBody(v||{})}
    ]).filter(([id])=>id));
    return {
        fortificationEncounter:str(combat.fortificationEncounter,100),onlineEncounterId:str(combat.onlineEncounterId),
        active:combat.active===true,round:integer(combat.round),currentTurnIndex:integer(combat.currentTurnIndex,23),
        waitingNextRound:combat.waitingNextRound===true,
        hostHeartbeat:integer(combat.hostHeartbeat,Number.MAX_SAFE_INTEGER),
        playerVitals,
        publicRolls:publicRolls(rollMessages),
        turnOrder:participants(combat.turnOrder),
        onlineAttack:attack?.onlineTarget&&attack.active?{
            id:str(attack.id),target:str(attack.targetCharacterId),name:str(attack.attackName),
            attacker:str(attack.attackerName),enemyId:str(attack.attackerEnemyId),total:integer(attack.attackResult)
        }:combat.onlineAttack||null,
        onlineDamage:receipt?{
            id:str(receipt.id),target:str(receipt.target),name:str(receipt.name),hit:receipt.hit===true,
            surpriseAttack:!!receipt.surpriseAttack,spentMiragem:!!receipt.spentMiragem,spentDodge:!!receipt.spentDodge,spentCounter:!!receipt.spentCounter,damageType:str(receipt.damageType),damage:integer(receipt.damage),blockBonus:integer(receipt.blockBonus),paCost:integer(receipt.paCost,6),acked:receipt.acked===true,
            outgoing:receipt.outgoing===true,landed:receipt.landed===true,
            attackTotal:integer(receipt.attackTotal),rolledDamage:integer(receipt.rolledDamage)
        }:null,
        initiativeRequest:request?.active&&request.id?{id:str(request.id),active:true,participants:participants(request.participants)}:null
    };
}
function playerVitalIndex(sheets,roster=[]){
    const result={};
    for(const entry of (Array.isArray(roster)?roster:[]).slice(0,12)){
        const uid=str(entry.uid,100),sheet=sheets.get("eco-player-"+uid)||sheets.get(str(entry.characterId,100)),characterId=str(sheet?.id||entry.characterId,100);
        if(!uid||!sheet)continue;
        const vital={fortificationEncounter:str(sheet.ecoV3?.fortificationEncounter,100),conditions:visibleConditions(sheet.conditions),combatZone:integer(sheet.combatZone,3),pmAtual:integer(sheet.status?.pmAtual),paAtual:integer(sheet.status?.paAtual),defense:integer(sheet.defense?.total),pvAtual:integer(sheet.status?.pvAtual),pvMax:integer(sheet.status?.pvMax),pvTemp:integer(sheet.status?.pvTemp),wounded:(sheet.conditions||[]).some(value=>String(typeof value==="string"?value:value?.id||value?.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()==="machucado"),lifeMode:sheet.lifeMode==="body"?"body":"classic",body:sheet.body||{},bodyMaximums:sheet.bodyMaximums||{},bodyState:sheet.bodyState||{},heart:sheet.heart||{current:0,max:0}};
        result["eco-player-"+uid]=vital;
        if(characterId)result[characterId]=vital;
    }
    return result;
}
function applyHostVitals(s,character=currentTableCharacter){
    if(!s||s.owner||!character)return false;
    const own="eco-player-"+s.uid,vital=s.combat?.playerVitals?.[own]||s.combat?.playerVitals?.[String(character.id||"")];
    if(!vital||Number(vital.pvMax)<=0)return false;
    const targets=new Set([character]);
    if(typeof getLiveCharacter==="function"){const live=getLiveCharacter(character.id);if(live)targets.add(live);}
    for(const target of targets){
        target.status=target.status&&typeof target.status==="object"?target.status:{};
        const pendingFortification=s.combat?.active&&s.combat.fortificationEncounter&&target.ecoV3?.fortificationEncounter===s.combat.fortificationEncounter&&vital.fortificationEncounter!==s.combat.fortificationEncounter;
        for(const key of ["pvAtual","pvMax","pvTemp"]){if(key==="pvTemp"&&pendingFortification)continue;if(vital[key]!=null)target.status[key]=integer(vital[key]);}
        if(vital.lifeMode)target.lifeMode=vital.lifeMode==="body"?"body":"classic";
        if(vital.body&&typeof vital.body==="object")target.body={...(target.body||{}),...vital.body};
        if(vital.bodyMaximums&&typeof vital.bodyMaximums==="object")target.bodyMaximums={...(target.bodyMaximums||{}),...vital.bodyMaximums};
        if(vital.bodyState&&typeof vital.bodyState==="object")target.bodyState={...(target.bodyState||{}),...vital.bodyState};
        if(vital.heart&&typeof vital.heart==="object")target.heart={...(target.heart||{}),...vital.heart};
        if(pendingFortification&&target.body)target.body.temporaryPV=target.status.pvTemp;
        persistCanonicalCharacter(target);
    }
    if(typeof currentTableCampaign!=="undefined")for(const entry of currentTableCampaign?.players||[]){
        if(String(entry.characterId)!==String(character.id)&&String(entry.characterId)!==own)continue;
        entry.status={...(entry.status||{}),pvAtual:integer(vital.pvAtual),pvMax:integer(vital.pvMax),pvTemp:integer(vital.pvTemp)};
        entry.lifeMode=vital.lifeMode||entry.lifeMode;
    }
    return true;
}
function mergePublicRolls(incoming){
    if(!Array.isArray(incoming)||!incoming.length||!currentTableCampaign)return false;
    const messages=Array.isArray(currentTableCampaign.chatMessages)?currentTableCampaign.chatMessages:(currentTableCampaign.chatMessages=[]);
    const known=new Set(messages.map(message=>String(message?.id||"")));
    let changed=false;
    for(const value of incoming){
        const roll=publicRoll(value);
        if(!roll||known.has(roll.id))continue;
        known.add(roll.id);messages.push(roll);changed=true;
    }
    if(changed){
        currentTableCampaign.chatMessages=messages.slice(-200);
        if(typeof renderPublicChat==="function")renderPublicChat();
    }
    return changed;
}
function turnKey(c){
    return c?.active&&!c.waitingNextRound&&c.onlineEncounterId?
        [c.onlineEncounterId,c.round,c.currentTurnIndex].join(":"):"";
}
function guestCommand(kind,value,keyOverride){
    if(!currentTableCampaign?.sharedGuest)return false;
    const s=scope,combat=currentTableCampaign.combat;
    if(!s||s.owner||s.auth.currentUser?.uid!==s.uid){
        status("Aguardando conexão com a mesa online.");
        return true;
    }
    const key=keyOverride||(kind==="initiative"?combat?.initiativeRequest?.id:turnKey(combat));
    if(!key)return true;
    const payload={kind,key,value:["initiative","reaction","move"].includes(kind)?Math.trunc(Number(value)||0):0};
    void s.api.setDoc(s.commandRef,payload).catch(error=>{status("Não foi possível enviar a ação ao mestre.");console.error(error?.code);});
    return true;
}
function applyCommand(s,uid,command){
    if(scope!==s||!s.owner||s.auth.currentUser?.uid!==s.uid||currentTableCampaign?.id!==s.localId)return false;
    refreshCurrentTableCampaign();
    const c=currentTableCampaign.combat,id="eco-player-"+uid;
    if(command.kind==="move"){
        const position=Number(command.value),key=String(command.key||"");
        const issuedAt=Number(key.match(/^move-(\d+)-/)?.[1]||0);
        if(!key||!issuedAt||Date.now()-issuedAt>30000||issuedAt>Date.now()+5000||s.lastMoveKey===uid+":"+key||!Number.isInteger(position)||position<1||position>6)return false;
        const player=(currentTableCampaign.players||[]).find(item=>String(item.characterId)===id);
        if(!player||(currentTableCampaign.players||[]).some(item=>item!==player&&Number(item.position)===position))return false;
        s.lastMoveKey=uid+":"+key;player.position=position;player.onlinePresence=true;
        saveTableCampaign();renderCombatPositions();return true;
    }
    if(command.kind==="strike"){
        const key=turnKey(c),sheet=getSheet(id);
        const used=c.onlineStrikeLog?.key===key?c.onlineStrikeLog.nonces:[];
        if(!sheet||conditionStacks(sheet,"controlado")||!key||key!==command.key||c.turnOrder?.[c.currentTurnIndex]?.characterId!==id||
            c.pendingAttack?.active||c.pendingEnemyAttack?.active||c.damageContext?.active||isWaiting(c)||used.includes(command.nonce)||used.length>=100||
            pendingAttackApplication||pendingDamageApplication||pendingBodyDamageApplication)return false;
        const target=(currentTableCampaign.enemies||[]).find(v=>String(v.enemyId||v.id)===command.target);
        const strike=prepareStrike(sheet,command.value,target);
        if(!strike||sheet.status.paAtual<1+strike.attack.extraPA)return false;
        c.onlineStrikeLog={key,nonces:[...used,command.nonce]};
        saveTableCampaign();
        launchStrike(id,sheet,target,strike,command.nonce,1+strike.attack.extraPA);
        return true;
    }
    if(command.kind==="ack"&&c?.onlineDamage?.id===command.key&&c.onlineDamage.target===id&&!c.onlineDamage.acked){
        const request=c.pendingAttack,counter=request?.id===command.key?request.onlineCounter:null;
        c.onlineDamage.acked=true;
        if(request?.id===command.key)delete request.onlineCounter;
        saveTableCampaign();
        if(request?.id===command.key)finishPreparedCounter(request);
        if(counter){
            const sheet=getSheet(id),target=(currentTableCampaign.enemies||[]).find(v=>String(v.enemyId||v.id)===String(counter.enemyId));
            const strike=sheet&&sheet.status.pvAtual>0&&prepareStrike(sheet,counter.index,target);
            if(strike&&sheet.status.paAtual>=strike.attack.extraPA)launchStrike(id,sheet,target,strike,"counter-"+command.key,strike.attack.extraPA,true);
        }
        return true;
    }
    if(command.kind==="reaction"){
        const request=c?.pendingAttack,sheet=getSheet(id);
        if(!sheet||!request?.onlineTarget||!request.active||request.resolved||request.id!==command.key||request.targetCharacterId!==id)return false;
        const counterIndex=Number.isInteger(command.value)&&command.value>=3&&command.value<=32?command.value-3:null;
        const type=counterIndex!==null?"counter":["guard","block","dodge"][command.value];
        if(!type||(type!=="guard"&&sheet.status.paAtual<1))return false;
        if(counterIndex!==null){
            const target=(currentTableCampaign.enemies||[]).find(v=>String(v.enemyId||v.id)===String(request.attackerEnemyId));
            const strike=prepareStrike(sheet,counterIndex,target);
            if(!strike||sheet.status.paAtual<1+strike.attack.extraPA)return false;
            request.onlineCounter={index:counterIndex,enemyId:request.attackerEnemyId};
        }
        const defense=Math.max(0,sheet.defense.total-sheet.combatPressure);
        const snapshot={...sheet,conditions:structuredClone(sheet.conditions||[])};
        const dodge=!request.surpriseAttack&&!request.desprevenido&&spendPreparedReaction(snapshot,"reacao-esquiva");
        const prepared=takeCounter(snapshot,request,"player");
        request.preparedCounter=prepared?{...prepared,actorId:id}:null;
        request.spentDodge=dodge;
        request.spentMiragem=consumeMiragem(snapshot);
        const finalDefense=defense+(dodge?5:0)+(type==="dodge"?Math.max(0,Number(rollDodgeReadiness(sheet)?.total)||0):0);
        const blockBonus=type==="block"?integer(sheet.attributes.vig):0,paCost=type==="guard"?0:1;
        Object.assign(request,{active:false,resolved:true,hit:!request.spentMiragem&&Number(request.attackResult)>=finalDefense,
            reaction:{type,finalDefense,baseDefense:defense,reactionRD:blockBonus,blockBonus,paCost}});
        markAttackMessageAsApplied(request);
        if(request.hit)c.damageContext={active:true,consumed:false,attackRequestId:request.id,targetCharacterId:id,reaction:type};
        else c.onlineDamage={id:request.id,target:id,name:request.attackName,hit:false,damage:0,spentMiragem:request.spentMiragem,spentDodge:dodge,spentCounter:!!prepared,blockBonus,paCost,acked:false};
        saveTableCampaign();
        return true;
    }
    if(command.kind==="initiative"){
        const request=c?.initiativeRequest;
        const participant=request?.participants?.find(v=>v.type==="player"&&v.characterId===id);
        if(!request?.active||request.id!==command.key||!participant||participant.rolled||!Number.isInteger(command.value)||Math.abs(command.value)>500)return false;
        participant.rolled=true;participant.result=command.value;
        saveTableCampaign();
        finalizeInitiativeIfReady();
        return true;
    }
    if(command.kind==="pass"&&!conditionStacks(getSheet(id),"controlado")&&turnKey(c)&&turnKey(c)===command.key&&c.turnOrder?.[c.currentTurnIndex]?.characterId===id&&!c.pendingAttack?.active&&!c.pendingEnemyAttack?.active&&(!c.onlineDamage||c.onlineDamage.acked)){
        passCurrentCombatTurn();
        return true;
    }
    return false;
}
function safeDamageFormula(value){
    const formula=String(value||"").replace(/\s/g,"").toLowerCase();
    if(formula.length>100||!/^\d{1,3}(?:d\d{1,3})?(?:[+-]\d{1,3}(?:d\d{1,3})?)*$/.test(formula))return "";
    return [...formula.matchAll(/(\d+)d(\d+)/g)].every(([,dice,sides])=>Number(dice)<=30&&Number(sides)<=100&&Number(sides)>0)?formula:"";
}
function prepareStrike(sheet,index,target){
    const attack=sheet.attacks[index];
    if(!attack||attack.isHealing||!target||!seesCombatTarget(sheet,target)||!pos(target.position)||Number(target.status?.pvAtual??target.pv??1)<=0||
        (String(attack.skill).toLowerCase()==="luta" && sheet.combatZone>0))return null;
    const formula=safeDamageFormula(resolveCharacterFormula(attack.damage,sheet));
    return formula?{attack,formula}:null;
}
function launchStrike(id,sheet,target,strike,nonce,cost,counter=false){
    const {attack,formula}=strike;
    const skill=sheet.skills.find(v=>normalizeEnemyAbilityId(v.name)===normalizeEnemyAbilityId(attack.skill));
    const ranged=normalizeEnemyAbilityId(attack.skill)==="pontaria";
    const roll=rollCharacterTrainedTest(/^(?:0|1d4|1d8|1d12)$/.test(skill?.training)?skill.training:"0",
        conditionAttribute(sheet,ranged?"foco":"corpo",integer(sheet.attributes[ranged?"foco":"corpo"],100))+(skill?.bonus||0)-(skill?.penalty||0)-conditionSkillPenalty(sheet,attack.skill));
    if(!roll)return;
    const name=counter?"Contra-ataque • "+attack.name:attack.name;
    addRollChatMessage(`Ataque online • ${name} • ${sheet.name}`,roll.formula,roll.total,enemyRollDetail(roll),{rollKind:"attack",attackName:name,applied:false});
    pendingAttackApplication={messageId:currentTableCampaign.chatMessages?.at(-1)?.id,attackName:name,attackResult:roll.total,attackerCharacterId:id,attackerName:sheet.name,attackSkill:attack.skill,
        onlineStrike:{nonce,formula:roll.critical?addEnemyDamageDice(formula,2):formula,cost,ignoreRD:attack.ignoreRD}};
    const recipient=protectionTarget("enemy",target);
    if(recipient?.type==="enemy")resolveAttackAgainstEnemy(recipient.entity);
    else if(recipient?.entity)applyPendingAttackToTarget("player",recipient.entity);
    else resolveAttackAgainstEnemy(target);
}
function chooseStrike(index,kind){
    if(currentTableRole!=="player"||!currentTableCampaign?.sharedGuest)return false;
    const s=scope,c=currentTableCampaign.combat,character=currentTableCharacter;
    if(kind!=="attack"){status("Na mesa online, o dano é resolvido depois da reação.");return true;}
    const key=turnKey(c),attack=projectSheet(character||{}).attacks[index];
    if(!s||s.owner||s.auth.currentUser?.uid!==s.uid||!key||!canPassCurrentTurn()||!attack||attack.isHealing){
        status("Espere seu turno para atacar na mesa online.");return true;
    }
    const targets=(currentTableCampaign.enemies||[]).filter(v=>pos(v.position)&&seesCombatTarget(character,v)&&(String(attack.skill).toLowerCase()!=="luta"||!character.combatZone)&&(!window.ECO_ZONES?.targetId||String(v.enemyId||v.id)===window.ECO_ZONES.targetId));
    const target=targets[0];if(!target){status("Nenhuma ameaça visível no alcance.");return true}
    (async()=>{
        try{
            await s.api.setDoc(s.sheetRef,{sheet:JSON.stringify(projectSheet(currentTableCharacter))});
            await s.api.setDoc(s.commandRef,{kind:"strike",key,value:index,target:String(target.enemyId||target.id),nonce:crypto.randomUUID()});
            closeCurrentPanel();
            status("Ataque enviado • aguardando resolução do mestre");
        }catch(error){status("Não foi possível enviar o ataque.");console.error(error?.code);}
    })();
    return true;
}
function controlledStrike(id,index,targetId){
    const sheet=getSheet(id),c=currentTableCampaign?.combat;
    const target=currentTableCampaign?.enemies?.find(e=>String(e.enemyId||e.id)===String(targetId));
    if(!scope?.owner||!sheet||!conditionStacks(sheet,"controlado")||c?.pendingAttack?.active||c?.pendingEnemyAttack?.active||c?.damageContext?.active||isWaiting(c))return false;
    const strike=prepareStrike(sheet,index,target);
    if(!strike||sheet.status.paAtual<1+strike.attack.extraPA)return false;
    launchStrike(id,sheet,target,strike,crypto.randomUUID(),1+strike.attack.extraPA);
    return true;
}
function finishStrike(request){
    const strike=request.onlineStrike,c=currentTableCampaign.combat;
    if(!strike||c.onlineDamage?.id===strike.nonce)return;
    const receipt=c.onlineDamage={id:strike.nonce,target:request.attackerCharacterId,name:request.attackName,hit:false,damage:0,blockBonus:0,paCost:strike.cost,acked:false,outgoing:true,landed:request.hit===true,attackTotal:request.attackResult,rolledDamage:0};
    if(request.hit){
        const result=rollDiceExpression(strike.formula),enemy=(currentTableCampaign.enemies||[]).find(v=>String(v.enemyId||v.id)===String(request.targetEnemyId));
        if(result&&enemy){
            receipt.rolledDamage=result.total;
            saveTableCampaign();
            addRollChatMessage(`Dano online • ${request.attackName}`,strike.formula,result.total,enemyRollDetail(result),{rollKind:"damage",applied:false});
            pendingDamageApplication={messageId:currentTableCampaign.chatMessages?.at(-1)?.id,damage:result.total,attackName:request.attackName,attackerCharacterId:request.attackerCharacterId,ignoreRD:strike.ignoreRD};
            applyDamageToEnemy(enemy);
        }
    }
    saveTableCampaign();
}
let scope,timer,applying=false;
const BRIDGE_HEARTBEAT_MS=15000,BRIDGE_TIMEOUT_MS=45000;
function bridgeOnline(lastSeen,now=Date.now()){return Number(lastSeen)>0&&now-Number(lastSeen)<=BRIDGE_TIMEOUT_MS;}
function targetModel(id){
    const sheet=getSheet(id);
    return sheet?{...sheet,id}:null;
}
function isWaiting(c){
    return Boolean(c?.onlineDamage&&!c.onlineDamage.acked);
}
function blocksMasterAdvance(c){
    return isWaiting(c)||Boolean(c?.pendingAttack?.onlineTarget&&(c.pendingAttack.active||c.damageContext?.active))||
        Boolean(c?.pendingEnemyAttack?.onlineStrike&&(c.pendingEnemyAttack.active||c.damageContext?.active));
}
function queueDamage(entry,data){
    const c=currentTableCampaign?.combat,request=c?.pendingAttack;
    if(!scope?.owner||!entry?.onlinePresence||!request?.onlineTarget||request.active||!request.hit||request.targetCharacterId!==entry.characterId||isWaiting(c)||c.damageContext?.consumed)return false;
    c.onlineDamage={id:request.id,target:entry.characterId,name:request.attackName,hit:true,damage:integer(data.damage),
        surpriseAttack:!!(request.surpriseAttack||request.desprevenido),spentDodge:!!request.spentDodge,spentCounter:!!request.preparedCounter,damageType:data.damageType||"impacto",blockBonus:request.reaction?.blockBonus||0,paCost:request.reaction?.paCost||0,acked:false};
    if(c.damageContext){c.damageContext.consumed=true;c.damageContext.active=false;}
    return true;
}
function applyReceipt(character,receipt,rd){
    const seen=Array.isArray(character.ecoOnlineReceipts)?character.ecoOnlineReceipts:[];
    if(seen.includes(receipt.id))return false;
    const status=character.status;
    status.paAtual=Math.max(0,integer(status.paAtual)-receipt.paCost);
    if(receipt.spentMiragem)consumeMiragem(character);
    if(receipt.spentDodge)spendPreparedReaction(character,"reacao-esquiva");
    if(receipt.spentCounter)takeCounter(character,{},"player");
    if(receipt.hit&&applySpecialDamage(character,receipt.damageType,Math.max(0,receipt.damage-rd-receipt.blockBonus),true)!==null){
        character.combatPressure=integer(character.combatPressure)+2;
        character.ecoOnlineReceipts=[...seen.slice(-39),receipt.id];
        return true;
    }
    const damage=ampararDamage(character,Math.max(0,receipt.damage-rd-receipt.blockBonus),!!receipt.surpriseAttack);
    const absorbed=Math.min(Math.max(integer(status.pvTemp),integer(character.body?.temporaryPV)),damage);
    const remaining=damage-absorbed,before=integer(status.pvAtual);
    status.pvTemp=Math.max(0,Math.max(integer(status.pvTemp),integer(character.body?.temporaryPV))-absorbed);
    if(character.body)character.body.temporaryPV=status.pvTemp;
    let heartLoss=Math.max(0,remaining-before);
    if(character.lifeMode==="body"&&character.body&&before>0&&remaining>0){
        let unspent=remaining,vitalityLoss=0;
        for(const part of ["leftArm","rightArm","leftLeg","rightLeg","head","chest"]){
            const limb=character.bodyState?.[part];
            if(limb?.type==="missing")continue;
            const source=limb?.type==="prosthetic"?limb:character.body;
            const key=source===limb?"currentPV":part;
            const available=integer(source[key]),loss=Math.min(available,unspent);
            if(!loss)continue;
            source[key]=available-loss;
            unspent-=loss;
            vitalityLoss+=part.endsWith("Arm")||part.endsWith("Leg")?Math.ceil(loss*.75):loss;
            if(!unspent||part==="chest"&&source[key]===0)break;
        }
        status.pvAtual=Math.max(0,before-vitalityLoss);
        heartLoss=status.pvAtual===0?unspent:0;
    }else status.pvAtual=Math.max(0,before-remaining);
    if(character.heart)character.heart.current=Math.max(0,integer(character.heart.current)-heartLoss);
    if(receipt.hit)character.combatPressure=integer(character.combatPressure)+2;
    character.ecoOnlineReceipts=[...seen.slice(-39),receipt.id];
    return true;
}
async function receiveCombat(s){
    if(scope!==s||s.owner||s.auth.currentUser?.uid!==s.uid)return;
    const own="eco-player-"+s.uid,attack=s.combat?.onlineAttack,receipt=s.combat?.onlineDamage;
    if(s.combat?.active&&s.combat.onlineEncounterId&&s.combat.round>1&&s.combat.turnOrder.some(v=>v.characterId===own)){
        refreshCurrentTableCharacter();
        const character=currentTableCharacter,roundKey=s.combat.onlineEncounterId+":"+s.combat.round;
        if(character?.status&&character.ecoOnlineRound!==roundKey){
            character.ecoOnlineRound=roundKey;
            character.combatPressure=0;
            character.status.paAtual=integer(character.status.paMax);
            saveDamagedCharacter(character);
            document.dispatchEvent(new CustomEvent("eco:v3-render"));
        }
    }
    if(attack?.target===own&&s.shownAttack!==attack.id){
        s.shownAttack=attack.id;
        guestCommand("reaction",0,attack.id);
    }
    if(receipt?.target!==own||receipt.acked||s.processing===receipt.id)return;
    s.processing=receipt.id;
    try{
        refreshCurrentTableCharacter();
        const character=currentTableCharacter;
        if(!character)return;
        ensureCharacterHeart(character);
        if(applyReceipt(character,receipt,characterDamageReductionFor(character,receipt.damageType||"impacto",receipt.damage))){
            if(character.heart.current<=0)markCharacterDead(character);
            if(!saveDamagedCharacter(character))throw new Error("Não foi possível salvar a ficha.");
            document.dispatchEvent(new CustomEvent("eco:v3-render"));
        }
        // Publish the updated resources before allowing the master to continue.
        await s.api.setDoc(s.sheetRef,{sheet:JSON.stringify(projectSheet(character))});
        await s.api.setDoc(s.commandRef,{kind:"ack",key:receipt.id,value:0});
        status(receipt.outgoing?(receipt.landed?`Seu ataque acertou (${receipt.attackTotal}) • dano rolado: ${receipt.rolledDamage}.`:`Seu ataque errou (${receipt.attackTotal}).`):receipt.hit?`Acertou • ${receipt.name||"Ataque"}`:"Ataque errou.");
    }catch(error){status("Não foi possível confirmar o resultado online.");console.error(error?.code||error?.message);}
    finally{s.processing=null;}
}
const sceneLimit=560000;
const sceneModes=["combat","dialogue","rest"];
const safeScene=value=>art(value)|| (typeof value==="string"&&value.length<=sceneLimit&&/^data:image\/(?:webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(value)?value:"");
async function encodeScene(ref){
    const safe=safeScene(ref);
    if(safe||!String(ref).startsWith("eco-scene:"))return safe;
    const blob=await readTableSceneBlob(ref.slice(10));
    if(!blob)throw new Error("Cenário local não encontrado.");
    const source=URL.createObjectURL(blob);
    try{
        const image=new Image();image.src=source;await image.decode();
        const canvas=document.createElement("canvas"),context=canvas.getContext("2d");
        for(const width of [1440,1024,720,480]){
            const scale=Math.min(1,width/Math.max(image.naturalWidth,image.naturalHeight));
            canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
            context.drawImage(image,0,0,canvas.width,canvas.height);
            const data=safeScene(canvas.toDataURL("image/webp",.75));
            if(data)return data;
        }
        throw new Error("Não foi possível compactar o cenário.");
    }finally{URL.revokeObjectURL(source);}
}
function syncScene(s){
    const mode=activeTableSceneMode(),ref=tableSceneForMode(mode);
    const key=mode+":"+ref;
    if(key===s.sceneKey)return;
    s.sceneKey=key;
    void encodeScene(ref).then(async image=>{
        if(scope!==s||s.sceneKey!==key||s.auth.currentUser?.uid!==s.uid)return;
        await s.api.setDoc(s.sceneRef,{mode:["region","map"].includes(mode)?"combat":mode,image});
    }).catch(error=>{
        if(scope===s&&s.sceneKey===key){s.sceneKey=null;status("Não foi possível compartilhar o cenário.");}
        console.error(error?.code||error?.message);
    });
}
async function send(s,ref,payload,key){
    const signature=JSON.stringify(payload);
    if(signature===s[key])return;
    s[key]=signature;
    try{await s.api.setDoc(ref,payload);}
    catch(error){
        if(s[key]===signature)s[key]=null;
        status("Mesa online: não foi possível enviar a atualização.");
        console.error(error?.code);
    }
}
function status(message){
    let label=document.getElementById("ecoOnlineStatus");
    if(!label)return;
    label.hidden=false;
    label.textContent=message;
}
function startBridgeWatchdog(s){
    if(s.bridgeTimer)clearInterval(s.bridgeTimer);
    s.lastHostSeenAt=s.owner?Date.now():0;
    s.bridgeTimer=setInterval(()=>{
        if(scope!==s||s.auth.currentUser?.uid!==s.uid)return;
        if(s.owner){
            s.combatSent=null;
            sync();
            return;
        }
        if(bridgeOnline(s.lastHostSeenAt)){
            status("Mesa online • mestre conectado");
        }else{
            status("Mestre desconectado • mesa pausada; último estado salvo disponível");
        }
    },BRIDGE_HEARTBEAT_MS);
}
async function shareMissingArtwork(s,character){
    if(!s.mediaReady||scope!==s||!character?.id)return;
    const media={...character.combatMedia};
    media.idle||=character.photo;media.woundedIdle||=character.woundedPhoto;
    s.artUploads||=new Set();s.artRetry||=new Map();
    for(const [slot,data] of Object.entries(media)){
        if(!MEDIA_SLOTS.has(slot)||typeof data!=="string"||!(data.startsWith("data:")||asset(data))||data.length>750000||sharedMedia(s,character.id,slot))continue;
        const key=character.id+"_"+slot;
        if(scope!==s||s.artUploads.has(key)||Date.now()<(s.artRetry.get(key)||0))continue;
        s.artUploads.add(key);
        try{if(!await saveCharacterMedia(character,slot,data))s.artRetry.set(key,Date.now()+30000);}
        finally{s.artUploads.delete(key);}
    }
}
function sync(){
    const s=scope,c=currentTableCampaign;
    if(!s||applying||c?.id!==s.localId||s.auth.currentUser?.uid!==s.uid)return;
    const character=currentTableCharacter;
    if(!s.owner&&!character)return;
    let next,sheet;
    if(s.owner){next={board:JSON.stringify(project(c))};syncScene(s);}
    else{
        const entry=(c.players||[]).find(p=>String(p.characterId)===String(character.id));
        next={name:str(character.name)||"Personagem",position:pos(entry?.position),photo:asset(character.photo||entry?.photo),characterId:str(character.id,100)};
        const onlineRolls=(c.chatMessages||[]).filter(message=>message?.type==="roll"&&String(message.characterId||"")===String(character.id));
        sheet={sheet:JSON.stringify(projectSheet({...character,onlineRolls}))};
    }
    clearTimeout(timer);
    timer=setTimeout(async ()=>{
        if(scope!==s||s.auth.currentUser?.uid!==s.uid)return;
        await send(s,s.write,next,"sent");
        if(!s.owner&&currentTableCharacter)await shareMissingArtwork(s,currentTableCharacter);
        if(s.owner&&scope===s&&s.auth.currentUser?.uid===s.uid&&currentTableCampaign?.id===s.localId){
            const view=projectCombat(currentTableCampaign.combat||{},currentTableCampaign.chatMessages||[]);
            view.playerVitals=playerVitalIndex(s.sheets,s.roster);
            for(const p of (currentTableCampaign.players||[])){
                if(p.onlinePresence||!p.characterId||typeof getLiveCharacter!=="function")continue;
                const local=getLiveCharacter(p.characterId);if(!local)continue;
                const sheet=projectSheet(local),key=String(p.characterId);
                const vital=playerVitalIndex(new Map([[key,sheet]]),[{uid:key,characterId:key}])[key];
                if(vital)view.playerVitals[key]=vital;
            }
            view.hostHeartbeat=Date.now();
            await send(s,s.combatRef,{view:JSON.stringify(view)},"combatSent");
            for(const entry of currentTableCampaign.players||[]){
                if(entry.onlinePresence||!entry.characterId||typeof getLiveCharacter!=="function")continue;
                const character=getLiveCharacter(entry.characterId);if(!character)continue;
                await shareMissingArtwork(s,character);
                const projected=projectSheet(character),ref=s.api.doc(s.db,"ecoCampaigns",s.sharedId,"characters",projected.id);
                await send(s,ref,{characterId:projected.id,controllerUid:s.uid,sheet:JSON.stringify({...projected,photo:asset(projected.photo)}),position:pos(entry.position),updatedAt:projected.updatedAt},"character:"+projected.id);
            }
        }
        if(sheet&&scope===s&&s.auth.currentUser?.uid===s.uid)await send(s,s.sheetRef,sheet,"sheetSent");
    },180);
}
function apply(s){
    if(scope!==s||s.auth.currentUser?.uid!==s.uid||currentTableCampaign?.id!==s.localId)return;
    applying=true;
    try{
        refreshCurrentTableCampaign();
        const local=(currentTableCampaign.players||[]).filter(v=>!v.onlinePresence);
        const previousRemote=new Map((currentTableCampaign.players||[]).filter(v=>v.onlinePresence).map(v=>[String(v.characterId),v]));
        const joined=s.roster.filter(v=>s.owner||v.uid!==s.uid).map(v=>{
            const id="eco-player-"+v.uid,previous=previousRemote.get(id);
            return {...player(v,id),sheetId:str(v.characterId,100),onlinePresence:true,
                position:previous&&Number.isInteger(previous.position)?previous.position:pos(v.position),
                name:str(v.name)||previous?.name||"Personagem",photo:art(v.photo)||previous?.photo||""};
        });
        if(!s.rosterReady)joined.push(...previousRemote.values());
        if(!s.owner&&s.board){
            currentTableCampaign.atlas=s.board.atlas||null;
            currentTableCampaign.enemies=s.board.enemies||[];
            currentTableCampaign.npcs=s.board.npcs||[];
            const byId=new Map(joined.map(v=>[String(v.characterId),v]));
            for(const value of s.board.players||[]){
                const remote={...value,onlinePresence:true};
                const portrait=sharedMedia(s,remote.sheetId||remote.characterId,"idle");
                if(portrait)remote.photo=portrait;
                const own="eco-player-"+s.uid;
                if(value.characterId===own&&currentTableCharacter){remote.sheetId=currentTableCharacter.id;remote.characterId=currentTableCharacter.id;remote.id=currentTableCharacter.id;}
                const key=String(remote.characterId);
                byId.set(key,mergeCharacterArtwork(remote,byId.get(key)||previousRemote.get(key)));
            }
            joined.splice(0,joined.length,...byId.values());
        }
        if(!s.owner&&s.scene)currentTableCampaign.sceneMode=atlasPage()?.mode||s.scene.mode;
        if(!s.owner&&s.combat){
            mergePublicRolls(s.combat.publicRolls);
            const own="eco-player-"+s.uid,localId=currentTableCharacter?.id;
            const map=v=>v.type==="player"&&v.characterId===own&&localId?{...v,id:localId,characterId:localId}:v;
            const {turnOrder,initiativeRequest}=s.combat;
            currentTableCampaign.combat={...s.combat,turnOrder:turnOrder.map(map),initiativeRequest:initiativeRequest?{...initiativeRequest,participants:initiativeRequest.participants.map(map)}:null};
            applyHostVitals(s,currentTableCharacter);
            if(s.combat.active&&window.ECO_SHEET_V3?.grantFortification(currentTableCharacter,s.combat.fortificationEncounter)){saveDamagedCharacter(currentTableCharacter);queueMicrotask(sync)}
        }
        currentTableCampaign.players=[...local,...joined];
        for(const entry of currentTableCampaign.players){
            const portrait=sharedMedia(s,entry.sheetId||entry.characterId,"idle");
            if(portrait)entry.photo=portrait;
        }
        saveTableCampaign();
        renderCombatPositions();
        document.dispatchEvent(new CustomEvent("eco:campaign-render"));
        if(!s.owner&&s.combat)checkInitiativeRequest();
    }finally{applying=false;}
}
async function start(){
    const campaign=currentTableCampaign,id=campaign?.sharedCampaignId;
    if(!id||(!campaign.sharedGuest&&currentTableRole!=="master"))return;
    status("Mesa online: conectando…");
    const failed=error=>{status("Mesa online indisponível. Confira as regras de sincronização.");console.error(error?.code);};
    try{
        const {auth,db,api,uid}=await window.ECO_CAMPAIGN_INVITES.connect();
        const access=await api.getDoc(api.doc(db,"ecoCampaigns",id));
        if(!access.exists())throw new Error("Campanha indisponível.");
        const owner=currentTableRole==="master"&&!campaign.sharedGuest&&access.data().ownerUid===uid;
        if(currentTableRole==="master"&&!owner)throw new Error("Conta sem acesso online de mestre.");
        const board=api.doc(db,"ecoCampaigns",id,"session","board");
        const s=scope={auth,api,db,sharedId:id,uid,owner,localId:campaign.id,roster:[],board:null,sheets:new Map(),sheetFetches:new Set(),media:new Map(),mediaMigrationDone:false,sceneRef:api.doc(db,"ecoCampaigns",id,"session","scene"),sheetRef:api.doc(db,"ecoCampaigns",id,"sheets",uid),masterEditRef:api.doc(db,"ecoCampaigns",id,"masterSheetEdits",uid),write:owner?board:api.doc(db,"ecoCampaigns",id,"presence",uid)};
        api.onSnapshot(api.collection(db,"ecoCampaigns",id,"characterMedia"),snap=>{
            if(scope!==s)return;
            if(snap.metadata?.fromCache&&snap.empty&&!s.mediaReady)return;
            s.mediaReady=true;s.media=new Map(snap.docs.map(doc=>[doc.id,doc.data()]));
            applyCampaignMedia(s,currentTableCharacter);
            for(const sheet of new Set(s.sheets.values()))applyCampaignMedia(s,sheet);
            for(const entry of currentTableCampaign?.players||[]){
                const portrait=sharedMedia(s,entry.sheetId||entry.characterId,"idle");
                if(portrait)entry.photo=portrait;
            }
            document.dispatchEvent(new CustomEvent("eco:v3-render"));
            document.dispatchEvent(new CustomEvent("eco:campaign-render"));
            if(typeof renderCombatPositions==="function")renderCombatPositions();
        },failed);
        s.combatRef=api.doc(db,"ecoCampaigns",id,"session","combatView");
        s.commandRef=api.doc(db,"ecoCampaigns",id,"combatInputs",uid);
        if(owner)api.onSnapshot(api.collection(db,"ecoCampaigns",id,"combatInputs"),snap=>{
            for(const change of snap.docChanges()){
                if(change.type==="removed")continue;
                const command=change.doc.data(),uid=change.doc.id;
                if(command.kind==="ack"){
                    void api.getDocFromServer(api.doc(db,"ecoCampaigns",id,"sheets",uid)).then(updated=>{
                        if(updated.exists())s.sheets.set("eco-player-"+uid,projectSheet(JSON.parse(updated.data().sheet)));
                        applyCommand(s,uid,command);
                    }).catch(failed);
                }else applyCommand(s,uid,command);
            }
        },failed);
        else api.onSnapshot(s.combatRef,snap=>{
            if(scope!==s||!snap.exists())return;
            try{s.lastHostSeenAt=Date.now();s.combat=projectCombat(JSON.parse(snap.data().view));apply(s);void receiveCombat(s);}
            catch(error){failed(error);}
        },failed);
        api.onSnapshot(api.collection(db,"ecoCampaigns",id,"presence"),snap=>{
            if(scope!==s)return;
            if(snap.metadata?.fromCache&&snap.empty&&!s.rosterReady)return;
            s.rosterReady=true;
            s.roster=snap.docs.map(doc=>({...doc.data(),uid:doc.id}));
            apply(s);
            // A lista de presença e as fichas chegam por listeners separados.
            // Se a presença for a última, republica os PV já carregados agora;
            // não espera o próximo heartbeat do mestre.
            if(s.owner)sync();
            status("Mesa online • presença e ameaças");
        },failed);
        if(owner)api.onSnapshot(api.collection(db,"ecoCampaigns",id,"sheets"),snap=>{
            const sheets=new Map(s.sheets);
            const incomingRolls=[];
            for(const doc of snap.docs){
                try{
                    const payload=JSON.parse(doc.data().sheet);
                    if(payload&&typeof payload==="object"){
                        const incoming=projectSheet(payload);
                        const projected=applyCampaignMedia(s,mergeCharacterArtwork(incoming,sheets.get(incoming.id)||sheets.get("eco-player-"+doc.id)));
                        sheets.set("eco-player-"+doc.id,projected);
                        if(projected.id)sheets.set(projected.id,projected);
                        incomingRolls.push(...projected.onlineRolls);
                        if(projected.id){
                            const characterRef=api.doc(db,"ecoCampaigns",id,"characters",projected.id);
                            void (async()=>{
                                const existing=await api.getDoc(characterRef),existingData=existing.exists()?existing.data():null;
                                const incomingRevision=Number(projected.updatedAt)||0,canonicalRevision=Number(existingData?.updatedAt)||0;
                                if(existingData&&canonicalRevision>=incomingRevision)return;
                                const revision=incomingRevision||Date.now(),promoted={...incoming,photo:asset(incoming.photo),updatedAt:revision};
                                await api.setDoc(characterRef,{characterId:projected.id,controllerUid:doc.id,sheet:JSON.stringify(promoted),position:pos(s.roster.find(item=>item.uid===doc.id)?.position),updatedAt:revision},{merge:true});
                            })().catch(failed);
                        }
                    }
                }catch(error){console.warn("Ficha de mesa inválida",error?.name);}
            }
            s.interests=snap.docs.flatMap(doc=>{
                try{
                    const sheet=JSON.parse(doc.data().sheet);
                    return sheet.atlasInterest?[{uid:doc.id,name:str(sheet.name,60),point:str(sheet.atlasInterest,100)}]:[];
                }catch{return []}
            });
            document.dispatchEvent(new Event("eco:campaign-render"));
            s.sheets=sheets;
            if(mergePublicRolls(incomingRolls))saveTableCampaign();
            document.dispatchEvent(new Event("eco:sheet"));
            sync();
        },failed);
        api.onSnapshot(api.collection(db,"ecoCampaigns",id,"characters"),snap=>{
            for(const doc of snap.docs){
                try{
                    const data=doc.data(),sheet=applyCampaignMedia(s,projectSheet(JSON.parse(data.sheet)));
                    if(!sheet.id)sheet.id=String(data.characterId||doc.id);
                    s.sheets.set(sheet.id,sheet);
                    if(data.controllerUid)s.sheets.set("eco-player-"+data.controllerUid,sheet);
                    if(!s.owner&&String(sheet.id)===String(currentTableCharacter?.id)){
                        // O snapshot canônico do mestre é autoritativo para PV.
                        // O relógio local pode estar adiantado e não deve preservar 0/1 obsoleto.
                        Object.assign(currentTableCharacter,mergeCharacterArtwork(sheet,currentTableCharacter));
                        applyCampaignMedia(s,currentTableCharacter);
                        persistCanonicalCharacter(currentTableCharacter);
                        document.dispatchEvent(new CustomEvent("eco:v3-render"));
                    }
                }catch(error){console.warn("Ficha compartilhada inválida",error?.name);}
            }
            if(s.owner){document.dispatchEvent(new Event("eco:sheet"));sync();}
        },failed);
        if(!owner)api.onSnapshot(s.masterEditRef,snap=>{
            if(scope!==s||!snap.exists()||!currentTableCharacter)return;
            const edit=snap.data(),revision=Number(edit.revision)||0;
            if(revision<=Number(currentTableCharacter.ecoMasterEditRevision||0))return;
            try{
                const incoming=JSON.parse(edit.sheet),keys=["name","title","photo","age","level","lifeMode","heart","damageReduction","attributes","defense","combatPressure","status","conditions","skills","attacks","inventory","ecoV3"];
                keys.forEach(key=>{if(incoming[key]!==undefined&&(key!=="photo"||incoming.photo))currentTableCharacter[key]=incoming[key]});
                currentTableCharacter.ecoMasterEditRevision=revision;
                window.ECO_SHEET_V3?.persist(currentTableCharacter);
                sync();document.dispatchEvent(new Event("eco:campaign-render"));
                status("Ficha atualizada pelo mestre.");
            }catch(error){failed(error)}
        },failed);
        if(!owner)api.onSnapshot(s.sceneRef,snap=>{
            if(scope!==s||s.auth.currentUser?.uid!==s.uid)return;
            const value=snap.data();
            if(!value||!sceneModes.includes(value.mode))return;
            s.scene={mode:value.mode,image:safeScene(value.image)};
            apply(s);
            loadScene();
        },failed);
        if(!owner)api.onSnapshot(board,snap=>{
            try{s.board=snap.exists()?JSON.parse(snap.data().board):{players:[],enemies:[]};apply(s);renderAtlas();}
            catch(error){failed(error);}
        },failed);
        startBridgeWatchdog(s);
        sync();
    }catch(error){status("Mesa online: "+window.ECO_CAMPAIGN_INVITES.errorText(error));}
}
function getSheet(id){
    const s=scope;
    if(!s?.owner||s.auth.currentUser?.uid!==s.uid||s.localId!==currentTableCampaign?.id)return undefined;
    const key=String(id||""),direct=s.sheets.get(key),cached=direct||s.sheets.get(String(s.roster.find(entry=>"eco-player-"+entry.uid===key)?.characterId||""));
    if(cached)return cached;
    const uid=key.replace(/^eco-player-/,"");
    if(uid&&s.db&&s.sharedId&&!s.sheetFetches.has(uid)){
        s.sheetFetches.add(uid);
        void s.api.getDoc(s.api.doc(s.db,"ecoCampaigns",s.sharedId,"sheets",uid)).then(snapshot=>{
            if(scope!==s||!snapshot.exists())return;
            const payload=JSON.parse(snapshot.data().sheet);
            if(!payload||typeof payload!=="object")return;
            s.sheets.set("eco-player-"+uid,projectSheet(payload));
            document.dispatchEvent(new Event("eco:sheet"));
        }).catch(error=>{
            s.sheetFetches.delete(uid);
            console.warn("Não foi possível buscar a ficha compartilhada",error?.code||error?.name);
        });
    }
    return undefined;
}
function persistCanonicalCharacter(character){
    for(const key of ["ordem_characters",typeof TABLE_CHARACTER_STORAGE!=="undefined"?TABLE_CHARACTER_STORAGE:"ordem_table_characters"]){
        try{
            const raw=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(raw))continue;
            const index=raw.findIndex(item=>String(item.id)===String(character.id));
            if(index>=0)raw[index]=mergeCharacterArtwork(character,raw[index]);else raw.push({...character});
            localStorage.setItem(key,JSON.stringify(raw));
            if(key==="ordem_table_characters"&&typeof tableCharacters!=="undefined")tableCharacters=raw;
        }catch(error){console.warn("Não foi possível atualizar o cache local da ficha.",error?.name);}
    }
}
async function saveRemoteSheet(character){
    const s=scope;
    if(!s?.owner||!character?.__ecoRemote||s.localId!==currentTableCampaign?.id)return false;
    try{
        const id=String(character.id||"").replace(/^eco-player-/,"");
        if(!id)return false;
        const presence=s.roster.find(entry=>String(entry.characterId)===String(character.id)||"eco-player-"+entry.uid===String(character.id));
        const canonicalId=String(s.sheets.get(String(character.id))?.id||presence?.characterId||character.id);
        const sheet=projectSheet({...character,id:canonicalId,updatedAt:Date.now()}),ref=s.api.doc(s.db,"ecoCampaigns",s.sharedId,"characters",canonicalId);
        const uid=String(presence?.uid||id);
        s.sheets.set("eco-player-"+uid,sheet);
        s.sheets.set(String(character.id),sheet);
        await s.api.setDoc(ref,{characterId:canonicalId,controllerUid:uid,sheet:JSON.stringify({...sheet,photo:asset(sheet.photo)}),position:pos(presence?.position),updatedAt:sheet.updatedAt},{merge:true});
        // A ficha canônica e as barras de PV usam o mesmo snapshot da campanha.
        sync();
        document.dispatchEvent(new Event("eco:sheet"));
        status("Alteração enviada ao jogador.");
        return true;
    }catch(error){status("Não foi possível enviar a edição. Confira as regras do Firestore.");console.error(error?.code);return false}
}
async function saveCharacterMedia(character,slot,content){
    const s=scope;
    if(!s||s.auth.currentUser?.uid!==s.uid||s.localId!==currentTableCampaign?.id)return false;
    if(!character||!MEDIA_SLOTS.has(slot)||!String(character.id||"").match(/^[a-zA-Z0-9_-]{1,100}$/))return false;
    if(!s.owner&&String(character.id)!==String(currentTableCharacter?.id))return false;
    const mediaId=`${character.id}_${slot}`,ref=s.api.doc(s.db,"ecoCampaigns",s.sharedId,"characterMedia",mediaId);
    try{
        if(!content){await s.api.deleteDoc(ref);s.media.delete(mediaId);}
        else{
            if(typeof content!=="string"||content.length>750000)throw new Error("A arte precisa ter menos de 750 KB depois de compactada.");
            const payload={characterId:String(character.id),controllerUid:s.uid,slot,content,updatedAt:Date.now()};
            await s.api.setDoc(ref,payload);
            s.media.set(mediaId,payload);
        }
        applyCampaignMedia(s,character);
        document.dispatchEvent(new CustomEvent("eco:v3-render"));
        if(typeof renderCombatPositions==="function")renderCombatPositions();
        return true;
    }catch(error){
        status("Não foi possível compartilhar a arte. Confira as regras de mídia do Firestore.");
        console.error(error?.code||error?.message);
        return false;
    }
}
function getScene(mode){
    const s=scope;
    return s&&!s.owner&&s.auth.currentUser?.uid===s.uid&&s.localId===currentTableCampaign?.id&&(s.scene?.mode===mode||(["region","map"].includes(mode)&&s.scene?.mode==="combat"))?s.scene.image:undefined;
}
window.ECO_ONLINE_TABLE={atlasInterests:()=>scope?.owner?scope.interests||[]:scope?.board?.atlasInterests||[],selectAtlasPoint(point){if(!scope||scope.owner)return;sessionStorage.setItem("eco-interest-"+scope.sharedId,point);sync()},controlledStrike,resolveDefense:(id,key)=>scope?.owner&&applyCommand(scope,String(id).replace(/^eco-player-/,''),{kind:'reaction',key,value:0}),artFor:(c)=>applyCampaignMedia(scope,{...c,id:c?.sheetId||c?.id||c?.characterId,combatMedia:{...c?.combatMedia}}),start,sync,project,projectSheet,mergeCharacterArtwork,applyCampaignMedia,playerVitalIndex,applyHostVitals,getSheet,getScene,projectCombat,publicRolls,mergePublicRolls,bridgeOnline,turnKey,guestCommand,targetModel,queueDamage,isWaiting,blocksMasterAdvance,applyReceipt,chooseStrike,finishStrike,safeDamageFormula,saveRemoteSheet,saveCharacterMedia};
window.ECO_ONLINE_TABLE.ownRollAlias=()=>scope&&!scope.owner&&scope.localId===currentTableCampaign?.id?"eco-player-"+scope.uid:null;
})();
