/*==========================================================
=                    MESA.JS - PARTE 1
==========================================================*/

document.addEventListener(
    "DOMContentLoaded",
    initTable
);


/*==========================================================
=                    STORAGE
==========================================================*/

const TABLE_CAMPAIGN_STORAGE =
    "ordem_campaigns";

const TABLE_CHARACTER_STORAGE =
    "ordem_characters";

const TABLE_ROLE_STORAGE =
    "ordem_table_role";

const TABLE_CHARACTER_CURRENT =
    "ordem_table_character";


/*==========================================================
=                    ESTADO
==========================================================*/

let tableCampaigns = [];

let tableCharacters = [];

let currentTableCampaign = null;

let currentTableCharacter = null;

let currentTableRole = null;

let selectedPosition = null;

let lastInitiativeRequestShown = null;

let pendingDamageApplication = null;

let pendingBodyDamageApplication = null;

let pendingAttackApplication = null;

let pendingEnemyAbilityTarget = null;

let lastAttackReactionShown = null;

/*==========================================================
=                    ELEMENTOS
==========================================================*/

const tableCampaignName =
    document.getElementById(
        "tableCampaignName"
    );

const tableCampaignLabel =
    document.getElementById(
        "tableCampaignLabel"
    );

const tableRoleName =
    document.getElementById(
        "tableRoleName"
    );

const tableRoleIcon =
    document.getElementById(
        "tableRoleIcon"
    );

const sidebarRoleTitle =
    document.getElementById(
        "sidebarRoleTitle"
    );

const tableMenu =
    document.getElementById(
        "tableMenu"
    );

const leaveTableButton =
    document.getElementById(
        "leaveTable"
    );

const sceneBackground =
    document.getElementById(
        "sceneBackground"
    );

const tablePanelOverlay =
    document.getElementById(
        "tablePanelOverlay"
    );

const tableSidePanel =
    document.getElementById(
        "tableSidePanel"
    );

const tablePanelLabel =
    document.getElementById(
        "tablePanelLabel"
    );

const tablePanelTitle =
    document.getElementById(
        "tablePanelTitle"
    );

const tablePanelContent =
    document.getElementById(
        "tablePanelContent"
    );

const closeTablePanel =
    document.getElementById(
        "closeTablePanel"
    );

const positionModal =
    document.getElementById(
        "positionModal"
    );

const positionModalTitle =
    document.getElementById(
        "positionModalTitle"
    );

const positionModalBody =
    document.getElementById(
        "positionModalBody"
    );

const closePositionModal =
    document.getElementById(
        "closePositionModal"
    );

const diceModal =
    document.getElementById(
        "diceModal"
    );

const closeDiceModal =
    document.getElementById(
        "closeDiceModal"
    );

const campaignMusicPlayer =
    document.getElementById(
        "campaignMusicPlayer"
    );

const sceneUploadInput =
    document.getElementById(
        "sceneUploadInput"
    );

const musicUploadInput =
    document.getElementById(
        "musicUploadInput"
    );


/*==========================================================
=                    INICIALIZAÇÃO
==========================================================*/

function initTable(){

    loadTableStorage();

    discoverTableSession();

    if(!currentTableCampaign){

        return;

    }

    initializeCombatState();

    initializePublicChat();

    fillTableHeader();

    loadScene();

    loadMusic();

    createRoleMenu();

    bindTableEvents();

    renderCombatPositions();

    renderPublicChat();

    checkInitiativeRequest();

    checkPendingAttackReaction();

    checkPendingEnemyAttackReaction();
    window.ECO_ONLINE_TABLE?.start();

}


/*==========================================================
=                    CARREGAR STORAGE
==========================================================*/

function loadTableStorage(){

    try{

        tableCampaigns =
            JSON.parse(
                localStorage.getItem(
                    TABLE_CAMPAIGN_STORAGE
                )
            ) || [];

    }
    catch(error){

        console.error(
            "Erro ao carregar campanhas:",
            error
        );

        tableCampaigns = [];

    }

    try{

        tableCharacters =
            JSON.parse(
                localStorage.getItem(
                    TABLE_CHARACTER_STORAGE
                )
            ) || [];

    }
    catch(error){

        console.error(
            "Erro ao carregar fichas:",
            error
        );

        tableCharacters = [];

    }

}


/*==========================================================
=                    DESCOBRIR SESSÃO
==========================================================*/

function discoverTableSession(){

    const params =
        new URLSearchParams(
            window.location.search
        );

    const campaignId =
        params.get("campaign") ||
        localStorage.getItem(
            "ordem_current_campaign"
        );

    currentTableRole =
        params.get("role") ||
        localStorage.getItem(
            TABLE_ROLE_STORAGE
        );

    const characterId =
        params.get("character") ||
        localStorage.getItem(
            TABLE_CHARACTER_CURRENT
        );

    if(!campaignId){

        window.location.href =
            "campanhas.html";

        return;

    }

    currentTableCampaign =
        tableCampaigns.find(
            campaign =>
                String(campaign.id) ===
                String(campaignId)
        ) || null;

    if(!currentTableCampaign){

        window.location.href =
            "campanhas.html";

        return;

    }

    if(
        (currentTableCampaign.sharedGuest&&currentTableRole==="master") ||
        (currentTableRole !== "player" &&
        currentTableRole !== "master"
        )
    ){

        window.location.href =
            `mesa-login.html?campaign=${encodeURIComponent(
                currentTableCampaign.id
            )}`;

        return;

    }

    if(currentTableRole === "player"){

        currentTableCharacter =
            tableCharacters.find(
                character =>
                    String(character.id) ===
                    String(characterId)
            ) || null;

        if(!currentTableCharacter){

            window.location.href =
                `mesa-login.html?campaign=${encodeURIComponent(
                    currentTableCampaign.id
                )}`;

            return;

        }

    }

}


/*==========================================================
=                    CABEÇALHO
==========================================================*/

function fillTableHeader(){

    if(tableCampaignName){

        tableCampaignName.textContent =
            currentTableCampaign.name ||
            "Campanha";

    }

    if(tableCampaignLabel){

        tableCampaignLabel.textContent =
            currentTableRole === "master"
                ? "CONTROLE DO MESTRE"
                : "CAMPANHA";

    }

    if(currentTableRole === "master"){

        if(tableRoleName){

            tableRoleName.textContent =
                "Mestre";

        }

        if(tableRoleIcon){

            tableRoleIcon.textContent =
                "♛";

        }

        if(sidebarRoleTitle){

            sidebarRoleTitle.textContent =
                "MESTRE";

        }

    }
    else{

        if(tableRoleName){

            tableRoleName.textContent =
                currentTableCharacter?.name ||
                "Jogador";

        }

        if(tableRoleIcon){

            tableRoleIcon.textContent =
                "◇";

        }

        if(sidebarRoleTitle){

            sidebarRoleTitle.textContent =
                "JOGADOR";

        }

    }

}


/*==========================================================
=                    MENUS
==========================================================*/

const playerMenuItems = [

    {
        id:"character",
        icon:"👤",
        label:"Ficha"
    },

    {
        id:"attacks",
        icon:"⚔",
        label:"Ataques"
    },

    {
        id:"inventory",
        icon:"🎒",
        label:"Inventário"
    },

    {
        id:"conditions",
        icon:"◈",
        label:"Condições"
    },

    {
        id:"grimoire",
        icon:"✦",
        label:"Grimório"
    },

    {
        id:"dice",
        icon:"🎲",
        label:"Dados"
    },

    {
        id:"notes",
        icon:"📝",
        label:"Anotações"
    }

];


const masterMenuItems = [


    {
    id:"initiative",
    icon:"⚡",
    label:"Iniciativa"
},

{
    id:"next-round",
    icon:"⟳",
    label:"Passar Rodada"
},

    {
        id:"enemies",
        icon:"☠",
        label:"Ameaças"
    },

    {
        id:"npcs",
        icon:"♟",
        label:"NPCs"
    },

    {
        id:"map",
        icon:"🗺",
        label:"Mapa"
    },

    {
        id:"music",
        icon:"♫",
        label:"Música"
    },

    {
        id:"grimoire",
        icon:"✦",
        label:"Grimório"
    },

    {
        id:"dice",
        icon:"🎲",
        label:"Dados"
    },

    {
        id:"notes",
        icon:"📝",
        label:"Anotações"
    }

];


/*==========================================================
=                    CRIAR MENU
==========================================================*/

function createRoleMenu(){

    if(!tableMenu){

        return;

    }

    tableMenu.innerHTML = "";

    const items =
        currentTableRole === "master"
            ? masterMenuItems
            : playerMenuItems;

    items.forEach(item => {

        const button =
            document.createElement(
                "button"
            );

        button.type = "button";

        button.className =
            "table-menu-button";

        button.dataset.panel =
            item.id;

        button.innerHTML = `

            <span class="table-menu-icon">
                ${item.icon}
            </span>

            <span class="table-menu-label">
                ${item.label}
            </span>

        `;

        button.addEventListener(
            "click",
            () => handleMenuAction(
                item.id,
                button
            )
        );

        tableMenu.appendChild(
            button
        );

    });

}


/*==========================================================
=                    AÇÃO DO MENU
==========================================================*/

function handleMenuAction(
    action,
    button
){

    clearActiveMenuButtons();

    if(button){

        button.classList.add(
            "active"
        );

    }

    switch(action){

        case "initiative":

    openInitiativeControlPanel();

    break;


case "next-round":

    openNextRoundConfirmation();

    break;

        case "character":

            openCharacterPanel();

            break;


        case "attacks":

            openAttacksPanel();

            break;


        case "inventory":

            openInventoryPanel();

            break;


        case "conditions":

            openConditionsPanel();

            break;


        case "grimoire":

            openGrimoirePanel();

            break;


        case "dice":

            openDicePanel();

            break;


        case "notes":

            openNotesPanel();

            break;


        case "enemies":

            openEnemiesPanel();

            break;


        case "npcs":

            openNPCPanel();

            break;

        case "allies":

            openAlliesPanel();

            break;


        case "map":

            openMapPanel();

            break;


        case "music":

            openMusicPanel();

            break;

    }

}

/*==========================================================
=              PAINEL DE INICIATIVA
==========================================================*/

function openInitiativeControlPanel(){

    if(
        currentTableRole !== "master"
    ){

        return;

    }


    const combat =
        currentTableCampaign.combat;


    const pending =
        combat.initiativeRequest?.active ===
        true;


    const participants =
        Array.isArray(
            combat.turnOrder
        )
            ? combat.turnOrder
            : [];


    openTablePanel(
        "COMBATE",
        "Iniciativa",
        `

        <div class="table-panel-section">

            <div class="table-panel-card">

                <h3>
                    Estado atual
                </h3>

                <p>
                    Combate:
                    <strong>
                        ${
                            combat.active
                                ? "Ativo"
                                : "Inativo"
                        }
                    </strong>
                </p>

                <p>
                    Rodada:
                    <strong>
                        ${combat.round || 0}
                    </strong>
                </p>

                <p>
                    Solicitação:
                    <strong>
                        ${
                            pending
                                ? "Aguardando jogadores"
                                : "Nenhuma"
                        }
                    </strong>
                </p>

            </div>


            <button
                type="button"
                id="requestInitiativeButton"
                class="primary-button full-button">

                ${
                    pending
                        ? "Solicitar novamente"
                        : "Solicitar iniciativa"
                }

            </button>


            ${
                participants.length
                    ? `

                        <div class="table-panel-card">

                            <h3>
                                Ordem atual
                            </h3>

                            ${participants
                                .map(
                                    (participant,index) => `

                                        <p>

                                            ${index + 1}.
                                            ${escapeTableHTML(
                                                participant.name ||
                                                "Participante"
                                            )}

                                            ${
                                                participant.result !==
                                                undefined
                                                    ? `— ${participant.result}`
                                                    : ""
                                            }

                                        </p>

                                    `
                                )
                                .join("")}

                        </div>

                    `
                    : ""
            }


            ${
                combat.active
                    ? `

                        <button
                            type="button"
                            id="endCombatButton"
                            class="secondary-button full-button">

                            Encerrar combate

                        </button>

                    `
                    : ""
            }

        </div>

        `
    );


    document
        .getElementById(
            "requestInitiativeButton"
        )
        ?.addEventListener(
            "click",
            requestInitiativeRolls
        );


    document
        .getElementById(
            "endCombatButton"
        )
        ?.addEventListener(
            "click",
            endTableCombat
        );

}

/*==========================================================
=              SOLICITAR INICIATIVA
==========================================================*/

function requestInitiativeRolls(){
    if(window.ECO_ONLINE_TABLE?.blocksMasterAdvance(currentTableCampaign?.combat))return;

    if(
        currentTableRole !== "master"
    ){

        return;

    }


    const players =
        Array.isArray(
            currentTableCampaign.players
        )
            ? currentTableCampaign.players
            : [];


    const enemies =
        Array.isArray(
            currentTableCampaign.enemies
        )
            ? currentTableCampaign.enemies
            : [];


    const expectedParticipants = [];


    players.forEach(player => {

        if(!player.characterId){

            return;

        }


        expectedParticipants.push({

            type:"player",

            id:player.characterId,

            characterId:
                player.characterId,

            name:
                player.name ||
                "Jogador",

            position:
                Number(
                    player.position
                ) || null,

            rolled:false,

            result:null

        });

    });


    enemies.forEach(enemy => {

        expectedParticipants.push({

            type:"enemy",

            id:
                enemy.enemyId ||
                enemy.id,

            enemyId:
                enemy.enemyId ||
                enemy.id,

            name:
                enemy.name ||
                "Ameaça",

            position:
                Number(
                    enemy.position
                ) || null,

            rolled:false,

            result:null

        });

    });


    currentTableCampaign.combat.active =
        false;


    currentTableCampaign.combat.round =
        0;


    currentTableCampaign.combat.currentTurnIndex =
        0;


    currentTableCampaign.combat.turnOrder =
        [];


    currentTableCampaign.combat.initiativeRequest = {

        id:
            `initiative_${Date.now()}`,

        active:true,

        requestedAt:
            Date.now(),

        requestedBy:"master",

        participants:
            expectedParticipants

    };
    currentTableCampaign.combat.onlineEncounterId=crypto.randomUUID();


    currentTableCampaign.combat.updatedAt =
        Date.now();


    saveTableCampaign();

    rollEnemyInitiatives();

    saveTableCampaign();


    addSystemChatMessage(
        "O mestre solicitou testes de iniciativa."
    );


    openInitiativeControlPanel();

}

/*==========================================================
=              CONFIRMAR NOVA RODADA
==========================================================*/

function openNextRoundConfirmation(){

    if(
        currentTableRole !== "master"
    ){

        return;

    }


    const combat =
        currentTableCampaign.combat;


    const nextRound =
        Math.max(
            1,
            Number(
                combat.round
            ) + 1
        );


    openTablePanel(
        "COMBATE",
        "Passar Rodada",
        `

        <div class="table-panel-section">

            <div class="table-panel-card">

                <h3>
                    Iniciar Rodada ${nextRound}
                </h3>

                <p>
                    Todos os jogadores e ameaças recuperarão o PA máximo.
                </p>

                <p>
                    O turno voltará ao primeiro participante da iniciativa.
                </p>

            </div>


            <button
                type="button"
                id="confirmNextRoundButton"
                class="primary-button full-button">

                Confirmar nova rodada

            </button>

        </div>

        `
    );


    document
        .getElementById(
            "confirmNextRoundButton"
        )
        ?.addEventListener(
            "click",
            passTableRound
        );

}

/*==========================================================
=              RESTAURAR PA DOS JOGADORES
==========================================================*/

function restorePlayersActionPoints(){

    const players =
        Array.isArray(
            currentTableCampaign.players
        )
            ? currentTableCampaign.players
            : [];


    players.forEach(player => {

        const characterId =
            player.characterId;


        if(!characterId){

            return;

        }


        const character =
            getLiveCharacter(characterId) ||
            tableCharacters.find(
                item =>
                    item.id ===
                    characterId
            );


        if(!character){

            return;

        }


        if(
            !character.status ||
            typeof character.status !== "object"
        ){

            character.status = {};

        }


        const maximum =
            Math.max(
                0,
                Number(
                    character.status.paMax
                ) || 0
            );


        character.status.paAtual =
            maximum;

        saveDamagedCharacter(character);

    });

}

/*==========================================================
=              RESTAURAR PA DAS AMEAÇAS
==========================================================*/

function restoreEnemiesActionPoints(){

    const enemies =
        Array.isArray(
            currentTableCampaign.enemies
        )
            ? currentTableCampaign.enemies
            : [];


    enemies.forEach(enemy => {

        /*
            Suporta ameaça com status.
        */

        if(
            enemy.status &&
            typeof enemy.status === "object"
        ){

            const maximum =
                Math.max(
                    0,
                    Number(
                        enemy.status.paMax
                    ) || 0
                );


            enemy.status.paAtual =
                maximum;


            return;

        }


        /*
            Suporta ameaça com PA diretamente.
        */

        const maximum =
            Math.max(
                0,
                Number(
                    enemy.paMax
                ) || 0
            );


        enemy.paAtual =
            maximum;

    });

}


/*==========================================================
=              LIMPAR BOTÃO ATIVO
==========================================================*/

function clearActiveMenuButtons(){

    document
        .querySelectorAll(
            ".table-menu-button"
        )
        .forEach(button => {

            button.classList.remove(
                "active"
            );

        });

}


/*==========================================================
=                    EVENTOS BASE
==========================================================*/

function bindTableEvents(){

    // Delegação robusta: o token de ameaça sempre abre sua ficha para o Mestre,
    // mesmo quando o token grande ultrapassa visualmente o slot âncora.
    document.addEventListener("click",event=>{
        const token=event.target.closest?.(".combat-token[data-enemy-instance-id]");
        if(!token || token.closest?.(".cinematic-formation") || currentTableRole!=="master") return;
        if(pendingAttackApplication || pendingDamageApplication) return;
        const id=token.dataset.enemyInstanceId;
        const enemies=Array.isArray(currentTableCampaign?.enemies)?currentTableCampaign.enemies:[];
        const enemy=enemies.find(item=>String(item.enemyId||item.id)===String(id));
        if(!enemy) return;
        event.preventDefault();
        event.stopPropagation();
        openEnemyControlSheet(enemy,Number(enemy.position)||Number(token.dataset.enemyPosition)||1);
    },true);

    leaveTableButton?.addEventListener(
        "click",
        leaveTable
    );

    closeTablePanel?.addEventListener(
        "click",
        closeCurrentPanel
    );

    closePositionModal?.addEventListener(
        "click",
        closeCurrentPositionModal
    );

    closeDiceModal?.addEventListener(
        "click",
        () => {

            diceModal?.classList.add(
                "hidden"
            );

            clearActiveMenuButtons();

        }
    );

    tablePanelOverlay?.addEventListener(
        "click",
        event => {

            if(
                event.target ===
                tablePanelOverlay
            ){

                closeCurrentPanel();

            }

        }
    );

    positionModal?.addEventListener(
        "click",
        event => {

            if(
                event.target ===
                positionModal
            ){

                closeCurrentPositionModal();

            }

        }
    );

}


/*==========================================================
=                    SAIR DA MESA
==========================================================*/

function leaveTable(){

    localStorage.removeItem(
        TABLE_ROLE_STORAGE
    );

    localStorage.removeItem(
        TABLE_CHARACTER_CURRENT
    );

    window.location.href =
        "campanhas.html";

}


/*==========================================================
=                    PAINEL GENÉRICO
==========================================================*/

function openTablePanel(
    label,
    title,
    content
){

    if(
        !tablePanelOverlay ||
        !tablePanelContent
    ){

        return;

    }

    if(tablePanelLabel){

        tablePanelLabel.textContent =
            label;

    }

    if(tablePanelTitle){

        tablePanelTitle.textContent =
            title;

    }

    tablePanelOverlay.classList.remove("v3-panel-open");

    delete tablePanelContent.dataset.ecoPanelKind;

    tablePanelContent.innerHTML =
        content;

    tablePanelOverlay
        .classList
        .remove("hidden");

}


/*==========================================================
=                    FECHAR PAINEL
==========================================================*/

function closeCurrentPanel(){

    tablePanelOverlay
        ?.classList
        .add("hidden");

    clearActiveMenuButtons();

}


/*==========================================================
=              FECHAR POSIÇÃO
==========================================================*/

function closeCurrentPositionModal(){

    positionModal
        ?.classList
        .add("hidden");

    selectedPosition = null;

}

/*==========================================================
=              HABILIDADES DE REAÇÃO
==========================================================*/

const ATTACK_REACTION_ABILITY_IDS = [

    "desvio-absoluto",

    "revidar",

    "devolver-ataque",

    "sempre-alerta"

];


/*==========================================================
=                    CENÁRIO
==========================================================*/

let activeSceneObjectURL="";
function activeTableSceneMode(){const mode=String(currentTableCampaign?.sceneMode||"combat");return["combat","dialogue","rest","region","map"].includes(mode)?mode:"combat"}
function tableSceneForMode(mode=activeTableSceneMode()){const online=window.ECO_ONLINE_TABLE?.getScene(mode);if(online!==undefined)return online;const scenes=currentTableCampaign?.sceneBackgrounds||{};if(atlasImageKey(mode)!==mode)return scenes[atlasImageKey(mode)]||"";return scenes[mode]||(mode==="combat"?(currentTableCampaign?.scene||currentTableCampaign?.background||""):"")}
function setTableSceneForMode(mode,value){currentTableCampaign.sceneBackgrounds=currentTableCampaign.sceneBackgrounds||{};currentTableCampaign.sceneBackgrounds[atlasImageKey(mode)]=value;if(mode==="combat"&&atlasImageKey(mode)===mode)currentTableCampaign.scene=value}

const CHARACTER_RD_TYPES=["corporal","perfurante","energia","fogo","sangue","veneno","ruina","temporal","mental","obliteracao","verdadeiro"];
function normalizeTableDamageType(value){
    const id=String(value||"corporal").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
    if(id.startsWith("temporal"))return "temporal";
    return ({impacto:"corporal",corte:"corporal",mundana:"corporal",balistico:"perfurante",perfuracao:"perfurante"})[id]||id;
}
function ensureCharacterDamageReduction(character){
    const rd=character.damageReduction||={};
    if(rd.typedVersion===2&&rd.byType)return rd;
    const old=rd.byType||{};
    const physical=Math.max(0,Number(rd.manual??old.mundana??rd.base??((rd.total||0)-(rd.itemBonus||0)))||0);
    rd.byType={...old};
    for(const type of CHARACTER_RD_TYPES){
        const aliases=type==="corporal"?["impacto","corte"]:type==="perfurante"?["balistico","perfuracao"]:[];
        const previous=Math.max(0,Number(old[type]??rd[type])||0,...aliases.map(key=>Number(old[key])||0));
        const numeric=rd.typedVersion===1?Number(old[type])||0:previous+(["corporal","perfurante"].includes(type)?physical:0);
        rd.byType[type]=numeric>0?"half":"none";
    }
    rd.typedVersion=2;
    return rd;
}
function characterOwnsAbility(character,abilityId){
    const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    const wanted=normalize(abilityId),collections=[character?.abilities,character?.acquiredAbilities,character?.habilidades,character?.systemData?.abilities];
    return collections.some(collection=>Array.isArray(collection)&&collection.some(item=>normalize(typeof item==="string"?item:item?.id||item?.abilityId||item?.name)===wanted));
}
function characterResistance(character,damageType){
    const type=normalizeTableDamageType(damageType),rd=ensureCharacterDamageReduction(character);
    const selected=rd.byType[type];
    if(selected==="immune"||selected==="half")return selected;
    if((["corporal","perfurante"].includes(type)&&Number(rd.itemBonus)>0)||characterOwnsAbility(character,"resistente"))return "half";
    return "none";
}
function characterDamageReductionFor(character,damageType,amount=0){
    const damage=Math.max(0,Math.trunc(Number(amount)||0)),mode=characterResistance(character,damageType);
    if(mode==="immune")return damage;
    return mode==="half"?damage-Math.floor(damage/2):0;
}
function pendingCharacterDamageReduction(character){
    const type=pendingDamageApplication?.damageType||pendingDamageApplication?.element||pendingDamageApplication?.type||"impacto";
    const typed=characterDamageReductionFor(character,type,pendingDamageApplication.damage),context=currentTableCampaign?.combat?.damageContext;
    const contextMatches=context?.active===true&&context.consumed!==true&&context.targetCharacterId===character.id;
    character.status=character.status||{};
    const preparedEntries=Array.isArray(character.status.preparedDamageReduction)?character.status.preparedDamageReduction:[];
    const prepared=preparedEntries.reduce((sum,item)=>sum+Math.max(0,Number(item?.amount??item)||0),0);
    if(preparedEntries.length){character.status.preparedDamageReduction=[];saveDamagedCharacter(character);const sources=preparedEntries.map(item=>item?.source).filter(Boolean).join(" e ");addSystemChatMessage(`${character.name} recebeu RD ${prepared}${sources?` de ${sources}`:""} contra este dano.`);}
    if(!contextMatches)return typed+prepared;
    const legacyBase=Math.max(0,Number(context.baseRD??character.damageReduction?.total)||0),contextTotal=Math.max(0,Number(context.damageReduction)||0);
    const baseReduction=typed+prepared+Math.max(0,contextTotal-legacyBase),original=Math.max(0,Number(pendingDamageApplication?.damage)||0),flat=Math.max(0,Number(context.flatReduction)||0),multiplier=Number.isFinite(Number(context.damageMultiplier))?Math.max(0,Number(context.damageMultiplier)):1;
    const finalDamage=Math.floor(Math.max(0,Math.max(0,original-baseReduction)-flat)*multiplier);
    return Math.max(0,original-finalDamage);
}
window.ECO_CHARACTER_RD={types:CHARACTER_RD_TYPES,normalize:normalizeTableDamageType,ensure:ensureCharacterDamageReduction,effective:characterDamageReductionFor};

function renderEmptyScene(){
    if(!sceneBackground)return;
    const mode=activeTableSceneMode(),label=mode==="combat"?"combate":mode==="dialogue"?"diálogo":"descanso";sceneBackground.innerHTML=`<div class="scene-placeholder"><span>✦</span><strong>Nenhum cenário de ${label} definido</strong><small>O mestre pode adicionar uma imagem própria para este modo.</small></div>`;
}

async function loadScene(){

    if(!sceneBackground){

        return;

    }

    const scene=tableSceneForMode();

    if(!scene){renderEmptyScene();renderAtlas();return;}

    let source=scene;
    if(String(scene).startsWith("eco-scene:")){
        try{
            const blob=await readTableSceneBlob(String(scene).slice(10));
            if(!blob){renderEmptyScene();return;}
            if(activeSceneObjectURL)URL.revokeObjectURL(activeSceneObjectURL);
            activeSceneObjectURL=URL.createObjectURL(blob);source=activeSceneObjectURL;
        }catch(error){console.error("Falha ao carregar cenário armazenado",error);renderEmptyScene();return;}
    }

    sceneBackground.innerHTML = "";

    const image =
        document.createElement("img");

    image.src = source;

    image.alt =
        "Cenário da campanha";

    image.addEventListener("load",()=>{
        const width=Math.max(1,sceneBackground.clientWidth),height=Math.max(1,sceneBackground.clientHeight);
        image.classList.toggle("scene-image-low-resolution",image.naturalWidth<width||image.naturalHeight<height);
    });
    image.addEventListener("error",()=>renderEmptyScene());

    sceneBackground.appendChild(image);
    renderAtlas();

}


/*==========================================================
=                    MÚSICA
==========================================================*/

function loadMusic(){

    if(
        !campaignMusicPlayer ||
        !currentTableCampaign.music
    ){

        return;

    }

    campaignMusicPlayer.src =
        currentTableCampaign.music;

    campaignMusicPlayer.volume = window.ECO_SETTINGS
        ? window.ECO_SETTINGS.effectiveMusicVolume(Number(currentTableCampaign.musicVolume ?? .5))
        : Number(currentTableCampaign.musicVolume) || .5;

}

/*==========================================================
=                    MESA.JS - PARTE 2
==========================================================*/

/*==========================================================
=                    FICHA DO JOGADOR
==========================================================*/

/*==========================================================
=                    FICHA DO JOGADOR
==========================================================*/

function openCharacterPanel(){

    refreshCurrentTableCharacter();


    if(!currentTableCharacter){

        return;

    }

    const character = currentTableCharacter;


    const attrs =
        character.attributes || {};


    const status =
        character.status || {};


    const defense =
        character.defense || {};


    const damageReduction =
        character.damageReduction || {};


    const lifeMode =
        character.lifeMode === "body"
            ? "body"
            : "classic";


    const defenseTotal =
        Math.max(
            0,
            Number(
                defense.total
            ) || 0
        );


    const rdTotal =
        Math.max(
            0,
            Number(
                damageReduction.total
            ) || 0
        );


    const lifeHTML =
        lifeMode === "body"
            ? createTableBodyLifeHTML(
                character
            )
            : createTableClassicLifeHTML(
                character
            );


    const html = `

        <div class="table-character-sheet">

            <div class="table-character-sheet-content">


                <div class="table-panel-section">

                    <h3 class="table-panel-section-title">

                        ${escapeTableHTML(
                            character.name ||
                            "Personagem"
                        )}

                    </h3>


                    <div class="table-panel-card">

                        <p>

                            Origem:

                            <strong>

                                ${
                                    character.origin
                                        ? escapeTableHTML(
                                            character.origin
                                        )
                                        : "—"
                                }

                            </strong>

                        </p>


                        <p>

                            Nível:

                            <strong>

                                ${Number(
                                    character.level
                                ) || 1}

                            </strong>

                        </p>


                        <p>

                            Sistema de Vida:

                            <strong>

                                ${
                                    lifeMode === "body"
                                        ? "Partes do Corpo"
                                        : "PV Clássico"
                                }

                            </strong>

                        </p>

                    </div>

                </div>


                <div class="table-panel-section">

                    <h3 class="table-panel-section-title">
                        Recursos
                    </h3>


                    <div class="table-panel-list">

                        ${lifeHTML}


                        <div class="table-panel-item">

                            <strong>
                                PD
                            </strong>

                            <span>

                                ${status.pdAtual ?? 0}
                                /
                                ${status.pdMax ?? 0}

                            </span>

                        </div>


                        <div class="table-panel-item">

                            <strong>
                                PA
                            </strong>

                            <span>

                                ${status.paAtual ?? 0}
                                /
                                ${status.paMax ?? 0}

                            </span>

                        </div>


                        <div class="table-panel-item table-defense-item">

                            <strong>
                                Defesa
                            </strong>

                            <span>
                                ${defenseTotal}
                            </span>

                        </div>


                        <div class="table-panel-item table-rd-item">

                            <strong>
                                RD
                            </strong>

                            <span>
                                ${rdTotal}
                            </span>

                        </div>

                    </div>

                </div>


                <div class="table-panel-section">

                    <h3 class="table-panel-section-title">
                        Atributos
                    </h3>


                    <div class="table-panel-list">

                        <div class="table-panel-item">

                            <strong>Corpo</strong>

                            <span>
                                ${attrs.corpo ?? character.corpo ?? 0}
                            </span>

                        </div>


                        <div class="table-panel-item">

                            <strong>Foco</strong>

                            <span>
                                ${attrs.foco ?? character.foco ?? 0}
                            </span>

                        </div>


                        <div class="table-panel-item">

                            <strong>Nexo</strong>

                            <span>
                                ${attrs.nexo ?? character.nexo ?? 0}
                            </span>

                        </div>


                    </div>

                </div>


                ${createTableConditionsSummary(
                    character
                )}


                ${createTableSkillsSummary(
                    character
                )}

            </div>

        </div>

    `;


    openTablePanel(
        "PERSONAGEM",
        "Ficha",
        html
    );


    bindTableCharacterSkillButtons();

}

/*==========================================================
=              VIDA CLÁSSICA NA MESA
==========================================================*/

function ensureCharacterHeart(character){
    if(window.ECO_SHEET_V3){window.ECO_SHEET_V3.migrate(character);window.ECO_SHEET_V3.syncVitals(character,false);return character.heart;}
    if(!character)return null;const level=Math.max(1,Number(character.level)||1),corpo=Math.max(0,Number(character.attributes?.corpo??character.attributes?.for)||0),classicMax=(9*level)+(corpo*2),legacyMax=(7*level)+corpo,bodyMax=Math.max(0,Number(character.bodyMaximums?.chest??character.body?.chestMax??((2*level)+corpo))||0);
    character.status=character.status&&typeof character.status==="object"?character.status:{};if(character.lifeMode!=="body"){const oldMax=Math.max(0,Number(character.status.pvMax)||0),oldCurrent=Math.max(0,Number(character.status.pvAtual)||0);if(!oldMax||oldMax===legacyMax){character.status.pvMax=classicMax;character.status.pvAtual=oldMax>0&&oldCurrent>=oldMax?classicMax:Math.min(classicMax,oldCurrent);}else character.status.pvMax=oldMax;}const heartMax=character.lifeMode==="body"?Math.max(1,bodyMax||Math.ceil(classicMax/4)):Math.ceil(Math.max(0,Number(character.status.pvMax)||classicMax)/4);
    character.heart=character.heart&&typeof character.heart==="object"?character.heart:{};const existingMax=Math.max(0,Number(character.heart.max)||0),existingCurrent=Number(character.heart.current);character.heart.max=heartMax;character.heart.current=Number.isFinite(existingCurrent)?Math.min(heartMax,Math.max(0,existingCurrent)):(existingMax?Math.min(heartMax,existingMax):heartMax);return character.heart;
}
function markCharacterDead(character){character.conditions=Array.isArray(character.conditions)?character.conditions:[];if(!character.conditions.some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="morto"))character.conditions.push({id:"morto",name:"Morto",description:"O Coração chegou a 0 PV.",source:"coracao"});character.status=character.status||{};character.status.paAtual=0;}
function trySoMaisUmPasso(character){
    const abilities=[character?.abilities,character?.acquiredAbilities,character?.habilidades].find(Array.isArray)||[];
    if(!abilities.some(ability=>normalizeEnemyAbilityId(typeof ability==="string"?ability:ability.id||ability.name)==="so-mais-um-passo"))return false;
    const combat=currentTableCampaign?.combat;if(!combat)return false;
    combat.abilityState=combat.abilityState||{};combat.abilityState.torsoSurvival=combat.abilityState.torsoSurvival||{};
    const key=character.id,uses=Math.max(0,Number(combat.abilityState.torsoSurvival[key])||0),limit=Math.max(1,Number(character.attributes?.corpo??character.attributes?.for)||1);
    if(uses>=limit)return false;
    combat.abilityState.torsoSurvival[key]=uses+1;if(character.lifeMode==="body"){character.body=character.body||{};character.body.chest=1}else{character.status=character.status||{};character.status.pvAtual=1}
    addSystemChatMessage(`${character.name} utilizou Só Mais um Passo e permaneceu com 1 PV no ${character.lifeMode==="body"?"Torso":"PV clássico"} (${uses+1}/${limit}).`);
    return true;
}

function createTableClassicLifeHTML(
    character
){

    ensureCharacterHeart(character);
    const status =
        character.status || {};


    return `

        <div class="table-panel-item table-life-item">

            <strong>
                PV
            </strong>

            <span>

                ${status.pvAtual ?? 0}
                /
                ${status.pvMax ?? 0}

            </span>

        </div>

        <div class="table-panel-item table-life-item">
            <strong>Coração</strong>
            <span>${character.heart.current} / ${character.heart.max}</span>
        </div>


        <div class="table-panel-item">

            <strong>
                PV Temporário
            </strong>

            <span>
                ${status.pvTemp ?? 0}
            </span>

        </div>

    `;

}

/*==========================================================
=              PARTES DO CORPO NA MESA
==========================================================*/

function createTableBodyLifeHTML(
    character
){

    ensureCharacterHeart(character);
    const body =
        character.body || {};


    const bodyState =
        character.bodyState || {};


    const parts = [

        {
            id:"head",
            label:"Cabeça",
            value:
                body.head
        },

        {
            id:"chest",
            label:"Torso",
            value:
                body.chest
        },

        {
            id:"leftArm",
            label:"Braço Esquerdo",
            value:
                body.leftArm
        },

        {
            id:"rightArm",
            label:"Braço Direito",
            value:
                body.rightArm
        },

        {
            id:"leftLeg",
            label:"Perna Esquerda",
            value:
                body.leftLeg
        },

        {
            id:"rightLeg",
            label:"Perna Direita",
            value:
                body.rightLeg
        }

    ];


    const rows =
        parts
            .map(part => {

                const state =
                    bodyState[part.id] || {
                        type:"natural"
                    };


                return createTableBodyPartRow(
                    part,
                    state
                );

            })
            .join("");


    return `

        <div class="table-body-life">

            <div class="table-body-life-header">

                <strong>
                    Partes do Corpo
                </strong>

                <span>
                    PV atual
                </span>

            </div>


            ${rows}

            <div class="table-panel-item table-body-part heart">
                <strong>Coração</strong>
                <span>${character.heart.current} / ${character.heart.max}</span>
            </div>


            <div class="table-panel-item table-body-temp">

                <strong>
                    PV Temporário
                </strong>

                <span>
                    ${body.temporaryPV ?? 0}
                </span>

            </div>

        </div>

    `;

}

/*==========================================================
=              LINHA DA PARTE DO CORPO
==========================================================*/

function createTableBodyPartRow(
    part,
    state
){

    if(
        state.type === "missing"
    ){

        return `

            <div class="table-panel-item table-body-part missing">

                <strong>
                    ${escapeTableHTML(
                        part.label
                    )}
                </strong>

                <span>
                    Ausente
                </span>

            </div>

        `;

    }


    if(
        state.type === "prosthetic"
    ){

        const currentPV =
            Math.max(
                0,
                Number(
                    state.currentPV ??
                    part.value
                ) || 0
            );


        const maximumPV =
            Math.max(
                0,
                Number(
                    state.maxPV
                ) || 0
            );


        return `

            <div class="table-panel-item table-body-part prosthetic">

                <div class="table-body-part-name">

                    <strong>

                        ${escapeTableHTML(
                            part.label
                        )}

                    </strong>

                    <small>

                        ${escapeTableHTML(
                            state.name ||
                            "Prótese"
                        )}

                    </small>

                </div>

                <span>

                    ${currentPV}
                    /
                    ${maximumPV}

                </span>

            </div>

        `;

    }


    const currentPV =
        Math.max(
            0,
            Number(
                part.value
            ) || 0
        );


    const maximumPV =
        getTableBodyPartMaximum(
            part.id,
            currentPV,
            state
        );


    return `

        <div class="table-panel-item table-body-part natural">

            <strong>

                ${escapeTableHTML(
                    part.label
                )}

            </strong>

            <span>

                ${currentPV}
                /
                ${maximumPV}

            </span>

        </div>

    `;

}

/*==========================================================
=              MÁXIMO DA PARTE DO CORPO
==========================================================*/

function getTableBodyPartMaximum(
    partId,
    currentPV,
    state
){

    if(
        state.type === "prosthetic"
    ){

        return Math.max(
            0,
            Number(
                state.maxPV
            ) || 0
        );

    }


    if(
        state.type === "missing"
    ){

        return 0;

    }


    const character =
        currentTableCharacter;


    const level =
        Math.max(
            1,
            Number(
                character?.level
            ) || 1
        );


    const vig =
        Math.max(
            0,
            Number(
                character
                    ?.attributes
                    ?.vig
            ) || 0
        );


    const vigByLevel =
        vig * level;


    const base =
        (
            partId === "head" ||
            partId === "chest"
        )
            ? 2
            : 1;


    /*
        Se futuramente o editor salvar o máximo,
        ele terá prioridade.
    */

    const savedMaximum =
        Number(
            character
                ?.bodyMaximums
                ?.[partId]
        );


    if(
        Number.isFinite(
            savedMaximum
        )
    ){

        return Math.max(
            0,
            savedMaximum
        );

    }


    return Math.max(
        currentPV,
        base + vigByLevel
    );

}

/*==========================================================
=              CONDIÇÕES NA FICHA LATERAL
==========================================================*/

function createTableConditionsSummary(
    character
){

    const conditions =
        Array.isArray(
            character.conditions
        )
            ? character.conditions
            : [];


    if(!conditions.length){

        return "";

    }


    return `

        <div class="table-panel-section">

            <h3 class="table-panel-section-title">
                Condições
            </h3>


            <div class="table-panel-list">

                ${
                    conditions
                        .map(condition => {

                            const name =
                                typeof condition ===
                                "string"
                                    ? condition
                                    : condition.name ||
                                      "Condição";


                            return `

                                <div class="table-panel-item">

                                    <strong>

                                        ${escapeTableHTML(
                                            name
                                        )}

                                    </strong>

                                </div>

                            `;

                        })
                        .join("")
                }

            </div>

        </div>

    `;

}

/*==========================================================
=              PERÍCIAS NA FICHA LATERAL
==========================================================*/

function createTableSkillsSummary(
    character
){

    const skills =
        Array.isArray(
            character.skills
        )
            ? character.skills
            : [];


    if(!skills.length){

        return "";

    }


    return `

        <div class="table-panel-section">

            <h3 class="table-panel-section-title">
                Perícias
            </h3>


            <div class="table-panel-list">

                ${
                    skills
                        .map(skill => {

                            const training =
                                skill.training &&
                                skill.training !== "0"
                                    ? skill.training
                                    : "Sem treino";


                            return `

                                <button
                                    type="button"
                                    class="table-panel-item table-skill-button"
                                    data-skill="${escapeTableHTML(
                                        skill.id ||
                                        skill.name ||
                                        ""
                                    )}">

                                    <strong>

                                        ${escapeTableHTML(
                                            skill.name ||
                                            "Perícia"
                                        )}

                                    </strong>

                                    <span>

                                        ${escapeTableHTML(
                                            training
                                        )}

                                    </span>

                                </button>

                            `;

                        })
                        .join("")
                }

            </div>

        </div>

    `;

}

/*==========================================================
=              ATUALIZAR PAINEL DA FICHA
==========================================================*/

function refreshOpenCharacterPanel(){

    if(
        !tablePanelOverlay ||
        tablePanelOverlay
            .classList
            .contains("hidden")
    ){

        return;

    }


    if(
        tablePanelTitle
            ?.textContent
            ?.trim() !== "Ficha"
    ){

        return;

    }


    openCharacterPanel();

}

function bindTableCharacterSkillButtons(){

    document
        .querySelectorAll(
            ".table-skill-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    refreshCurrentTableCharacter();


                    rollTableCharacterSkill(
                        currentTableCharacter,
                        button.dataset.skill
                    );

                }
            );

        });

}


/*==========================================================
=                    ATAQUES
==========================================================*/

function openAttacksPanel(){

        refreshCurrentTableCharacter();

    if(!currentTableCharacter){

        return;

    }

    const attacks =
        Array.isArray(
            currentTableCharacter.attacks
        )
            ? currentTableCharacter.attacks
            : [];

    if(attacks.length === 0){

        openTablePanel(
            "COMBATE",
            "Ataques",
            `

            <div class="editor-empty-state">

                <span>⚔</span>

                <p>
                    Nenhum ataque rápido configurado.
                </p>

            </div>

            `
        );

        return;

    }

    const html = attacks
        .slice(0,4)
        .map(
            (attack,index) => `

                <div class="table-panel-card">

                    <h3>
                        ${index + 1}.
                        ${escapeTableHTML(
                            attack.name ||
                            "Ataque"
                        )}
                    </h3>

                    <p>
                        Ataque:
                        ${escapeTableHTML(
                            resolveCharacterFormula(attack.roll ||
                            "—"
                            ,currentTableCharacter)
                        )}
                    </p>

                    <p>
                        Dano:
                        ${escapeTableHTML(
                            resolveCharacterFormula(attack.damage ||
                            "—"
                            ,currentTableCharacter)
                        )}
                    </p>

                    <div
                        style="
                            display:grid;
                            grid-template-columns:1fr 1fr;
                            gap:8px;
                            margin-top:12px;
                        "
                    >

                        <button
                            type="button"
                            class="primary-button"
                            onclick="rollQuickAttack(${index}, 'attack')">

                            Ataque

                        </button>

                        <button
                            type="button"
                            class="secondary-button"
                            onclick="rollQuickAttack(${index}, 'damage')">

                            Dano

                        </button>

                    </div>

                </div>

            `
        )
        .join("");

    openTablePanel(
        "COMBATE",
        "Ataques",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

}


/*==========================================================
=                    INVENTÁRIO
==========================================================*/

function openInventoryPanel(){

    refreshCurrentTableCharacter();

    if(!currentTableCharacter){

        return;

    }

    const inventory =
        Array.isArray(
            currentTableCharacter.inventory
        )
            ? currentTableCharacter.inventory
            : [];

    if(inventory.length === 0){

        openTablePanel(
            "PERSONAGEM",
            "Inventário",
            `

            <div class="editor-empty-state">

                <span>🎒</span>

                <p>
                    O inventário está vazio.
                </p>

            </div>

            `
        );

        return;

    }

    const html = inventory
        .map(item => `

            <div class="table-panel-card">

                <h3>
                    ${escapeTableHTML(
                        item.name ||
                        "Item"
                    )}
                </h3>

                ${
                    item.category
                        ? `
                            <p>
                                ${escapeTableHTML(
                                    item.category
                                )}
                            </p>
                        `
                        : ""
                }

                ${
                    item.description
                        ? `
                            <p>
                                ${escapeTableHTML(
                                    item.description
                                )}
                            </p>
                        `
                        : ""
                }

            </div>

        `)
        .join("");

    openTablePanel(
        "PERSONAGEM",
        "Inventário",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

}


/*==========================================================
=                    CONDIÇÕES
==========================================================*/

function openConditionsPanel(){

    refreshCurrentTableCharacter();


    if(!currentTableCharacter){

        return;

    }

    const conditions =
        Array.isArray(
            currentTableCharacter.conditions
        )
            ? currentTableCharacter.conditions
            : [];

    if(conditions.length === 0){

        openTablePanel(
            "ESTADO",
            "Condições",
            `

            <div class="editor-empty-state">

                <span>◈</span>

                <p>
                    Nenhuma condição ativa.
                </p>

            </div>

            `
        );

        return;

    }

    const html =
        conditions
            .map((condition,index) => {

                const name =
                    typeof condition === "string"
                        ? condition
                        : condition.name;

                return `

                    <div class="table-panel-card">

                        <h3>
                            ${escapeTableHTML(
                                name || "Condição"
                            )}
                        </h3>

                        ${
                            typeof condition === "object" &&
                            condition.description
                                ? `
                                    <p>
                                        ${escapeTableHTML(
                                            condition.description
                                        )}
                                    </p>
                                `
                                : ""
                        }

                        ${
                            typeof condition === "object" &&
                            ["mordida-feroz","agarrao-necrotico"].includes(condition.source)
                                ? `<button type="button" class="primary-button enemy-condition-escape" data-condition-index="${index}" style="margin-top:10px">Testar Manobra</button>`
                                : ""
                        }

                    </div>

                `;

            })
            .join("");

    openTablePanel(
        "ESTADO",
        "Condições",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

    document.querySelectorAll(".enemy-condition-escape").forEach(button=>button.addEventListener("click",()=>attemptEnemyConditionEscape(Number(button.dataset.conditionIndex))));

}

function attemptEnemyConditionEscape(index){
    refreshCurrentTableCampaign();
    refreshCurrentTableCharacter();
    const character=currentTableCharacter,condition=character?.conditions?.[index];
    if(!character||!condition||!["mordida-feroz","agarrao-necrotico"].includes(condition.source))return;
    const enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(condition.escapeEnemyId));
    if(!enemy){character.conditions.splice(index,1);saveDamagedCharacter(character);openConditionsPanel();return;}
    const playerRoll=rollCharacterManobra(character),skill=enemySkillData(enemy,"Manobra"),training=enemyTrainingDie(skill.rank),modifier=(Number(enemy.corpo)||0)+skill.bonus-skill.penalty,formula=`1d12${training!=="0"?`+${training}`:""}${modifier>=0?"+":""}${modifier}`,enemyResult=rollDiceExpression(formula);
    if(!playerRoll.result||!enemyResult)return;
    addRollChatMessage(`Manobra para escapar • ${character.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));
    addRollChatMessage(`Manobra de oposição • ${enemy.name}`,formula,enemyResult.total,enemyRollDetail(enemyResult));
    if(playerRoll.result.total>enemyResult.total){const removed=condition.name||"a condição";character.conditions.splice(index,1);saveDamagedCharacter(character);addSystemChatMessage(`${character.name} venceu a disputa de Manobra e removeu ${removed}.`);}else addSystemChatMessage(`${enemy.name} venceu a disputa. ${character.name} continua sob o efeito.`);
    openConditionsPanel();
}


/*==========================================================
=                    GRIMÓRIO
==========================================================*/

function openGrimoirePanel(){
    const reason=ritualBlock(currentTableCharacter);if(reason)return showRitualBlock(reason);

     refreshCurrentTableCharacter();


    let grimoire = [];

    if(
        currentTableRole === "player" &&
        currentTableCharacter
    ){

        grimoire =
            Array.isArray(
                currentTableCharacter.grimoire
            )
                ? currentTableCharacter.grimoire
                : [];

    }

    if(grimoire.length === 0){

        openTablePanel(
            "PARANORMAL",
            "Grimório",
            `

            <div class="editor-empty-state">

                <span>✦</span>

                <p>
                    Nenhum ritual disponível.
                </p>

            </div>

            `
        );

        return;

    }

    const html =
        grimoire
            .map(ritual => `

                <div class="table-panel-card">

                    <h3>
                        ${escapeTableHTML(
                            ritual.name ||
                            "Ritual"
                        )}
                    </h3>

                    ${
                        ritual.element
                            ? `
                                <p>
                                    Elemento:
                                    ${escapeTableHTML(
                                        ritual.element
                                    )}
                                </p>
                            `
                            : ""
                    }

                    ${
                        ritual.description
                            ? `
                                <p>
                                    ${escapeTableHTML(
                                        ritual.description
                                    )}
                                </p>
                            `
                            : ""
                    }

                </div>

            `)
            .join("");

    openTablePanel(
        "PARANORMAL",
        "Grimório",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

}


/*==========================================================
=                    DADOS
==========================================================*/

function openDicePanel(){

    diceModal
        ?.classList
        .remove("hidden");

}


/*==========================================================
=                    ANOTAÇÕES
==========================================================*/

function openNotesPanel(){

    const storageKey =
        currentTableRole === "master"
            ? `ordem_notes_master_${currentTableCampaign.id}`
            : `ordem_notes_${currentTableCampaign.id}_${currentTableCharacter?.id || "player"}`;

    const savedNotes =
        localStorage.getItem(
            storageKey
        ) || "";

    openTablePanel(
        "SESSÃO",
        "Anotações",
        `

        <div class="table-panel-section">

            <textarea
                id="tableNotesTextarea"
                placeholder="Escreva suas anotações..."
                style="
                    min-height:420px;
                    resize:vertical;
                "
            >${escapeTableHTML(savedNotes)}</textarea>

            <button
                type="button"
                id="saveTableNotes"
                class="primary-button">

                Salvar Anotações

            </button>

        </div>

        `
    );

    document
        .getElementById(
            "saveTableNotes"
        )
        ?.addEventListener(
            "click",
            () => {

                const text =
                    document
                        .getElementById(
                            "tableNotesTextarea"
                        )
                        ?.value || "";

                localStorage.setItem(
                    storageKey,
                    text
                );

            }
        );

}


/*==========================================================
=              ROLAR ATAQUE RÁPIDO
==========================================================*/
function combatFormulaBridge(){
    if(!currentTableCampaign)return{};
    currentTableCampaign.combat=currentTableCampaign.combat||{};
    currentTableCampaign.combat.formulaBridge=currentTableCampaign.combat.formulaBridge||{};
    return currentTableCampaign.combat.formulaBridge;
}
function characterAttackEntries(character){return[character?.quickAttacks,character?.attacks,character?.ataquesRapidos].find(Array.isArray)||[]}
function syncCombatFormulaSlot(character,index,workingAttack){
    const characterId=String(character?.id||"");if(!characterId)return null;
    const persistent=getLiveCharacter(characterId)||character,persistentAttack=characterAttackEntries(persistent)[index]||workingAttack||{},bridge=combatFormulaBridge();
    bridge[characterId]=bridge[characterId]||{};
    const base={attack:String(persistentAttack.roll||persistentAttack.attack||persistentAttack.test||""),damage:String(persistentAttack.damage||persistentAttack.dano||""),healing:String(persistentAttack.healing||persistentAttack.cure||persistentAttack.cura||""),updatedAt:Number(persistentAttack.updatedAt)||0},signature=JSON.stringify(base);
    let slot=bridge[characterId][index];
    if(!slot||slot.baseSignature!==signature){slot={base,baseSignature:signature,modifiers:Array.isArray(slot?.modifiers)?slot.modifiers:[],revision:(Number(slot?.revision)||0)+1};bridge[characterId][index]=slot}
    slot.lastSyncedAt=Date.now();return slot;
}
function activeCombatFormulaModifiers(slot,kind){
    const round=Math.max(0,Number(currentTableCampaign?.combat?.round)||0),scene=String(currentTableCampaign?.combat?.sceneId||currentTableCampaign?.id||"");
    slot.modifiers=(slot.modifiers||[]).filter(mod=>!(Number.isFinite(Number(mod.expiresRound))&&round>Number(mod.expiresRound))&&(!mod.sceneId||String(mod.sceneId)===scene));
    return slot.modifiers.filter(mod=>!mod.kind||mod.kind===kind||mod.kind==="both");
}
function resolveCombatFormula(character,index,kind,workingFormula){
    const attack=characterAttackEntries(character)[index]||{},slot=syncCombatFormulaSlot(character,index,attack);if(!slot)return String(workingFormula||"");
    let formula=String(workingFormula||slot.base[kind]||"");const modifiers=activeCombatFormulaModifiers(slot,kind),applied=[];
    modifiers.forEach(mod=>{if(kind==="damage"&&Number(mod.extraDice)>0)formula=addEnemyDamageDice(formula,Number(mod.extraDice));if(Number(mod.flat))formula=`(${formula}) ${Number(mod.flat)>=0?"+":"-"} ${Math.abs(Number(mod.flat))}`;if(mod.formula)formula=`(${formula}) + (${mod.formula})`;applied.push(mod.id||mod.source||"modificador")});
    slot.resolved=slot.resolved||{};slot.resolved[kind]={formula,base:slot.base[kind]||"",working:String(workingFormula||""),modifiers:applied,round:Math.max(0,Number(currentTableCampaign?.combat?.round)||0),updatedAt:Date.now()};
    slot.modifiers=slot.modifiers.filter(mod=>!(mod.consumeOnUse===true&&(!mod.kind||mod.kind===kind||mod.kind==="both")));
    return formula;
}
function addCombatFormulaModifier(characterId,index,modifier){
    const character=getLiveCharacter(characterId);if(!character)return false;const attack=characterAttackEntries(character)[Number(index)]||{},slot=syncCombatFormulaSlot(character,Number(index),attack);if(!slot)return false;
    const normalized={...modifier,id:String(modifier?.id||modifier?.source||`modifier_${Date.now()}`),createdAt:Date.now()};slot.modifiers=(slot.modifiers||[]).filter(item=>item.id!==normalized.id);slot.modifiers.push(normalized);saveTableCampaign();return true;
}
function removeCombatFormulaModifier(characterId,index,id){const slot=combatFormulaBridge()?.[String(characterId)]?.[Number(index)];if(!slot)return false;slot.modifiers=(slot.modifiers||[]).filter(item=>item.id!==String(id));saveTableCampaign();return true}
function previewCombatFormulaModifiers(character,index,kind){
    const attack=characterAttackEntries(character)[Number(index)]||{},slot=syncCombatFormulaSlot(character,Number(index),attack);if(!slot)return{dice:0,bonus:0,formulas:[]};
    return activeCombatFormulaModifiers(slot,kind).reduce((summary,modifier)=>{summary.dice+=Math.max(0,Number(modifier.extraDice)||0);summary.bonus+=Number(modifier.flat)||0;if(modifier.formula)summary.formulas.push(String(modifier.formula));return summary},{dice:0,bonus:0,formulas:[]});
}
function characterHasCombatAbility(character,id){
    const aliases={"golpe-pesado":"golpeador","tiro-certeiro":"certeiro","ataque-de-oportunidade":"oportunista","rompedor-de-defesas":"rompedor"};
    const wanted=normalizeEnemyAbilityId(id),accepted=new Set([wanted,aliases[wanted]].filter(Boolean)),lists=[character?.abilities,character?.acquiredAbilities,character?.habilidades,character?.systemData?.abilities,character?.ecoV3?.powers];
    return lists.filter(Array.isArray).some(list=>list.some(item=>accepted.has(normalizeEnemyAbilityId(typeof item==="string"?item:item?.id||item?.abilityId||item?.name))));
}
function quickAttackTrainingDie(character,attack){
    const wanted=normalizeEnemyAbilityId(attack?.skill||attack?.skillName||"Luta"),skills=Array.isArray(character?.skills)?character.skills:[],skill=skills.find(item=>normalizeEnemyAbilityId(item?.id||item?.name)===wanted),training=String(skill?.training||skill?.treino||"0");
    return /^1d(?:4|8|12)$/i.test(training)?training.toLowerCase():"";
}
function includeQuickAttackTraining(formula,character,attack){
    const training=quickAttackTrainingDie(character,attack),dice=String(formula||"").match(/\d*d\d+/gi)||[];
    if(!training||dice.length>1)return String(formula||"");
    return String(formula||"").replace(/\d*d\d+/i,match=>`${match} + ${training}`);
}
function stepQuickDamageDie(formula,steps=1){
    const order=[4,6,8,10,12];
    return String(formula||"").replace(/(\d*)d(\d+)/i,(match,count,sides)=>{const index=order.indexOf(Number(sides));if(index<0)return match;return`${count||1}d${order[Math.min(order.length-1,index+Math.max(0,Number(steps)||0))]}`;});
}
function applyPreparedAbilityFormula(character,index,kind,formula){
    const state=currentTableCampaign?.combat?.abilityState,prepared=state?.nextAttack;
    if(!prepared||!character)return{formula:String(formula||""),consumed:false};
    if(prepared.characterId&&String(prepared.characterId)!==String(character.id))return{formula:String(formula||""),consumed:false};
    if(prepared.attackIndex!=null&&Number(prepared.attackIndex)!==Number(index))return{formula:String(formula||""),consumed:false};
    const field=kind==="damage"?"damageBonus":"attackBonus",usedField=kind==="damage"?"damageConsumed":"attackConsumed",bonus=Number(prepared[field])||0;
    if(!bonus||prepared[usedField])return{formula:String(formula||""),consumed:false};
    prepared[usedField]=true;
    if((!Number(prepared.attackBonus)||prepared.attackConsumed)&&(!Number(prepared.damageBonus)||prepared.damageConsumed))delete state.nextAttack;
    return{formula:`(${String(formula||"0")}) ${bonus>=0?"+":"-"} ${Math.abs(bonus)}`,consumed:true,source:prepared.source||"habilidade",bonus};
}
window.ECO_COMBAT_FORMULAS={sync:syncCombatFormulaSlot,resolve:resolveCombatFormula,previewModifiers:previewCombatFormulaModifiers,addModifier:addCombatFormulaModifier,removeModifier:removeCombatFormulaModifier,state:combatFormulaBridge};
function rollQuickAttack(
    index,
    type
){

    refreshCurrentTableCharacter();


    if(!currentTableCharacter){

        return;

    }


    const attack =
        currentTableCharacter
            .attacks?.[index];


    if(!attack){

        return;

    }


    if(currentTableRole==="player"&&conditionStacks(currentTableCharacter,"controlado")){addLocalAttackNotice("O mestre controla esta ficha enquanto durar Controlado.");return;}
    const isHealingTest=type === "healing-test";
    const isHealing=type === "healing";
    let formula = type === "damage"
        ? attack.damage
        : isHealing
            ? (attack.healing || attack.cure || attack.cura || attack.damage)
            : attack.roll;

    /* Corrige fichas antigas sem apagar modificadores temporários que outras
       habilidades acrescentaram à fórmula antes desta rolagem. */
    if(!isHealing&&!isHealingTest){
        const skill=String(attack.skill||attack.skillName||"Luta").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
        formula=skill==="pontaria"
            ? String(formula).replace(/\bCorpo\b/gi,"Foco")
            : String(formula).replace(/\bFoco\b/gi,"Corpo");
        if(type==="attack"){
            formula=includeQuickAttackTraining(formula,currentTableCharacter,attack);
            const penalty=conditionSkillPenalty(currentTableCharacter,skill);if(penalty)formula+=" - "+penalty;
            if(skill==="luta"&&characterHasCombatAbility(currentTableCharacter,"combatador"))formula=`(${formula}) + 2`;
            if(skill==="pontaria"&&characterHasCombatAbility(currentTableCharacter,"disparo-surpresa"))formula=`(${formula}) + 5`;
        }
        if(type==="damage"&&skill==="luta"&&characterHasCombatAbility(currentTableCharacter,"golpe-pesado"))formula=stepQuickDamageDie(formula,1);
        if(type==="damage"&&skill==="pontaria"&&characterHasCombatAbility(currentTableCharacter,"tiro-certeiro")){
            const foco=Number(currentTableCharacter?.attributes?.foco??currentTableCharacter?.foco)||0;
            if(foco)formula=`(${formula}) + ${foco}`;
        }
        if(type==="damage"&&characterHasCombatAbility(currentTableCharacter,"carrasco")){
            const targetId=currentTableCampaign?.combat?.damageContext?.targetEnemyId,target=(currentTableCampaign?.enemies||[]).find(enemy=>String(enemy.enemyId||enemy.id)===String(targetId)),isWounded=(target?.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado");
            if(isWounded)formula=addEnemyDamageDice(formula,1);
        }
        if(type==="damage"&&characterHasCombatAbility(currentTableCharacter,"brutal")&&["light_two","heavy_two"].includes(attack.weaponType))formula=`(${formula}) + 2`;
    }


    if(!formula){

        return;

    }

    const bridgeKind=isHealing?"healing":type==="damage"?"damage":"attack";
    formula=resolveCombatFormula(currentTableCharacter,index,bridgeKind,formula);
    const preparedAbility=(!isHealing&&!isHealingTest&&(type==="attack"||type==="damage"))?applyPreparedAbilityFormula(currentTableCharacter,index,type,formula):{formula};
    formula=preparedAbility.formula;
    const formulaBridgeSnapshot=combatFormulaBridge()?.[String(currentTableCharacter.id)]?.[Number(index)]?.resolved?.[bridgeKind]||null;


    /*
        Substitui FOR, AGI, INT,
        VIG e PRE pelos valores atuais.
    */

    formula =
        resolveCharacterFormula(
            formula,
            currentTableCharacter
        );

    const npcAssist=currentTableCampaign?.combat?.npcAssists?.[currentTableCharacter.id];
    if(npcAssist&&Number(npcAssist.round)===enemyCombatRound()){
        if(type==="attack"&&npcAssist.attackBonus){formula=`${formula} + ${Number(npcAssist.attackBonus)}`;npcAssist.attackBonus=0;}
        if(type==="damage"&&npcAssist.damageDice){formula=addEnemyDamageDice(formula,Number(npcAssist.damageDice)||1);npcAssist.damageDice=0;}
        saveTableCampaign();
    }


    const result =
        rollDiceExpression(
            formula
        );


    if(!result){

        addSystemChatMessage(
            `Não foi possível interpretar: ${formula}`
        );

        return;

    }

    let playerCritical=false;
    const ricocheteState=currentTableCampaign?.combat?.abilityState?.ricochete;
    const ricocheteActive=type==="attack"&&ricocheteState?.active&&String(ricocheteState.characterId)===String(currentTableCharacter.id)&&Number(ricocheteState.attackIndex)===Number(index);
    if(type==="attack" || isHealingTest){
        const mainRoll=Number(result.details?.find(part=>part.type==="dice")?.rolls?.[0])||0;
        const threshold=typeof window.ECO_PLAYER_CRITICAL_THRESHOLD==="function"?window.ECO_PLAYER_CRITICAL_THRESHOLD(currentTableCharacter,attack):Math.max(2,12-Math.max(0,Number(attack.criticalMargin)||0));
        playerCritical=mainRoll>=threshold;
    }


    const detail =
        result.details
            .map(part => {

                if(
                    part.type === "dice"
                ){

                    return `${part.formula} [${part.rolls.join(", ")}]`;

                }


                return String(
                    part.value
                );

            })
            .join(" + ");


addRollChatMessage(

    type === "damage"
        ? `Dano • ${attack.name || "Ataque"}`
        : isHealing
            ? `Cura • ${attack.name || "Cura rápida"}`
            : isHealingTest
                ? `Teste de Medicina • ${attack.name || "Cura rápida"}`
                : `Ataque • ${attack.name || "Ataque"}`,

    formula,

    result.total,

    detail,

    {
        rollKind:isHealingTest?"skill":type,

        attackIndex:
            index,

        attackName:attack.name || (isHealing||isHealingTest?"Cura rápida":"Ataque"),

        attackSkill:
            attack.skill ||
            attack.skillName ||
            attack.testSkill ||
            null,

        targetPositions:Array.isArray(attack.targetPositions)
            ? attack.targetPositions.map(Number).filter(position=>position>=1&&position<=6)
            : (String(attack.skill||attack.skillName||"").toLowerCase()==="pontaria"?[1,2,3,4,5,6]:[1,2]),

        ignoreRD:Math.max(0,Number(attack.ignoreRD)||0),

        weaponMods:[...(attack.weaponMods||[])],

        playerCritical,

        formulaBridge:formulaBridgeSnapshot,

        preparedAbility:preparedAbility.consumed?{source:preparedAbility.source,bonus:preparedAbility.bonus}:null,

        desprevenido:ricocheteActive,

        applied:
            false
    }

);

    if(ricocheteActive)delete currentTableCampaign.combat.abilityState.ricochete;
    if(preparedAbility.consumed||ricocheteActive)saveTableCampaign();

}


/*==========================================================
=              ROLAR FÓRMULA SIMPLES
==========================================================*/

function rollFormulaToChat(
    formula,
    label
){

    const result =
        parseSimpleDiceFormula(
            formula
        );

    if(!result){

        addSystemChatMessage(
            `Não foi possível interpretar: ${formula}`
        );

        return;

    }

    addRollChatMessage(
        label,
        formula,
        result.total,
        result.detail
    );

}


/*==========================================================
=              INTERPRETAR DADOS
==========================================================*/

function parseSimpleDiceFormula(formula){

    const clean =
        String(formula)
            .replace(/\s+/g,"")
            .toLowerCase();

    const match =
        clean.match(
            /^(\d*)d(\d+)([+-]\d+)?$/
        );

    if(!match){

        return null;

    }

    const amount =
        Number(match[1]) || 1;

    const sides =
        Number(match[2]);

    const modifier =
        Number(match[3]) || 0;

    if(
        amount < 1 ||
        sides < 2 ||
        amount > 100
    ){

        return null;

    }

    const rolls = [];

    let sum = 0;

    for(
        let i=0;
        i<amount;
        i++
    ){

        const roll =
            Math.floor(
                Math.random() * sides
            ) + 1;

        rolls.push(roll);

        sum += roll;

    }

    return {

        total:
            sum + modifier,

        detail:
            `[${rolls.join(", ")}]${
                modifier
                    ? ` ${modifier >= 0 ? "+" : ""}${modifier}`
                    : ""
            }`

    };

}


/*==========================================================
=              PROTEÇÃO HTML
==========================================================*/

function escapeTableHTML(value){

    return String(value)
        .replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;")
        .replaceAll('"',"&quot;")
        .replaceAll("'","&#039;");

}

/*==========================================================
=                    MESA.JS - PARTE 3
==========================================================*/

/*==========================================================
=                    AMEAÇAS
==========================================================*/

function openEnemiesPanel(){

    if(currentTableRole !== "master"){

        return;

    }

    let enemies = [];

    try{

        enemies =
            JSON.parse(
                localStorage.getItem(
                    "ordem_threats"
                )
            ) || [];

    }
    catch{

        enemies = [];

    }

    if(!Array.isArray(enemies)){

        enemies = [];

    }

    enemies=enemies.filter(enemy=>enemy.type!=="npc");

    if(enemies.length === 0){

        openTablePanel(
            "CONTROLE",
            "Ameaças",
            `

            <div class="editor-empty-state">

                <span>☠</span>

                <p>
                    Nenhuma ameaça criada.
                </p>

            </div>

            `
        );

        return;

    }

    const html =
        enemies
            .map(enemy => `

                <div class="table-panel-card">

                    <h3>
                        ${escapeTableHTML(
                            enemy.name ||
                            "Ameaça"
                        )}
                    </h3>

                    ${
                        enemy.element
                            ? `
                                <p>
                                    Elemento:
                                    ${escapeTableHTML(
                                        enemy.element
                                    )}
                                </p>
                            `
                            : ""
                    }

                    ${
                        enemy.level
                            ? `
                                <p>
                                    Nível:
                                    ${escapeTableHTML(
                                        enemy.level
                                    )}
                                </p>
                            `
                            : ""
                    }

                    <button
                        type="button"
                        class="primary-button enemy-place-button"
                        data-enemy-id="${escapeTableHTML(
                            enemy.id
                        )}"
                        style="margin-top:12px;width:100%;">

                        Colocar no Cenário

                    </button>

                </div>

            `)
            .join("");

    openTablePanel(
        "CONTROLE",
        "Ameaças",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

    document
        .querySelectorAll(
            ".enemy-place-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    startEnemyPlacement(
                        button.dataset.enemyId
                    );

                }
            );

        });

}


/*==========================================================
=              INICIAR POSICIONAMENTO AMEAÇA
==========================================================*/

function startEnemyPlacement(enemyId){

    let enemies = [];

    try{

        enemies =
            JSON.parse(
                localStorage.getItem(
                    "ordem_threats"
                )
            ) || [];

    }
    catch{

        enemies = [];

    }

    const enemy =
        enemies.find(
            item =>
                String(item.id) ===
                String(enemyId)
        );

    if(!enemy){

        return;

    }

    closeCurrentPanel();

    openPositionSelector(
        "enemy",
        enemy
    );

}


/*==========================================================
=                    NPCs
==========================================================*/

function openNPCPanel(){

    if(currentTableRole !== "master"){

        return;

    }

    let npcs=[];
    try{npcs=(JSON.parse(localStorage.getItem("ordem_threats")||"[]")||[]).filter(item=>item.type==="npc");}catch{npcs=[];}

    if(npcs.length === 0){

        openTablePanel(
            "CONTROLE",
            "NPCs",
            `

            <div class="editor-empty-state">

                <span>♟</span>

                <p>
                    Nenhum NPC disponível nesta campanha.
                </p>

            </div>

            `
        );

        return;

    }

    const html =
        npcs
            .map(npc => `

                <div class="table-panel-card">

                    <h3>
                        ${escapeTableHTML(
                            npc.name ||
                            "NPC"
                        )}
                    </h3>

                    ${
                        npc.description
                            ? `
                                <p>
                                    ${escapeTableHTML(
                                        npc.description
                                    )}
                                </p>
                            `
                            : ""
                    }

                    <button
                        type="button"
                        class="primary-button npc-place-button"
                        data-npc-id="${escapeTableHTML(
                            npc.id
                        )}"
                        style="margin-top:12px;width:100%;">

                        ${(currentTableCampaign.npcs||[]).some(item=>String(item.templateId||item.id)===String(npc.id))?"Já está entre os aliados":"Adicionar aos Aliados"}

                    </button>

                </div>

            `)
            .join("");

    openTablePanel(
        "CONTROLE",
        "NPCs",
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

    document
        .querySelectorAll(
            ".npc-place-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const npc =
                        npcs.find(
                            item =>
                                String(item.id) ===
                                String(button.dataset.npcId)
                        );

                    if(!npc){

                        return;

                    }

                    if(!Array.isArray(currentTableCampaign.npcs))currentTableCampaign.npcs=[];
                    if(currentTableCampaign.npcs.some(item=>String(item.templateId||item.id)===String(npc.id))){
                        addSystemChatMessage(`${npc.name||"O NPC"} já está disponível em Aliados.`);
                        return;
                    }
                    const level=Math.max(1,Math.min(3,Number(npc.npcLevel)||1)),instanceId=`npc-instance-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
                    currentTableCampaign.npcs.push({...npc,id:instanceId,npcId:instanceId,templateId:npc.id,position:null,size:1,pv:level*25,status:{pvAtual:level*25,pvMax:level*25},helpState:{}});
                    saveTableCampaign();
                    addSystemChatMessage(`${npc.name||"O NPC"} foi adicionado aos Aliados da campanha.`);
                    openNPCPanel();

                }
            );

        });

}

function openAlliesPanel(){
    refreshCurrentTableCampaign();
    const npcs=Array.isArray(currentTableCampaign?.npcs)?currentTableCampaign.npcs:[];
    if(!npcs.length){
        openTablePanel("ALIADOS","Aliados",`<div class="editor-empty-state"><span>♟</span><p>O mestre ainda não adicionou aliados à campanha.</p></div>`);
        return;
    }
    openTablePanel("ALIADOS","Solicitar ajuda",`<div class="table-panel-list">${npcs.map(npc=>`<button type="button" class="table-panel-card ally-open-button" data-ally-id="${escapeTableHTML(npc.npcId||npc.id)}" style="width:100%;text-align:left"><h3>${escapeTableHTML(npc.name||"NPC")}</h3><p>${escapeTableHTML(npcRoleLabel(npc.npcRole))} • Nível ${Math.max(1,Math.min(3,Number(npc.npcLevel)||1))}${npcUsedThisRound(npc)?" • Ajuda já usada nesta rodada":" • Ajuda disponível"}</p></button>`).join("")}</div>`);
    document.querySelectorAll(".ally-open-button").forEach(button=>button.addEventListener("click",()=>{const npc=npcs.find(item=>String(item.npcId||item.id)===String(button.dataset.allyId));if(npc)openNpcControlSheet(npc,null)}));
}


/*==========================================================
=                    MAPA
==========================================================*/

const atlasLabels={region:"Região",map:"Mapa local",combat:"Combate",dialogue:"Diálogo",rest:"Descanso"};
function atlasPage(){
    const atlas=currentTableCampaign?.atlas;
    return atlas?.pages?.[atlas.current]||null;
}
function atlasImageKey(mode){
    const page=atlasPage();
    return page?.mode===mode?"atlas-"+page.id:mode;
}
async function visitAtlasPage(id){
    if(currentTableRole!=="master")return;
    const atlas=currentTableCampaign.atlas,page=atlas?.pages?.[id];
    if(!page)return;
    if(atlas.current!==id)atlas.visit=crypto.randomUUID();
    atlas.current=id;currentTableCampaign.sceneMode=page.mode;
    saveTableCampaign();closeCurrentPanel();await loadScene();renderCombatPositions();
    document.dispatchEvent(new Event("eco:campaign-render"));renderAtlas();
}
function openRegion(){
    currentTableCampaign.atlas||={current:"region",pages:{region:{id:"region",mode:"region",name:"Região",points:[]}}};
    return visitAtlasPage("region");
}
function editAtlasPoint(page,x,y,point=null){
    openTablePanel("PONTO DE INTERESSE",point?"Editar ponto":"Adicionar ponto",'<form id="atlasPointForm" class="v3-form"><label>Nome<input name="name" maxlength="70" required></label><label>Descrição<textarea name="description" maxlength="500"></textarea></label><label>Miniatura do local<input type="file" name="preview" accept="image/png,image/jpeg,image/webp"></label><label>Destino<select name="mode">'+(page.mode==="region"?'<option value="map">Mapa local</option>':['combat','dialogue','rest'].map(m=>'<option value="'+m+'">'+atlasLabels[m]+'</option>').join(""))+'</select></label><button class="primary-button">Salvar ponto</button></form>');
    const form=document.getElementById("atlasPointForm");
    if(point){
        form.elements.name.value=point.name;
        form.elements.description.value=point.description||"";
        form.elements.mode.value=currentTableCampaign.atlas.pages[point.id].mode;
        form.elements.mode.disabled=true;
    }
    form.onsubmit=async e=>{
        e.preventDefault();const f=new FormData(e.target),name=String(f.get("name")).trim();if(!name)return;
        let preview=point?.preview||"";
        const file=f.get("preview");
        if(file?.size){
            const submit=form.querySelector("button");submit.disabled=true;
            try{
                const bitmap=await createImageBitmap(file),canvas=document.createElement("canvas");
                const scale=Math.min(1,160/Math.max(bitmap.width,bitmap.height));
                canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
                canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
                bitmap.close();preview=canvas.toDataURL("image/webp",0.65);
            }catch{alert("Não foi possível ler a miniatura. Escolha outra imagem.");return}
            finally{submit.disabled=false}
        }
        const atlas=currentTableCampaign.atlas,parent=atlas?.pages[page.id];if(!parent||atlas.current!==page.id)return;
        if(point){
            const saved=parent.points.find(p=>p.id===point.id);
            if(!saved)return;
            saved.preview=preview;
            saved.name=name;
            saved.description=String(f.get("description")||"");
            atlas.pages[point.id].name=name;
            saveTableCampaign();closeCurrentPanel();renderAtlas();return;
        }
        const id=crypto.randomUUID(),mode=String(f.get("mode"));
        atlas.pages[id]={id,parent:page.id,mode,name,points:[]};
        parent.points.push({x,y,id,name,preview,description:String(f.get("description")||"")});
        saveTableCampaign();closeCurrentPanel();renderAtlas();
    };
}
let atlasLayoutObserver;
function renderAtlas(){
    const stage=document.querySelector(".table-scene");if(!stage)return;
    const page=atlasPage(),mode=activeTableSceneMode();
    const old=stage.querySelector(".eco-atlas"),imageNode=document.querySelector("#sceneBackground img");
    const interests=window.ECO_ONLINE_TABLE?.atlasInterests?.()||[];
    const visit=currentTableCampaign?.atlas?.visit||"initial";
    const signature=JSON.stringify([currentTableCampaign?.id,page,mode,currentTableRole,interests,visit]);
    if(old&&old.atlasSignature===signature&&old.atlasImage===imageNode)return;
    const reopen=old?.dataset.visit===visit?old.querySelector(".region-point-card:popover-open")?.dataset.point:null;
    old?.remove();atlasLayoutObserver?.disconnect();
    if(!page||page.mode!==mode)return;
    const master=currentTableRole==="master",map=["region","map"].includes(mode);
    const root=document.createElement("div");root.atlasSignature=signature;root.atlasImage=imageNode;root.className="eco-atlas"+(map?" atlas-map":"");root.dataset.visit=visit;root.classList.toggle("atlas-region",mode==="region");stage.append(root);
    const bar=document.createElement("nav");root.append(bar);
    function button(label,fn,parent=bar){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);return b}
    if(master&&page.parent)button("‹ "+(currentTableCampaign.atlas.pages[page.parent]?.name||"Voltar"),()=>visitAtlasPage(page.parent));
    if(!map){if(master)button("Imagem do cenário",()=>sceneUploadInput.click());return;}
    const title=document.createElement("strong");title.textContent=page.name;bar.append(title);
    const plane=document.createElement("div");plane.className="atlas-points";root.prepend(plane);
    const image=document.querySelector("#sceneBackground img");
    function fit(){
        const w=root.clientWidth,h=root.clientHeight;
        const scale=image?.naturalWidth?(mode==="region"?Math.max:Math.min)(w/image.naturalWidth,h/image.naturalHeight):1;
        plane.style.width=(image?.naturalWidth?image.naturalWidth*scale:w)+"px";
        plane.style.height=(image?.naturalHeight?image.naturalHeight*scale:h)+"px";
    }
    fit();atlasLayoutObserver=new ResizeObserver(fit);atlasLayoutObserver.observe(root);if(image&&!image.complete)image.addEventListener("load",fit,{once:true});
    if(master){
        button("Imagem do mapa",()=>sceneUploadInput.click());
        const add=button("Adicionar ponto",()=>place(null));
        function place(point){
            add.textContent="Clique na posição desejada";
            plane.classList.add("placing");
            plane.onclick=e=>{
                if(e.target!==plane)return;
                const r=plane.getBoundingClientRect();
                const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
                plane.onclick=null;plane.classList.remove("placing");add.textContent="Adicionar ponto";
                if(point){
                    point.x=x;point.y=y;saveTableCampaign();renderAtlas();
                }else editAtlasPoint(page,x,y);
            };
        }
        plane.addEventListener("click",e=>{
            if(e.target!==plane||plane.onclick)return;
            const r=plane.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
            root.querySelector(".atlas-create-menu")?.remove();
            const menu=document.createElement("div");
            menu.className="atlas-create-menu";
            menu.setAttribute("popover","auto");
            root.append(menu);
            const action=button("＋ Adicionar ponto de interesse",()=>{
                menu.remove();
                editAtlasPoint(page,x,y);
            },menu);
            menu.addEventListener("toggle",event=>{if(event.newState==="closed")menu.remove()});
            menu.showPopover();
            const box=menu.getBoundingClientRect();
            menu.style.left=Math.max(6,Math.min(e.clientX,innerWidth-box.width-6))+"px";
            menu.style.top=Math.max(6,Math.min(e.clientY,innerHeight-box.height-6))+"px";
            action.focus({preventScroll:true});
        });
        plane.movePoint=place;
        button("Cenários",openMapPanel);
    }
    for(const point of page.points||[]){
        const interestKey=visit+"/"+point.id;
        function showRegionCard(){
            root.querySelector(".region-point-card")?.remove();
            const card=document.createElement("section");
            card.className="region-point-card";card.dataset.point=point.id;card.setAttribute("popover","auto");
            marker.style.anchorName="--eco-selected-point";card.style.positionAnchor="--eco-selected-point";
            const title=document.createElement("strong");title.textContent=point.name;card.append(title);
            if(point.preview&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(point.preview)){
                const img=document.createElement("img");img.src=point.preview;img.alt="";card.append(img);
            }
            if(point.description){const p=document.createElement("p");p.textContent=point.description;card.append(p)}
            if(master){
                const actions=document.createElement("div");card.append(actions);
                button("Editar ponto",()=>{card.remove();editAtlasPoint(page,point.x,point.y,point)},actions);
                button("Mover ponto",()=>{card.remove();plane.movePoint(point)},actions);
                button("Ir",()=>visitAtlasPage(point.id),card).className="region-go";
            }
            root.append(card);card.showPopover();
            card.addEventListener("toggle",()=>{if(!card.matches(":popover-open")){marker.style.anchorName="";card.remove()}});
        }
        const marker=button(mode==="region"?"":"●",()=>{if(mode==="region"){
            if(!master)window.ECO_ONLINE_TABLE?.selectAtlasPoint?.(interestKey);
            root.querySelectorAll(".atlas-marker").forEach(m=>m.style.anchorName="");
            showRegionCard();return;
        }if(!master)window.ECO_ONLINE_TABLE?.selectAtlasPoint?.(interestKey);openTablePanel(atlasLabels[mode],escapeTableHTML(point.name),(point.preview&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(point.preview)?'<img alt="" style="width:160px;max-width:100%;border-radius:.5rem" src="'+point.preview+'">':'')+'<p>'+escapeTableHTML(point.description||"")+'</p>'+(master?'<button id="atlasGo" class="primary-button">Ir</button> <button id="atlasEdit">Editar ponto</button> <button id="atlasMove">Mover ponto</button>':""));document.getElementById("atlasGo")?.addEventListener("click",()=>visitAtlasPage(point.id));document.getElementById("atlasEdit")?.addEventListener("click",()=>editAtlasPoint(page,point.x,point.y,point));document.getElementById("atlasMove")?.addEventListener("click",()=>{closeCurrentPanel();plane.movePoint(point)})},plane);
        const voters=interests.filter(entry=>entry.point===interestKey);
        if(voters.length){
            const badges=document.createElement("span");
            badges.style.cssText="position:absolute;top:100%;left:50%;transform:translateX(-50%);display:flex;gap:2px";
            for(const voter of voters){
                const icon=document.createElement("span");
                icon.style.cssText="background:#372842;border:1px solid #d1b8dc;border-radius:50%;padding:2px 4px;font-size:11px";
                icon.textContent=voter.name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()||"?";
                icon.title=voter.name+" quer ir até aqui";badges.append(icon);
            }
            marker.append(badges);
        }
        marker.className="atlas-marker";marker.title=point.name;marker.setAttribute("aria-label",point.name);marker.style.left=(point.x*100)+"%";marker.style.top=(point.y*100)+"%";
        if(mode==="region"&&reopen===point.id)showRegionCard();
    }
}
document.addEventListener("eco:campaign-render",renderAtlas);
function openMapPanel(){

    if(currentTableRole !== "master"){

        return;

    }

    openTablePanel(
        "CENÁRIO",
        `Cenário de ${atlasLabels[activeTableSceneMode()]}`,
        `

        <div class="table-panel-section">

            <h3 class="table-panel-section-title">Tipo de cenário</h3>

            <div class="hud-scene-switch table-scene-mode-switch">
                <button type="button" data-map-scene-mode="region" class="${activeTableSceneMode()==="region"?"active":""}">Região</button><button type="button" data-map-scene-mode="combat" class="${activeTableSceneMode()==="combat"?"active":""}">Combate</button>
                <button type="button" data-map-scene-mode="dialogue" class="${activeTableSceneMode()==="dialogue"?"active":""}">Diálogo</button>
                <button type="button" data-map-scene-mode="rest" class="${activeTableSceneMode()==="rest"?"active":""}">Descanso</button>
            </div>

            <h3 class="table-panel-section-title">
                Cenário Atual
            </h3>

            <div class="table-panel-card">

                <p>
                    Cada tipo de cenário possui sua própria imagem. A troca afeta apenas o modo atual.
                </p>

                <button
                    type="button"
                    id="uploadSceneButton"
                    class="primary-button"
                    style="width:100%;margin-top:12px;">

                    Adicionar ou trocar imagem

                </button>

                <button
                    type="button"
                    id="removeSceneButton"
                    class="secondary-button"
                    style="width:100%;margin-top:10px;">

                    Remover Cenário

                </button>

            </div>

        </div>

        `
    );

    document.querySelectorAll("[data-map-scene-mode]").forEach(button=>button.addEventListener("click",async()=>{
        const mode=button.dataset.mapSceneMode;
        if(mode==="region"){await openRegion();return;}
        if(!["combat","dialogue","rest"].includes(mode))return;
        if(currentTableCampaign.atlas)currentTableCampaign.atlas.current=null;
        currentTableCampaign.sceneMode=mode;
        saveTableCampaign();
        await loadScene();
        renderCombatPositions();
        document.dispatchEvent(new CustomEvent("eco:campaign-render"));
        openMapPanel();
    }));

    document
        .getElementById(
            "uploadSceneButton"
        )
        ?.addEventListener(
            "click",
            () => {

                sceneUploadInput?.click();

            }
        );

    document
        .getElementById(
            "removeSceneButton"
        )
        ?.addEventListener(
            "click",
            removeScene
        );

}


/*==========================================================
=              UPLOAD DO CENÁRIO
==========================================================*/

sceneUploadInput?.addEventListener(
    "change",
    async () => {

        const file =
            sceneUploadInput.files?.[0];

        if(!file){

            return;

        }

        const mode=activeTableSceneMode(),previousScene=tableSceneForMode(mode);
        try{
            const image=await tableSceneFileToBlob(file),sceneKey=`${currentTableCampaign.id}:${mode}:${Date.now()}`;
            await writeTableSceneBlob(sceneKey,image);
            setTableSceneForMode(mode,`eco-scene:${sceneKey}`);
            if(saveTableCampaign()===false){setTableSceneForMode(mode,previousScene);await deleteTableSceneBlob(sceneKey);throw new Error("Não foi possível salvar a referência da imagem.");}
            if(String(previousScene).startsWith("eco-scene:"))await deleteTableSceneBlob(String(previousScene).slice(10));
            await loadScene();
            closeCurrentPanel();
            addSystemChatMessage("O mestre alterou o cenário.");
        }catch(error){
            console.error("Falha ao adicionar cenário",error);
            addSystemChatMessage("Não foi possível adicionar o cenário. Tente uma imagem PNG, JPG ou WEBP de até 20 MB.");
        }finally{
            sceneUploadInput.value="";
        }

    }
);


/*==========================================================
=              REMOVER CENÁRIO
==========================================================*/

async function removeScene(){

    const mode=activeTableSceneMode(),previousScene=tableSceneForMode(mode);
    setTableSceneForMode(mode,"");

    saveTableCampaign();

    if(String(previousScene).startsWith("eco-scene:"))await deleteTableSceneBlob(String(previousScene).slice(10));
    if(activeSceneObjectURL){URL.revokeObjectURL(activeSceneObjectURL);activeSceneObjectURL="";}
    renderEmptyScene();

    closeCurrentPanel();

    addSystemChatMessage(
        "O cenário foi removido."
    );

}


/*==========================================================
=                    MÚSICA
==========================================================*/

function openMusicPanel(){

    if(currentTableRole !== "master"){

        return;

    }

    const volume =
        Number(
            currentTableCampaign.musicVolume
        );

    const safeVolume =
        Number.isFinite(volume)
            ? volume
            : .5;

    openTablePanel(
        "ÁUDIO",
        "Música",
        `

        <div class="table-panel-section">

            <div class="table-panel-card">

                <h3>
                    Música da Campanha
                </h3>

                <p>
                    Escolha um arquivo de áudio para tocar durante a sessão.
                </p>

                <button
                    type="button"
                    id="uploadMusicButton"
                    class="primary-button"
                    style="width:100%;margin-top:12px;">

                    Selecionar Música

                </button>

            </div>

            <div class="table-panel-card">

                <h3>
                    Volume
                </h3>

                <input
                    type="range"
                    id="tableMusicVolume"
                    min="0"
                    max="100"
                    value="${Math.round(
                        safeVolume * 100
                    )}">

            </div>

            <div
                style="
                    display:grid;
                    grid-template-columns:1fr 1fr;
                    gap:10px;
                "
            >

                <button
                    type="button"
                    id="playTableMusic"
                    class="primary-button">

                    ▶ Tocar

                </button>

                <button
                    type="button"
                    id="pauseTableMusic"
                    class="secondary-button">

                    ⏸ Pausar

                </button>

            </div>

            <button
                type="button"
                id="removeTableMusic"
                class="secondary-button"
                style="width:100%;">

                Remover Música

            </button>

        </div>

        `
    );

    document
        .getElementById(
            "uploadMusicButton"
        )
        ?.addEventListener(
            "click",
            () => {

                musicUploadInput?.click();

            }
        );

    document
        .getElementById(
            "playTableMusic"
        )
        ?.addEventListener(
            "click",
            playTableMusic
        );

    document
        .getElementById(
            "pauseTableMusic"
        )
        ?.addEventListener(
            "click",
            pauseTableMusic
        );

    document
        .getElementById(
            "removeTableMusic"
        )
        ?.addEventListener(
            "click",
            removeTableMusic
        );

    document
        .getElementById(
            "tableMusicVolume"
        )
        ?.addEventListener(
            "input",
            event => {

                const value =
                    Number(
                        event.target.value
                    ) / 100;

                currentTableCampaign.musicVolume =
                    value;

                if(campaignMusicPlayer){

                    campaignMusicPlayer.volume = window.ECO_SETTINGS
                        ? window.ECO_SETTINGS.effectiveMusicVolume(value)
                        : value;

                }

                saveTableCampaign();

            }
        );

}


/*==========================================================
=              UPLOAD DE MÚSICA
==========================================================*/

musicUploadInput?.addEventListener(
    "change",
    async () => {

        const file =
            musicUploadInput.files?.[0];

        if(!file){

            return;

        }

        const audio =
            await tableFileToBase64(
                file
            );

        currentTableCampaign.music =
            audio;

        if(
            currentTableCampaign.musicVolume ===
            undefined
        ){

            currentTableCampaign.musicVolume =
                .5;

        }

        saveTableCampaign();

        loadMusic();

        addSystemChatMessage(
            "O mestre alterou a música da campanha."
        );

        musicUploadInput.value = "";

    }
);


/*==========================================================
=              TOCAR MÚSICA
==========================================================*/

async function playTableMusic(){

    if(
        !campaignMusicPlayer ||
        !currentTableCampaign.music
    ){

        addSystemChatMessage(
            "Nenhuma música foi selecionada."
        );

        return;

    }

    try{

        await campaignMusicPlayer.play();

        currentTableCampaign.musicPlaying =
            true;

        saveTableCampaign();

    }
    catch(error){

        console.error(
            "Não foi possível iniciar o áudio:",
            error
        );

    }

}


/*==========================================================
=              PAUSAR MÚSICA
==========================================================*/

function pauseTableMusic(){

    campaignMusicPlayer?.pause();

    currentTableCampaign.musicPlaying =
        false;

    saveTableCampaign();

}


/*==========================================================
=              REMOVER MÚSICA
==========================================================*/

function removeTableMusic(){

    currentTableCampaign.music = "";

    currentTableCampaign.musicPlaying =
        false;

    saveTableCampaign();

    if(campaignMusicPlayer){

        campaignMusicPlayer.pause();

        campaignMusicPlayer.removeAttribute(
            "src"
        );

        campaignMusicPlayer.load();

    }

    closeCurrentPanel();

    addSystemChatMessage(
        "A música da campanha foi removida."
    );

}


/*==========================================================
=              SELETOR DE POSIÇÃO
==========================================================*/

function openPositionSelector(
    type,
    entity
){
    if(type==="enemy"){placeEntityAtPosition(type,entity,0);return}

    if(!positionModal){

        return;

    }

    selectedPosition = {

        type,

        entity

    };

    if(positionModalTitle){

        positionModalTitle.textContent =
            type === "enemy"
                ? "Posicionar Ameaça"
                : "Posicionar NPC";

    }

    let positions = [];

    if(type === "enemy"){

        positions = [1,2,3,4,5,6];

    }
    else{

        positions = [1,2,3];

    }

    if(type==="enemy"){
        const size=Math.max(1,Number(entity.size)||1);
        positions=positions.filter(position=>{
            const wanted=[];
            for(let i=0;i<size;i++) wanted.push(position-i);
            if(wanted.some(p=>p<1)) return false;
            const current=Array.isArray(currentTableCampaign.enemies)?currentTableCampaign.enemies:[];
            return !current.some(item=>{
                const anchor=Number(item.position),itemSize=Math.max(1,Number(item.size)||1),slots=[];
                for(let i=0;i<itemSize;i++) slots.push(anchor-i);
                return slots.some(p=>wanted.includes(p));
            });
        });
    }

    const buttons =
        positions
            .map(position => `

                <button
                    type="button"
                    class="position-select-button"
                    data-position="${position}">

                    Posição ${position}

                </button>

            `)
            .join("");

    positionModalBody.innerHTML = `

        <div class="table-panel-card">

            <h3>
                ${escapeTableHTML(
                    entity.name ||
                    "Entidade"
                )}
            </h3>

            <p>
                Escolha a posição que será ocupada.
            </p>

        </div>

        <div
            style="
                display:grid;
                grid-template-columns:repeat(2,1fr);
                gap:10px;
            "
        >

            ${buttons}

        </div>

    `;

    positionModal
        .classList
        .remove("hidden");

    document
        .querySelectorAll(
            ".position-select-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    placeEntityAtPosition(
                        type,
                        entity,
                        Number(
                            button.dataset.position
                        )
                    );

                }
            );

        });

}


/*==========================================================
=              COLOCAR ENTIDADE NA POSIÇÃO
==========================================================*/

function notifyCinematicUpdate(type){
    if(typeof document!=="undefined"&&typeof CustomEvent!=="undefined")document.dispatchEvent(new CustomEvent(type));
}

function placeEntityAtPosition(type,entity,position){
    if(type==="enemy"){
        if(!Array.isArray(currentTableCampaign.enemies))currentTableCampaign.enemies=[];
        const entityId=entity.enemyId||entity.id;
        const existing=currentTableCampaign.enemies.find(
            item=>String(item.enemyId||item.id)===String(entityId)
        );
        const taken=new Set(currentTableCampaign.enemies.filter(e=>e!==existing).map(e=>Number(e.position)));
        position=Number(position)||Number(existing?.position)||1;
        while(taken.has(position))position++;
        const occupied=[position];
        if(existing){
            const previousPosition=Number(existing.position)||0,moved=previousPosition!==Number(position);
            existing.position=position;
            existing.occupiedPositions=occupied;
            if(moved&&enemyHasAbility(existing,"investida")){
                const state=enemyAbilityState(existing);
                state.investidaMovedRound=enemyCombatRound();
                state.investidaArmed=false;
            }
            if(moved)triggerPlayerAttackOpportunities(existing,previousPosition,Number(position));
        }else{
            const instanceId="enemy-instance-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
            const paMax=Math.max(0,Number(entity.pa)||0);
            const placedEnemy=applyEnemyPassiveStats(JSON.parse(JSON.stringify(entity)));
            currentTableCampaign.enemies.push({...placedEnemy,id:instanceId,enemyId:instanceId,templateId:entity.id,position,occupiedPositions:occupied,paMax,paAtual:paMax,status:{pvAtual:Number(placedEnemy.pv)||0,pvMax:Number(placedEnemy.pv)||0,paAtual:paMax,paMax}});
        }
    }else{
        if(!Array.isArray(currentTableCampaign.npcs))currentTableCampaign.npcs=[];
        const entityId=entity.npcId||entity.id,existing=currentTableCampaign.npcs.find(npc=>String(npc.npcId||npc.id)===String(entityId));
        currentTableCampaign.npcs=currentTableCampaign.npcs.filter(npc=>npc.position!==position&&String(npc.npcId||npc.id)!==String(entityId));
        const level=Math.max(1,Math.min(3,Number(entity.npcLevel)||1)),instanceId=existing?.npcId||`npc-instance-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
        currentTableCampaign.npcs.push({...existing,...entity,id:instanceId,npcId:instanceId,templateId:entity.id,position,size:1,pv:level*25,status:existing?.status||{pvAtual:level*25,pvMax:level*25},helpState:existing?.helpState||{}});
    }
    saveTableCampaign();closeCurrentPositionModal();renderCombatPositions();
    addSystemChatMessage(`${entity.name||"Entidade"} foi colocado na posição ${position}.`);
    notifyCinematicUpdate("eco:campaign-render");
}

function triggerPlayerAttackOpportunities(enemy,fromPosition,toPosition){
    if(!enemy||!fromPosition||fromPosition===toPosition)return;
    currentTableCampaign.combat=currentTableCampaign.combat||{};
    const abilityState=currentTableCampaign.combat.abilityState||(currentTableCampaign.combat.abilityState={}),triggers=abilityState.attackOpportunityTriggers||(abilityState.attackOpportunityTriggers={}),round=Math.max(0,Number(currentTableCampaign.combat.round)||0);
    (currentTableCampaign.players||[]).forEach(entry=>{
        const character=getLiveCharacter(entry.characterId);if(!character)return;
        const abilities=[character.abilities,character.acquiredAbilities,character.habilidades,character.systemData?.abilities].find(Array.isArray)||[],powerState=currentTableCampaign.combat.ecoV3Powers?.characters?.[character.id],hasNewOpportunity=characterHasCombatAbility(character,"oportunista")&&powerState?.oportunistaArmado,hasOpportunity=hasNewOpportunity||abilities.some(item=>normalizeEnemyAbilityId(typeof item==="string"?item:item?.id||item?.abilityId||item?.name)==="ataque-de-oportunidade"),hasCacada=abilities.some(item=>normalizeEnemyAbilityId(typeof item==="string"?item:item?.id||item?.abilityId||item?.name)==="cacada"),prepared=abilityState.attackOpportunity;
        const attacks=getCharacterReadyAttacks(character)||[],eligible=attacks.map((attack,index)=>({attack,index,positions:Array.isArray(attack.targetPositions)&&attack.targetPositions.length?attack.targetPositions.map(Number):(String(attack.skill||attack.skillName||"").toLowerCase()==="pontaria"?[1,2,3,4,5,6]:[1,2])})).filter(item=>item.positions.includes(fromPosition)&&!item.positions.includes(toPosition));
        if(hasCacada&&eligible.length){abilityState.cacadaTargets=abilityState.cacadaTargets||{};abilityState.cacadaTargets[String(enemy.enemyId||enemy.id)]={characterId:character.id,enemyId:enemy.enemyId||enemy.id,round,active:true,createdAt:Date.now()};addSystemChatMessage(`${character.name} marcou ${enemy.name||"a ameaça"} com Caçada. O próximo dano causado por ele também aplicará Vulnerável.`);}
        if(!hasOpportunity||!eligible.length||triggers[character.id]?.usedAt&&Number(triggers[character.id].round)===round)return;
        if(hasNewOpportunity){
            const currentPM=Math.max(0,Number(character.status?.pmAtual??character.status?.pdAtual)||0);
            if(currentPM<2){powerState.oportunistaArmado=false;addSystemChatMessage(`${character.name} não possui 2 PM para ativar Oportunista.`);return;}
            character.status.pmAtual=currentPM-2;character.status.pdAtual=character.status.pmAtual;powerState.oportunistaArmado=false;saveDamagedCharacter(character);
        }
        triggers[character.id]={active:true,characterId:character.id,enemyId:enemy.enemyId||enemy.id,enemyName:enemy.name||"Ameaça",fromPosition,toPosition,attackIndexes:eligible.map(item=>item.index),round,createdAt:Date.now()};
        currentTableCampaign.actionNotification={id:`opportunity_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,kind:"Reação",icon:"↯",title:`Ataque de Oportunidade disponível para ${character.name}`,detail:`${enemy.name||"A ameaça"} saiu da posição ${fromPosition}. O ataque considera o alvo Desprevenido.`,createdAt:Date.now()};
    });
}

/*==========================================================
=              SALVAR CAMPANHA
==========================================================*/

function syncThreatLifeConditions(enemy){
    const hp=enemy.lifeMode==="body"?enemy.body?.chest:enemy.status?.pvAtual;
    if(hp==null)return;
    const source="eco-threat-death",conditions=enemy.conditions||[];
    if(Number(hp)>0){
        if(conditions.some(c=>c?.source===source))enemy.conditions=conditions.filter(c=>c?.source!==source||c.id==="paralisia");
        return;
    }
    if(conditions.some(c=>c?.source===source&&c.id==="morrendo"))return;
    enemy.conditions=conditions;
    for(const [id,name] of [["morrendo","Morrendo"],["paralisia","Paralisia"],["sangramento","Sangramento"]])
        conditions.push({id,name,source,locked:id!=="paralisia"});
}
function saveTableCampaign(){
    for(const enemy of currentTableCampaign?.enemies||[])syncThreatLifeConditions(enemy);

    const index =
        tableCampaigns.findIndex(
            campaign =>
                String(campaign.id) ===
                String(currentTableCampaign.id)
        );

    if(index === -1){

        return;

    }

    currentTableCampaign.updatedAt =
        Date.now();

    tableCampaigns[index] =
        currentTableCampaign;

    try{
        localStorage.setItem(
            TABLE_CAMPAIGN_STORAGE,
            JSON.stringify(
                tableCampaigns
            )
        );
        window.ECO_ONLINE_TABLE?.sync();
        return true;
    }catch(error){
        console.error("Falha ao salvar campanha",error);
        return false;
    }

}


/*==========================================================
=              ARQUIVO -> BASE64
==========================================================*/

function tableFileToBase64(file){

    return new Promise(
        (resolve,reject) => {

            const reader =
                new FileReader();

            reader.onload =
                () => resolve(
                    reader.result
                );

            reader.onerror =
                reject;

            reader.readAsDataURL(
                file
            );

        }
    );

}

function tableSceneFileToDataURL(file){
    if(!file||!/^image\/(png|jpe?g|webp)$/i.test(file.type||""))return Promise.reject(new Error("Formato de imagem inválido."));
    if(file.size>20*1024*1024)return Promise.reject(new Error("Imagem maior que 20 MB."));
    return new Promise((resolve,reject)=>{
        const url=URL.createObjectURL(file),image=new Image();
        image.onload=()=>{
            try{
                const maxWidth=1920,maxHeight=1080,scale=Math.min(1,maxWidth/image.naturalWidth,maxHeight/image.naturalHeight),width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale)),canvas=document.createElement("canvas"),context=canvas.getContext("2d",{alpha:false});
                canvas.width=width;canvas.height=height;
                context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";context.drawImage(image,0,0,width,height);
                URL.revokeObjectURL(url);
                resolve(canvas.toDataURL("image/webp",.86));
            }catch(error){URL.revokeObjectURL(url);reject(error);}
        };
        image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("A imagem não pôde ser lida."));};
        image.src=url;
    });
}

function tableSceneFileToBlob(file){
    if(!file||!/^image\/(png|jpe?g|webp)$/i.test(file.type||""))return Promise.reject(new Error("Formato de imagem inválido."));
    if(file.size>20*1024*1024)return Promise.reject(new Error("Imagem maior que 20 MB."));
    return new Promise((resolve,reject)=>{
        const url=URL.createObjectURL(file),image=new Image();
        image.onload=()=>{
            try{
                const maxWidth=1920,maxHeight=1080,scale=Math.min(1,maxWidth/image.naturalWidth,maxHeight/image.naturalHeight),width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale)),canvas=document.createElement("canvas"),context=canvas.getContext("2d",{alpha:false});
                canvas.width=width;canvas.height=height;context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";context.drawImage(image,0,0,width,height);
                URL.revokeObjectURL(url);canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Falha ao processar cenário.")),"image/webp",.86);
            }catch(error){URL.revokeObjectURL(url);reject(error);}
        };
        image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("A imagem não pôde ser lida."));};image.src=url;
    });
}

function openTableSceneDatabase(){
    return new Promise((resolve,reject)=>{const request=indexedDB.open("eco_table_assets",1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("scenes"))db.createObjectStore("scenes")};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("Falha ao abrir armazenamento de cenários."));});
}
async function writeTableSceneBlob(key,blob){const db=await openTableSceneDatabase();return new Promise((resolve,reject)=>{const tx=db.transaction("scenes","readwrite");tx.objectStore("scenes").put(blob,key);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}});}
async function readTableSceneBlob(key){const db=await openTableSceneDatabase();return new Promise((resolve,reject)=>{const tx=db.transaction("scenes","readonly"),request=tx.objectStore("scenes").get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close()});}
async function deleteTableSceneBlob(key){if(!key)return;try{const db=await openTableSceneDatabase();await new Promise((resolve,reject)=>{const tx=db.transaction("scenes","readwrite");tx.objectStore("scenes").delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();}catch(error){console.warn("Não foi possível remover o cenário antigo",error);}}

/*==========================================================
=                    MESA.JS - PARTE 4
==========================================================*/

/*==========================================================
=              PARTICIPANTE DO TURNO ATUAL
==========================================================*/

function getCurrentTurnParticipant(){

    const combat =
        currentTableCampaign
            ?.combat;


    if(
        !combat ||
        combat.active !== true ||
        !Array.isArray(
            combat.turnOrder
        ) ||
        combat.turnOrder.length === 0
    ){

        return null;

    }


    const index =
        Math.max(
            0,
            Number(
                combat.currentTurnIndex
            ) || 0
        );


    return (
        combat.turnOrder[index] ||
        null
    );

}


/*==========================================================
=              VERIFICAR TOKEN DO TURNO
==========================================================*/

function isEntityCurrentTurn(
    entity,
    type
){

    if(!entity){

        return false;

    }


    const participant =
        getCurrentTurnParticipant();


    if(!participant){

        return false;

    }


    if(type === "player"){

        return (
            participant.type === "player" &&
            participant.characterId ===
            entity.characterId
        );

    }


    if(type === "enemy"){

        const enemyId =
            entity.enemyId ||
            entity.id;


        return (
            participant.type === "enemy" &&
            (
                String(participant.enemyId) ===
                String(enemyId) ||
                String(participant.id) ===
                String(enemyId)
            )
        );

    }


    return false;

}


/*==========================================================
=              PODE PASSAR O TURNO
==========================================================*/

function canPassCurrentTurn(){

    const participant =
        getCurrentTurnParticipant();


    if(!participant){

        return false;

    }


    if(
        currentTableRole === "master"
    ){

        return true;

    }


    return (
        currentTableRole === "player" &&
        participant.type === "player" &&
        participant.characterId ===
        currentTableCharacter?.id
    );

}

/*==========================================================
=              PASSAR TURNO
==========================================================*/

function skipParalyzedTurns(combat){
    while(!combat.waitingNextRound && combat.turnOrder?.length){
        const turn=combat.turnOrder[combat.currentTurnIndex];
        if(!turn)break;
        const enemy=turn.type==="enemy";
        const id=turn.characterId||turn.enemyId||turn.id;
        const actor=enemy?(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(id)):getLiveCharacter(id)||window.ECO_ONLINE_TABLE?.targetModel(id);
        if(!actor||!(conditionStacks(actor,"paralisia")||conditionStacks(actor,"paralisia-total")))break;
        actor.conditions=actor.conditions.filter(item=>!["paralisia","paralisia-total"].includes(normalizeEnemyAbilityId(typeof item==="string"?item:item.id||item.name)));
        if(!enemy){
            if(!getLiveCharacter(id))window.ECO_ONLINE_TABLE.saveRemoteSheet({...actor,__ecoRemote:true});
            else saveDamagedCharacter(actor);
        }
        saveTableCampaign();
        tickTurnConditions(turn);
        combat=currentTableCampaign.combat;
        if(combat.currentTurnIndex+1>=combat.turnOrder.length)combat.waitingNextRound=true;
        else combat.currentTurnIndex++;
    }
    return combat;
}
function passCurrentCombatTurn(){

    refreshCurrentTableCampaign();
    if(currentTableRole==="master"&&window.ECO_ONLINE_TABLE?.blocksMasterAdvance(currentTableCampaign?.combat))return;
    if(currentTableRole==="player"&&currentTableCampaign?.sharedGuest){
        if(canPassCurrentTurn())window.ECO_ONLINE_TABLE?.guestCommand("pass");
        return;
    }


    let combat =
        currentTableCampaign
            ?.combat;


    if(
        !combat ||
        combat.active !== true ||
        !Array.isArray(
            combat.turnOrder
        ) ||
        combat.turnOrder.length === 0
    ){

        return;

    }


    if(!canPassCurrentTurn()){

        addSystemChatMessage(
            "Você não pode passar este turno."
        );

        return;

    }


    const currentParticipant =
        getCurrentTurnParticipant();

    if(combat.waitingNextRound)return;
    tickTurnConditions(currentParticipant);
    combat=currentTableCampaign.combat;

    const nextIndex =
        Number(
            combat.currentTurnIndex
        ) + 1;


    /*
        Chegou ao final da ordem.
        O mestre precisa passar a rodada.
    */

    if(
        nextIndex >=
        combat.turnOrder.length
    ){

        combat.currentTurnIndex =
            combat.turnOrder.length - 1;


        combat.waitingNextRound =
            true;


        combat.updatedAt =
            Date.now();


        saveTableCampaign();


        renderCombatPositions();


        addSystemChatMessage(
            "Todos os participantes agiram. O mestre deve passar a rodada."
        );


        return;

    }


    combat.currentTurnIndex =
        nextIndex;


    combat.waitingNextRound =
        false;


    combat.updatedAt =
        Date.now();

    combat=skipParalyzedTurns(combat);
    const incomingParticipant=combat.waitingNextRound?null:combat.turnOrder[combat.currentTurnIndex];
    if(incomingParticipant?.type==="enemy"){
        const incomingEnemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(incomingParticipant.enemyId||incomingParticipant.id));
        if(incomingEnemy) incomingEnemy.combatPressure=0;
    }
    else{
        const incomingCharacter=getLiveCharacter(incomingParticipant?.characterId||incomingParticipant?.id);
        if(incomingCharacter){
            incomingCharacter.combatPressure=0;
            const pendingPA=Math.max(0,Number(incomingCharacter.nextRoundTemporaryPA)||0);
            if(pendingPA){incomingCharacter.status=incomingCharacter.status||{};incomingCharacter.status.paAtual=Math.max(0,Number(incomingCharacter.status.paAtual)||0)+pendingPA;incomingCharacter.nextRoundTemporaryPA=0;addSystemChatMessage(`${incomingCharacter.name} recebeu +${pendingPA} PA temporário de Dor é uma Bênção.`);}
            saveDamagedCharacter(incomingCharacter);
        }
    }


    saveTableCampaign();


    renderCombatPositions();


    const nextParticipant =
        getCurrentTurnParticipant();


    addSystemChatMessage(
        `${currentParticipant?.name || "Participante"} passou o turno. Agora é a vez de ${nextParticipant?.name || "outro participante"}.`
    );

}

/*==========================================================
=              RENDERIZAR POSIÇÕES
==========================================================*/

function renderCombatPositions(){

    renderPlayerPositions();

    renderEnemyPositions();

    renderNPCPositions();

}


/*==========================================================
=              JOGADORES
==========================================================*/

function renderPlayerPositions(){

    const playerSlots =
        document.querySelectorAll(
            ".player-position"
        );

    playerSlots.forEach(slot => {

        const position =
            Number(
                slot.dataset.position
            );

        const tokenSlot =
            slot.querySelector(
                ".position-token-slot"
            );

        if(!tokenSlot){

            return;

        }

        const player =
            Array.isArray(
                currentTableCampaign.players
            )
                ? currentTableCampaign.players.find(
                    item =>
                        Number(item.position) ===
                        position
                )
                : null;

        renderPositionSlot(
            slot,
            tokenSlot,
            player,
            "player",
            position
        );

    });

}


/*==========================================================
=              AMEAÇAS
==========================================================*/

function renderEnemyPositions(){
    const enemySlots=[...document.querySelectorAll(".enemy-position")];
    enemySlots.forEach(slot=>{
        slot.classList.remove("enemy-anchor","enemy-covered");
        slot.style.zIndex="";
        const tokenSlot=slot.querySelector(".position-token-slot");
        if(tokenSlot){
            tokenSlot.style.width="";
            tokenSlot.style.height="";
            tokenSlot.style.borderRadius="";
            tokenSlot.style.overflow="";
            tokenSlot.style.zIndex="";
        }
    });
    const enemies=Array.isArray(currentTableCampaign.enemies)?currentTableCampaign.enemies:[];
    enemySlots.forEach(slot=>{
        const position=Number(slot.dataset.position);
        const tokenSlot=slot.querySelector(".position-token-slot");
        if(!tokenSlot)return;
        const enemy=enemies.find(item=>Number(item.position)===position);
        if(enemy){
            renderPositionSlot(slot,tokenSlot,enemy,"enemy",position);
            const size=Math.max(1,Number(enemy.size)||1);
            if(size>1){
                slot.classList.add("enemy-anchor");
                slot.style.zIndex="30";
                const base=72;
                const diameter=base*Math.sqrt(size);
                tokenSlot.style.width=diameter+"px";
                tokenSlot.style.height=diameter+"px";
                tokenSlot.style.borderRadius="50%";
                tokenSlot.style.overflow="visible";
                tokenSlot.style.zIndex="30";
                for(let i=1;i<size;i++){
                    const covered=enemySlots.find(s=>Number(s.dataset.position)===position-i);
                    if(covered)covered.classList.add("enemy-covered");
                }
            }
        }else{
            const covered=enemies.some(item=>{
                const anchor=Number(item.position),size=Math.max(1,Number(item.size)||1);
                return position<anchor&&position>anchor-size;
            });
            if(!covered)renderPositionSlot(slot,tokenSlot,null,"enemy",position);
        }
    });
}
/*==========================================================
=              NPCs
==========================================================*/

function renderNPCPositions(){

    const npcSlots =
        document.querySelectorAll(
            ".npc-position"
        );

    npcSlots.forEach(slot => {

        const position =
            Number(
                slot.dataset.npcPosition
            );

        const tokenSlot =
            slot.querySelector(
                ".position-token-slot"
            );

        if(!tokenSlot){

            return;

        }

        const npc =
            Array.isArray(
                currentTableCampaign.npcs
            )
                ? currentTableCampaign.npcs.find(
                    item =>
                        Number(item.position) ===
                        position
                )
                : null;

        renderPositionSlot(
            slot,
            tokenSlot,
            npc,
            "npc",
            position
        );

    });

}


/*==========================================================
=              RENDERIZAR SLOT
==========================================================*/

function renderPositionSlot(
    container,
    tokenSlot,
    entity,
    type,
    position
){

    tokenSlot.innerHTML = "";

    container
    .querySelectorAll(
        ".combat-turn-indicator, .combat-pass-turn-button"
    )
    .forEach(element => element.remove());

    container.classList.toggle(
        "occupied",
        Boolean(entity)
    );

    const currentTurn =
    isEntityCurrentTurn(
        entity,
        type
    );


container.classList.toggle(
    "current-turn",
    currentTurn
);

    if(entity){

        const token =
            document.createElement("div");

        token.className =
            "combat-token";
        if(type==="enemy"){
            token.dataset.enemyInstanceId=entity.enemyId||entity.id||"";
            token.dataset.enemyPosition=String(position);
        }

        let photo = "";

        if(currentTurn){

    token.classList.add(
        "current-turn"
    );

}


if(
    type === "player" &&
    entity.characterId
){

    const character =
        getLiveCharacter(
            entity.characterId
        );


    if(character){

        photo =
            getCharacterCurrentPhoto(
                character
            );

    }else{

        photo =
            entity.photo ||
            entity.image ||
            "";

    }

}
else{

    if(type === "enemy"){
        entity = hydrateEnemyMedia(entity);
    }

    const enemyIsWounded =
        type === "enemy" &&
        Array.isArray(entity.conditions) &&
        entity.conditions.some(condition =>
            String(
                typeof condition === "string"
                    ? condition
                    : condition.id || condition.name || ""
            ).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase() ===
            "machucado"
        );

    photo =
        (enemyIsWounded
            ? entity.woundedPhoto
            : "") ||
        entity.photo ||
        entity.image ||
        "";

}

        if(photo){

            const image =
                document.createElement("img");

            image.src = photo;

            image.alt =
                entity.name || "Token";

            token.appendChild(image);

        }
        else{

            const fallback =
                document.createElement("div");

            fallback.className =
                "combat-token-fallback";

            fallback.textContent =
                type === "enemy"
                    ? "☠"
                    : type === "npc"
                        ? "♟"
                        : "👤";

            token.appendChild(
                fallback
            );

        }

        const name =
            document.createElement("span");

        name.className =
            "combat-token-name";

        name.textContent =
            entity.name ||
            "Sem nome";

        token.appendChild(name);

 



        tokenSlot.appendChild(
            token
        );

        if(currentTurn){

    const turnIndicator =
        document.createElement(
            "span"
        );

    turnIndicator.className =
        "combat-turn-indicator";

    const isOwnTurn =
        type === "player" &&
        entity.characterId ===
        currentTableCharacter?.id;

    turnIndicator.textContent =
        isOwnTurn
            ? "SUA VEZ"
            : "TURNO";

    container.appendChild(
        turnIndicator
    );


    if(canPassCurrentTurn()){

        const passButton =
            document.createElement(
                "button"
            );

        passButton.type =
            "button";

        passButton.className =
            "combat-pass-turn-button";

        passButton.textContent =
            "Passar";

        passButton.addEventListener(
            "click",
            event => {

                event.stopPropagation();

                passCurrentCombatTurn();

            }
        );

        container.appendChild(
            passButton
        );

    }

}

const openEntityFromToken = event => {
    event.preventDefault();
    event.stopPropagation();

    if(pendingEnemyAbilityTarget){

        resolveEnemyAbilityTargetRouter(type,entity);

        return;

    }

    if(pendingAttackApplication){

        applyPendingAttackToTarget(
            type,
            entity
        );

        return;

    }


    if(pendingDamageApplication){

        applyPendingDamageToTarget(
            type,
            entity
        );

        return;

    }


    if(type==="npc"){
        openNpcControlSheet(entity,position);
    }else if(type==="enemy" && currentTableRole==="master"){
        openEnemyControlSheet(entity,position);
    }else{
        openOccupiedPosition(type,entity,position);
    }
};
token.onclick=openEntityFromToken;
tokenSlot.onclick=openEntityFromToken;

        return;

    }

    const marker =
        document.createElement("span");

    marker.className =
        "empty-position-marker";

    marker.textContent = "○";

    tokenSlot.appendChild(
        marker
    );

    tokenSlot.onclick = () => {

        handleEmptyPosition(
            type,
            position
        );

    };

}


/*==========================================================
=              POSIÇÃO VAZIA
==========================================================*/

function handleEmptyPosition(
    type,
    position
){

    if(type === "player"){

        if(currentTableRole === "player"){

            placeCurrentPlayer(
                position
            );

            return;

        }

        if(currentTableRole === "master"){

            openPlayerPlacementPanel(
                position
            );

        }

        return;

    }

    if(currentTableRole !== "master"){

        return;

    }

    if(type === "enemy"){

        openEnemiesForPosition(
            position
        );

        return;

    }

    if(type === "npc"){

        openNPCsForPosition(
            position
        );

    }

}


/*==========================================================
=              JOGADOR ENTRA NA POSIÇÃO
==========================================================*/

function placeCurrentPlayer(position){

    if(
        !currentTableCharacter ||
        !Array.isArray(
            currentTableCampaign.players
        )
    ){

        return;

    }

    position = Number(position);

    if(!Number.isInteger(position) || position < 1 || position > 6){

        return;

    }

    if(currentTableCampaign.sharedGuest){
        window.ECO_ONLINE_TABLE?.guestCommand("move",position,`move-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);
        closeCurrentPanel();
        return;
    }

    const currentCharacterId = String(currentTableCharacter.id);

    const occupied =
        currentTableCampaign.players.some(
            player =>
                Number(player.position) ===
                position &&
                String(player.characterId) !==
                currentCharacterId
        );

    if(occupied){

        addSystemChatMessage(
            `A posição ${position} já está ocupada.`
        );

        return;

    }

    const player =
        currentTableCampaign.players.find(
            item =>
                String(item.characterId) ===
                currentCharacterId
        );

    if(!player){

        return;

    }

    player.position =
        position;

    player.name =
        currentTableCharacter.name;

    player.photo =
        currentTableCharacter.photo || "";

    saveTableCampaign();

    renderCombatPositions();

    addSystemChatMessage(
        `${currentTableCharacter.name} moveu para a posição ${position}.`
    );

    notifyCinematicUpdate("eco:campaign-render");

}


/*==========================================================
=              MESTRE ESCOLHE JOGADOR
==========================================================*/

function openPlayerPlacementPanel(position){

    const players =
        Array.isArray(
            currentTableCampaign.players
        )
            ? currentTableCampaign.players
            : [];

    if(players.length === 0){

        openTablePanel(
            "POSIÇÃO",
            `Posição ${position}`,
            `

            <div class="editor-empty-state">

                <span>👤</span>

                <p>
                    Nenhum jogador está vinculado à campanha.
                </p>

            </div>

            `
        );

        return;

    }

    const html =
        players
            .map(player => `

                <button
                    type="button"
                    class="table-panel-card player-position-choice"
                    data-character-id="${escapeTableHTML(
                        player.characterId
                    )}"
                    style="
                        width:100%;
                        text-align:left;
                        cursor:pointer;
                    "
                >

                    <h3>
                        ${escapeTableHTML(
                            player.name ||
                            "Personagem"
                        )}
                    </h3>

                    <p>
                        ${
                            player.position
                                ? `Posição atual: ${player.position}`
                                : "Fora do cenário"
                        }
                    </p>

                </button>

            `)
            .join("");

    openTablePanel(
        "POSIÇÃO",
        `Posição ${position}`,
        `

        <div class="table-panel-list">

            ${html}

        </div>

        `
    );

    document
        .querySelectorAll(
            ".player-position-choice"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    moveCampaignPlayer(
                        button.dataset.characterId,
                        position
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              MOVER JOGADOR
==========================================================*/

function moveCampaignPlayer(
    characterId,
    position
){

    const players =
        currentTableCampaign.players;

    position = Number(position);

    if(!Array.isArray(players) || !Number.isInteger(position) || position < 1 || position > 6){

        return;

    }

    const normalizedCharacterId = String(characterId);

    const occupied =
        players.find(
            player =>
                Number(player.position) ===
                position &&
                String(player.characterId) !==
                normalizedCharacterId
        );

    if(occupied){

        addSystemChatMessage(
            `A posição ${position} já está ocupada por ${occupied.name}.`
        );

        return;

    }

    const player =
        players.find(
            item =>
                String(item.characterId) ===
                normalizedCharacterId
        );

    if(!player){

        return;

    }

    player.position =
        position;

    saveTableCampaign();

    renderCombatPositions();

    addSystemChatMessage(
        `${player.name} foi movido para a posição ${position}.`
    );

    notifyCinematicUpdate("eco:campaign-render");

}


/*==========================================================
=              AMEAÇAS PARA POSIÇÃO
==========================================================*/

function openEnemiesForPosition(position){

    let enemies = [];

    try{

        enemies =
            JSON.parse(
                localStorage.getItem(
                    "ordem_threats"
                )
            ) || [];

    }
    catch{

        enemies = [];

    }

    if(enemies.length === 0){

        openEnemiesPanel();

        return;

    }

    const html =
        enemies
            .map(enemy => `

                <button
                    type="button"
                    class="table-panel-card enemy-position-choice"
                    data-enemy-id="${escapeTableHTML(
                        enemy.id
                    )}"
                    style="
                        width:100%;
                        text-align:left;
                        cursor:pointer;
                    "
                >

                    <h3>
                        ${escapeTableHTML(
                            enemy.name ||
                            "Ameaça"
                        )}
                    </h3>

                    <p>
                        Clique para posicionar.
                    </p>

                </button>

            `)
            .join("");

    openTablePanel(
        "AMEAÇAS",
        `Posição ${position}`,
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

    document
        .querySelectorAll(
            ".enemy-position-choice"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const enemy =
                        enemies.find(
                            item =>
                                String(item.id) ===
                                String(button.dataset.enemyId)
                        );

                    if(!enemy){

                        return;

                    }

                    placeEntityAtPosition(
                        "enemy",
                        enemy,
                        position
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              NPCs PARA POSIÇÃO
==========================================================*/

function openNPCsForPosition(position){

    let npcs=[];try{npcs=(JSON.parse(localStorage.getItem("ordem_threats")||"[]")||[]).filter(item=>item.type==="npc");}catch{npcs=[];}

    if(npcs.length === 0){

        openNPCPanel();

        return;

    }

    const html =
        npcs
            .map(npc => `

                <button
                    type="button"
                    class="table-panel-card npc-position-choice"
                    data-npc-id="${escapeTableHTML(
                        npc.id
                    )}"
                    style="
                        width:100%;
                        text-align:left;
                        cursor:pointer;
                    "
                >

                    <h3>
                        ${escapeTableHTML(
                            npc.name ||
                            "NPC"
                        )}
                    </h3>

                    <p>
                        Clique para posicionar.
                    </p>

                </button>

            `)
            .join("");

    openTablePanel(
        "NPC",
        `Posição ${position}`,
        `

        <div class="table-panel-list">
            ${html}
        </div>

        `
    );

    document
        .querySelectorAll(
            ".npc-position-choice"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const npc =
                        npcs.find(
                            item =>
                                String(item.id) ===
                                String(
                                    button.dataset.npcId
                                )
                        );

                    if(!npc){

                        return;

                    }

                    placeEntityAtPosition(
                        "npc",
                        npc,
                        position
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              POSIÇÃO OCUPADA
==========================================================*/

function openOccupiedPosition(
    type,
    entity,
    position
){

    if(type==="enemy" && currentTableRole==="master"){
        openEnemyControlSheet(entity,position);
        return;
    }

    if(!positionModal){

        return;

    }

    if(positionModalTitle){

        positionModalTitle.textContent =
            entity.name ||
            `Posição ${position}`;

    }

    const canControl =
        currentTableRole === "master" ||
        (
            type === "player" &&
            currentTableCharacter &&
            entity.characterId ===
                currentTableCharacter.id
        );

    positionModalBody.innerHTML = `

        <div class="table-panel-card">

            <h3>
                ${escapeTableHTML(
                    entity.name ||
                    "Entidade"
                )}
            </h3>

            <p>
                Posição ${position}
            </p>

        </div>

        ${
            canControl
                ? `

                    <div
                        style="
                            display:grid;
                            grid-template-columns:1fr 1fr;
                            gap:10px;
                        "
                    >

                        <button
                            type="button"
                            id="movePositionEntity"
                            class="primary-button">

                            Mover

                        </button>

                        <button
                            type="button"
                            id="removePositionEntity"
                            class="secondary-button">

                            Remover

                        </button>

                    </div>

                `
                : ""
        }

    `;

    positionModal.classList.remove(
        "hidden"
    );

    if(canControl){

        document
            .getElementById(
                "movePositionEntity"
            )
            ?.addEventListener(
                "click",
                () => {

                    startMoveEntity(
                        type,
                        entity
                    );

                }
            );

        document
            .getElementById(
                "removePositionEntity"
            )
            ?.addEventListener(
                "click",
                () => {

                    removeEntityFromScene(
                        type,
                        entity
                    );

                }
            );

    }

}


function enemyTrainingDie(rank){return ({1:"1d4",2:"1d8",3:"1d12"})[Number(rank)||0]||"0";}
function enemySkillAttribute(name){return ["Manobra","Fortitude","Luta","Presteza"].includes(name)?"corpo":["Disciplina","Discreto","Interação","Intimidação","Percepção","Pilotagem","Pontaria","Vontade","Sorte"].includes(name)?"foco":"nexo";}
function normalizeEnemyAbilityId(value){const id=String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");return id==="ataque-surpresa"?"desprevenido":id;}
function hydrateEnemyAbilities(enemy){const wolfIds=new Set(["esquiva-maior","investida","mordida-feroz","ferocidade","predador"]),isWolf=enemy?.systemId==="lobisomem-na6"||enemy?.templateId==="lobisomem-pronto"||enemy?.id==="lobisomem-pronto";if(Array.isArray(enemy.abilities)&&enemy.abilities.length){if(isWolf)enemy.abilities=enemy.abilities.filter(ability=>wolfIds.has(normalizeEnemyAbilityId(ability.id||ability.name)));return enemy.abilities;}let library=[];try{library=JSON.parse(localStorage.getItem("ordem_threats")||"[]")}catch{library=[]}const template=library.find(item=>String(item.id)===String(enemy.templateId||enemy.id)||item.systemId&&item.systemId===enemy.systemId);enemy.abilities=Array.isArray(template?.abilities)?template.abilities.map(ability=>({...ability})):[];if(isWolf)enemy.abilities=enemy.abilities.filter(ability=>wolfIds.has(normalizeEnemyAbilityId(ability.id||ability.name)));return enemy.abilities;}
function hydrateEnemyMedia(enemy){if(!enemy)return enemy;let library=[];try{library=JSON.parse(localStorage.getItem("ordem_threats")||"[]")}catch{library=[]}const template=library.find(item=>String(item.id)===String(enemy.templateId||enemy.id)||item.systemId&&item.systemId===enemy.systemId);if(!template)return enemy;if(template.photo)enemy.photo=template.photo;if(template.woundedPhoto)enemy.woundedPhoto=template.woundedPhoto;if(template.combatMedia?.idle)enemy.combatMedia={...(enemy.combatMedia||{}),...template.combatMedia};return enemy;}
function enemyHasAbility(enemy,id){return hydrateEnemyAbilities(enemy).some(ability=>normalizeEnemyAbilityId(ability.id||ability.name)===id);}
function applyEnemyPassiveStats(enemy){if(!enemy||enemy.passiveStatsApplied)return enemy;const ids=hydrateEnemyAbilities(enemy).map(ability=>normalizeEnemyAbilityId(ability.id||ability.name));if(ids.includes("reliquia")){enemy.pv=(Number(enemy.pv)||0)*2;enemy.head=(Number(enemy.head)||0)*2;enemy.torso=(Number(enemy.torso)||0)*2;enemy.limb=(Number(enemy.limb)||0)*2;}if(ids.includes("camada-extra"))enemy.rd=(Number(enemy.rd)||0)+3;if(ids.includes("ferocidade")){enemy.basicAttack=addEnemyDamageDice(enemy.basicAttack,1);enemy.strongAttack=addEnemyDamageDice(enemy.strongAttack,1);enemy.ferocityApplied=true;}enemy.passiveStatsApplied=true;return enemy;}
function enemyAbilityState(enemy){enemy.abilityState=enemy.abilityState&&typeof enemy.abilityState==="object"?enemy.abilityState:{};return enemy.abilityState;}
function enemyCombatRound(){return Math.max(0,Number(currentTableCampaign?.combat?.round)||0);}
function addEnemyDamageDice(formula,extraDice=1){let changed=false;return String(formula||"").replace(/(\d*)d(\d+)/i,(match,amount,sides)=>{if(changed)return match;changed=true;return `${(Number(amount)||1)+Math.max(0,Number(extraDice)||0)}d${sides}`;});}
function addEnemyDamageDie(formula){return addEnemyDamageDice(formula,1);}
function enemyCurrentActionPoints(enemy){return Math.max(0,Number(enemy?.status?.paAtual??enemy?.paAtual??enemy?.pa)||0);}
function healEnemy(enemy,amount,source="Regeneração"){
    if(!enemy)return 0;const value=Math.max(0,Number(amount)||0);if(!value)return 0;
    if(enemy.lifeMode==="body"){
        initializeEnemyBody(enemy);const candidates=bodyDamageParts(enemy,"enemy").map(part=>({...part,max:Math.max(0,Number(enemy.bodyMaximums?.[part.id])||0)})).filter(part=>part.current<part.max&&part.state.type!=="missing").sort((a,b)=>(b.max-b.current)-(a.max-a.current));
        const part=candidates[0];if(!part)return 0;const healed=Math.min(value,part.max-part.current);if(part.state.type==="prosthetic")part.state.currentPV=part.current+healed;else enemy.body[part.id]=part.current+healed;saveTableCampaign();renderCombatPositions();addSystemChatMessage(`${enemy.name} recuperou ${healed} PV em ${part.label} por ${source}.`);return healed;
    }
    enemy.status=enemy.status&&typeof enemy.status==="object"?enemy.status:{};const before=Math.max(0,Number(enemy.status.pvAtual??enemy.pv)||0),max=Math.max(before,Number(enemy.status.pvMax??enemy.pv)||0),after=Math.min(max,before+value);enemy.status.pvAtual=after;enemy.status.pvMax=max;if(after===before)return 0;saveTableCampaign();renderCombatPositions();addSystemChatMessage(`${enemy.name} recuperou ${after-before} PV por ${source}.`);return after-before;
}
function processEnemyRoundAbilities(){
    const round=enemyCombatRound();currentTableCampaign.combat=currentTableCampaign.combat||{};currentTableCampaign.combat.oppressivePenalties={};
    /*
        As mensagens de rolagem recarregam a campanha do localStorage.
        Persiste o mapa vazio antes delas para a Aura Opressora não perder
        a referência e interromper a passagem de rodada com TypeError.
    */
    saveTableCampaign();
    (currentTableCampaign?.enemies||[]).forEach(enemy=>{
        const state=enemyAbilityState(enemy);
        if(enemyHasAbility(enemy,"regenerativo")&&state.regenerativoRound!==round){state.regenerativoRound=round;healEnemy(enemy,Math.max(0,Number(enemy.corpo)||0),"Regenerativo");}
        if(enemyHasAbility(enemy,"aura-opressora")){(currentTableCampaign.players||[]).forEach(player=>{const character=getLiveCharacter(player.characterId);if(!character)return;const enemyRoll=rollEnemyTrainedTest(enemy,"Vontade"),playerRoll=rollCharacterVontade(character);if(!enemyRoll||!playerRoll.result)return;addRollChatMessage(`Aura Opressora • ${enemy.name}`,enemyRoll.formula,enemyRoll.total,enemyRollDetail(enemyRoll));addRollChatMessage(`Resistência de Vontade • ${character.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));if(enemyRoll.total>=playerRoll.result.total){currentTableCampaign.combat=currentTableCampaign.combat||{};currentTableCampaign.combat.oppressivePenalties=currentTableCampaign.combat.oppressivePenalties||{};const penalty=Math.max(0,Number(enemy.nexo)||0),previous=currentTableCampaign.combat.oppressivePenalties[character.id];if(!previous||penalty>previous.penalty)currentTableCampaign.combat.oppressivePenalties[character.id]={penalty,enemyName:enemy.name,round};saveTableCampaign();addSystemChatMessage(`${character.name} falhou contra a Aura Opressora de ${enemy.name} e terá -${penalty} no próximo ataque.`);}});}
    });saveTableCampaign();
}
function triggerEnemyMetamorphosis(enemy){if(!enemy||!enemyHasAbility(enemy,"metamorfose"))return false;const state=enemyAbilityState(enemy);if(state.metamorfoseActive)return false;state.metamorfoseActive=true;enemy.corpo=(Number(enemy.corpo)||0)+1;enemy.foco=(Number(enemy.foco)||0)+1;saveTableCampaign();addSystemChatMessage(`${enemy.name} ativou Metamorfose: +1 Corpo e +1 Foco pelo restante da cena.`);return true;}
function triggerEnemyLastBreath(enemy){if(!enemy||!enemyHasAbility(enemy,"ultimo-suspiro"))return false;const state=enemyAbilityState(enemy);if(state.ultimoSuspiroUsed)return false;state.ultimoSuspiroUsed=true;state.ultimoSuspiroReady=true;enemy.status=enemy.status||{};enemy.status.paAtual=Math.max(1,Number(enemy.status.paAtual)||0);enemy.paAtual=enemy.status.paAtual;saveTableCampaign();addSystemChatMessage(`${enemy.name} ativou Último Suspiro e recebeu 1 PA para realizar sua última ação.`);return true;}
function damageCharacterFromAbility(character,amount,source){
    if(!character)return 0;const value=Math.max(0,Number(amount)||0);if(!value)return 0;
    if(window.ECO_SHEET_V3&&Number(character.ecoV3?.version)>=3){
        window.ECO_SHEET_V3.migrate(character);character.status=character.status||{};character.body=character.body||{};character.heart=character.heart||{};
        const vitalityBefore=Math.max(0,Number(character.status.pvAtual)||0);
        if(vitalityBefore<=0){const heartBefore=Math.max(0,Number(character.heart.current)||0),heartDamage=Math.min(heartBefore,value);character.heart.current=heartBefore-heartDamage;window.ECO_SHEET_V3.afterDamage(character);addSystemChatMessage(`${source} causou ${heartDamage} de dano no Coração de ${character.name}.`);return heartDamage;}
        let applied=value;
        if(character.lifeMode==="body"){
            const parts=bodyDamageParts(character,"player").filter(part=>part.current>0).sort((a,b)=>b.current-a.current),part=parts[0];
            if(part){applied=Math.min(value,part.current);if(part.state.type==="prosthetic")part.state.currentPV=part.current-applied;else character.body[part.id]=part.current-applied;const weighted=["leftArm","rightArm","leftLeg","rightLeg"].includes(part.id)?Math.ceil(applied*.75):applied;character.status.pvAtual=Math.max(0,vitalityBefore-weighted);character.body.chest=character.status.pvAtual;}
        }else character.status.pvAtual=Math.max(0,vitalityBefore-value);
        const overflow=Math.max(0,value-vitalityBefore),heartBefore=Math.max(0,Number(character.heart.current)||0),heartDamage=Math.min(heartBefore,overflow);if(heartDamage)character.heart.current=heartBefore-heartDamage;
        window.ECO_SHEET_V3.afterDamage(character);addSystemChatMessage(`${source} causou ${applied} de dano em ${character.name}${heartDamage?` e ${heartDamage} no Coração`:""}.`);return applied+heartDamage;
    }
    if(character.lifeMode==="body"){
        ensureCharacterHeart(character);if(Math.max(0,Number(character.body?.chest)||0)<=0){const before=Math.max(0,Number(character.heart.current)||0),dealt=Math.min(before,value);character.heart.current=Math.max(0,before-dealt);if(character.heart.current<=0&&dealt>0)markCharacterDead(character);saveDamagedCharacter(character);addSystemChatMessage(`${source} causou ${dealt} de dano no Coração de ${character.name}.`);return dealt;}
        const parts=bodyDamageParts(character,"player").filter(part=>part.current>0).sort((a,b)=>b.current-a.current),part=parts[0];if(!part)return 0;const dealt=Math.min(value,part.current);if(part.state.type==="prosthetic")part.state.currentPV=part.current-dealt;else character.body[part.id]=part.current-dealt;let heartDamage=0;if(part.id==="chest"&&part.current-dealt<=0){if(!trySoMaisUmPasso(character)&&value>dealt){const before=Math.max(0,Number(character.heart.current)||0);heartDamage=Math.min(before,value-dealt);character.heart.current=Math.max(0,before-heartDamage);if(character.heart.current<=0&&heartDamage>0)markCharacterDead(character);}}saveDamagedCharacter(character);addSystemChatMessage(`${source} causou ${dealt} de dano em ${BODY_PART_LABELS[part.id]} de ${character.name}${heartDamage?` e ${heartDamage} no Coração`:""}.`);return dealt+heartDamage;
    }
    ensureCharacterHeart(character);const before=Math.max(0,Number(character.status.pvAtual)||0),pvDamage=Math.min(before,value),overflow=Math.max(0,value-pvDamage),heartBefore=Math.max(0,Number(character.heart.current)||0);character.status.pvAtual=Math.max(0,before-pvDamage);const survived=before>0&&character.status.pvAtual<=0&&trySoMaisUmPasso(character),heartDamage=survived?0:Math.min(heartBefore,overflow);character.heart.current=Math.max(0,heartBefore-heartDamage);if(character.heart.current<=0&&heartDamage>0)markCharacterDead(character);saveDamagedCharacter(character);addSystemChatMessage(`${source} causou ${pvDamage} de dano em ${character.name}${heartDamage?` e ${heartDamage} no Coração`:""}.`);return pvDamage+heartDamage;
}
function spendEnemyActionPoints(enemy,cost=1){
    const amount=Math.max(0,Number(cost)||0),current=enemyCurrentActionPoints(enemy);
    if(!enemy||current<amount)return false;
    enemy.status=enemy.status&&typeof enemy.status==="object"?enemy.status:{};
    enemy.status.paAtual=Math.max(0,current-amount);
    enemy.paAtual=enemy.status.paAtual;
    saveTableCampaign();
    return true;
}
function enemySkillData(enemy,name){
    const skills=enemy.skills&&typeof enemy.skills==="object"?enemy.skills:{};
    if(Array.isArray(skills)){
        const skill=skills.find(item=>String(item.id||item.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()===String(name).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase())||{};
        let rank=Number(skill.level??skill.rank??0)||0;
        if(!rank){const training=String(skill.training||skill.treino||"");rank=training==="1d12"?3:training==="1d8"?2:training==="1d4"?1:0;}
        return{rank,bonus:Number(skill.bonus)||0,penalty:Math.abs(Number(skill.penalty??skill.penalidade)||0)};
    }
    const value=skills[name]??skills[String(name).toLowerCase()]??0;
    return typeof value==="object"
        ?{rank:Number(value.level??value.rank??0)||0,bonus:Number(value.bonus)||0,penalty:Math.abs(Number(value.penalty??value.penalidade)||0)}
        :{rank:Number(value)||0,bonus:0,penalty:0};
}
function enemyRollDetail(result){return (result.details||[]).map(part=>part.type==="dice"?`${part.formula} [${(part.rolls||[]).join(", ")}]`:String(part.value??"")).filter(Boolean).join(" + ");}
function rollEnemyTrainedTest(enemy,name,attributeOverride=null){
    const skill=enemySkillData(enemy,name),attribute=attributeOverride||enemySkillAttribute(name),attributeValue=conditionAttribute(enemy,attribute,Number(enemy[attribute]??enemy.attributes?.[attribute])||0),training=enemyTrainingDie(skill.rank),modifier=attributeValue+skill.bonus-skill.penalty-conditionSkillPenalty(enemy,name);
    const result=rollCharacterTrainedTest(training,modifier);
    return result&&{...result,attribute,attributeValue,modifier};
}
function rollCharacterTrainedTest(trainingValue,modifier=0){
    const principal=rollDiceExpression("1d12");
    if(!principal)return null;
    const principalRoll=Number(principal.total),trainingTotal=({"1d4":1,"1d8":2,"1d12":3})[trainingValue]||0;
    const bonus=Number(modifier)||0,details=[{type:"dice",formula:"1d12",rolls:[principalRoll]}];
    if(trainingTotal)details.push({type:"number",value:trainingTotal});
    if(bonus)details.push({type:"number",value:bonus});
    return {principalRoll,critical:principalRoll===12,trainingFormula:String(trainingTotal),trainingTotal,details,
        total:principalRoll+trainingTotal+bonus,formula:"1d12+"+trainingTotal+(bonus<0?"":"+")+bonus};
}
function rollEnemySkill(enemy,name,metadata={}){
    if(normalizeEnemyAbilityId(name)==="percepcao"){addSystemChatMessage(enemy.name+" • Percepção "+naturalPerception(enemy));return null;}
    const result=rollEnemyTrainedTest(enemy,name);if(!result)return null;
    const flatBonus=Number(metadata.flatBonus)||0;if(flatBonus){result.total+=flatBonus;result.formula+=`+${flatBonus}`;result.details.push({type:"number",value:flatBonus});}
    if(result.critical&&metadata.rollKind==="attack"){
        const state=enemyAbilityState(enemy);state.criticalDamageDice=2;state.criticalAttackVariant=metadata.attackVariant||null;state.criticalAttackRound=enemyCombatRound();saveTableCampaign();
    }
    const label=`${metadata.label||`${name} • ${enemy.name||"Criatura"}`}${result.critical?" • CRÍTICO":""}`;
    addRollChatMessage(label,result.formula,result.total,`${enemyRollDetail(result)}${result.critical?" • d12 principal = 12 • dado de treino adicional":""}`,{...metadata,enemyCritical:result.critical});
    return result;
}
function conditionStacks(actor,id){
    return (actor?.conditions||[]).reduce((total,item)=>{
        const key=normalizeEnemyAbilityId(typeof item==="string"?item:item?.id||item?.name);
        return key===id?total+Math.max(1,Number(item.stacks)||1):total;
    },0);
}
function ritualBlock(actor){
    const abilities=actor?.abilities||actor?.habilidades||[];
    const grants=key=>abilities.some(a=>a?.[key]===true);
    if(conditionStacks(actor,"silenciado")&&!grants("ignoresSilence"))return "Silenciado impede a conjuração.";
    return grants("unlocksRituals")?"":"Requer uma habilidade que desbloqueie rituais.";
}
function showRitualBlock(reason){
    openTablePanel("RITUAIS","Rituais bloqueados","<p>"+escapeTableHTML(reason)+"</p>");
}
function grantMiragem(actor){
    appendTableCondition(actor,{id:"miragem",name:"Miragem",stackable:true});
}
function consumeMiragem(actor){
    const index=(actor?.conditions||[]).findIndex(item=>(typeof item==="string"?normalizeEnemyAbilityId(item):item?.id)==="miragem");
    if(index<0)return false;
    const entry=actor.conditions[index];
    if(entry.stacks>1)entry.stacks--;else actor.conditions.splice(index,1);
    return true;
}
function grantTransformation(actor,source){
    if(!["ritual","assimilacao"].includes(source)||conditionStacks(actor,"transformado"))return false;
    appendTableCondition(actor,{id:"transformado",name:"Transformado",source});
    actor.status||={};
    if(conditionStacks(actor,"enfraquecido"))return true;
    const temporary=Math.max(Number(actor.status.pvTemp)||0,Number(actor.body?.temporaryPV)||0)+25;
    actor.status.pvTemp=temporary;
    if(actor.body)actor.body.temporaryPV=temporary;
    return true;
}
function absorbThreatTemporaryPV(enemy,damage){
    const pool=Math.max(0,Number(enemy.status?.pvTemp)||0,Number(enemy.body?.temporaryPV)||0);
    if(!pool)return damage;
    const used=Math.min(pool,damage);
    enemy.status||={};enemy.status.pvTemp=pool-used;
    if(enemy.body)enemy.body.temporaryPV=pool-used;
    return damage-used;
}
function sustainTransformation(actor,type){
    if(!conditionStacks(actor,"transformado"))return;
    actor.status||={};
    const available=Number(actor.status.pmAtual??actor.status.pdAtual??actor.pmAtual??actor.pm)||0;
    if(available<4){
        actor.conditions=actor.conditions.filter(c=>(typeof c==="string"?normalizeEnemyAbilityId(c):c?.id)!=="transformado");
        saveConditionModel(actor,type);return;
    }
    actor.status.pmAtual=actor.status.pdAtual=available-4;
    const healing=type==="player"&&window.ECO_SHEET_V3?window.ECO_SHEET_V3.effectiveAttribute(actor,"corpo"):conditionAttribute(actor,"corpo",Number(actor.corpo??actor.attributes?.corpo)||0);
    if(type==="enemy"){saveConditionModel(actor,type);healEnemy(actor,healing,"Transformado");return;}
    actor.status.pvAtual=Math.min(Number(actor.status.pvMax)||0,(Number(actor.status.pvAtual)||0)+healing);
    if(actor.body)actor.body.chest=actor.status.pvAtual;
    saveConditionModel(actor,type);
}
function conditionAttribute(actor,key,value){
    let penalty=conditionStacks(actor,"enjoado")?1:0;
    if(key==="corpo"){
        if(conditionStacks(actor,"caido"))penalty+=3;
        if(conditionStacks(actor,"imobilizado"))penalty+=4;
        if(conditionStacks(actor,"envenenamento"))penalty++;
    }
    if(key==="foco"&&conditionStacks(actor,"lento"))penalty+=4;
    return Math.max(0,value+(["corpo","foco"].includes(key)&&conditionStacks(actor,"transformado")?2:0)-penalty);
}
const ECO_SUBATTRIBUTES=[["fortitude","Fortitude","corpo"],["presteza","Presteza","corpo"],["percepcao","Percepção","foco"],["vontade","Vontade","foco"],["deducao","Dedução","nexo"],["sobrevivencia","Sobrevivência","nexo"]];
function ecoSubattribute(actor,key){
    const entry=ECO_SUBATTRIBUTES.find(([id])=>id===key);
    if(!entry)return 0;
    const [,name,attribute]=entry;
    const sheet=window.ECO_SHEET_V3;
    const value=actor?.attributes?.[attribute]!=null&&sheet?sheet.effectiveAttribute(actor,attribute):conditionAttribute(actor,attribute,Number(actor?.[attribute]??1));
    const bonus=sheet&&actor?sheet.itemSkillBonus(actor,name):0;
    return Math.max(0,9+value+bonus-conditionSkillPenalty(actor,name)+(key==="percepcao"?perceptionModifiers(actor):0));
}
function naturalPerception(actor){return ecoSubattribute(actor,"percepcao")}
function perceptionModifiers(actor){
    const round=Number(currentTableCampaign?.combat?.round)||1;
    const alert=(actor?.conditions||[]).some(c=>c?.id==="atento"&&Number(c.expiresRound)>round);
    return (Number(actor?.perceptionBonus)||0)+(alert?5:0);
}
function seesCombatTarget(observer,target){
    const hidden=(target?.conditions||[]).find(c=>c?.id==="furtivo");
    return !hidden||naturalPerception(observer)>=Number(hidden.stealth);
}
function clearAwarenessConditions(round){
    const participants=[...(currentTableCampaign.players||[]).map(p=>["player",p.characterId]),...(currentTableCampaign.enemies||[]).map(e=>["enemy",e.enemyId||e.id])];
    for(const [type,id] of participants){
        const actor=combatModel(type,id);
        if(!actor?.conditions)continue;
        const active=actor.conditions.filter(c=>!(c?.id==="atento"&&(round===null||Number(c.expiresRound)<=round))&&!(round===null&&c?.id==="furtivo"));
        if(active.length===actor.conditions.length)continue;
        actor.conditions=active;saveConditionModel(actor,type);
    }
}
function awarenessReaction(actor,enemy,id){
    let entry;
    if(id==="atento"){
        entry={id,name:"Atento",expiresRound:(Number(currentTableCampaign.combat?.round)||1)+2,description:"+5 em Percepção por duas rodadas."};
    }else{
        const skill=Array.isArray(actor.skills)?actor.skills.find(s=>normalizeEnemyAbilityId(s.id||s.name)==="discreto"):null;
        const result=enemy?rollEnemyTrainedTest(actor,"Discreto"):rollCharacterTrainedTest(skill?.training||skill?.treino||"0",window.ECO_SHEET_V3.effectiveAttribute(actor,"foco")+(Number(skill?.bonus)||0)+window.ECO_SHEET_V3.itemSkillBonus(actor,"Discreto")-Math.abs(Number(skill?.penalty)||0));
        if(!result)return false;
        entry={id:"furtivo",name:"Furtivo",stealth:result.total,description:"Requer Percepção "+result.total+" para ser visto e atacado."};
    }
    actor.conditions=(actor.conditions||[]).filter(c=>c?.id!==entry.id);
    actor.conditions.push(entry);
    return true;
}
function conditionSkillPenalty(actor,name){
    const skill=normalizeEnemyAbilityId(name);
    let penalty=0;
    if(["percepcao","pontaria"].includes(skill)&&conditionStacks(actor,"cego"))penalty+=5;
    if(skill==="percepcao"&&conditionStacks(actor,"surdo"))penalty+=5;
    if(skill==="vontade"&&conditionStacks(actor,"traumatizado"))penalty+=5;
    if(["percepcao","presteza"].includes(skill)&&conditionStacks(actor,"penumbra"))penalty+=3;
    return penalty;
}
function saveConditionModel(actor,type){
    if(type==="enemy")saveTableCampaign();
    else if(getLiveCharacter(actor.id))saveDamagedCharacter(actor);
    else window.ECO_ONLINE_TABLE?.saveRemoteSheet({...actor,__ecoRemote:true});
}
function unlinkProtection(condition){
    if(!condition?.pairId)return;
    const partner=combatModel(condition.partnerType,condition.partnerId);
    if(!partner)return;
    partner.conditions=(partner.conditions||[]).filter(item=>item?.pairId!==condition.pairId);
    saveConditionModel(partner,condition.partnerType);
}
function chooseProtection(actor,type,role,pay=null){
    const id=actor.enemyId||actor.id;
    const options=[...(currentTableCampaign.players||[]).map(entry=>({type:"player",id:entry.characterId,name:entry.name})),...(currentTableCampaign.enemies||[]).map(entry=>({type:"enemy",id:entry.enemyId||entry.id,name:entry.name}))].filter(entry=>(entry.type!==type||String(entry.id)!==String(id))&&combatModel(entry.type,entry.id));
    openTablePanel("PROTEÇÃO",role==="protetor"?"Quem será protegido?":"Quem recebe o ataque?",options.map((entry,i)=>'<button class="table-panel-card" data-condition-partner="'+i+'">'+escapeTableHTML(entry.name)+'</button>').join("")||"<p>Adicione outro participante à cena.</p>");
    document.querySelectorAll("[data-condition-partner]").forEach(button=>button.onclick=()=>{
        const entry=options[Number(button.dataset.conditionPartner)],partner=combatModel(entry.type,entry.id);
        if(!partner||(pay&&!pay()))return;
        const pairId=crypto.randomUUID(),other=role==="protetor"?"protegido":"protetor";
        for(const [self,kind,roleId,targetKind,targetId] of [[actor,type,role,entry.type,entry.id],[partner,entry.type,other,type,id]]){
            for(const old of self.conditions||[])if(old?.pairId&&old.pairId!==pairId)unlinkProtection(old);
            self.conditions=(self.conditions||[]).filter(c=>!c?.pairId);
            self.conditions.push({id:roleId,name:roleId==="protetor"?"Protetor":"Protegido",pairId,partnerId:targetId,partnerType:targetKind});
            saveConditionModel(self,kind);
        }
        closeCurrentPanel();renderCombatPositions();
    });
}
function protectionTarget(type,entity){
    const actor=combatModel(type,entity.characterId||entity.enemyId||entity.id);
    const pair=actor?.conditions?.find(c=>c?.id==="protegido"&&c.pairId);
    if(!pair)return null;
    const partner=combatModel(pair.partnerType,pair.partnerId);
    if(!partner?.conditions?.some(c=>c?.id==="protetor"&&c.pairId===pair.pairId))return null;
    return {type:pair.partnerType,entity:pair.partnerType==="enemy"?partner:(currentTableCampaign.players||[]).find(p=>p.characterId===pair.partnerId)};
}
function combatModel(type,id){
    if(type==="enemy")return (currentTableCampaign.enemies||[]).find(e=>String(e.enemyId||e.id)===String(id));
    const remote=getLiveCharacter(id)||window.ECO_ONLINE_TABLE?.targetModel(id);
    return remote;
}
function conditionDamage(actor,type,value,label){
    if(value<=0)return;
    if(type==="player"){
        damageCharacterFromAbility(actor,value,label);
        if(!getLiveCharacter(actor.id))window.ECO_ONLINE_TABLE?.saveRemoteSheet({...actor,__ecoRemote:true});
        return;
    }
    actor.status||={};
    if(actor.lifeMode==="body"){
        let remaining=value;
        for(const part of bodyDamageParts(actor,type)){
            const loss=Math.min(remaining,part.current);
            if(part.state.type==="prosthetic")part.state.currentPV=part.current-loss;
            else actor.body[part.id]=part.current-loss;
            remaining-=loss;
            if(!remaining)break;
        }
        actor.status.pvAtual=bodyDamageParts(actor,type).reduce((sum,part)=>sum+part.current,0);
    }else actor.status.pvAtual=Math.max(0,Number(actor.status.pvAtual??actor.pv)-value);
    if(!actor.status.pvAtual)triggerEnemyLastBreath(actor);
    saveTableCampaign();
}
function tickTurnConditions(participant){
    if(!participant)return;
    const type=participant.type,id=participant.characterId||participant.enemyId||participant.id;
    let actor=combatModel(type,id);
    if(!actor)return;
    sustainTransformation(actor,type);
    if(type==="enemy")actor=combatModel(type,id);
    if(conditionStacks(actor,"confuso")){
        const current=Number(actor.combatZone)||0;
        actor.combatZone=current===0?1:current===3?2:current+(Math.random()<0.5?-1:1);
        if(type==="enemy")saveTableCampaign();
        else if(getLiveCharacter(id))saveDamagedCharacter(actor);
        else window.ECO_ONLINE_TABLE.saveRemoteSheet({...actor,__ecoRemote:true});
    }
    const ticks=[["sangramento",1,6,"Sangramento"],["envenenamento",2,4,"Envenenamento"],["chamas",1,6,"Chamas"]];
    const active=ticks.map(([id,dice,sides,label])=>({count:conditionStacks(actor,id)*dice,sides,label,id}));
    for(const tick of active){
        if(!tick.count)continue;
        const formula=tick.count+"d"+tick.sides,roll=rollDiceExpression(formula);
        if(!roll)continue;
        if(type==="enemy")actor=combatModel(type,id);
        const damageType=tick.id==="chamas"?"energia":"corporal";
        const rd=tick.id==="sangramento"?0:type==="enemy"?Number(actor.rd)||0:characterDamageReductionFor(actor,damageType,roll.total);
        conditionDamage(type==="enemy"?combatModel(type,id):actor,type,Math.max(0,roll.total-rd),tick.label);
        addRollChatMessage(tick.label+" • "+actor.name,formula,roll.total,enemyRollDetail(roll));
    }
}
function counterWeapons(actor,enemy){
    if(enemy)return [{name:"Ataque básico",damage:actor.basicAttack},{name:"Ataque forte",damage:actor.strongAttack},...(actor.dockStrikes||[]).map(a=>({name:a.name,damage:a.formula}))].filter(a=>a.damage);
    return (actor.attacks||actor.quickAttacks||[]).filter(a=>!a.isHealing&&a.damage);
}
const combatReactions=[
    {id:"furtivo",name:"Esqueirar",description:"Rola Discreto. Só pode atacar você quem alcançar o resultado com Percepção."},
    {id:"atento",name:"Atento",description:"+5 em Percepção por duas rodadas."},
    {id:"reacao-esquiva",name:"Esquiva",description:"+5 Defesa contra um ataque."},
    {id:"reacao-amparar",name:"Amparar",description:"Reduz à metade o dano após a RD."},
    {id:"reacao-contra-golpe",name:"Contra-golpe",description:"Contra-ataca o agressor, que sofre um Ataque Surpresa."}
];
function vulnerableDamage(actor,application){
    if(!conditionStacks(actor,"vulneravel")||application.isRitual||application.vulnerableApplied)return;
    const message=currentTableCampaign.chatMessages?.find(m=>m.id===application.messageId);
    const die=String(message?.formula||application.formula||"").match(/\d*d(\d+)/i);
    if(!die)return;
    const bonus=rollDiceExpression("1d"+die[1]);
    if(!bonus)return;
    application.damage+=bonus.total;
    application.vulnerableApplied=true;
}
function takeCounter(actor,request,type){
    if(request.desprevenido||request.surpriseAttack)return null;
    const charge=(actor.conditions||[]).find(item=>item?.id==="reacao-contra-golpe");
    const weapon=charge?.weapons?.shift();
    if(!weapon||!spendPreparedReaction(actor,"reacao-contra-golpe"))return null;
    return {weapon,type,actorId:actor.enemyId||actor.id,targetType:request.attackerEnemyId?"enemy":"player",targetId:request.attackerEnemyId||request.attackerCharacterId};
}
function deliverCounter(counter){
    if(!counter)return;
    const {weapon,type,targetType}=counter;
    const actor=combatModel(type,counter.actorId),target=combatModel(targetType,counter.targetId);
    if(!actor||!target||!seesCombatTarget(actor,target))return;
    const skill=(Array.isArray(actor.skills)?actor.skills:[]).find(s=>normalizeEnemyAbilityId(s.name)===normalizeEnemyAbilityId(weapon.skill));
    const attr=skill?.attribute||enemySkillAttribute(weapon.skill);
    const roll=type==="enemy"?rollEnemyTrainedTest(actor,weapon.skill):rollCharacterTrainedTest(skill?.training||"0",conditionAttribute(actor,attr,Number(actor.attributes?.[attr])||0)+(Number(skill?.bonus)||0)-(Number(skill?.penalty)||0)-conditionSkillPenalty(actor,weapon.skill));
    if(!roll)return;
    const defense=Math.max(0,Number(target.defense?.total??target.defense??0)-(Number(target.combatPressure)||0)-(targetType==="enemy"&&conditionStacks(target,"caido")?3:0));
    addRollChatMessage("Contra-golpe • "+actor.name+" • "+weapon.name+" contra "+target.name+" (Ataque Surpresa)",roll.formula,roll.total,enemyRollDetail(roll));
    const liveTarget=combatModel(targetType,counter.targetId)||target;
    if(consumeMiragem(liveTarget)){saveConditionModel(liveTarget,targetType);return;}
    if(roll.total<defense)return;
    const base=type==="enemy"?String(weapon.damage).replace(/corpo/gi,conditionAttribute(actor,"corpo",Number(actor.corpo)||0)):resolveCharacterFormula(weapon.damage,actor);
    const extra=(roll.critical?2:0)+(conditionStacks(target,"vulneravel")?1:0);
    const damage=rollDiceExpression(extra?addEnemyDamageDice(base,extra):base);
    if(damage)conditionDamage(combatModel(targetType,counter.targetId)||target,targetType,Math.max(0,damage.total-(targetType==="enemy"?Number(target.rd)||0:characterDamageReductionFor(target,weapon.damageType,damage.total))),"Contra-golpe");
}
function ampararDamage(actor,damage,bypass){
    const ctx=currentTableCampaign?.combat?.damageContext;
    if(bypass??(ctx?.active&&ctx.surpriseAttack&&[ctx.targetCharacterId,ctx.targetEnemyId].some(id=>id&&[actor.id,actor.enemyId,actor.characterId].includes(id))))return damage;
    return damage>0&&spendPreparedReaction(actor,"reacao-amparar")?Math.floor(damage/2):damage;
}
function finishPreparedCounter(context){
    if(!context?.preparedCounter)return;
    const counter=context.preparedCounter;
    delete context.preparedCounter;
    saveTableCampaign();
    deliverCounter(counter);
}
function openPreparedReactions(actor,enemy=false){
    if(!actor||(currentTableRole==="player"&&conditionStacks(actor,"controlado")))return;
    const available=Number(actor.status?.paAtual??actor.paAtual??actor.pa)||0;
    const weapons=counterWeapons(actor,enemy);
    const picker=weapons.length?'<label>Ataque do Contra-golpe<select id="preparedCounterWeapon">'+weapons.map((w,i)=>'<option value="'+i+'">'+escapeTableHTML(w.name)+'</option>').join("")+'</select></label>':"";
    openTablePanel("REAÇÃO","Preparar reação · 1 PA",'<div class="eco-reaction-list">'+combatReactions.map((item,index)=>
        '<button class="table-panel-card" data-prepare-reaction="'+index+'" '+(available<1||(item.id==='reacao-contra-golpe'&&!weapons.length)?'disabled':'')+'><strong>'+item.name+' · '+conditionStacks(actor,item.id)+' preparada(s)</strong><p>'+item.description+'</p></button>'
    ).join("")+picker+(conditionStacks(actor,"miragem")?"<p>Miragem · "+conditionStacks(actor,"miragem")+" preparada(s)</p>":"")+"</div>");
    document.querySelectorAll("[data-prepare-reaction]").forEach(button=>button.onclick=()=>{
        if(enemy)actor=combatModel("enemy",actor.enemyId||actor.id)||actor;
        const pa=Number(actor.status?.paAtual??actor.paAtual??actor.pa)||0;
        if(pa<1)return;
        const reaction=combatReactions[Number(button.dataset.prepareReaction)];
        actor.conditions||=[];
        const entry=actor.conditions.find(item=>item?.id===reaction.id);
        if(["atento","furtivo"].includes(reaction.id)){if(!awarenessReaction(actor,enemy,reaction.id))return;}
        else if(entry)entry.stacks=Math.max(1,Number(entry.stacks)||1)+1;
        else actor.conditions.push({...reaction,stacks:1});
        actor.status||={};
        if(reaction.id==="reacao-contra-golpe"){
            const charge=entry||actor.conditions.at(-1);
            const weapon=weapons[Number(document.getElementById("preparedCounterWeapon").value)];
            (charge.weapons||=[]).push({name:weapon.name,damage:weapon.damage,skill:weapon.skill||"Luta",damageType:weapon.damageType||"corporal"});
        }
        actor.status.paAtual=pa-1;
        if(enemy){actor.paAtual=pa-1;saveTableCampaign();}
        else window.ECO_SHEET_V3.persist(actor);
        closeCurrentPanel();
        if(reaction.id==="furtivo")addSystemChatMessage(actor.name+" se esgueirou. Discreto: "+actor.conditions.find(c=>c.id==="furtivo").stealth+".");
        document.dispatchEvent(new Event("eco:v3-render"));
    });
}
function spendPreparedReaction(actor,id){
    const index=(actor.conditions||[]).findIndex(item=>item?.id===id);
    if(index<0)return false;
    const condition=actor.conditions[index];
    if(condition.stacks>1)condition.stacks--;
    else actor.conditions.splice(index,1);
    return true;
}
const ENEMY_CONDITION_CATALOG=[
    {id:"silenciado",name:"Silenciado",icon:"◌",description:"Impede a conjuração de rituais."},
    {id:"protetor",name:"Protetor",icon:"🛡",description:"Recebe os ataques dirigidos ao seu Protegido."},
    {id:"protegido",name:"Protegido",icon:"🛡",description:"Seu Protetor recebe os ataques dirigidos a você."},
    {id:"sangramento",name:"Sangramento",icon:"🩸",stackable:true,description:"Sofre 1d6 de dano por acúmulo a cada rodada."},
    {id:"envenenamento",name:"Envenenamento",icon:"☠️",stackable:true,description:"Sofre 2d4 de dano corporal por acúmulo a cada rodada. Corpo −1 enquanto envenenado, independentemente dos acúmulos."},
    {id:"chamas",name:"Chamas",icon:"🔥",stackable:true,description:"Sofre 1d6 de Energia por acúmulo a cada rodada. Defesa −2 enquanto em chamas, independentemente dos acúmulos."},
    {id:"paralisia",name:"Paralisia",icon:"⚡",description:"Perde o próximo turno. A condição termina ao perder o turno."},
    {id:"imobilizado",name:"Imobilizado",icon:"⛓️",description:"Corpo −4, até o mínimo de zero."},
    {id:"caido",name:"Caído",icon:"⬇️",description:"Corpo −3 e Defesa −3."},
    {id:"enjoado",name:"Enjoado",icon:"🤢",description:"Corpo, Foco e Nexo −1."},
    {id:"morrendo",name:"Morrendo",icon:"🩸",description:"Ao zerar PV, recebe Paralisia por um turno e Sangramento enquanto estiver Morrendo."},
    {id:"machucado",name:"Machucado",icon:"🩹",description:"Ativa a aparência machucada."},
    {id:"debilitado",name:"Debilitado",icon:"🦴",description:"Recebe menos PA por rodada."},
    {id:"enfraquecido",name:"Enfraquecido",icon:"💢",description:"Impede o ganho de PV temporários enquanto a condição estiver ativa."},
    {id:"lento",name:"Lento",icon:"🐌",description:"Foco −4."},
    {id:"cansado",name:"Cansado",icon:"😵",description:"Habilidades que gastam PM custam o dobro de PM."},
    {id:"controlado",name:"Controlado",icon:"🧠",description:"O mestre controla o personagem e realiza seus ataques enquanto durar a condição."},
    {id:"cego",name:"Cego",icon:"👁️",description:"Percepção e Pontaria −5."},
    {id:"surdo",name:"Surdo",icon:"🔇",description:"Percepção −5."},
    {id:"traumatizado",name:"Traumatizado",icon:"🧠",description:"Vontade −5."},
    {id:"penumbra",name:"Penumbra",icon:"🌑",description:"Percepção e Presteza −3."},
    {id:"vulneravel",name:"Vulnerável",icon:"🎯",description:"O atacante acrescenta um dado do dano principal ao atingir este alvo."},
    {id:"desprevenido",name:"Ataque Surpresa",icon:"😶",description:"Seus ataques ignoram as cargas de Contra-golpe, Amparar e Esquiva do alvo."},
    {id:"confuso",name:"Confuso",icon:"🌀",description:"Ao terminar o turno, move-se um alcance em uma direção sorteada pela mesa."}
];
function appendTableCondition(actor,definition){
    actor.conditions=Array.isArray(actor.conditions)?actor.conditions:[];
    const index=actor.conditions.findIndex(item=>normalizeEnemyAbilityId(typeof item==="string"?item:item?.id||item?.name)===definition.id&&(!definition.stackable||!item?.locked));
    if(index<0){actor.conditions.push({...definition,stacks:1});return;}
    if(!definition.stackable)return;
    const old=actor.conditions[index];
    actor.conditions[index]={...definition,...(typeof old==="object"?old:{}),stacks:Math.max(1,Number(old?.stacks)||1)+1};
}
function addConditionToEnemy(enemy,definition){
    if(!enemy||!definition)return null;
    const enemyId=enemy.enemyId||enemy.id,liveEnemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemyId))||enemy;
    appendTableCondition(liveEnemy,definition);
    if(definition.id==="machucado")triggerEnemyMetamorphosis(liveEnemy);
    return liveEnemy;
}
function openEnemyConditionSelector(enemy,position){
    document.getElementById("enemyConditionSelector")?.remove();
    const modal=document.createElement("div");
    modal.id="enemyConditionSelector";
    modal.className="table-modal";
    modal.innerHTML=`<div class="table-modal-content"><div class="table-modal-header"><div><span class="table-panel-label">CONDIÇÕES</span><h2>Adicionar condição</h2></div><button type="button" class="table-panel-close enemy-condition-close">✕</button></div><div class="table-panel-list">${ENEMY_CONDITION_CATALOG.map(condition=>`<button type="button" class="table-panel-card enemy-condition-choice" data-condition="${condition.id}" style="width:100%;text-align:left;cursor:pointer"><h3>${condition.icon} ${escapeTableHTML(condition.name)}</h3><p>${escapeTableHTML(condition.description)}</p></button>`).join("")}</div></div>`;
    document.body.appendChild(modal);
    const close=()=>modal.remove();
    modal.querySelector(".enemy-condition-close")?.addEventListener("click",close);
    modal.addEventListener("click",event=>{if(event.target===modal)close();});
    modal.querySelectorAll(".enemy-condition-choice").forEach(button=>button.addEventListener("click",()=>{
        const definition=ENEMY_CONDITION_CATALOG.find(item=>item.id===button.dataset.condition);if(!definition)return;
        if(["protetor","protegido"].includes(definition.id)){close();chooseProtection(enemy,"enemy",definition.id);return;}
        const liveEnemy=addConditionToEnemy(enemy,definition);if(!liveEnemy)return;
        saveTableCampaign();renderCombatPositions();close();openEnemyControlSheet(liveEnemy,position);
    }));
}
function latestSuccessfulStrongAttack(enemy){const id=String(enemy.enemyId||enemy.id),name=String(enemy.name||"").toLowerCase();return[...(currentTableCampaign?.chatMessages||[])].reverse().find(message=>{const sameEnemy=String(message.enemyInstanceId||message.attackApplication?.attackerEnemyId||"")===id||String(message.label||"").toLowerCase().includes(name),strong=message.attackVariant==="strong"||normalizeEnemyAbilityId(message.attackName)==="ataque-forte";return sameEnemy&&strong&&message.attackApplication?.hit===true&&message.attackApplication?.targetCharacterId&&message.mordidaFerozUsed!==true;})||null;}
function latestSuccessfulEnemyAttack(enemy){const id=String(enemy.enemyId||enemy.id);return[...(currentTableCampaign?.chatMessages||[])].reverse().find(message=>String(message.enemyInstanceId||message.attackApplication?.attackerEnemyId||"")===id&&message.attackApplication?.hit===true&&message.attackApplication?.targetCharacterId)||null;}
function enemyAbilityAvailability(enemy,id){const state=enemyAbilityState(enemy),round=enemyCombatRound(),pa=enemyCurrentActionPoints(enemy),nexo=Math.max(0,Number(enemy.nexo)||0);if(id==="investida")return{enabled:state.investidaMovedRound===round&&state.investidaUsedRound!==round&&!state.investidaArmed,label:state.investidaArmed?"Preparada":"Usar"};if(id==="mordida-feroz"){const last=Number(state.mordidaLastUsedRound);return{enabled:Boolean(latestSuccessfulStrongAttack(enemy))&&(!Number.isFinite(last)||round-last>=2),label:"Usar"};}if(id==="esquiva-maior"){const limit=Math.max(0,Number(enemy.corpo)||0),used=Math.max(0,Number(state.esquivaMaiorSceneUses)||0);return{enabled:state.esquivaMaiorUsedRound!==round&&used<limit&&!state.esquivaMaiorArmed,label:state.esquivaMaiorArmed?"Preparada":"Preparar"};}if(id==="cronos")return{enabled:!state.cronosUsedScene,label:"Usar"};if(id==="invocador")return{enabled:pa>=2&&(Number(state.invocadorUses)||0)<nexo,label:"Invocar • 2 PA"};if(id==="possessao")return{enabled:pa>=1&&(Number(state.possessaoUses)||0)<nexo,label:"Escolher morto • 1 PA"};if(id==="agarrao-necrotico"){const last=Number(state.agarraoLastRound);return{enabled:!Number.isFinite(last)||round-last>=2,label:"Escolher alvo"};}if(id==="atrair"){const last=Number(state.atrairLastRound);return{enabled:!Number.isFinite(last)||round-last>=2,label:"Escolher alvo"};}if(id==="ilusorio")return{enabled:state.ilusorioUsedRound!==round,label:"Escolher alvo"};if(id==="devorador-de-condicoes"){const used=Math.max(0,Number(state.devoradorUses)||0),limit=Math.max(0,Number(enemy.corpo)||0);return{enabled:used<limit&&(enemy.conditions||[]).length>0,label:"Devorar condição"};}if(id==="conjurador")return{enabled:true,label:"Abrir grimório"};return{enabled:false,label:"Passiva"};}
const baseEnemyAbilityAvailability=enemyAbilityAvailability;
enemyAbilityAvailability=function(enemy,id){if(id==="travar"){const state=enemyAbilityState(enemy),round=enemyCombatRound(),used=Math.max(0,Number(state.travarSceneUses)||0),limit=Math.max(0,Number(enemy.foco)||0);return{enabled:state.travarUsedRound!==round&&used<limit,label:"Escolher alvo"}}return baseEnemyAbilityAvailability(enemy,id)};
function renderEnemyAbilityCards(enemy){const abilities=hydrateEnemyAbilities(enemy);if(!abilities.length)return"<p>Nenhuma habilidade.</p>";return abilities.map(ability=>{const id=normalizeEnemyAbilityId(ability.id||ability.name),availability=enemyAbilityAvailability(enemy,id),state=enemyAbilityState(enemy);let status="";if(id==="investida"&&state.investidaArmed)status="Próximo dano recebe +1 dado.";if(["mordida-feroz","agarrao-necrotico","atrair"].includes(id))status="Recarga: 2 rodadas.";if(id==="esquiva-maior")status=`Usos na cena: ${Number(state.esquivaMaiorSceneUses)||0}/${Math.max(0,Number(enemy.corpo)||0)}.`;if(id==="invocador")status=`Usos: ${Number(state.invocadorUses)||0}/${Math.max(0,Number(enemy.nexo)||0)}.`;if(id==="possessao")status=`Usos: ${Number(state.possessaoUses)||0}/${Math.max(0,Number(enemy.nexo)||0)}.`;if(id==="devorador-de-condicoes")status=`Usos: ${Number(state.devoradorUses)||0}/${Math.max(0,Number(enemy.corpo)||0)}.`;const active=["investida","mordida-feroz","esquiva-maior","cronos","invocador","possessao","agarrao-necrotico","atrair","ilusorio","devorador-de-condicoes","conjurador"].includes(id);return`<div class="table-panel-card"><h3>${escapeTableHTML(ability.name||"Habilidade")}</h3><p>${escapeTableHTML(ability.description||"")}</p>${status?`<p><strong>${escapeTableHTML(status)}</strong></p>`:""}${active?`<button type="button" class="primary-button enemy-use-ability" data-ability="${id}" ${availability.enabled?"":"disabled"}>${escapeTableHTML(availability.label)}</button>`:""}</div>`;}).join("");}
const baseRenderEnemyAbilityCards=renderEnemyAbilityCards;
renderEnemyAbilityCards=function(enemy){let html=baseRenderEnemyAbilityCards(enemy),state=enemyAbilityState(enemy),focus=Math.max(0,Number(enemy.foco)||0);html=html.replace(/(<h3>Travar<\/h3><p>.*?<\/p>)(<\/div>)/,`$1<p><strong>Usos na cena: ${Number(state.travarSceneUses)||0}/${focus}.</strong></p><button type="button" class="primary-button enemy-use-ability" data-ability="travar" ${enemyAbilityAvailability(enemy,"travar").enabled?"":"disabled"}>${enemyAbilityAvailability(enemy,"travar").label}</button>$2`);html=html.replace(/(<h3>Fantasmagórico<\/h3><p>.*?<\/p>)(<\/div>)/,`$1<p><strong>Usos na cena: ${Number(state.fantasmagoricoSceneUses)||0}/${focus}.</strong></p>$2`);return html};
function rollCharacterManobra(character){const skills=Array.isArray(character?.skills)?character.skills:[],skill=skills.find(item=>normalizeEnemyAbilityId(item.id||item.name)==="manobra")||{},training=String(skill.training||skill.treino||"0"),attributeValue=Number(character?.attributes?.corpo??character?.attributes?.for??0)||0,bonus=Number(skill.bonus)||0,penalty=Math.abs(Number(skill.penalty??skill.penalidade)||0),result=rollCharacterTrainedTest(training,attributeValue+bonus-penalty);return{formula:result?.formula||"",result};}
function rollCharacterVontade(character){const skills=Array.isArray(character?.skills)?character.skills:[],skill=skills.find(item=>normalizeEnemyAbilityId(item.id||item.name)==="vontade")||{},training=String(skill.training||skill.treino||"0"),attributeValue=Number(character?.attributes?.foco??character?.attributes?.pre??0)||0,bonus=Number(skill.bonus)||0,penalty=Math.abs(Number(skill.penalty??skill.penalidade)||0),result=rollCharacterTrainedTest(training,attributeValue+bonus-penalty);return{formula:result?.formula||"",result};}
function enemyLibrary(){try{return JSON.parse(localStorage.getItem("ordem_threats")||"[]")||[];}catch{return[];}}
function isDeadAbilityTarget(character){if(!character)return false;const conditions=Array.isArray(character.conditions)?character.conditions:[];return Number(character.status?.pvAtual??character.pvAtual??1)<=0||conditions.some(condition=>["morto","morrendo"].includes(normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)));}
function cancelEnemyAbilityTargetSelection(){pendingEnemyAbilityTarget=null;document.querySelector(".table-play-area")?.classList.remove("selecting-attack-target");document.querySelectorAll(".attack-target-selectable").forEach(element=>element.classList.remove("attack-target-selectable"));document.querySelector(".attack-selection-notice")?.remove();}
function startEnemyAbilityTargetSelection(enemy,id,position){pendingEnemyAbilityTarget={enemyId:enemy.enemyId||enemy.id,id,position};closeCurrentPanel();document.querySelector(".table-play-area")?.classList.add("selecting-attack-target");markAttackTargets();const notices={possessao:"Selecione no mapa um personagem morto.",atrair:"Selecione o alvo de Atrair.",travar:"Selecione o alvo de Travar.",ilusorio:"Selecione o alvo de Ilusório."};addLocalAttackNotice(notices[id]||"Selecione no mapa o alvo do Agarrão Necrótico.");}
function resolveEnemyAbilityTarget(type,entity){const pending=pendingEnemyAbilityTarget;if(!pending)return;if(type!=="player"){addSystemChatMessage("Essa habilidade precisa escolher um jogador como alvo.");return;}refreshCurrentTableCampaign();const enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(pending.enemyId)),target=getLiveCharacter(entity.characterId||entity.id);if(!enemy||!target){cancelEnemyAbilityTargetSelection();return;}if(pending.id==="possessao"){if(!isDeadAbilityTarget(target)){addSystemChatMessage(`${target.name||"O alvo"} ainda não morreu.`);return;}if(!spendEnemyActionPoints(enemy,1))return;const state=enemyAbilityState(enemy);state.possessaoUses=(Number(state.possessaoUses)||0)+1;saveTableCampaign();cancelEnemyAbilityTargetSelection();addSystemChatMessage(`${enemy.name} usou Possessão em ${target.name}. O mestre pode adicionar o Morto-vivo manualmente à mesa.`);openEnemyControlSheet(enemy,pending.position);return;}if(pending.id==="agarrao-necrotico"){const enemyRoll=rollEnemyTrainedTest(enemy,"Manobra"),playerRoll=rollCharacterManobra(target);if(!enemyRoll||!playerRoll.result)return;const state=enemyAbilityState(enemy);state.agarraoLastRound=enemyCombatRound();saveTableCampaign();cancelEnemyAbilityTargetSelection();addRollChatMessage(`Agarrão Necrótico • ${enemy.name}`,enemyRoll.formula,enemyRoll.total,enemyRollDetail(enemyRoll));addRollChatMessage(`Resistência de Manobra • ${target.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));if(enemyRoll.total>=playerRoll.result.total){target.conditions=Array.isArray(target.conditions)?target.conditions:[];target.conditions=target.conditions.filter(condition=>!(normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="paralisia"&&condition.source==="agarrao-necrotico"));target.conditions.push({id:"paralisia",name:"Paralisia",description:`Preso pelo Agarrão Necrótico de ${enemy.name}.`,source:"agarrao-necrotico",escapeEnemyId:enemy.enemyId||enemy.id});saveDamagedCharacter(target);addSystemChatMessage(`${target.name} recebeu Paralisia pelo Agarrão Necrótico.`);}else addSystemChatMessage(`${target.name} venceu a disputa e escapou do Agarrão Necrótico.`);openEnemyControlSheet(enemy,pending.position);}}
function resolveEnemyAbilityTargetRouter(type,entity){
    const pending=pendingEnemyAbilityTarget;if(!pending||!["atrair","travar","ilusorio"].includes(pending.id)){resolveEnemyAbilityTarget(type,entity);return;}if(type!=="player"){addSystemChatMessage("Essa habilidade precisa escolher um jogador como alvo.");return;}
    refreshCurrentTableCampaign();const enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(pending.enemyId)),target=getLiveCharacter(entity.characterId||entity.id);if(!enemy||!target){cancelEnemyAbilityTargetSelection();return;}const state=enemyAbilityState(enemy),position=pending.position;
    if(pending.id==="ilusorio"){currentTableCampaign.combat=currentTableCampaign.combat||{};currentTableCampaign.combat.illusoryPenalties=currentTableCampaign.combat.illusoryPenalties||{};currentTableCampaign.combat.illusoryPenalties[target.id]={penalty:Math.max(0,Number(enemy.nexo)||0),enemyId:enemy.enemyId||enemy.id,enemyName:enemy.name,round:enemyCombatRound()};state.ilusorioUsedRound=enemyCombatRound();saveTableCampaign();cancelEnemyAbilityTargetSelection();addSystemChatMessage(`${enemy.name} usou Ilusório em ${target.name}. O próximo ataque terá -${Math.max(0,Number(enemy.nexo)||0)}.`);openEnemyControlSheet(enemy,position);return;}
    if(pending.id==="travar"){const enemyRoll=rollEnemyTrainedTest(enemy,"Vontade"),playerRoll=rollCharacterVontade(target);if(!enemyRoll||!playerRoll.result)return;state.travarUsedRound=enemyCombatRound();state.travarSceneUses=(Number(state.travarSceneUses)||0)+1;cancelEnemyAbilityTargetSelection();addRollChatMessage(`Travar • ${enemy.name}`,enemyRoll.formula,enemyRoll.total,enemyRollDetail(enemyRoll));addRollChatMessage(`Resistência de Vontade • ${target.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));if(enemyRoll.total>=playerRoll.result.total){target.conditions=Array.isArray(target.conditions)?target.conditions:[];target.conditions=target.conditions.filter(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)!=="paralisia");target.conditions.push({id:"paralisia",name:"Paralisia",description:`Travado por ${enemy.name}.`,source:"travar",escapeEnemyId:enemy.enemyId||enemy.id});saveDamagedCharacter(target);addSystemChatMessage(`${enemy.name} venceu Travar. ${target.name} recebeu Paralisia.`);}else addSystemChatMessage(`${target.name} resistiu a Travar.`);saveTableCampaign();openEnemyControlSheet(enemy,position);return;}
    const enemyRoll=rollEnemyTrainedTest(enemy,"Vontade"),playerRoll=rollCharacterVontade(target);if(!enemyRoll||!playerRoll.result)return;state.atrairLastRound=enemyCombatRound();cancelEnemyAbilityTargetSelection();addRollChatMessage(`Atrair • ${enemy.name}`,enemyRoll.formula,enemyRoll.total,enemyRollDetail(enemyRoll));addRollChatMessage(`Resistência de Vontade • ${target.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));if(enemyRoll.total>=playerRoll.result.total){const player=(currentTableCampaign.players||[]).find(item=>item.characterId===target.id);if(player){const old=player.position,occupant=(currentTableCampaign.players||[]).find(item=>item!==player&&Number(item.position)===1);if(occupant)occupant.position=old;player.position=1;}addSystemChatMessage(`${enemy.name} venceu Atrair. ${target.name} avançou até a posição 1.`);}else addSystemChatMessage(`${target.name} resistiu a Atrair.`);saveTableCampaign();renderCombatPositions();openEnemyControlSheet(enemy,position);
}
function openDevourCondition(enemy,position){const conditions=Array.isArray(enemy.conditions)?enemy.conditions:[];if(!conditions.length)return;openTablePanel("HABILIDADE",`Devorador de Condições • ${enemy.name}`,`<div class="table-panel-list">${conditions.map((condition,index)=>`<button type="button" class="table-panel-card enemy-devour-condition" data-index="${index}" style="width:100%;text-align:left"><h3>${escapeTableHTML(typeof condition==="string"?condition:condition.name||"Condição")}</h3><p>Remover e recuperar 1d10 PV.</p></button>`).join("")}</div>`);document.querySelectorAll(".enemy-devour-condition").forEach(button=>button.addEventListener("click",()=>{refreshCurrentTableCampaign();const live=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id))||enemy;if(!enemyAbilityAvailability(live,"devorador-de-condicoes").enabled)return;const index=Number(button.dataset.index),removed=(live.conditions||[]).splice(index,1)[0],state=enemyAbilityState(live),roll=rollDiceExpression("1d10");state.devoradorUses=(Number(state.devoradorUses)||0)+1;saveTableCampaign();if(roll){addRollChatMessage(`Devorador de Condições • ${live.name}`,"1d10",roll.total,enemyRollDetail(roll));healEnemy(live,roll.total,"Devorador de Condições");}addSystemChatMessage(`${live.name} devorou ${typeof removed==="string"?removed:removed?.name||"uma condição"}.`);openEnemyControlSheet(live,position);}));}
function useNewEnemyAbility(enemy,id,position){if(!["atrair","travar","ilusorio","devorador-de-condicoes"].includes(id))return false;refreshCurrentTableCampaign();const live=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id))||enemy;if(!enemyAbilityAvailability(live,id).enabled)return true;if(id==="devorador-de-condicoes"){openDevourCondition(live,position);return true;}startEnemyAbilityTargetSelection(live,id,position);return true;}
function openEnemySummonSelector(enemy,position){const summons=enemyLibrary().filter(item=>item.type==="creature"&&Number(item.na)<=5&&String(item.id)!==String(enemy.templateId||enemy.id));if(!summons.length){addSystemChatMessage("Não existe uma criatura de até NV 5 disponível para Invocador.");return;}openTablePanel("HABILIDADE","Invocador",`<div class="table-panel-list">${summons.map(item=>`<button type="button" class="table-panel-card enemy-summon-choice" data-enemy-id="${escapeTableHTML(item.id)}" style="width:100%;text-align:left;cursor:pointer"><h3>${escapeTableHTML(item.name||"Criatura")}</h3><p>NV ${Number(item.na)||0} • ${escapeTableHTML(item.element||"Sem elemento")}</p></button>`).join("")}</div>`);document.querySelectorAll(".enemy-summon-choice").forEach(button=>button.addEventListener("click",()=>{refreshCurrentTableCampaign();const live=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id));if(!live||!enemyAbilityAvailability(live,"invocador").enabled||!spendEnemyActionPoints(live,2))return;const state=enemyAbilityState(live);state.invocadorUses=(Number(state.invocadorUses)||0)+1;saveTableCampaign();const summon=enemyLibrary().find(item=>String(item.id)===String(button.dataset.enemyId));if(!summon)return;startEnemyPlacement(summon.id);addSystemChatMessage(`${live.name} usou Invocador. Escolha a posição de ${summon.name}.`);}));}
function openEnemyGrimoire(enemy){const reason=ritualBlock(enemy);if(reason)return showRitualBlock(reason);const grimoire=Array.isArray(enemy.grimoire)?enemy.grimoire:[];openTablePanel("PARANORMAL",`Grimório • ${enemy.name||"Ameaça"}`,grimoire.length?`<div class="table-panel-list">${grimoire.map((ritual,index)=>`<div class="table-panel-card"><h3>${escapeTableHTML(ritual.name||"Ritual")}</h3>${ritual.element?`<p>Elemento: ${escapeTableHTML(ritual.element)}</p>`:""}${ritual.description?`<p>${escapeTableHTML(ritual.description)}</p>`:""}<button type="button" class="primary-button enemy-cast-ritual" data-index="${index}">Conjurar</button></div>`).join("")}</div>`:`<div class="editor-empty-state"><span>✦</span><p>Nenhum ritual foi adicionado ao grimório desta ameaça.</p></div>`);document.querySelectorAll(".enemy-cast-ritual").forEach(button=>button.addEventListener("click",()=>{const ritual=grimoire[Number(button.dataset.index)];if(!ritual)return;const raw=ritual.damage||ritual.formula||ritual.roll||"",formula=String(raw).replace(/Corpo/gi,Number(enemy.corpo)||0).replace(/Foco/gi,Number(enemy.foco)||0).replace(/Nexo/gi,Number(enemy.nexo)||0),result=formula?rollDiceExpression(formula):null;if(result)addRollChatMessage(`Ritual • ${ritual.name||"Ritual"} • ${enemy.name}`,formula,result.total,enemyRollDetail(result),{rollKind:"ritual-damage",isRitual:true,element:ritual.element,enemyInstanceId:enemy.enemyId||enemy.id,applied:false});else addSystemChatMessage(`${enemy.name} conjurou ${ritual.name||"um ritual"}.`);}));}
function useEnemyAbility(enemy,id,position){refreshCurrentTableCampaign();const liveEnemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id))||enemy,state=enemyAbilityState(liveEnemy),round=enemyCombatRound(),availability=enemyAbilityAvailability(liveEnemy,id);if(!availability.enabled)return;if(id==="cronos"){liveEnemy.status=liveEnemy.status||{};liveEnemy.status.paAtual=enemyCurrentActionPoints(liveEnemy)+3;liveEnemy.paAtual=liveEnemy.status.paAtual;state.cronosUsedScene=true;saveTableCampaign();addSystemChatMessage(`${liveEnemy.name} usou Cronos e recebeu +3 PA nesta rodada.`);openEnemyControlSheet(liveEnemy,position);return;}if(id==="invocador"){if(!spendEnemyActionPoints(liveEnemy,2))return;state.invocadorUses=(Number(state.invocadorUses)||0)+1;saveTableCampaign();addSystemChatMessage(`${liveEnemy.name} usou Invocador. O mestre pode adicionar a criatura manualmente à mesa.`);openEnemyControlSheet(liveEnemy,position);return;}if(id==="possessao"||id==="agarrao-necrotico"){startEnemyAbilityTargetSelection(liveEnemy,id,position);return;}if(id==="conjurador"){openEnemyGrimoire(liveEnemy);return;}if(id==="investida"){state.investidaArmed=true;state.investidaUsedRound=round;saveTableCampaign();addSystemChatMessage(`${liveEnemy.name} preparou Investida. O próximo dano recebe +1 dado.`);openEnemyControlSheet((currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(liveEnemy.enemyId||liveEnemy.id))||liveEnemy,position);return;}if(id==="esquiva-maior"){state.esquivaMaiorArmed=true;saveTableCampaign();addSystemChatMessage(`${liveEnemy.name} preparou Esquiva Maior. Ela será ativada somente se a criatura escolher Esquivar como reação.`);openEnemyControlSheet((currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(liveEnemy.enemyId||liveEnemy.id))||liveEnemy,position);return;}if(id==="mordida-feroz"){const message=latestSuccessfulStrongAttack(liveEnemy),target=message?.attackApplication?.targetCharacterId?getLiveCharacter(message.attackApplication.targetCharacterId):null;if(!message||!target)return;const enemyResult=rollEnemyTrainedTest(liveEnemy,"Manobra"),playerRoll=rollCharacterManobra(target);if(!enemyResult||!playerRoll.result)return;state.mordidaLastUsedRound=round;message.mordidaFerozUsed=true;saveTableCampaign();addRollChatMessage(`Mordida Feroz • ${liveEnemy.name}`,enemyResult.formula,enemyResult.total,enemyRollDetail(enemyResult));addRollChatMessage(`Resistência de Manobra • ${target.name}`,playerRoll.formula,playerRoll.result.total,enemyRollDetail(playerRoll.result));if(enemyResult.total>=playerRoll.result.total){target.conditions=Array.isArray(target.conditions)?target.conditions:[];target.conditions=target.conditions.filter(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)!=="caido");target.conditions.push({id:"caido",name:"Caído",description:`Derrubado por ${liveEnemy.name}. Use Testar Manobra para se levantar.`,source:"mordida-feroz",escapeEnemyId:liveEnemy.enemyId||liveEnemy.id});saveDamagedCharacter(target);addSystemChatMessage(`${liveEnemy.name} venceu a disputa de Manobra. ${target.name} recebeu Caído.`);}else addSystemChatMessage(`${target.name} venceu a disputa de Manobra e resistiu à Mordida Feroz.`);openEnemyControlSheet((currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(liveEnemy.enemyId||liveEnemy.id))||liveEnemy,position);}}
function npcRound(){return Math.max(0,Number(currentTableCampaign?.combat?.round)||0);}
function npcAssistMap(){currentTableCampaign.combat=currentTableCampaign.combat||{};currentTableCampaign.combat.npcAssists=currentTableCampaign.combat.npcAssists||{};return currentTableCampaign.combat.npcAssists;}
function npcUsedThisRound(npc){return Number(npc?.helpState?.usedRound)===npcRound();}
function markNpcUsed(npc,action){npc.helpState=npc.helpState||{};npc.helpState.usedRound=npcRound();npc.helpState.action=action;npc.helpState.usedAt=Date.now();saveTableCampaign();if(action==="npc-attack"){const level=Math.max(1,Math.min(3,Number(npc.npcLevel)||1)),extra=npc.helpState.critical?2:0,formula=`${level+extra}d8+${level*2}`;setTimeout(()=>{const result=rollDiceExpression(formula);if(result)addRollChatMessage(`Dano • ${npc.name}${extra?" • CRÍTICO":""}`,formula,result.total,enemyRollDetail(result),{rollKind:"damage",npcInstanceId:npc.npcId||npc.id,applied:false});},0);}}
function npcRoleLabel(role){return({combat:"Combate",support:"Suporte",investigative:"Investigativo"})[role]||"Aliado";}
function openNpcControlSheet(npc,position){refreshCurrentTableCampaign();npc=(currentTableCampaign.npcs||[]).find(item=>String(item.npcId||item.id)===String(npc.npcId||npc.id))||npc;const level=Math.max(1,Math.min(3,Number(npc.npcLevel)||1)),used=npcUsedThisRound(npc),hp=Math.max(0,Number(npc.status?.pvAtual??npc.pv)||0),max=level*25,player=currentTableCharacter;let actions="";if(currentTableRole==="player"&&player&&!used){if(npc.npcRole==="combat")actions=`<button class="primary-button npc-help-action" data-action="joint">Ataque em conjunto</button><button class="secondary-button npc-help-action" data-action="protect">Proteção</button>`;else if(npc.npcRole==="support")actions=`<button class="primary-button npc-help-action" data-action="heal">Curar 2d8 + 4</button><button class="secondary-button npc-help-action" data-action="condition">Retirar condição</button>`;else actions=`<button class="primary-button npc-help-action" data-action="test">+3 no próximo teste</button><button class="secondary-button npc-help-action" data-action="analysis">Análise</button>`;}if(currentTableRole==="master"&&!used)actions=`<button class="primary-button npc-help-action" data-action="npc-attack">Rolar ataque</button><button class="secondary-button npc-help-action" data-action="npc-damage">Rolar dano</button>`;openTablePanel("NPC ALIADO",npc.name||"NPC",`<div class="table-panel-card"><h3>${escapeTableHTML(npc.name||"NPC")}</h3><p>${npcRoleLabel(npc.npcRole)} • Nível ${level}</p><p>PV: <strong>${currentTableRole==="player"?"?/?":hp+"/"+max}</strong></p><p>${used?"Ação desta rodada já utilizada.":"Disponível: 1 ajuda ou ação nesta rodada."}</p></div><div style="display:grid;gap:8px">${actions||""}</div>${currentTableRole==="master"?`<button id="npcRemoveControl" class="secondary-button" style="width:100%;margin-top:12px">Remover dos Aliados</button>`:""}`);document.querySelectorAll(".npc-help-action").forEach(button=>button.addEventListener("click",()=>useNpcAction(npc,button.dataset.action,position)));document.getElementById("npcRemoveControl")?.addEventListener("click",()=>{currentTableCampaign.npcs=(currentTableCampaign.npcs||[]).filter(item=>String(item.npcId||item.id)!==String(npc.npcId||npc.id));saveTableCampaign();closeCurrentPanel();renderCombatPositions()});}
function useNpcAction(npc,action,position){refreshCurrentTableCampaign();npc=(currentTableCampaign.npcs||[]).find(item=>String(item.npcId||item.id)===String(npc.npcId||npc.id))||npc;if(npcUsedThisRound(npc))return;const character=currentTableCharacter,assists=npcAssistMap();if(action==="joint"&&character){assists[character.id]={...(assists[character.id]||{}),attackBonus:3,damageDice:1,round:npcRound(),sourceNpc:npc.name};markNpcUsed(npc,action);addSystemChatMessage(`${npc.name} ajudará ${character.name}: +3 no próximo ataque e +1 dado no dano principal.`);}else if(action==="protect"&&character){assists[character.id]={...(assists[character.id]||{}),defenseBonus:4,rdBonus:3,round:npcRound(),sourceNpc:npc.name};markNpcUsed(npc,action);addSystemChatMessage(`${npc.name} protegeu ${character.name}: +4 Defesa e +3 RD até o próximo turno.`);}else if(action==="heal"&&character){const result=rollDiceExpression("2d8+4");character.status=character.status||{};const max=Math.max(0,Number(character.status.pvMax)||0),before=Math.max(0,Number(character.status.pvAtual)||0);character.status.pvAtual=Math.min(max,before+(Number(result?.total)||0));saveDamagedCharacter(character);markNpcUsed(npc,action);addRollChatMessage(`Cura de ${npc.name} • ${character.name}`,"2d8+4",result?.total||0,enemyRollDetail(result||{}));}else if(action==="condition"&&character){const conditions=Array.isArray(character.conditions)?character.conditions:[];if(!conditions.length){addSystemChatMessage(`${character.name} não possui condições para remover.`);return;}openTablePanel("AJUDA",`Remover condição • ${npc.name}`,`<div class="table-panel-list">${conditions.map((condition,index)=>`<button class="table-panel-card npc-condition-choice" data-index="${index}"><h3>${escapeTableHTML(typeof condition==="string"?condition:condition.name||"Condição")}</h3></button>`).join("")}</div>`);document.querySelectorAll(".npc-condition-choice").forEach(button=>button.addEventListener("click",()=>{character.conditions.splice(Number(button.dataset.index),1);saveDamagedCharacter(character);markNpcUsed(npc,"condition");addSystemChatMessage(`${npc.name} removeu uma condição de ${character.name}.`);openNpcControlSheet(npc,position)}));return;}else if(action==="test"&&character){assists[character.id]={...(assists[character.id]||{}),testBonus:3,round:npcRound(),sourceNpc:npc.name};markNpcUsed(npc,action);addSystemChatMessage(`${npc.name} concedeu +3 no próximo teste de ${character.name}.`);}else if(action==="analysis"&&character){markNpcUsed(npc,action);addSystemChatMessage(`${character.name} solicitou uma Análise de ${npc.name}. O mestre deve revelar uma habilidade, atributo, PV ou outra informação da criatura.`);}else if(action==="npc-attack"){const level=Math.max(1,Math.min(3,Number(npc.npcLevel)||1)),training=[0,"1d4","1d8","1d12"][level],result=rollCharacterTrainedTest(training,level*2);if(!result)return;npc.helpState=npc.helpState||{};npc.helpState.critical=result.critical;markNpcUsed(npc,action);addRollChatMessage(`Ataque • ${npc.name}${result.critical?" • CRÍTICO":""}`,result.formula,result.total,enemyRollDetail(result),{rollKind:"attack",npcInstanceId:npc.npcId||npc.id,applied:false});}else if(action==="npc-damage"){const level=Math.max(1,Math.min(3,Number(npc.npcLevel)||1)),extra=npc.helpState?.critical?2:0,formula=`${level+extra}d8+${level*2}`,result=rollDiceExpression(formula);if(!result)return;npc.helpState.critical=false;markNpcUsed(npc,action);addRollChatMessage(`Dano • ${npc.name}${extra?" • CRÍTICO":""}`,formula,result.total,enemyRollDetail(result),{rollKind:"damage",npcInstanceId:npc.npcId||npc.id,applied:false});}openNpcControlSheet(npc,position);}

function openEnemyControlSheet(enemy,position){
    const requestedEnemyId=enemy?.enemyId||enemy?.id;
    refreshCurrentTableCampaign();
    enemy=hydrateEnemyMedia((currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(requestedEnemyId))||enemy);
    if(enemyHasAbility(enemy,"ferocidade")&&!enemy.ferocityApplied){enemy.basicAttack=addEnemyDamageDice(enemy.basicAttack,1);enemy.strongAttack=addEnemyDamageDice(enemy.strongAttack,1);enemy.ferocityApplied=true;saveTableCampaign();}
    if((enemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado"))triggerEnemyMetamorphosis(enemy);
    const skills=enemy.skills&&typeof enemy.skills==="object"?enemy.skills:{};
    const hp=Number(enemy.status?.pvAtual ?? enemy.pv ?? 0),max=Number(enemy.status?.pvMax ?? enemy.pv ?? 0),conditions=Array.isArray(enemy.conditions)?enemy.conditions:[];
    const enemyLifeMode=enemy.lifeMode==="body"?"body":"classic";
    const enemyClassicHTML=enemyLifeMode==="classic"?`<div class="table-panel-card"><h3>PV</h3><div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end"><label>Atual<input id="enemyHpCurrent" type="number" value="${hp}"></label><label>Máximo<input id="enemyHpMax" type="number" value="${max}"></label><button id="enemySaveHp" class="primary-button">Aplicar</button></div></div>`:"";
    const enemyBodyHTML=enemyLifeMode==="body"?`<div class="table-panel-card"><h3>Partes do Corpo</h3><div class="table-panel-list">${bodyDamageParts(enemy,"enemy").map(part=>`<div class="table-panel-item"><strong>${escapeTableHTML(part.label)}</strong><span>${part.current}/${Number(enemy.bodyMaximums?.[part.id])||part.current}</span></div>`).join("")}</div></div>`:"";
    const skillEntries=Array.isArray(skills)?skills.map(item=>[item.name||item.id,enemySkillData(enemy,item.name||item.id).rank]):Object.entries(skills).map(([name])=>[name,enemySkillData(enemy,name).rank]);
    const skillButtons=skillEntries.filter(([,rank])=>rank>0).map(([name,rank])=>`<button type="button" class="secondary-button enemy-skill-roll" data-skill="${escapeTableHTML(name)}">${escapeTableHTML(name)} • ${enemyTrainingDie(rank)}</button>`).join("");
    const conditionList=conditions.length?conditions.map((condition,index)=>{const value=typeof condition==="string"?{name:condition}:condition;return`<div class="table-panel-card" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center"><span>${escapeTableHTML(value.icon||"○")} ${escapeTableHTML(value.name||"Condição")}${Number(value.stacks)>1?` ×${Number(value.stacks)}`:""}</span><button type="button" class="secondary-button enemy-condition-remove" data-index="${index}" ${value.locked?"disabled":""}>${value.locked?"Vinculada":"Remover"}</button></div>`}).join(""):"<p>Nenhuma condição ativa.</p>";
    const hasActionPoint=enemyCurrentActionPoints(enemy)>=1;
    const attackCard=(kind,title,damage)=>`<div class="table-panel-card"><h3>${title}</h3><p>Dano: ${escapeTableHTML(damage||"—")}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button type="button" class="primary-button enemy-quick-attack" data-attack="${kind}" data-roll="attack" ${hasActionPoint?"":"disabled"}>Acertar • 1 PA</button><button type="button" class="secondary-button enemy-quick-attack" data-attack="${kind}" data-roll="damage">Dano</button></div></div>`;
    const isWounded=conditions.some(condition=>String(typeof condition==="string"?condition:condition.id||condition.name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()==="machucado"),currentPhoto=(isWounded?enemy.woundedPhoto:"")||enemy.photo||"";
    openTablePanel("AMEAÇA",enemy.name||"Criatura",`
      <div class="table-panel-card enemy-control-sheet"><div style="display:flex;gap:14px;align-items:center">${currentPhoto?`<img src="${currentPhoto}" alt="" style="width:82px;height:82px;object-fit:cover;border-radius:18px">`:"<div style='font-size:42px'>👹</div>"}<div><h3>${escapeTableHTML(enemy.name||"Criatura")}</h3><p>${escapeTableHTML(enemy.element||"")} • NA ${Number(enemy.na)||0} • Tamanho ${Math.max(1,Number(enemy.size)||1)}</p></div></div></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"><div class="table-panel-card"><span>DEFESA</span><h3>${Number(enemy.defense)||0}</h3></div><div class="table-panel-card"><span>RD</span><h3>${Number(enemy.rd)||0}</h3></div><div class="table-panel-card"><span>PA</span><h3>${enemy.status?.paAtual ?? enemy.paAtual ?? enemy.pa ?? 0}/${enemy.status?.paMax ?? enemy.paMax ?? enemy.pa ?? 0}</h3></div></div>
      <div class="table-panel-card"><h3>Sistema de vida</h3><p>${enemyLifeMode==="body"?"Partes do Corpo":"PV Clássico"}</p><button id="enemyToggleLifeMode" type="button" class="secondary-button">Usar ${enemyLifeMode==="body"?"PV clássico":"sistema de membros"}</button></div>
      ${enemyClassicHTML}
      ${enemyBodyHTML}
      <div><h3 style="margin-bottom:8px">Ataques rápidos</h3>${attackCard("basic","Ataque básico",enemy.basicAttack)}${attackCard("strong","Ataque forte",enemy.strongAttack)}</div>
      <div class="table-panel-card"><h3>Perícias</h3><div style="display:grid;gap:8px">${skillButtons||"<p>Nenhuma perícia treinada.</p>"}</div></div>
      <div><h3 style="margin-bottom:8px">Habilidades</h3>${renderEnemyAbilityCards(enemy)}</div>
      <div class="table-panel-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>Condições</h3><button id="enemyAddCondition" type="button" class="primary-button" aria-label="Adicionar condição" style="width:42px;padding:0">＋</button></div><div style="display:grid;gap:8px;margin-top:10px">${conditionList}</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button id="enemyMoveFromSheet" class="secondary-button">Mover</button><button id="enemyRemoveFromSheet" class="secondary-button">Remover da mesa</button></div>`);
    document.getElementById("enemySaveHp")?.addEventListener("click",()=>{enemy.status=enemy.status||{};enemy.status.pvAtual=Math.max(0,Number(document.getElementById("enemyHpCurrent")?.value)||0);enemy.status.pvMax=Math.max(0,Number(document.getElementById("enemyHpMax")?.value)||0);saveTableCampaign();openEnemyControlSheet(enemy,position)});
    document.getElementById("enemyToggleLifeMode")?.addEventListener("click",()=>{if(enemy.lifeMode==="body")enemy.lifeMode="classic";else initializeEnemyBody(enemy);saveTableCampaign();openEnemyControlSheet(enemy,position)});
    document.querySelectorAll(".enemy-quick-attack").forEach(button=>button.addEventListener("click",()=>{refreshCurrentTableCampaign();const liveEnemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemy.enemyId||enemy.id))||enemy,attackName=button.dataset.attack==="strong"?"Ataque forte":"Ataque básico",enemyInstanceId=liveEnemy.enemyId||liveEnemy.id,attackVariant=button.dataset.attack,secondPhase=enemyHasAbility(liveEnemy,"segunda-fase")&&(liveEnemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado");if(button.dataset.roll==="attack"){if(!spendEnemyActionPoints(liveEnemy,1)){addSystemChatMessage(`${liveEnemy.name||"A criatura"} não possui PA suficiente para atacar.`);openEnemyControlSheet(liveEnemy,position);return;}rollEnemySkill(liveEnemy,"Luta",{label:`Ataque • ${attackName} • ${liveEnemy.name||"Criatura"}`,rollKind:"attack",attackName,enemyInstanceId,attackVariant,flatBonus:secondPhase?3:0,applied:false});openEnemyControlSheet(liveEnemy,position);return}const state=enemyAbilityState(liveEnemy),raw=button.dataset.attack==="strong"?liveEnemy.strongAttack:liveEnemy.basicAttack,investidaDice=state.investidaArmed?1:0,criticalDice=state.criticalDamageDice&&(!state.criticalAttackVariant||state.criticalAttackVariant===attackVariant)?Number(state.criticalDamageDice)||0:0,phaseDice=secondPhase?1:0,extraDice=investidaDice+criticalDice+phaseDice,boosted=extraDice?addEnemyDamageDice(raw,extraDice):raw,resolved=String(boosted||"").replace(/Corpo/gi,Number(liveEnemy.corpo)||0),result=rollDiceExpression(resolved);if(!result)return;if(state.investidaArmed)state.investidaArmed=false;if(criticalDice){state.criticalDamageDice=0;state.criticalAttackVariant=null;}if(extraDice)saveTableCampaign();const bonuses=[investidaDice?"Investida +1 dado":"",criticalDice?"Crítico +2 dados":"",phaseDice?"Segunda Fase +1 dado":""].filter(Boolean).join(" • ");addRollChatMessage(`Dano • ${attackName} • ${liveEnemy.name||"Criatura"}${bonuses?` • ${bonuses}`:""}`,resolved,result.total,enemyRollDetail(result),{rollKind:"damage",attackName,enemyInstanceId,attackVariant,applied:false})}));
    document.querySelectorAll(".enemy-skill-roll").forEach(button=>button.addEventListener("click",()=>rollEnemySkill(enemy,button.dataset.skill)));
    document.querySelectorAll(".enemy-use-ability").forEach(button=>button.addEventListener("click",()=>{if(!useNewEnemyAbility(enemy,button.dataset.ability,position))useEnemyAbility(enemy,button.dataset.ability,position)}));
    document.getElementById("enemyAddCondition")?.addEventListener("click",()=>openEnemyConditionSelector(enemy,position));
    document.querySelectorAll(".enemy-condition-remove").forEach(button=>button.addEventListener("click",()=>{if(conditions[Number(button.dataset.index)]?.locked)return;unlinkProtection(conditions[Number(button.dataset.index)]);enemy.conditions=conditions.filter((_,index)=>index!==Number(button.dataset.index));saveTableCampaign();renderCombatPositions();openEnemyControlSheet(enemy,position)}));
    document.getElementById("enemyMoveFromSheet")?.addEventListener("click",()=>{closeCurrentPanel();startMoveEntity("enemy",enemy)});
    document.getElementById("enemyRemoveFromSheet")?.addEventListener("click",()=>{removeEntityFromScene("enemy",enemy);closeCurrentPanel()});
}

/*==========================================================
=              MOVER ENTIDADE
==========================================================*/

function startMoveEntity(
    type,
    entity
){

    closeCurrentPositionModal();

    if(type === "player"){

        if(
            currentTableRole === "player"
        ){

            openTablePanel(
                "MOVIMENTO",
                "Escolha uma posição",
                createPositionButtons(
                    6,
                    "move-current-player"
                )
            );

            bindMoveCurrentPlayerButtons();

        }
        else{

            openTablePanel(
                "MOVIMENTO",
                entity.name || "Personagem",
                createPositionButtons(
                    6,
                    "move-master-player"
                )
            );

            bindMasterPlayerMoveButtons(
                entity
            );

        }

        return;

    }

    if(type === "enemy"){

        openTablePanel(
            "MOVIMENTO",
            entity.name || "Ameaça",
            createPositionButtons(
                6,
                "move-enemy"
            )
        );

        bindEntityMoveButtons(
            "enemy",
            entity
        );

        return;

    }

    if(type === "npc"){

        openTablePanel(
            "MOVIMENTO",
            entity.name || "NPC",
            createPositionButtons(
                3,
                "move-npc"
            )
        );

        bindEntityMoveButtons(
            "npc",
            entity
        );

    }

}


/*==========================================================
=              BOTÕES DE POSIÇÃO
==========================================================*/

function createPositionButtons(
    amount,
    className
){

    let html = `

        <div
            style="
                display:grid;
                grid-template-columns:repeat(2,1fr);
                gap:10px;
            "
        >

    `;

    for(
        let position = 1;
        position <= amount;
        position++
    ){

        html += `

            <button
                type="button"
                class="primary-button ${className}"
                data-position="${position}">

                Posição ${position}

            </button>

        `;

    }

    html += "</div>";

    return html;

}


/*==========================================================
=              MOVER JOGADOR ATUAL
==========================================================*/

function bindMoveCurrentPlayerButtons(){

    document
        .querySelectorAll(
            ".move-current-player"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    placeCurrentPlayer(
                        Number(
                            button.dataset.position
                        )
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              MESTRE MOVE JOGADOR
==========================================================*/

function bindMasterPlayerMoveButtons(
    entity
){

    document
        .querySelectorAll(
            ".move-master-player"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    moveCampaignPlayer(
                        entity.characterId,
                        Number(
                            button.dataset.position
                        )
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              MOVER NPC / AMEAÇA
==========================================================*/

function bindEntityMoveButtons(
    type,
    entity
){

    const selector =
        type === "enemy"
            ? ".move-enemy"
            : ".move-npc";

    document
        .querySelectorAll(
            selector
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    placeEntityAtPosition(
                        type,
                        entity,
                        Number(
                            button.dataset.position
                        )
                    );

                    closeCurrentPanel();

                }
            );

        });

}


/*==========================================================
=              REMOVER DO CENÁRIO
==========================================================*/

function removeEntityFromScene(
    type,
    entity
){

    if(type === "player"){

        const player =
            currentTableCampaign.players?.find(
                item =>
                    item.characterId ===
                    entity.characterId
            );

        if(player){

            player.position = null;

        }

    }

    if(type === "enemy"){

        const entityId =
            entity.enemyId ||
            entity.id;

        currentTableCampaign.enemies =
            (
                currentTableCampaign.enemies ||
                []
            ).filter(
                item =>
                    String(
                        item.enemyId ||
                        item.id
                    ) !==
                    String(entityId)
            );

    }

    if(type === "npc"){

        const npc =
            currentTableCampaign.npcs?.find(
                item =>
                    String(item.id) ===
                    String(entity.id)
            );

        if(npc){

            npc.position = null;

        }

    }

    saveTableCampaign();

    closeCurrentPositionModal();

    renderCombatPositions();

    addSystemChatMessage(
        `${entity.name || "Entidade"} saiu do cenário.`
    );

}

/*==========================================================
=              ID DE MENSAGEM
==========================================================*/

function createChatMessageId(){

    return (
        `chat_${Date.now()}_` +
        Math.random()
            .toString(36)
            .slice(2,10)
    );

}

/*==========================================================
=              SALVAR MENSAGEM PÚBLICA
==========================================================*/

function savePublicChatMessage(
    message
){

    refreshCurrentTableCampaign();


    if(
        !Array.isArray(
            currentTableCampaign.chatMessages
        )
    ){

        currentTableCampaign.chatMessages = [];

    }


    currentTableCampaign
        .chatMessages
        .push(message);


    /*
        Impede que o localStorage cresça sem limite.
    */

    if(
        currentTableCampaign
            .chatMessages
            .length > 200
    ){

        currentTableCampaign.chatMessages =
            currentTableCampaign
                .chatMessages
                .slice(-200);

    }


    saveTableCampaign();

    renderPublicChat();

}


/*==========================================================
=              CHAT
==========================================================*/

const tableChat =
    document.getElementById(
        "tableChat"
    );

const chatMessages =
    document.getElementById(
        "chatMessages"
    );

const chatInput =
    document.getElementById(
        "chatInput"
    );

const sendChatMessageButton =
    document.getElementById(
        "sendChatMessage"
    );

const collapseChat =
    document.getElementById(
        "collapseChat"
    );

const toggleChat =
    document.getElementById(
        "toggleChat"
    );


/*==========================================================
=              EVENTOS DO CHAT
==========================================================*/

sendChatMessageButton?.addEventListener(
    "click",
    sendTableChatMessage
);

chatInput?.addEventListener(
    "keydown",
    event => {

        if(event.key === "Enter"){

            sendTableChatMessage();

        }

    }
);

collapseChat?.addEventListener(
    "click",
    toggleTableChat
);

toggleChat?.addEventListener(
    "click",
    toggleTableChat
);


/*==========================================================
=              ENVIAR MENSAGEM
==========================================================*/
function sendTableChatMessage(){

    const text =
        chatInput?.value.trim();


    if(!text){

        return;

    }


    const author =
        currentTableRole === "master"
            ? "Mestre"
            : currentTableCharacter?.name ||
              "Jogador";


    const characterId =
        currentTableRole === "player"
            ? currentTableCharacter?.id || null
            : null;


    const photo =
        currentTableRole === "player"
            ? getCharacterCurrentPhoto(
                currentTableCharacter
            )
            : "";


    savePublicChatMessage({

        id:
            createChatMessageId(),

        type:
            "message",

        author,

        role:
            currentTableRole,

        characterId,

        photo,

        text,

        createdAt:
            Date.now()

    });


    chatInput.value = "";

}





/*==========================================================
=              MENSAGEM DO SISTEMA
==========================================================*/

function addSystemChatMessage(
    text, vitalOwnerId
){

    if(
        !currentTableCampaign
    ){

        return;

    }


    savePublicChatMessage({

        id:
            createChatMessageId(),

        type:
            "system",

        author:
            "Sistema",

        text:
            String(text),
        vitalOwnerId: vitalOwnerId||null,

        createdAt:
            Date.now()

    });

}


/*==========================================================
=              ROLAGEM NO CHAT
==========================================================*/

function addRollChatMessage(
    label,
    formula,
    total,
    detail,
    metadata = {}
){

    if(
        !currentTableCampaign
    ){

        return;

    }

    if(currentTableRole==="player"&&metadata.rollKind==="attack"&&currentTableCharacter?.id){
        const illusion=currentTableCampaign.combat?.illusoryPenalties||{},oppression=currentTableCampaign.combat?.oppressivePenalties||{},effects=[illusion[currentTableCharacter.id],oppression[currentTableCharacter.id]].filter(Boolean),penalty=effects.reduce((sum,effect)=>sum+Math.max(0,Number(effect.penalty)||0),0);
        if(penalty){total=(Number(total)||0)-penalty;formula=`${formula} - ${penalty}`;detail=`${detail}${detail?" • ":""}Penalidades de ameaça: -${penalty}`;delete illusion[currentTableCharacter.id];delete oppression[currentTableCharacter.id];saveTableCampaign();addSystemChatMessage(`${currentTableCharacter.name} sofreu -${penalty} no ataque por efeitos de ameaça.`);}
    }


    const author =
        currentTableRole === "master"
            ? "Mestre"
            : currentTableCharacter?.name ||
              "Jogador";


    const characterId =
        currentTableRole === "player"
            ? currentTableCharacter?.id || null
            : null;


    const photo =
        currentTableRole === "player"
            ? getCharacterCurrentPhoto(
                currentTableCharacter
            )
            : "";


    savePublicChatMessage({

        id:
            createChatMessageId(),

        type:
            "roll",

        author,

        role:
            currentTableRole,

        characterId,

        photo,

        label:
            String(label || "Rolagem"),

        formula:
            String(formula || ""),

        total:
            Number(total) || 0,

        detail:
            String(detail || ""),

            rollKind:
    metadata.rollKind ||
    "generic",

attackIndex:
    metadata.attackIndex ??
    null,

attackName:
    String(
        metadata.attackName ||
        ""
    ),

damageType:metadata.damageType||metadata.element||(metadata.attackIndex!=null?currentTableCharacter?.attacks?.[metadata.attackIndex]?.damageType:null)||null,
attackSkill:
    metadata.attackSkill ||
    null,

element:
    metadata.element ||
    metadata.damageElement ||
    null,

isRitual:
    metadata.isRitual === true,

applied:
    Boolean(
        metadata.applied
    ),

    isCounterAttack:
    Boolean(
        metadata.isCounterAttack
    ),

forcedTargetCharacterId:
    metadata.forcedTargetCharacterId ||
    null,

enemyInstanceId:
    metadata.enemyInstanceId ||
    null,

attackVariant:
    metadata.attackVariant ||
    null,

enemyCritical:
    metadata.enemyCritical === true,

formulaBridge:
    metadata.formulaBridge ||
    null,

success:
    typeof metadata.success === "boolean"
        ? metadata.success
        : null,

testSuccess:
    typeof metadata.testSuccess === "boolean"
        ? metadata.testSuccess
        : null,

dt:
    Number.isFinite(Number(metadata.dt))
        ? Number(metadata.dt)
        : null,

resistanceDT:
    Number.isFinite(Number(metadata.resistanceDT))
        ? Number(metadata.resistanceDT)
        : null,

        createdAt:
            Date.now()

    });

    notifyCinematicUpdate("eco:roll-render");

}


/*==========================================================
=              DADOS RÁPIDOS
==========================================================*/

document
    .querySelectorAll(
        ".dice-quick-button"
    )
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                const sides =
                    Number(
                        button.dataset.die
                    );

                const result =
                    Math.floor(
                        Math.random() * sides
                    ) + 1;

                addRollChatMessage(
                    `d${sides}`,
                    `1d${sides}`,
                    result,
                    `[${result}]`
                );

                diceModal?.classList.add(
                    "hidden"
                );

                clearActiveMenuButtons();

            }
        );

    });


/*==========================================================
=              ROLAGEM CUSTOMIZADA
==========================================================*/

document
    .getElementById(
        "rollCustomDice"
    )
    ?.addEventListener(
        "click",
        () => {

            const amount =
                Number(
                    document.getElementById(
                        "diceAmount"
                    )?.value
                ) || 1;

            const sides =
                Number(
                    document.getElementById(
                        "diceSides"
                    )?.value
                ) || 20;

            const modifier =
                Number(
                    document.getElementById(
                        "diceModifier"
                    )?.value
                ) || 0;

            const rolls = [];

            let sum = 0;

            for(
                let i = 0;
                i < amount;
                i++
            ){

                const roll =
                    Math.floor(
                        Math.random() *
                        sides
                    ) + 1;

                rolls.push(roll);

                sum += roll;

            }

            const total =
                sum + modifier;

            const formula =
                `${amount}d${sides}${
                    modifier
                        ? `${modifier >= 0 ? "+" : ""}${modifier}`
                        : ""
                }`;

            const detail =
                `[${rolls.join(", ")}]${
                    modifier
                        ? ` ${modifier >= 0 ? "+" : ""}${modifier}`
                        : ""
                }`;

            addRollChatMessage(
                "Rolagem",
                formula,
                total,
                detail
            );

            diceModal?.classList.add(
                "hidden"
            );

            clearActiveMenuButtons();

        }
    );


/*==========================================================
=              ABRIR / FECHAR CHAT
==========================================================*/

function toggleTableChat(){

    if(!tableChat){

        return;

    }


    const playArea =
        document.querySelector(
            ".table-play-area"
        );


    const collapsed =
        tableChat.classList.toggle(
            "collapsed"
        );


    playArea
        ?.classList
        .toggle(
            "chat-collapsed",
            collapsed
        );


    if(collapseChat){

        collapseChat.textContent =
            collapsed
                ? "‹"
                : "›";

    }

}


/*==========================================================
=              SCROLL CHAT
==========================================================*/

function scrollTableChat(){

    if(!chatMessages){

        return;

    }

    chatMessages.scrollTop =
        chatMessages.scrollHeight;

}


/*==========================================================
=              HORÁRIO
==========================================================*/

function getTableTime(){

    const now =
        new Date();

    return now.toLocaleTimeString(
        "pt-BR",
        {
            hour:"2-digit",
            minute:"2-digit"
        }
    );

}


/*==========================================================
=              ESC
==========================================================*/

document.addEventListener(
    "keydown",
    event => {

        if(event.key !== "Escape"){

            return;

        }

        if(pendingAttackApplication){

    cancelAttackTargetSelection();

    return;

}

        if(pendingDamageApplication){

    cancelDamageTargetSelection();

    return;

}

        if(
            positionModal &&
            !positionModal
                .classList
                .contains("hidden")
        ){

            closeCurrentPositionModal();

            return;

        }

        if(
            diceModal &&
            !diceModal
                .classList
                .contains("hidden")
        ){

            diceModal.classList.add(
                "hidden"
            );

            clearActiveMenuButtons();

            return;

        }

        if(
            tablePanelOverlay &&
            !tablePanelOverlay
                .classList
                .contains("hidden")
        ){

            closeCurrentPanel();

        }

    }
);

/*==========================================================
=              PEGAR FICHA ATUALIZADA
==========================================================*/

function getLiveCharacter(
    characterId
){

    const characters =
        JSON.parse(
            localStorage.getItem(
                "ordem_characters"
            ) || "[]"
        );


    return characters.find(
        character =>
            String(character.id) === String(characterId)
    ) || null;

}

function refreshCurrentTableCharacter(){

    if(
        currentTableRole !== "player" ||
        !currentTableCharacter
    ){

        return;

    }


    const updated =
        getLiveCharacter(
            currentTableCharacter.id
        );


    if(updated){

        currentTableCharacter =
            updated;

    }

}

/*==========================================================
=              ATUALIZAR CAMPANHA DA MESA
==========================================================*/

function refreshCurrentTableCampaign(){

    let campaigns = [];

    try{

        campaigns =
            JSON.parse(
                localStorage.getItem(
                    TABLE_CAMPAIGN_STORAGE
                ) || "[]"
            );

    }
    catch(error){

        console.error(
            "Erro ao atualizar campanha:",
            error
        );

        return false;

    }


    const updatedCampaign =
        campaigns.find(
            campaign =>
                String(campaign.id) ===
                String(currentTableCampaign?.id)
        );


    if(!updatedCampaign){

        return false;

    }


    tableCampaigns =
        campaigns;


    currentTableCampaign =
        updatedCampaign;


    initializeCombatState();


    return true;

}

/*==========================================================
=              CAMPANHA AO VIVO
==========================================================*/

window.addEventListener(
    "storage",
    event => {

        if(
            event.key !==
            TABLE_CAMPAIGN_STORAGE
        ){

            return;

        }


        refreshCurrentTableCampaign();

        refreshCurrentTableCharacter();

        renderCombatPositions();

        loadScene();

        renderPublicChat();

        checkInitiativeRequest();

    }
);

/*==========================================================
=              VERIFICAR INICIATIVA
==========================================================*/

function checkInitiativeRequest(){

    if(
        currentTableRole !== "player" ||
        !currentTableCharacter ||
        !currentTableCampaign
    ){

        return;

    }


    const request =
        currentTableCampaign
            .combat
            ?.initiativeRequest;


    if(
        !request ||
        request.active !== true
    ){

        return;

    }


    const participant =
        request.participants
            ?.find(
                item =>
                    item.type === "player" &&
                    item.characterId ===
                    currentTableCharacter.id
            );


    if(
        !participant ||
        participant.rolled === true
    ){

        return;

    }


    if(
        lastInitiativeRequestShown ===
        request.id
    ){

        return;

    }


    lastInitiativeRequestShown =
        request.id;


    openPlayerInitiativePanel();

}

/*==========================================================
=              PAINEL DO JOGADOR
==========================================================*/

function openPlayerInitiativePanel(){

    if(
        currentTableRole !== "player" ||
        !currentTableCharacter
    ){

        return;

    }


    const attributes=currentTableCharacter.attributes||{};
    const corpo=Number(attributes.corpo??currentTableCharacter.corpo)||0;
    const readiness=getCharacterReadinessSkill(currentTableCharacter);
    const trainingFormula=readiness?.training&&readiness.training!=="0"?readiness.training:"0";


    openTablePanel(
        "COMBATE",
        "Rolar Iniciativa",
        `

        <div class="table-panel-section">

            <div class="table-panel-card">

                <h3>
                    Teste solicitado
                </h3>

                <p>
                    A iniciativa usa Presteza. Empates são decididos com 1d12.
                </p>

                <p>
                    Presteza atual: ${ecoSubattribute(currentTableCharacter,"presteza")}.
                </p>

            </div>


            <button type="button" class="initiative-attribute-button" data-attribute="corpo"><strong>Registrar iniciativa</strong><span>Corpo ${corpo}</span></button>

        </div>

        `
    );


    document
        .querySelectorAll(
            ".initiative-attribute-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    rollPlayerInitiative("corpo");

                }
            );

        });

}

/*==========================================================
=              PEGAR PRESTEZA
==========================================================*/

function getCharacterReadinessSkill(
    character
){

    const skills =
        Array.isArray(
            character.skills
        )
            ? character.skills
            : [];


    return skills.find(skill => {

        const id =
            String(
                skill.id || ""
            )
                .toLowerCase()
                .trim();


        const name =
            String(
                skill.name || ""
            )
                .toLowerCase()
                .trim();


        return (
            id === "presteza" ||
            name === "presteza"
        );

    }) || null;

}

/*==========================================================
=              ROLAR INICIATIVA DO JOGADOR
==========================================================*/

function rollPlayerInitiative(
    attributeName
){

    refreshCurrentTableCampaign();

    refreshCurrentTableCharacter();


    if(
        currentTableRole !== "player" ||
        !currentTableCharacter
    ){

        return;

    }


    const request =
        currentTableCampaign
            .combat
            ?.initiativeRequest;


    if(
        !request ||
        request.active !== true
    ){

        addSystemChatMessage(
            "Não existe uma solicitação de iniciativa ativa."
        );

        return;

    }


    const participant =
        request.participants
            ?.find(
                item =>
                    item.type === "player" &&
                    item.characterId ===
                    currentTableCharacter.id
            );


    if(!participant){

        return;

    }


    if(participant.rolled){

        addSystemChatMessage(
            "Você já rolou sua iniciativa."
        );

        closeCurrentPanel();

        return;

    }


    const total=ecoSubattribute(currentTableCharacter,"presteza");
    if(currentTableCampaign.sharedGuest){
        window.ECO_ONLINE_TABLE?.guestCommand("initiative",total);
        closeCurrentPanel();
        return;
    }


    participant.rolled =
        true;


    participant.result =
        total;


    participant.attribute =
        attributeName;


    participant.rolledAt =
        Date.now();


    currentTableCampaign
        .combat
        .updatedAt =
        Date.now();


    saveTableCampaign();


    addRollChatMessage(`Iniciativa • ${currentTableCharacter.name}`,"Presteza",total,"Subatributo de Corpo");
    closeCurrentPanel();


    addSystemChatMessage(
        `Iniciativa registrada: ${total}.`
    );


    finalizeInitiativeIfReady();

}

/*==========================================================
=              ROLAR INICIATIVA DAS AMEAÇAS
==========================================================*/

function rollEnemyInitiatives(){
    const request=currentTableCampaign.combat?.initiativeRequest;
    if(!request || request.active!==true)return;

    const placed=Array.isArray(currentTableCampaign.enemies)?currentTableCampaign.enemies:[];
    const rollMessages=[];
    request.participants
        .filter(participant=>participant.type==="enemy"&&participant.rolled!==true)
        .forEach(participant=>{
            const enemy=placed.find(item=>String(item.enemyId||item.id)===String(participant.enemyId));
            if(!enemy)return;

            participant.result=ecoSubattribute(enemy,"presteza");
            participant.rolled=true;
            participant.rolledAt=Date.now();
            rollMessages.push({label:"Iniciativa • "+(enemy.name||"Ameaça"),formula:"Presteza",total:participant.result,detail:"Subatributo de Corpo"});
        });

    currentTableCampaign.combat.updatedAt=Date.now();
    saveTableCampaign();
    rollMessages.forEach(message=>addRollChatMessage(message.label,message.formula,message.total,message.detail));
    finalizeInitiativeIfReady();
}

/*==========================================================
=              SINCRONIZAÇÃO AO VIVO
==========================================================*/

/*==========================================================
=              SINCRONIZAÇÃO AO VIVO
==========================================================*/

window.addEventListener(
    "storage",
    event => {

        if(
            event.key !== TABLE_CHARACTER_STORAGE &&
            event.key !== TABLE_CAMPAIGN_STORAGE
        ){

            return;

        }


        loadTableStorage();

        refreshCurrentTableCharacter();

        renderCombatPositions();

        refreshOpenCharacterPanel();

        checkPendingAttackReaction();

        checkPendingEnemyAttackReaction();

    }
);




/*==========================================================
=              FOTO ATUAL DO PERSONAGEM
==========================================================*/

function getCharacterCurrentPhoto(
    character
){

    const conditions =
        Array.isArray(
            character.conditions
        )
            ? character.conditions
            : [];


    const wounded =
        conditions.some(
            condition =>
                condition.id ===
                "machucado"
        );


    if(
        wounded &&
        character.woundedPhoto
    ){

        return character.woundedPhoto;

    }


 return character.photo || "";

}

/*==========================================================
=              ROLAR EXPRESSÃO DE DADOS
==========================================================*/

function rollDiceExpression(
    expression
){

    if(!expression){

        return null;

    }


    const clean =
        String(
            expression
        )
            .toLowerCase()
            .replace(/\s+/g,"")
            .replace(/[()]/g,"");


    /*
        Aceita:
        1d20
        1d20+1d8
        2d6+5
        1d20+1d8-3
    */

    const parts =
        clean.match(
            /[+-]?[^+-]+/g
        );


    if(!parts){

        return null;

    }


    let total = 0;

    const details = [];


    for(
        const rawPart
        of parts
    ){

        let sign = 1;

        let part =
            rawPart;


        if(part.startsWith("+")){

            part =
                part.slice(1);

        }
        else if(
            part.startsWith("-")
        ){

            sign = -1;

            part =
                part.slice(1);

        }


        const dice =
            part.match(
                /^(\d+)d(\d+)$/
            );


        if(dice){

            const amount =
                Number(
                    dice[1]
                );


            const sides =
                Number(
                    dice[2]
                );


            const rolls = [];


            for(
                let i = 0;
                i < amount;
                i++
            ){

                rolls.push(
                    Math.floor(
                        Math.random() *
                        sides
                    ) + 1
                );

            }


            const subtotal =
                rolls.reduce(
                    (sum,value) =>
                        sum + value,
                    0
                ) * sign;


            total +=
                subtotal;


            details.push({

                type:"dice",

                formula:
                    `${amount}d${sides}`,

                rolls,

                sign,

                subtotal

            });


            continue;

        }


        const numeric =
            Number(
                part
            );


        if(
            Number.isFinite(
                numeric
            )
        ){

            const value =
                numeric * sign;


            total +=
                value;


            details.push({

                type:"number",

                value,

                subtotal:value

            });


            continue;

        }


        /*
            Se tiver algo que ainda não
            entendemos, aborta.
        */

        return null;

    }


    return {

        expression:
            clean,

        total,

        details

    };

}


function rollQuickAttackDamage(
    character,
    attack
){

    const formula =
        resolveCharacterFormula(
            attack.damage,
            character
        );


    const result =
        rollDiceExpression(
            formula
        );


    if(!result){

        addSystemChatMessage(
            `Não foi possível interpretar o dano "${attack.damage}".`
        );

        return;

    }


    addDiceChatMessage({

        characterName:
            character.name,

        title:
            attack.name,

        type:
            "Dano",

        formula,

        result

    });

}

function resolveCharacterFormula(
    expression,
    character
){

    const attributes = character.attributes || {},v3Effective=window.ECO_SHEET_V3?.effectiveAttribute,effective=v3Effective||window.ECO_BLOOD_ASSIMILATION_AUTOMATION?.effectiveAttribute,attributeValue=name=>effective?effective(character,name):Number(attributes[name])||0;


    return String(
        expression || ""
    )
        .replace(
            /\bFOR\b/gi,
            Number(
                attributes.for
            ) || 0
        )
        .replace(
            /\bAGI\b/gi,
            Number(
                attributes.agi
            ) || 0
        )
        .replace(
            /\bINT\b/gi,
            Number(
                attributes.int
            ) || 0
        )
        .replace(
            /\bVIG\b/gi,
            Number(
                attributes.vig
            ) || 0
        )
        .replace(
            /\bPRE\b/gi,
            Number(
                attributes.pre
            ) || 0
        )
        .replace(/\bCORPO\b/gi,effective?attributeValue("corpo"):Number(attributes.corpo??attributes.for??attributes.vig)||0)
        .replace(/\bFOCO\b/gi,effective?attributeValue("foco"):Number(attributes.foco??attributes.agi??attributes.pre)||0)
        .replace(/\bNEXO\b/gi,effective?attributeValue("nexo"):Number(attributes.nexo??attributes.int)||0);

}



    function renderTableCharacterSkills(
    character
){

    const container =
        document.getElementById(
            "tableCharacterSkills"
        );


    if(!container){

        return;

    }


    const skills =
        Array.isArray(
            character.skills
        )
            ? character.skills
            : [];


    if(!skills.length){

        container.innerHTML = `

            <div class="sheet-empty">
                Nenhuma perícia configurada.
            </div>

        `;

        return;

    }


    container.innerHTML =
        skills
            .map(
                skill => `

                    <button
                        type="button"
                        class="table-skill-button"
                        data-skill="${skill.id}"
                    >

                        <div>

                            <strong>
                                ${escapeTableHTML(
                                    skill.name
                                )}
                            </strong>

                            <span>

                                ${String(
                                    skill.selectedAttribute ||
                                    ""
                                ).toUpperCase()}

                                •

                                ${
                                    skill.training === "0"
                                        ? "Sem treino"
                                        : skill.training
                                }

                            </span>

                        </div>


                        <span>
                            🎲
                        </span>

                    </button>

                `
            )
            .join("");


    container
        .querySelectorAll(
            ".table-skill-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    rollTableCharacterSkill(
                        character,
                        button.dataset.skill
                    );

                }
            );

        });

}

function rollTableCharacterSkill(
    character,
    skillId
){
    const skill=character.skills?.find(item=>String(item.id)===String(skillId));if(!skill)return;
    const assist=currentTableCampaign?.combat?.npcAssists?.[character.id],npcTestBonus=assist&&Number(assist.round)===enemyCombatRound()?Number(assist.testBonus)||0:0;
    const attribute=skill.selectedAttribute||skill.attribute||enemySkillAttribute(skill.name),attributeValue=conditionAttribute(character,attribute,Number(character.attributes?.[attribute]??character[attribute])||0),bonus=Number(skill.bonus)||0,abilityBonus=Number(window.ECO_GENERAL_ABILITY_SKILL_BONUS?.(character,skill.name))||0,penalty=Math.abs(Number(skill.penalty??skill.penalidade)||0),conditionModifier=(typeof getTableSkillConditionModifier==="function"?getTableSkillConditionModifier(character,skill):0)-conditionSkillPenalty(character,skill.name),result=rollCharacterTrainedTest(skill.training||skill.treino||"0",attributeValue+bonus+abilityBonus-penalty+conditionModifier+npcTestBonus);if(!result)return;
    if(npcTestBonus){assist.testBonus=0;saveTableCampaign();}
    addRollChatMessage(`${skill.name||"Perícia"} • ${character.name||"Personagem"}${result.critical?" • CRÍTICO":""}`,result.formula,result.total,`${enemyRollDetail(result)}${result.critical?" • d12 principal = 12 • dado de treino adicional":""}`,{rollKind:"skill",playerCritical:result.critical});

}

function renderTableConditions(
    character
){

    const conditions =
        character.conditions || [];


    // gera os chips aqui

}

function hasTableCondition(
    character,
    conditionId
){

    return (
        character.conditions || []
    ).some(
        condition =>
            condition.id ===
            conditionId
    );

}

window.addEventListener(
    "focus",
    () => {

        refreshTableLiveData();

    }
);


document.addEventListener(
    "visibilitychange",
    () => {

        if(
            document.visibilityState ===
            "visible"
        ){

            refreshTableLiveData();

        }

    }
);
function refreshTableLiveData(){

    loadTableStorage();

    refreshCurrentTableCharacter();


    /*
        Atualiza tokens.
    */

    renderCombatPositions();

    renderPublicChat();

    refreshOpenCharacterPanel();

    checkInitiativeRequest();

    checkPendingAttackReaction();

finalizeInitiativeIfReady();


    /*
        Se o painel de ficha estiver aberto,
        reabre com os dados novos.
    */

    if(
        tablePanelOverlay &&
        !tablePanelOverlay
            .classList
            .contains("hidden")
    ){

        const active =
            document.querySelector(
                '.table-menu-button.active'
            );


        if(
            active?.dataset.panel ===
            "character"
        ){

            openCharacterPanel();

        }

    }

}

window.addEventListener(
    "storage",
    event => {

        if(
            event.key !==
            TABLE_CHARACTER_STORAGE
        ){

            return;

        }


        refreshTableLiveData();

    }
);

/*==========================================================
=              ESTADO DE COMBATE
==========================================================*/

function createDefaultCombatState(){

    return {

        

        active:false,

        round:0,

        currentTurnIndex:0,

        turnOrder:[],

        initiativeRequest:null,

        pendingAttack:null,

        updatedAt:Date.now()
        

    };

    

}


function initializeCombatState(){

    if(
        !currentTableCampaign.combat ||
        typeof currentTableCampaign.combat !== "object"
    ){

        currentTableCampaign.combat =
            createDefaultCombatState();

        saveTableCampaign();

        return;

    }


    const combat =
        currentTableCampaign.combat;


    combat.active =
        Boolean(
            combat.active
        );


    combat.round =
        Math.max(
            0,
            Number(
                combat.round
            ) || 0
        );


    combat.currentTurnIndex =
        Math.max(
            0,
            Number(
                combat.currentTurnIndex
            ) || 0
        );


    combat.turnOrder =
        Array.isArray(
            combat.turnOrder
        )
            ? combat.turnOrder
            : [];


    combat.initiativeRequest =
        combat.initiativeRequest &&
        typeof combat.initiativeRequest === "object"
            ? combat.initiativeRequest
            : null;

            combat.pendingAttack =
    combat.pendingAttack &&
    typeof combat.pendingAttack === "object"
        ? combat.pendingAttack
        : null;

}

/*==========================================================
=              INICIALIZAR CHAT PÚBLICO
==========================================================*/

function initializePublicChat(){

    if(
        !Array.isArray(
            currentTableCampaign.chatMessages
        )
    ){

        currentTableCampaign.chatMessages = [];

        saveTableCampaign();

    }

}

/*==========================================================
=              SALVAR FICHAS DA MESA
==========================================================*/

function saveTableCharacters(){

    localStorage.setItem(
        TABLE_CHARACTER_STORAGE,
        JSON.stringify(
            tableCharacters
        )
    );

}

/*==========================================================
=              PASSAR RODADA
==========================================================*/

function passTableRound(){
    if(window.ECO_ONLINE_TABLE?.blocksMasterAdvance(currentTableCampaign?.combat))return;

    if(
        currentTableRole !== "master"
    ){

        return;

    }


    let combat =
        currentTableCampaign.combat;


    combat.active =
        true;


    combat.round =
        Math.max(
            1,
            Number(
                combat.round
            ) + 1
        );


    clearAwarenessConditions(combat.round);
    combat.currentTurnIndex =
        0;

        combat.waitingNextRound =
    false;


    combat.initiativeRequest =
        null;


    combat.updatedAt =
        Date.now();

    (currentTableCampaign.enemies||[]).forEach(enemy=>{enemy.combatPressure=0;});
    (currentTableCampaign.players||[]).forEach(player=>{
        const character=getLiveCharacter(player.characterId);
        if(character){character.combatPressure=0;saveDamagedCharacter(character);}
    });


    restorePlayersActionPoints();

    restoreEnemiesActionPoints();

    if(combat.round===1&&!combat.firstRoundAbilityBonusesApplied){
        const participants=(currentTableCampaign.players||[]).map(player=>getLiveCharacter(player.characterId)).filter(Boolean);
        const hasAbility=(character,id)=>{
            const list=[character.abilities,character.acquiredAbilities,character.habilidades].find(Array.isArray)||[];
            return list.some(ability=>normalizeEnemyAbilityId(typeof ability==="string"?ability:ability.id||ability.name)===id);
        };
        participants.forEach(owner=>{
            const foco=Math.max(0,Number(owner.attributes?.foco??owner.attributes?.agi)||0);
            participants.filter(ally=>ally.id!==owner.id).forEach(ally=>{
                ally.status=ally.status||{};
                if(hasAbility(owner,"prontidao")) ally.status.paAtual=Math.max(0,Number(ally.status.paAtual)||0)+1;
                if(hasAbility(owner,"oficial-comandante")){
                    ally.status.pmTemp=Math.max(0,Number(ally.status.pmTemp??ally.status.pdTemp)||0)+foco;
                    ally.status.pdTemp=ally.status.pmTemp;
                }
                saveDamagedCharacter(ally);
            });
        });
        combat.firstRoundAbilityBonusesApplied=true;
    }

    combat=skipParalyzedTurns(combat);
    processEnemyRoundAbilities();


    saveTableCharacters();

    saveTableCampaign();


    /*
        Atualiza a ficha do próprio jogador,
        caso a aba seja recarregada ou sincronizada.
    */

    refreshCurrentTableCharacter();

    renderCombatPositions();


    closeCurrentPanel();


    addSystemChatMessage(
        `Rodada ${combat.round} iniciada. Todos recuperaram seu PA máximo.`
    );

}

/*==========================================================
=              ENCERRAR COMBATE
==========================================================*/

function endTableCombat(){

    if(
        currentTableRole !== "master"
    ){

        return;

    }


    clearAwarenessConditions(null);
    (currentTableCampaign.enemies||[]).forEach(enemy=>{enemy.abilityState={};});

    currentTableCampaign.combat =
        createDefaultCombatState();


    saveTableCampaign();


    closeCurrentPanel();


    addSystemChatMessage(
        "O mestre encerrou o combate."
    );


    renderCombatPositions();

}

/*==========================================================
=              FINALIZAR INICIATIVA
==========================================================*/

function finalizeInitiativeIfReady(){

    refreshCurrentTableCampaign();


    let combat =
        currentTableCampaign
            ?.combat;


    const request =
        combat?.initiativeRequest;


    if(
        !request ||
        request.active !== true
    ){

        return false;

    }


    const participants =
        Array.isArray(
            request.participants
        )
            ? request.participants
            : [];


    if(!participants.length){

        return false;

    }


    const allRolled =
        participants.every(
            participant =>
                participant.rolled === true &&
                Number.isFinite(
                    Number(
                        participant.result
                    )
                )
        );


    if(!allRolled){

        return false;

    }


    for(const actor of participants){
        if(participants.some(other=>other!==actor&&Number(other.result)===Number(actor.result))){
            actor.tieRoll=rollDiceExpression("1d12").total;
        }
    }
    const ordered =
        [...participants]
            .sort(
                (first,second) => {

                    const resultDifference =
                        Number(
                            second.result
                        ) -
                        Number(
                            first.result
                        );


                    if(resultDifference !== 0){

                        return resultDifference;

                    }


                    const attributeDifference=(second.tieRoll||0)-(first.tieRoll||0);


                    if(attributeDifference !== 0){

                        return attributeDifference;

                    }


                    return String(
                        first.name || ""
                    ).localeCompare(
                        String(
                            second.name || ""
                        ),
                        "pt-BR"
                    );

                }
            )
            .map(
                (participant,index) => ({

                    ...participant,

                    order:
                        index + 1

                })
            );


    combat.active =
        true;


    combat.round =
        1;


    combat.currentTurnIndex =
        0;


    combat.turnOrder =
        ordered;
    combat.waitingNextRound=false;
    combat=skipParalyzedTurns(combat);


    combat.fortificationEncounter=request.id||crypto.randomUUID();
    for(const entry of currentTableCampaign.players||[]){
        if(entry.onlinePresence)continue;
        const character=getLiveCharacter(entry.characterId);
        if(window.ECO_SHEET_V3?.grantFortification(character,combat.fortificationEncounter))saveDamagedCharacter(character);
    }
    combat.initiativeRequest =
        null;


    combat.updatedAt =
        Date.now();


    saveTableCampaign();


    renderCombatPositions();


    showInitiativeOrderInChat(
        ordered
    );


    return true;

}

/*==========================================================
=              ORDEM NO CHAT
==========================================================*/

function showInitiativeOrderInChat(
    participants
){

    if(!chatMessages){

        return;

    }


    const message =
        document.createElement(
            "div"
        );


    message.className =
        "chat-roll-message initiative-order-message";


    message.innerHTML = `

        <div class="chat-roll-header">

            <strong>
                Ordem de Iniciativa
            </strong>

            <span class="chat-roll-label">
                RODADA 1
            </span>

        </div>


        <div class="initiative-order-list">

            ${
                participants
                    .map(
                        (participant,index) => `

                            <div class="initiative-order-item">

                                <span>
                                    ${index + 1}
                                </span>

                                <strong>
                                    ${escapeTableHTML(
                                        participant.name ||
                                        "Participante"
                                    )}
                                </strong>

                                <b>
                                    ${Number(
                                        participant.result
                                    ) || 0}
                                </b>

                            </div>

                        `
                    )
                    .join("")
            }

        </div>

    `;


    chatMessages.appendChild(
        message
    );


    scrollTableChat();

}

/*==========================================================
=              RENDERIZAR CHAT PÚBLICO
==========================================================*/

function renderPublicChat(){

    if(
        !chatMessages ||
        !currentTableCampaign
    ){

        return;

    }


    const messages =
        Array.isArray(
            currentTableCampaign.chatMessages
        )
            ? currentTableCampaign.chatMessages
            : [];


    chatMessages.innerHTML = "";


    if(messages.length === 0){

        const welcome =
            document.createElement(
                "div"
            );


        welcome.className =
            "chat-system-message";


        welcome.innerHTML = `

            <span class="chat-system-icon">
                ◇
            </span>

            <div>

                <strong>
                    Sistema
                </strong>

                <p>
                    Bem-vindo à mesa.
                </p>

            </div>

        `;


        chatMessages.appendChild(
            welcome
        );

        return;

    }


    messages.forEach(message => {

        const element =
            createPublicChatElement(
                message
            );


        if(element){

            chatMessages.appendChild(
                element
            );

        }

    });

    bindApplyAttackButtons();

bindApplyDamageButtons();

scrollTableChat();

}

/*==========================================================
=              ELEMENTO DO CHAT
==========================================================*/

function createPublicChatElement(
    message
){

    if(!message){

        return null;

    }


    if(
        message.type === "system"
    ){

        return createSystemChatElement(
            message
        );

    }


    if(
        message.type === "roll"
    ){

        return createRollChatElement(
            message
        );

    }


    return createNormalChatElement(
        message
    );

}

function createNormalChatElement(
    message
){

    const element =
        document.createElement(
            "div"
        );


    element.className =
        "chat-message";


    const avatar =
        document.createElement(
            "div"
        );


    avatar.className =
        "chat-message-avatar";


    if(message.photo){

        const image =
            document.createElement(
                "img"
            );


        image.src =
            message.photo;


        image.alt =
            message.author ||
            "Personagem";


        avatar.appendChild(
            image
        );

    }
    else{

        avatar.textContent =
            message.role === "master"
                ? "♛"
                : "◇";

    }


    const body =
        document.createElement(
            "div"
        );


    body.className =
        "chat-message-body";


    body.innerHTML = `

        <strong>
            ${escapeTableHTML(
                message.author ||
                "Jogador"
            )}
        </strong>

        <p>
            ${escapeTableHTML(
                message.text ||
                ""
            )}
        </p>

        <span class="chat-message-time">

            ${formatPublicChatTime(
                message.createdAt
            )}

        </span>

    `;


    element.append(
        avatar,
        body
    );


    return element;

}


function createSystemChatElement(
    message
){

    const element =
        document.createElement(
            "div"
        );


    element.className =
        "chat-system-message";


    element.innerHTML = `

        <span class="chat-system-icon">
            ◇
        </span>

        <div>

            <strong>
                Sistema
            </strong>

            <p>
                ${escapeTableHTML(
                    currentTableRole==="player" && !(message.vitalOwnerId && message.vitalOwnerId===currentTableCharacter?.id)
                        ? String(message.text||"").replace(/\b(PV(?: atual)?|PM(?: atual)?|Coração):\s*\d+(?:\s*(?:→|\/)\s*\d+)?/gi,"$1: ?/?")
                        : message.text || ""
                )}
            </p>

            <span class="chat-message-time">

                ${formatPublicChatTime(
                    message.createdAt
                )}

            </span>

        </div>

    `;


    return element;

}

function createRollChatElement(
    message
){

    const element =
        document.createElement(
            "div"
        );


    element.className =
        "chat-roll-message";


    element.innerHTML = `

        <div class="chat-roll-header">

            <strong>
                ${escapeTableHTML(
                    message.author ||
                    "Jogador"
                )}
            </strong>

            <span class="chat-roll-label">

                ${escapeTableHTML(
                    message.label ||
                    "Rolagem"
                )}

            </span>

        </div>

        <div class="chat-roll-result">

            <span class="chat-roll-total">

                ${Number(
                    message.total
                ) || 0}

            </span>

            <span class="chat-roll-formula">

                ${escapeTableHTML(
                    message.formula ||
                    ""
                )}

            </span>

        </div>

        <div class="chat-roll-detail">

            ${escapeTableHTML(
                message.detail ||
                ""
            )}

        </div>

        ${
    message.rollKind === "attack" &&
    message.applied !== true
        ? `

            <button
                type="button"
                class="chat-apply-attack-button"
                data-message-id="${escapeTableHTML(
                    message.id
                )}">

                Aplicar ataque

            </button>

        `
        : ""
}

${
    message.rollKind === "attack" &&
    message.applied === true &&
    message.attackApplication
        ? `

            <div class="
                chat-attack-applied
                ${
                    message.attackApplication.hit
                        ? "hit"
                        : "miss"
                }
            ">

                <strong>

                    ${
                        message.attackApplication.hit
                            ? "Ataque acertou"
                            : "Ataque errou"
                    }

                </strong>

                <span>

                    Alvo:
                    ${escapeTableHTML(
                        message.attackApplication.targetName ||
                        "Personagem"
                    )}

                </span>

                <span>

                    Ataque:
                    ${Number(
                        message.attackApplication.attackResult
                    ) || 0}

                    • Defesa:
                    ${Number(
                        message.attackApplication.finalDefense
                    ) || 0}

                </span>

                <span>

                    Reação:
                    ${escapeTableHTML(
                        message.attackApplication.reaction ||
                        "guard"
                    )}

                </span>

            </div>

        `
        : ""
}

        ${
    message.rollKind === "damage" &&
    message.applied !== true
        ? `

            <button
                type="button"
                class="chat-apply-damage-button"
                data-message-id="${escapeTableHTML(
                    message.id
                )}">

                Aplicar dano

            </button>

        `
        : ""
}

${
    message.rollKind === "damage" &&
    message.applied === true &&
    message.damageApplication
        ? `

            <div class="chat-damage-applied">

                <strong>
                    Dano aplicado
                </strong>

                <span>

                    Alvo:
                    ${escapeTableHTML(
                        message.appliedTarget?.name ||
                        "Personagem"
                    )}

                </span>

                <span>

                    ${Number(
                        message.damageApplication.originalDamage
                    ) || 0}

                    de dano

                    −

                    ${Number(
                        message.damageApplication.damageReduction
                    ) || 0}

                    de RD

                    =

                    ${Number(
                        message.damageApplication.finalDamage
                    ) || 0}

                </span>

                ${message.damageApplication.bodyDamage?`<span>Membros: ${Object.entries(message.damageApplication.allocations||{}).filter(([,amount])=>Number(amount)>0).map(([id,amount])=>`${escapeTableHTML(BODY_PART_LABELS[id]||id)} −${Number(amount)}`).join(" • ")}</span>`:`<span>PV: ${currentTableRole==="player"&&!(message.appliedTarget?.type==="player"&&message.appliedTarget.characterId===currentTableCharacter?.id)?"?/?":(Number(message.damageApplication.pvBefore)||0)+" → "+(Number(message.damageApplication.pvAfter)||0)}</span>`}

            </div>

        `
        : ""
}

        <span class="chat-message-time">

            ${formatPublicChatTime(
                message.createdAt
            )}

        </span>

    `;


    return element;

}

/*==========================================================
=              BOTÃO APLICAR ATAQUE
==========================================================*/

function bindApplyAttackButtons(){

    document
        .querySelectorAll(
            ".chat-apply-attack-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    startAttackTargetSelection(
                        button.dataset.messageId
                    );

                }
            );

        });

}

/*==========================================================
=              INICIAR SELEÇÃO DE ATAQUE
==========================================================*/

function directCombatRoll(message,kind){
    if(currentTableCampaign?.sceneMode&&currentTableCampaign.sceneMode!=="combat"||message.isRitual)return false;
    const enemyActs=!!message.enemyInstanceId,type=enemyActs?"player":"enemy",list=(enemyActs?currentTableCampaign.players:currentTableCampaign.enemies)||[];
    const context=kind==="damage"&&currentTableCampaign.combat?.damageContext;
    const node=document.querySelector('.zone-focus[data-cinematic-type="'+type+'"]');
    const id=message.forcedTargetEnemyId||message.opportunityTargetEnemyId||(context?.active&&(enemyActs?context.targetCharacterId:context.targetEnemyId))||(currentTableRole==="player"?window.ECO_ZONES?.targetId:node?.dataset.actorKey);
    const target=list.find(a=>String(a.characterId||a.enemyId||a.id)===String(id))||(!id&&list.length===1?list[0]:null);
    if(!target)return false;
    const pending=kind==="attack"?pendingAttackApplication:pendingDamageApplication;
    queueMicrotask(()=>{if(kind==="attack"&&pendingAttackApplication===pending)applyPendingAttackToTarget(type,target);if(kind==="damage"&&pendingDamageApplication===pending)applyPendingDamageToTarget(type,target)});
    return true;
}
function startAttackTargetSelection(
    messageId
){

    /* Ataque e dano nunca podem disputar o mesmo clique de alvo. */
    if(pendingDamageApplication){
        cancelDamageTargetSelection();
    }

    if(pendingAttackApplication){
        cancelAttackTargetSelection();
    }

    refreshCurrentTableCampaign();


    const messages =
        Array.isArray(
            currentTableCampaign
                .chatMessages
        )
            ? currentTableCampaign
                .chatMessages
            : [];


    const message =
        messages.find(
            item =>
                item.id === messageId
        );


    if(!message){

        addSystemChatMessage(
            "A rolagem de ataque não foi encontrada."
        );

        return;

    }


    if(
        message.rollKind !== "attack"
    ){

        return;

    }


    if(message.applied === true){

        addSystemChatMessage(
            "Esse ataque já foi aplicado."
        );

        return;

    }


    /*
        Impede outro jogador de usar a rolagem.
        O mestre pode controlar qualquer ataque.
    */

    if(
        currentTableRole !== "master" &&
        message.characterId !==
        currentTableCharacter?.id
    ){

        addSystemChatMessage(
            "Você não pode aplicar o ataque de outro personagem."
        );

        return;

    }


    pendingAttackApplication = {

        messageId:
            message.id,

        attackResult:
            Math.max(
                0,
                Number(
                    message.total
                ) || 0
            ),

        attackName:
            message.attackName ||
            "Ataque",

        attackIndex:
            message.attackIndex ??
            null,

        attackerCharacterId:
            message.characterId ||
            null,

        attackerEnemyId:
            message.enemyInstanceId ||
            null,

        attackerName:
            message.author ||
            "Atacante",

        attackSkill:message.attackSkill||getCharacterReadyAttacks(getLiveCharacter(message.characterId))[message.attackIndex]?.skill||null

        ,targetPositions:Array.isArray(message.targetPositions)&&message.targetPositions.length
            ? message.targetPositions.map(Number)
            : [1,2,3,4,5,6]

        ,forcedTargetEnemyId:message.opportunityTargetEnemyId||message.forcedTargetEnemyId||null

        ,desprevenido:message.opportunityDesprevenido===true||message.desprevenido===true

    };


    document
        .querySelector(
            ".table-play-area"
        )
        ?.classList
        .add(
            "selecting-attack-target"
        );


    if(directCombatRoll(message,'attack'))return;
    markAttackTargets();


    addLocalAttackNotice(
        `Selecione quem será atacado por ${pendingAttackApplication.attackName}.`
    );

}

/*==========================================================
=              MARCAR ALVOS DE ATAQUE
==========================================================*/

function markAttackTargets(){

    document
        .querySelectorAll(
            ".player-position.occupied, .enemy-position.occupied, .cinematic-slot.occupied"
        )
        .forEach(position => {
            const targetType=position.dataset.cinematicType||(position.classList.contains("enemy-position")?"enemy":"player"),targetPosition=Number(position.dataset.position),allowed=pendingAttackApplication?.targetPositions||[1,2,3,4,5,6],attackerIsPlayer=Boolean(pendingAttackApplication?.attackerCharacterId),correctSide=attackerIsPlayer?targetType==="enemy":targetType==="player";
            if(correctSide&&allowed.includes(targetPosition))position.classList.add("attack-target-selectable");
            else position.classList.add("attack-target-out-of-range");
        });

}

/*==========================================================
=              AVISO LOCAL DO ATAQUE
==========================================================*/

function addLocalAttackNotice(
    text
){

    document
        .querySelector(
            ".attack-selection-notice"
        )
        ?.remove();


    const notice =
        document.createElement(
            "div"
        );


    notice.className =
        "attack-selection-notice";


    notice.innerHTML = `

        <strong>
            Aplicar ataque
        </strong>

        <span>

            ${escapeTableHTML(
                text
            )}

        </span>

        <button
            type="button"
            class="attack-selection-cancel">

            Cancelar

        </button>

    `;


    document.body.appendChild(
        notice
    );


    notice
        .querySelector(
            ".attack-selection-cancel"
        )
        ?.addEventListener(
            "click",
            () => pendingEnemyAbilityTarget
                ? cancelEnemyAbilityTargetSelection()
                : cancelAttackTargetSelection()
        );

}

/*==========================================================
=              CANCELAR SELEÇÃO DE ATAQUE
==========================================================*/

function cancelAttackTargetSelection(){

    pendingAttackApplication =
        null;


    document
        .querySelector(
            ".table-play-area"
        )
        ?.classList
        .remove(
            "selecting-attack-target"
        );


    document
        .querySelectorAll(
            ".attack-target-selectable, .attack-target-out-of-range"
        )
        .forEach(element => {

            element.classList.remove(
                "attack-target-selectable"
            );
            element.classList.remove("attack-target-out-of-range");

        });


    document
        .querySelector(
            ".attack-selection-notice"
        )
        ?.remove();

}

/*==========================================================
=              APLICAR ATAQUE AO ALVO
==========================================================*/

function applyPendingAttackToTarget(
    type,
    entity
){

    if(!pendingAttackApplication){

        return;

    }
    if(type==="player"||type==="enemy"){
        const observer=pendingAttackApplication.attackerEnemyId?combatModel("enemy",pendingAttackApplication.attackerEnemyId):combatModel("player",pendingAttackApplication.attackerCharacterId)||currentTableCharacter;
        pendingAttackApplication.surpriseAttack=conditionStacks(observer,"desprevenido")>0;
        if(!seesCombatTarget(observer,combatModel(type,entity.characterId||entity.enemyId||entity.id))){addLocalAttackNotice("Percepção insuficiente para atacar esse alvo furtivo.");return;}
        const redirected=protectionTarget(type,entity);
        if(redirected?.entity){type=redirected.type;entity=redirected.entity;}
    }


    const targetPosition=Number(entity?.position)||0;
    if(!window.ECO_ZONES?.enabled()&&targetPosition&&!(pendingAttackApplication.targetPositions||[1,2,3,4,5,6]).includes(targetPosition)){
        addLocalAttackNotice(`Alvo fora da distância de ${pendingAttackApplication.attackName}. Posições permitidas: ${(pendingAttackApplication.targetPositions||[]).join(", ")}.`);
        return;
    }
    if(type==="enemy"&&pendingAttackApplication.forcedTargetEnemyId&&String(entity?.enemyId||entity?.id)!==String(pendingAttackApplication.forcedTargetEnemyId)){
        addLocalAttackNotice("O Ataque de Oportunidade só pode atingir a ameaça que provocou a reação.");
        return;
    }

    if(type==="enemy"){
        const advanced=currentTableCampaign?.combat?.advancedAbilities,rompedor=advanced?.rompedorTarget;
        if(rompedor?.active&&String(rompedor.characterId)===String(pendingAttackApplication.attackerCharacterId)&&String(rompedor.enemyId)===String(entity?.enemyId||entity?.id)){
            pendingAttackApplication.noBlock=true;
            const message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===pendingAttackApplication.messageId);if(message)message.noBlock=true;
            delete advanced.rompedorTarget;saveTableCampaign();
        }
        resolveAttackAgainstEnemy(entity);
        return;
    }


    if(
        type !== "player" ||
        !entity?.characterId
    ){

        addLocalAttackNotice(
            "Nesta etapa, ataques automáticos só podem selecionar personagens."
        );

        return;

    }


    const targetCharacter =
        getLiveCharacter(
            entity.characterId
        ) || (currentTableRole==="master"&&entity.onlinePresence&&pendingAttackApplication.attackerEnemyId
            ?window.ECO_ONLINE_TABLE?.targetModel(entity.characterId):null);


    if(!targetCharacter){

        addLocalAttackNotice(
            "A ficha do alvo não foi encontrada."
        );

        return;

    }
    if(entity.onlinePresence&&(currentTableCampaign.combat?.pendingAttack?.active||window.ECO_ONLINE_TABLE?.isWaiting(currentTableCampaign.combat)||currentTableCampaign.combat?.damageContext?.active)){
        addLocalAttackNotice("Conclua o ataque online anterior primeiro.");
        return;
    }

    if(pendingAttackApplication.attackerEnemyId){
        const lock=currentTableCampaign?.combat?.abilityState?.caiDentro?.[String(pendingAttackApplication.attackerEnemyId)],round=Math.max(0,Number(currentTableCampaign?.combat?.round)||0);
        if(lock?.active&&Number(lock.round)===round&&String(lock.characterId)!==String(targetCharacter.id)){
            addLocalAttackNotice(`${pendingAttackApplication.attackerName||"A ameaça"} está sob Cai Dentro e só pode atacar ${lock.characterName||"o personagem que a desafiou"} nesta rodada.`);return;
        }
    }

    /*
        Impede atacar a própria ficha por engano.
        Remova esta verificação futuramente se quiser
        permitir ataques próprios.
    */

    if(
        pendingAttackApplication
            .attackerCharacterId &&
        pendingAttackApplication
            .attackerCharacterId ===
        targetCharacter.id
    ){

        addLocalAttackNotice(
            "Escolha outro personagem como alvo."
        );

        return;

    }

    if(pendingAttackApplication.attackerEnemyId&&!pendingAttackApplication.predatorApplied){const attacker=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(pendingAttackApplication.attackerEnemyId)),wounded=(targetCharacter.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado");if(attacker&&wounded&&enemyHasAbility(attacker,"predador")){pendingAttackApplication.attackResult=(Number(pendingAttackApplication.attackResult)||0)+3;pendingAttackApplication.predatorApplied=true;addSystemChatMessage(`${attacker.name} ativou Predador e recebeu +3 para acertar ${targetCharacter.name}.`);}}


    createAttackReactionRequest(
        targetCharacter
    );

}

function resolveAttackAgainstEnemy(enemy){
    if(!enemy||!pendingAttackApplication)return;
    if(pendingAttackApplication.attackerCharacterId&&!pendingAttackApplication.playerPredatorApplied){const attacker=getLiveCharacter(pendingAttackApplication.attackerCharacterId),wounded=(enemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="machucado");if(attacker&&wounded&&characterHasCombatAbility(attacker,"predador")){pendingAttackApplication.attackResult=(Number(pendingAttackApplication.attackResult)||0)+2;pendingAttackApplication.playerPredatorApplied=true;const message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===pendingAttackApplication.messageId);if(message)message.total=(Number(message.total)||0)+2;addSystemChatMessage(`${attacker.name} recebeu +2 no ataque de Predador contra ${enemy.name||"a ameaça"}.`)}}
    if(pendingAttackApplication.attackerCharacterId&&!pendingAttackApplication.newPowerBonusesApplied){const attacker=getLiveCharacter(pendingAttackApplication.attackerCharacterId),enemyId=enemy.enemyId||enemy.id,position=Number(enemy.position)||0,marked=(enemy.conditions||[]).some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="marca"),sentence=window.ECO_POWERS_V3?.has?.(attacker,"sentenca")&&String(currentTableCampaign?.combat?.ecoV3Powers?.characters?.[attacker.id]?.sentenceTarget)===String(enemyId);let bonus=0;if(characterHasCombatAbility(attacker,"atirador")&&position>=4)bonus+=2;if(marked)bonus+=2;if(sentence)bonus+=3;if(bonus)pendingAttackApplication.attackResult=(Number(pendingAttackApplication.attackResult)||0)+bonus;pendingAttackApplication.newPowerBonusesApplied=true;}
    if(pendingAttackApplication.desprevenido===true){enemy.conditions=Array.isArray(enemy.conditions)?enemy.conditions:[];enemy.conditions=enemy.conditions.filter(condition=>!(normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="desprevenido"&&condition.source==="ataque-de-oportunidade"));enemy.conditions.push({id:"desprevenido",name:"Desprevenido",icon:"😶",description:"Não pode reagir e sofre -5 Defesa contra este Ataque de Oportunidade.",source:"ataque-de-oportunidade",temporary:true});}
    if(enemyHasAbility(enemy,"espinhoso")&&pendingAttackApplication.attackerCharacterId){const attacker=getLiveCharacter(pendingAttackApplication.attackerCharacterId);if(attacker)damageCharacterFromAbility(attacker,Math.max(0,Number(enemy.corpo)||0),`Espinhoso de ${enemy.name||"Ameaça"}`);}
    if(enemyHasAbility(enemy,"toque-da-morte")&&normalizeEnemyAbilityId(pendingAttackApplication.attackSkill)==="luta"&&pendingAttackApplication.attackerCharacterId){const attacker=getLiveCharacter(pendingAttackApplication.attackerCharacterId);if(attacker){attacker.age=(Number(attacker.age)||0)+3;saveDamagedCharacter(attacker);addSystemChatMessage(`${attacker.name||"O atacante"} envelheceu 3 anos ao atacar ${enemy.name||"a ameaça"} com Luta.`);}}
    currentTableCampaign.combat=currentTableCampaign.combat||{};
    currentTableCampaign.combat.pendingEnemyAttack={id:`enemy_attack_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,active:true,resolved:false,messageId:pendingAttackApplication.messageId,attackName:pendingAttackApplication.attackName,attackResult:Math.max(0,Number(pendingAttackApplication.attackResult)||0),attackerCharacterId:pendingAttackApplication.attackerCharacterId||null,attackerName:pendingAttackApplication.attackerName||"Atacante",targetEnemyId:enemy.enemyId||enemy.id,targetName:enemy.name||"Ameaça",surpriseAttack:pendingAttackApplication.surpriseAttack,desprevenido:pendingAttackApplication.desprevenido===true,noBlock:pendingAttackApplication.noBlock===true,wideAttack:!!(currentTableCampaign.chatMessages||[]).find(m=>m.id===pendingAttackApplication.messageId)?.wideAttack,onlineStrike:pendingAttackApplication.onlineStrike||null,createdAt:Date.now()};
    saveTableCampaign();cancelAttackTargetSelection();answerEnemyAttackReaction(currentTableCampaign.combat.pendingEnemyAttack.desprevenido?"surprised":"guard");
}

function checkPendingEnemyAttackReaction(){
    if(currentTableRole!=="master"||!currentTableCampaign)return;
    const request=currentTableCampaign.combat?.pendingEnemyAttack;
    if(!request||request.active!==true||request.resolved===true)return;
    const enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(request.targetEnemyId));
    if(!enemy)return;
    answerEnemyAttackReaction(request.desprevenido?"surprised":"guard");
}

function answerEnemyAttackReaction(reactionType){
    refreshCurrentTableCampaign();
    const request=currentTableCampaign.combat?.pendingEnemyAttack,enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(request?.targetEnemyId));
    if(!request||!enemy||request.active!==true)return;
    enemy.status=enemy.status&&typeof enemy.status==="object"?enemy.status:{};
    const pressure=Math.max(0,Number(enemy.combatPressure)||0),baseDefense=Math.max(0,(Number(enemy.defense)||0)-pressure-(conditionStacks(enemy,"chamas")?2:0)-(conditionStacks(enemy,"caido")?3:0)),baseRD=Math.max(0,Number(enemy.rd)||0),currentPA=Math.max(0,Number(enemy.status.paAtual??enemy.paAtual??enemy.pa)||0),state=enemyAbilityState(enemy),round=enemyCombatRound();
    let cost=0,finalDefense=baseDefense,reactionRD=baseRD,reactionName="Guardar",dodgeResult=null,majorTriggered=false;
    if(["dodge","block","counter"].includes(reactionType)){cost=1;if(currentPA<1)return;}
    if(reactionType==="surprised"){
        reactionName="Ataque Surpresa";finalDefense=baseDefense;
    }else if(reactionType==="dodge"){
        reactionName="Esquivar";
        dodgeResult=rollEnemyTrainedTest(enemy,"Presteza");finalDefense+=Math.max(0,Number(dodgeResult?.total)||0);
        if(state.esquivaMaiorArmed&&enemyHasAbility(enemy,"esquiva-maior")){majorTriggered=true;reactionRD=baseRD*2;state.esquivaMaiorArmed=false;state.esquivaMaiorUsedRound=round;state.esquivaMaiorSceneUses=Math.max(0,Number(state.esquivaMaiorSceneUses)||0)+1;}
    }else if(reactionType==="block"){reactionName="Bloquear";reactionRD=baseRD+Math.max(0,Number(enemy.corpo)||0);}else if(reactionType==="counter")reactionName="Contra-atacar";else reactionType="guard";
    enemy.status.paAtual=Math.max(0,currentPA-cost);enemy.paAtual=enemy.status.paAtual;
    if(!request.surpriseAttack&&!request.desprevenido&&spendPreparedReaction(enemy,"reacao-esquiva"))finalDefense+=5;
    const preparedCounter=takeCounter(enemy,request,"enemy");
    const hit=!consumeMiragem(enemy)&&Number(request.attackResult)>=finalDefense;
    if(hit){enemy.combatPressure=pressure+2;}
    request.active=false;request.resolved=true;request.hit=hit;request.reaction={type:reactionType,name:majorTriggered?"Esquiva Maior":reactionName,paCost:cost,baseDefense,finalDefense,baseRD,reactionRD,majorTriggered,answeredAt:Date.now()};
    const message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===request.messageId);if(message){message.applied=true;message.appliedAt=Date.now();message.attackApplication={targetEnemyId:enemy.enemyId||enemy.id,targetName:enemy.name||"Ameaça",attackResult:Number(request.attackResult)||0,finalDefense,reaction:majorTriggered?"Esquiva Maior":reactionName,hit};}
    currentTableCampaign.combat.damageContext=hit?{id:`damage_${Date.now()}`,active:true,attackRequestId:request.id,surpriseAttack:!!(request.surpriseAttack||request.desprevenido),wideAttack:request.wideAttack===true,preparedCounter,targetEnemyId:enemy.enemyId||enemy.id,targetName:enemy.name||"Ameaça",reaction:majorTriggered?"esquiva-maior":reactionType,damageReduction:reactionRD,consumed:false,createdAt:Date.now()}:null;
    if(request.desprevenido===true)enemy.conditions=(enemy.conditions||[]).filter(condition=>!(normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="desprevenido"&&condition.source==="ataque-de-oportunidade"));
    saveTableCampaign();closeCurrentPanel();renderPublicChat();if(dodgeResult)addRollChatMessage(`Esquiva • ${enemy.name}`,dodgeResult.formula||"Presteza",dodgeResult.total,enemyRollDetail(dodgeResult));addSystemChatMessage(`${enemy.name} escolheu ${majorTriggered?"Esquiva Maior":reactionName}. Ataque ${Number(request.attackResult)||0} contra Defesa ${finalDefense}: ${hit?"acertou":"errou"}.${hit?` RD para o próximo dano: ${reactionRD}.`:""}`);
    if(!hit)deliverCounter(preparedCounter);
    if(request.onlineStrike)window.ECO_ONLINE_TABLE?.finishStrike(request);
    if(reactionType==="counter"&&!hit&&window.ECO_THREAT_AI?.enabled(enemy))window.ECO_THREAT_AI.queueCounter(enemy);
    else if(reactionType==="counter"&&!hit)rollEnemySkill(enemy,"Luta",{label:`Contra-ataque • ${enemy.name}`,rollKind:"attack",attackName:"Contra-ataque",enemyInstanceId:enemy.enemyId||enemy.id,attackVariant:"counter",applied:false});
    if(request.wideAttack===true&&!hit)setTimeout(()=>window.ECO_CONTINUE_WIDE_ATTACK?.(request.id),0);
}

/*==========================================================
=              CRIAR PEDIDO DE REAÇÃO
==========================================================*/

function createAttackReactionRequest(
    targetCharacter
){

    if(
        !pendingAttackApplication ||
        !currentTableCampaign
    ){

        return;

    }


    if(
        !currentTableCampaign.combat ||
        typeof currentTableCampaign.combat !==
        "object"
    ){

        currentTableCampaign.combat =
            createDefaultCombatState();

    }


    const requestId =
        `attack_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2,8)}`;


    currentTableCampaign
        .combat
        .pendingAttack = {
            surpriseAttack:pendingAttackApplication.surpriseAttack,

            id:
                requestId,

            active:
                true,

            messageId:
                pendingAttackApplication
                    .messageId,

            attackName:
                pendingAttackApplication
                    .attackName,

            attackResult:
                pendingAttackApplication
                    .attackResult,

            attackIndex:
                pendingAttackApplication
                    .attackIndex,

            attackerCharacterId:
                pendingAttackApplication
                    .attackerCharacterId,

            attackerEnemyId:
                pendingAttackApplication
                    .attackerEnemyId,

            attackerName:
                pendingAttackApplication
                    .attackerName,

            targetCharacterId:
                targetCharacter.id,

            onlineTarget:
                Boolean(currentTableRole==="master"&&currentTableCampaign.players?.some(player=>player.onlinePresence&&player.characterId===targetCharacter.id)),

            targetName:
                targetCharacter.name ||
                "Alvo",

            reaction:
                null,

            resolved:
                false,

            createdAt:
                Date.now()

        };

const attackerName =
    pendingAttackApplication
        .attackerName ||
    "O atacante";


saveTableCampaign();

cancelAttackTargetSelection();


addSystemChatMessage(
    `${attackerName} atacou ${targetCharacter.name || "o alvo"}.`
);


if(currentTableCampaign.combat.pendingAttack.onlineTarget&&window.ECO_ONLINE_TABLE?.resolveDefense(targetCharacter.id,requestId))return;
answerAttackReaction("guard",targetCharacter);

}

/*==========================================================
=              VERIFICAR REAÇÃO PENDENTE
==========================================================*/

function checkPendingAttackReaction(){

    if(
        currentTableRole !== "player" ||
        !currentTableCharacter ||
        !currentTableCampaign
    ){

        return;

    }


    const request =
        currentTableCampaign
            .combat
            ?.pendingAttack;


    if(
        !request ||
        request.active !== true ||
        request.resolved === true
    ){

        return;

    }


    if(
        request.targetCharacterId !==
        currentTableCharacter.id
    ){

        return;

    }


    if(request.reaction){

        return;

    }


    if(
        lastAttackReactionShown ===
        request.id
    ){

        return;

    }


    lastAttackReactionShown =
        request.id;

    answerAttackReaction("guard");

}

/*==========================================================
=              PAINEL DE REAÇÃO
==========================================================*/

function openAttackReactionPanel(
    request
){
    if(window.ECO_ZONES?.enabled()){
        openTablePanel("DEFESA","Ataque recebido",'<button type="button" class="primary-button" id="ecoKeepDefense">Manter defesa</button>');
        document.getElementById("ecoKeepDefense").onclick=()=>answerAttackReaction("guard");
        return;
    }

    refreshCurrentTableCharacter();


    const character =
        currentTableCharacter;


    const currentPA =
        Math.max(
            0,
            Number(
                character.status?.paAtual
            ) || 0
        );


    const defense =
        Math.max(
            0,
            Number(
                character.defense?.total
            ) || 0
        );


    const rd =
        Math.max(
            0,
            Number(
                character.damageReduction?.total
            ) || 0
        );


    const vig =
        Math.max(
            0,
            Number(
                character.attributes?.vig
            ) || 0
        );


    openTablePanel(
        "REAÇÃO",
        "Você foi atacado",
        `

        <div class="table-panel-section">

            <div class="table-panel-card attack-reaction-summary">

                <h3>

                    ${escapeTableHTML(
                        request.attackerName ||
                        "Atacante"
                    )}

                </h3>

                <p>

                    Ataque:
                    <strong>

                        ${escapeTableHTML(
                            request.attackName ||
                            "Ataque"
                        )}

                    </strong>

                </p>

                <p>

                    Resultado do ataque:
                    <strong>

                        ${Number(
                            request.attackResult
                        ) || 0}

                    </strong>

                </p>

                <p>

                    Sua Defesa:
                    <strong>
                        ${defense}
                    </strong>

                </p>

                <p>

                    Seu PA:
                    <strong>
                        ${currentPA}
                    </strong>

                </p>

            </div>


            <div class="attack-reaction-grid">

                <button
                    type="button"
                    class="attack-reaction-button"
                    data-reaction="dodge"
                    ${currentPA < 1 ? "disabled" : ""}>

                    <strong>
                        Esquivar
                    </strong>

                    <span>
                        1 PA • soma Presteza à Defesa
                    </span>

                </button>


                <button
                    type="button"
                    class="attack-reaction-button"
                    data-reaction="block"
                    ${currentPA < 1 ? "disabled" : ""}>

                    <strong>
                        Bloquear
                    </strong>

                    <span>
                        1 PA • RD ${rd} + VIG ${vig}
                    </span>

                </button>

                <button
    type="button"
    class="attack-reaction-button"
    data-reaction="counter"
    ${currentPA < 1 ? "disabled" : ""}>

    <strong>
        Contra-atacar
    </strong>

    <span>
        1 PA • após resolver o ataque, pode atacar o agressor
    </span>

</button>


<button
    type="button"
    class="attack-reaction-button"
    data-reaction="ability">

    <strong>
        Habilidade
    </strong>

    <span>
        Usar uma habilidade de reação adquirida
    </span>

</button>

<button
    type="button"
    class="attack-reaction-button"
    data-reaction="assimilation">

    <strong>Assimilação</strong>

    <span>Usar uma Assimilação de reação</span>

</button>


                <button
                    type="button"
                    class="attack-reaction-button"
                    data-reaction="guard">

                    <strong>
                        Guardar
                    </strong>

                    <span>
                        Não gasta PA
                    </span>

                </button>

            </div>

        </div>

        `
    );


    document
        .querySelectorAll(
            ".attack-reaction-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                   const reaction =
    button.dataset.reaction;


if(reaction === "ability"){

    openAttackReactionAbilityPanel();

    return;

}

if(reaction === "assimilation"){

    openAttackReactionAssimilationPanel();

    return;

}


answerAttackReaction(
    reaction
);

                }
            );

        });

}

/*==========================================================
=              HABILIDADES DE REAÇÃO
==========================================================*/

function openAttackReactionAbilityPanel(){

    refreshCurrentTableCharacter();


    const character =
        currentTableCharacter;


const abilities =
    getCharacterAcquiredAbilities(
        character
    );


const reactionAbilityIds =
    ATTACK_REACTION_ABILITY_IDS;




        const availableAbilities =
    abilities
        .map(
            normalizeCharacterAbility
        )
        .filter(ability => {

            return reactionAbilityIds.includes(
                ability.id
            );

        });

    if(!availableAbilities.length){

        openTablePanel(
            "REAÇÃO",
            "Habilidades",
            `

                <div class="editor-empty-state">

                    <span>◇</span>

                    <p>
                        Nenhuma habilidade de reação disponível.
                    </p>

                    <button
                        type="button"
                        id="returnToAttackReaction"
                        class="secondary-button">

                        Voltar

                    </button>

                </div>

            `
        );


        document
            .getElementById(
                "returnToAttackReaction"
            )
            ?.addEventListener(
                "click",
                () => {

                    const request =
                        currentTableCampaign
                            .combat
                            ?.pendingAttack;


                    if(request){

                        openAttackReactionPanel(
                            request
                        );

                    }

                }
            );


        return;

    }


    openTablePanel(
        "REAÇÃO",
        "Escolher Habilidade",
        `

            <div class="table-panel-list">

${

    availableAbilities
        .map(ability => {

            const paCost =
                Number(
                    ability.useCost?.type === "pa"
                        ? ability.useCost.value
                        : ability.activationCost?.type === "pa"
                            ? ability.activationCost.value
                            : 0
                ) || 0;


            const currentPA =
                Number(
                    character.status?.paAtual
                ) || 0;


            const unavailable =
                paCost > currentPA;


            return `

                <button
                    type="button"
                    class="table-panel-card reaction-ability-choice"
                    data-ability-id="${escapeTableHTML(
                        ability.id
                    )}"
                    ${unavailable ? "disabled" : ""}>

                    <h3>
                        ${escapeTableHTML(
                            ability.name ||
                            "Habilidade"
                        )}
                    </h3>

                    <p>
                        ${escapeTableHTML(
                            ability.description ||
                            ""
                        )}
                    </p>

                    <span class="reaction-ability-cost">

                        ${
                            paCost > 0
                                ? `${paCost} PA`
                                : "Sem custo de PA"
                        }

                    </span>

                </button>

            `;

        })
        .join("")

}

            </div>

        `
    );


    document
        .querySelectorAll(
            ".reaction-ability-choice"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    selectAttackReactionAbility(
                        button.dataset.abilityId
                    );

                }
            );

        });

}

function openAttackReactionAssimilationPanel(){

    refreshCurrentTableCharacter();

    const character = currentTableCharacter;
    const assimilations = Array.isArray(character?.assimilations)
        ? character.assimilations
        : [];
    const hasPungencia = assimilations.some(item =>
        normalizeEnemyAbilityId(
            typeof item === "string"
                ? item
                : item?.id || item?.name
        ) === "pungencia"
    );
    const pa = Math.max(
        0,
        Number(character?.status?.paAtual) || 0
    );

    openTablePanel(
        "REAÇÃO",
        "Assimilações",
        `
            <div class="table-panel-list">
                ${
                    hasPungencia
                        ? `
                            <button
                                type="button"
                                class="table-panel-card reaction-assimilation-choice"
                                data-assimilation-id="pungencia"
                                ${pa < 1 ? "disabled" : ""}>
                                <h3>Pungência</h3>
                                <p>
                                    Gaste 1 PA para causar 2d6 de Sangue ao atacante.
                                    Depois escolha sua reação normal.
                                </p>
                                <span class="reaction-ability-cost">1 PA</span>
                            </button>
                        `
                        : `
                            <div class="editor-empty-state">
                                <p>Nenhuma Assimilação de reação disponível.</p>
                            </div>
                        `
                }
            </div>
            <button
                type="button"
                id="returnToAttackReaction"
                class="secondary-button full-button">
                Voltar
            </button>
        `
    );

    document
        .querySelector(".reaction-assimilation-choice")
        ?.addEventListener("click", () => {

            if(
                window.ECO_BLOOD_ASSIMILATION_AUTOMATION
                    ?.usePungenciaReaction?.(character)
            ){

                const request =
                    currentTableCampaign.combat?.pendingAttack;

                if(request){
                    openAttackReactionPanel(request);
                }

            }

        });

    document
        .getElementById("returnToAttackReaction")
        ?.addEventListener("click", () => {

            const request =
                currentTableCampaign.combat?.pendingAttack;

            if(request){
                openAttackReactionPanel(request);
            }

        });

}

function selectAttackReactionAbility(
    abilityId
){

    showLocalReactionMessage(
        `A habilidade ${abilityId} será implementada na etapa de habilidades de reação.`
    );

}

function showLocalReactionMessage(
    text
){

    const notice =
        document.createElement(
            "div"
        );


    notice.className =
        "damage-selection-notice";


    notice.innerHTML = `

        <strong>
            Habilidade
        </strong>

        <span>
            ${escapeTableHTML(text)}
        </span>

        <button type="button">
            Fechar
        </button>

    `;


    document.body.appendChild(
        notice
    );


    notice
        .querySelector("button")
        ?.addEventListener(
            "click",
            () => notice.remove()
        );

}


/*==========================================================
=              HABILIDADES ADQUIRIDAS
==========================================================*/

function getCharacterAcquiredAbilities(
    character
){

    if(!character){

        return [];

    }


    const possibleLists = [

        character.abilities,

        character.acquiredAbilities,

        character.systemData
            ?.abilities

    ];


    const abilities =
        possibleLists.find(
            list =>
                Array.isArray(list)
        ) || [];


    return abilities.filter(
        ability => {

            if(!ability){

                return false;

            }


            /*
                Algumas fichas podem guardar apenas o ID.
            */

            if(
                typeof ability ===
                "string"
            ){

                return Boolean(
                    ability.trim()
                );

            }


            return Boolean(
                ability.id ||
                ability.abilityId ||
                ability.name
            );

        }
    );

}

/*==========================================================
=              NORMALIZAR HABILIDADE
==========================================================*/

function normalizeCharacterAbility(
    ability
){

    if(
        typeof ability ===
        "string"
    ){

        const abilityId =
            ability
                .trim()
                .toLowerCase();


        const definition =
            typeof CHARACTER_ABILITIES !==
            "undefined"
                ? CHARACTER_ABILITIES.find(
                    item =>
                        item.id ===
                        abilityId
                )
                : null;


        return definition || {

            id:
                abilityId,

            name:
                ability,

            description:
                ""

        };

    }


    return {

        ...ability,

        id:
            String(
                ability.id ||
                ability.abilityId ||
                ""
            )
                .trim()
                .toLowerCase()

    };

}
/*==========================================================
=              ROLAR PRESTEZA DA ESQUIVA
==========================================================*/

/*==========================================================
=              PRESTEZA DA ESQUIVA
==========================================================*/

function rollDodgeReadiness(
    character
){

    const readiness =
        getCharacterReadinessSkill(
            character
        );


    if(!readiness){

        return {

            total:0,

            trainingValue:0,

            modifier:0,

            formula:"0",

            detail:"Sem treino em Presteza"

        };

    }


    const trainingFormula =
        readiness.training &&
        readiness.training !== "0"
            ? String(
                readiness.training
            )
            : "0";


    const trainingResult =
        rollDiceExpression(
            trainingFormula
        );


    const trainingValue =
        Math.max(
            0,
            Number(
                trainingResult?.total
            ) || 0
        );


    let conditionModifier = 0;


    if(
        typeof getTableSkillConditionModifier ===
        "function"
    ){

        conditionModifier =
            Number(
                getTableSkillConditionModifier(
                    character,
                    readiness
                )
            ) || 0;

    }


    const modifier =
        (
            Number(
                readiness.bonus
            ) || 0
        )
        +
        (
            Number(
                readiness.penalty
            ) || 0
        )
        +
        conditionModifier;


    return {

        total:
            trainingValue +
            modifier,

        trainingValue,

        modifier,

        formula:
            trainingFormula,

        detail:
            `${trainingFormula}: ${trainingValue}` +
            (
                modifier
                    ? ` ${modifier >= 0 ? "+" : ""}${modifier}`
                    : ""
            )

    };

}

/*==========================================================
=              RESPONDER ATAQUE
==========================================================*/

function answerAttackReaction(reactionType,explicitTarget=null){

    refreshCurrentTableCampaign();

    refreshCurrentTableCharacter();


    const request =
        currentTableCampaign
            .combat
            ?.pendingAttack;


    const character = explicitTarget||currentTableCharacter;


    if(
        !request ||
        !character ||
        request.targetCharacterId !==
        character.id ||
        request.resolved === true
    ){

        closeCurrentPanel();

        return;

    }


    if(
        !character.status ||
        typeof character.status !== "object"
    ){

        character.status = {};

    }

    ensureCharacterHeart(character);


    const npcProtection=currentTableCampaign?.combat?.npcAssists?.[character.id],npcProtectionActive=npcProtection&&Number(npcProtection.round)===enemyCombatRound();

    const pressurePenalty=Math.max(0,Number(character.combatPressure)||0);
    const baseDefense =
        Math.max(
            0,
            Number(
                character.defense?.total
            ) - pressurePenalty || 0
        );


    const baseRD =
        Math.max(
            0,
            Number(
                character
                    .damageReduction
                    ?.total
            ) || 0
        );


    const currentPA =
        Math.max(
            0,
            Number(
                character.status.paAtual
            ) || 0
        );


    let paCost = 0;

    let finalDefense =
        baseDefense+(npcProtectionActive?Number(npcProtection.defenseBonus)||0:0);

    let reactionRD =
        baseRD+(npcProtectionActive?Number(npcProtection.rdBonus)||0:0);

    let readinessResult =
        null;


if(reactionType === "dodge"){

    paCost = 1;


    if(currentPA < paCost){

        addSystemChatMessage(
            `${character.name} não possui PA suficiente para Esquivar.`
        );

        return;

    }


    readinessResult =
        rollDodgeReadiness(
            character
        );


    finalDefense =
        baseDefense +(npcProtectionActive?Number(npcProtection.defenseBonus)||0:0)+
        Math.max(
            0,
            Number(
                readinessResult.total
            ) || 0
        );

}
    else if(reactionType === "block"){

        paCost = 1;


        if(currentPA < paCost){

            addSystemChatMessage(
                `${character.name} não possui PA suficiente para Bloquear.`
            );

            return;

        }


        reactionRD +=
            Math.max(
                0,
                Number(
                    character.attributes?.vig
                ) || 0
            );

    }

else if(reactionType === "counter"){

    paCost = 1;


    if(currentPA < paCost){

        addSystemChatMessage(
            `${character.name} não possui PA suficiente para Contra-atacar.`
        );

        return;

    }


    /*
        Contra-atacar não altera a Defesa.
        O ataque original é resolvido normalmente.
    */

    finalDefense =
        baseDefense;


    reactionRD =
        baseRD;

}

    else{

        reactionType =
            "guard";

        paCost =
            0;

    }


    const mirrored=consumeMiragem(character);
    const preparedCounter=takeCounter(character,request,"player");
    if(!request.surpriseAttack&&!request.desprevenido&&spendPreparedReaction(character,"reacao-esquiva"))finalDefense+=5;
    character.status.paAtual =
        Math.max(
            0,
            currentPA -
            paCost
        );


    saveDamagedCharacter(
        character
    );


    request.reaction = {

        type:
            reactionType,

        paCost,

        baseDefense,

        finalDefense,

        baseRD,

        reactionRD,

        readiness:
            readinessResult,

        answeredAt:
            Date.now()

    };


    request.resolved =
        true;


    request.active =
        false;


    /*
        Empate pertence ao atacante.
    */

    request.hit = !mirrored &&
        Number(
            request.attackResult
        ) >=
        finalDefense;

        if(request.hit){
            const abilities=[character.abilities,character.acquiredAbilities,character.habilidades].find(Array.isArray)||[];
            const perfectDefense=abilities.some(ability=>normalizeEnemyAbilityId(typeof ability==="string"?ability:ability.id||ability.name)==="defesa-perfeita");
            if(!perfectDefense){
                character.combatPressure=pressurePenalty+2;
                saveDamagedCharacter(character);
            }
        }

        if(request.hit){

    currentTableCampaign
        .combat
        .damageContext = {
            surpriseAttack:!!(request.surpriseAttack||request.desprevenido),

            id:
                `damage_${Date.now()}`,

            active:
                true,

            attackRequestId:
                request.id,

            attackName:
                request.attackName,

            attackerCharacterId:
                request.attackerCharacterId ||
                null,

            targetCharacterId:
                character.id,

            targetName:
                character.name ||
                "Alvo",

            reaction:
                reactionType,

            damageReduction:
                reactionType === "block"
                    ? reactionRD
                    : baseRD,

            consumed:
                false,

            createdAt:
                Date.now()

        };

}
else{

    currentTableCampaign
        .combat
        .damageContext =
        null;

}

        if(
    reactionType === "counter"
){

    currentTableCampaign
        .combat
        .counterAttackOpportunity = {

            id:
                `counter_${Date.now()}`,

            active:
                true,

            characterId:
                character.id,

            characterName:
                character.name ||
                "Personagem",

            targetCharacterId:
                request.attackerCharacterId ||
                null,

            targetName:
                request.attackerName ||
                "Atacante",

            originalAttackId:
                request.id,

            createdAt:
                Date.now()

        };

}


    if(request.hit&&currentTableCampaign.combat.damageContext)currentTableCampaign.combat.damageContext.preparedCounter=preparedCounter;
    request.updatedAt =
        Date.now();


    currentTableCampaign
        .combat
        .updatedAt =
        Date.now();


    markAttackMessageAsApplied(
        request
    );

    if(request.hit&&request.attackerEnemyId){
        const attackingEnemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(request.attackerEnemyId));
        if(attackingEnemy&&enemyHasAbility(attackingEnemy,"vampirismo")){
            const vampirism=rollDiceExpression("1d10");
            if(vampirism){addRollChatMessage(`Vampirismo • ${attackingEnemy.name}`,"1d10",vampirism.total,enemyRollDetail(vampirism));healEnemy(attackingEnemy,vampirism.total,"Vampirismo");}
        }
    }


    saveTableCampaign();


    closeCurrentPanel();


    refreshCurrentTableCharacter();

    refreshOpenCharacterPanel();

    renderPublicChat();


    if(!request.hit)deliverCounter(preparedCounter);
    publishAttackResult(
        request,
        character
    );

    if(
    reactionType === "counter"
){

    openCounterAttackPanel();

}

}

/*==========================================================
=              PAINEL DE CONTRA-ATAQUE
==========================================================*/

function openCounterAttackPanel(){

    refreshCurrentTableCharacter();


    const opportunity =
        currentTableCampaign
            .combat
            ?.counterAttackOpportunity;


    if(
        !opportunity ||
        opportunity.active !== true ||
        opportunity.characterId !==
        currentTableCharacter?.id
    ){

        return;

    }


const attacks =
    getCharacterReadyAttacks(
        currentTableCharacter
    );


    const validAttacks =
        attacks.filter(
            attack =>
                attack &&
                (
                    attack.name ||
                    attack.roll
                )
        );


    openTablePanel(
        "REAÇÃO",
        "Contra-atacar",
        `

            <div class="table-panel-card">

                <h3>
                    Alvo: ${escapeTableHTML(
                        opportunity.targetName ||
                        "Atacante"
                    )}
                </h3>

                <p>
                    Escolha um ataque ou dispense o contra-ataque para continuar.
                </p>

            </div>


            <div class="table-panel-list">

                ${
                    validAttacks.length
                        ? validAttacks
                            .map((attack,index) => `

                                <button
                                    type="button"
                                    class="table-panel-card counter-attack-choice"
                                    data-attack-index="${index}">

                                    <h3>
                                        ${escapeTableHTML(
                                            attack.name ||
                                            `Ataque ${index + 1}`
                                        )}
                                    </h3>

                                    <p>
                                        ${escapeTableHTML(
                                            attack.roll ||
                                            "Sem fórmula"
                                        )}
                                    </p>

                                </button>

                            `)
                            .join("")
                        : `

                            <div class="editor-empty-state">

                                <span>⚔</span>

                                <p>
                                    Nenhum ataque rápido configurado.
                                </p>

                            </div>

                        `
                }

            </div>
            <button type="button" id="skipCombatCounter" class="secondary-button">Dispensar contra-ataque</button>

        `
    );

    document.getElementById("skipCombatCounter")?.addEventListener("click",()=>{
        refreshCurrentTableCampaign();
        const live=currentTableCampaign?.combat?.counterAttackOpportunity;
        if(live?.id!==opportunity.id||live.characterId!==currentTableCharacter?.id)return;
        live.active=false;
        saveTableCampaign();
        closeCurrentPanel();
    });

    document
        .querySelectorAll(
            ".counter-attack-choice"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    rollCounterAttack(
                        Number(
                            button.dataset.attackIndex
                        )
                    );

                }
            );

        });

}

function rollCounterAttack(
    attackIndex
){

    refreshCurrentTableCampaign();

    refreshCurrentTableCharacter();


    const opportunity =
        currentTableCampaign
            .combat
            ?.counterAttackOpportunity;


    if(
        !opportunity ||
        opportunity.active !== true
    ){

        return;

    }


const attacks =
    getCharacterReadyAttacks(
        currentTableCharacter
    );


const attack =
    attacks[attackIndex];


    if(!attack){

        return;

    }


const rawFormula =
    attack.attack ||
    attack.roll ||
    attack.test ||
    attack.formula ||
    "1d20";


const formula =
    resolveCharacterFormula(
        rawFormula,
        currentTableCharacter
    );


    const result =
        rollDiceExpression(
            formula
        );


    if(!result){

        return;

    }


    addRollChatMessage(

        `Contra-ataque • ${attack.name || "Ataque"}`,

        formula,

        result.total,

        result.detail ||
        "",

        {

            rollKind:
                "attack",

            attackIndex,

            attackName:
                attack.name ||
                "Ataque",

            attackSkill:
                attack.skill ||
                attack.skillName ||
                attack.testSkill ||
                null,

            applied:
                false,

            isCounterAttack:
                true,

            forcedTargetCharacterId:
                opportunity.targetCharacterId

        }

    );


    opportunity.active =
        false;


    opportunity.usedAt =
        Date.now();


    saveTableCampaign();


    closeCurrentPanel();

}

/*==========================================================
=              ATAQUES PRONTOS DA FICHA
==========================================================*/

function getCharacterReadyAttacks(
    character
){

    if(!character){

        return [];

    }


    const possibleLists = [

        character.quickAttacks,

        character.attacks,

        character.combatAttacks,

        character.attackList

    ];


    const attackList =
        possibleLists.find(
            list =>
                Array.isArray(list)
        ) || [];


    return attackList.filter(
        attack => {

            if(!attack){

                return false;

            }


            const name =
                String(
                    attack.name ||
                    attack.title ||
                    ""
                ).trim();


            const attackFormula =
                String(
                    attack.attack ||
                    attack.roll ||
                    attack.test ||
                    attack.formula ||
                    ""
                ).trim();


            return Boolean(
                name &&
                attackFormula
            );

        }
    );

}

/*==========================================================
=              MARCAR ATAQUE COMO APLICADO
==========================================================*/

function markAttackMessageAsApplied(
    request
){

    const messages =
        Array.isArray(
            currentTableCampaign
                .chatMessages
        )
            ? currentTableCampaign
                .chatMessages
            : [];


    const message =
        messages.find(
            item =>
                item.id ===
                request.messageId
        );


    if(!message){

        return false;

    }


    message.applied =
        true;


    message.appliedAt =
        Date.now();


    message.attackApplication = {

        requestId:
            request.id,

        targetCharacterId:
            request.targetCharacterId,

        attackerEnemyId:
            request.attackerEnemyId ||
            null,

        targetName:
            request.targetName,

        attackResult:
            Number(
                request.attackResult
            ) || 0,

        reaction:
            request.reaction?.type ||
            "guard",

        baseDefense:
            request.reaction
                ?.baseDefense || 0,

        finalDefense:
            request.reaction
                ?.finalDefense || 0,

        reactionRD:
            request.reaction
                ?.reactionRD || 0,

        paCost:
            request.reaction
                ?.paCost || 0,

        hit:
            Boolean(
                request.hit
            )

    };


    return true;

}

/*==========================================================
=              RESULTADO DO ATAQUE
==========================================================*/

function publishAttackResult(
    request,
    targetCharacter
){

    const reactionNames = {

        dodge:
            "Esquivar",

        block:
            "Bloquear",

        guard:
            "Guardar"

    };


    const reactionName =
        reactionNames[
            request.reaction?.type
        ] ||
        "Guardar";


    const attackResult =
        Number(
            request.attackResult
        ) || 0;


    const defense =
        Number(
            request.reaction
                ?.finalDefense
        ) || 0;


    const hit =
        request.hit === true;


    const parts = [

        `${targetCharacter.name || "O alvo"} escolheu ${reactionName}.`,

        `Ataque ${attackResult} contra Defesa ${defense}.`,

        hit
            ? "O ataque acertou."
            : "O ataque errou."

    ];


    if(
        request.reaction?.type ===
        "block"
    ){

        parts.push(
            `Se houver dano, a RD deste ataque será ${request.reaction.reactionRD}.`
        );

    }


    addSystemChatMessage(
        parts.join(" ")
    );

}

/*==========================================================
=              BOTÃO APLICAR DANO
==========================================================*/

function bindApplyDamageButtons(){

    document
        .querySelectorAll(
            ".chat-apply-damage-button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    startDamageTargetSelection(
                        button.dataset.messageId
                    );

                }
            );

        });

}

function formatPublicChatTime(
    timestamp
){

    const date =
        new Date(
            Number(timestamp) ||
            Date.now()
        );


    return date.toLocaleTimeString(
        "pt-BR",
        {
            hour:
                "2-digit",

            minute:
                "2-digit"
        }
    );

}

/*==========================================================
=              INICIAR SELEÇÃO DE ALVO
==========================================================*/

function startDamageTargetSelection(
    messageId
){

    /* Encerra qualquer seleção anterior antes de armar o dano novo. */
    if(pendingAttackApplication){
        cancelAttackTargetSelection();
    }

    if(pendingDamageApplication){
        cancelDamageTargetSelection();
    }

    refreshCurrentTableCampaign();


    const messages =
        Array.isArray(
            currentTableCampaign
                .chatMessages
        )
            ? currentTableCampaign
                .chatMessages
            : [];


    const message =
        messages.find(
            item =>
                item.id ===
                messageId
        );


    if(!message){

        addSystemChatMessage(
            "A rolagem de dano não foi encontrada."
        );

        return;

    }


    if(
        message.rollKind !== "damage"
    ){

        return;

    }


    if(message.applied === true){

        addSystemChatMessage(
            "Esse dano já foi aplicado."
        );

        return;

    }


    pendingDamageApplication = {

        messageId:
            message.id,

        damage:
            Math.max(
                0,
                Number(
                    message.total
                ) || 0
            ),

        attackName:
            message.attackName ||
            "Ataque",

        attackerCharacterId:
            message.characterId ||
            null,

        attackerEnemyId:
            message.enemyInstanceId ||
            null,

        author:
            message.author ||
            "Atacante",

        element:message.element||message.damageElement||null,

        damageType:message.damageType||message.tipoDano||message.element||message.damageElement||"impacto",

        isRitual:message.isRitual===true||message.rollKind==="ritual-damage"

        ,attackIndex:message.attackIndex??null

        ,targetPositions:Array.isArray(message.targetPositions)&&message.targetPositions.length
            ? message.targetPositions.map(Number)
            : [1,2,3,4,5,6]

        ,ignoreRD:Math.max(0,Number(message.ignoreRD)||0)

    };


    document
        .querySelector(
            ".table-play-area"
        )
        ?.classList
        .add(
            "selecting-damage-target"
        );


    if(directCombatRoll(message,'damage'))return;
    markDamageTargets();


    addLocalDamageNotice(
        `Selecione no mapa quem receberá ${pendingDamageApplication.damage} de dano.`
    );

}

/*==========================================================
=              MARCAR ALVOS DE DANO
==========================================================*/

function markDamageTargets(){

    /*
        Nesta primeira versão, o dano automático
        funciona somente em personagens jogadores.

        Ameaças terão seus próprios PV de combate
        dentro da campanha posteriormente.
    */

    document
        .querySelectorAll(
            ".player-position.occupied, .enemy-position.occupied, .cinematic-slot.occupied"
        )
        .forEach(position => {
            const targetType=position.dataset.cinematicType||(position.classList.contains("enemy-position")?"enemy":"player"),targetPosition=Number(position.dataset.position),allowed=pendingDamageApplication?.targetPositions||[1,2,3,4,5,6],attackerIsPlayer=Boolean(pendingDamageApplication?.attackerCharacterId),correctSide=attackerIsPlayer?targetType==="enemy":targetType==="player";
            if(correctSide&&allowed.includes(targetPosition))position.classList.add("damage-target-selectable");
            else position.classList.add("damage-target-out-of-range");
        });

}

/*==========================================================
=              APLICAR DANO AO ALVO
==========================================================*/

function applySpecialDamage(actor,type,amount,isPlayer){
    if(!["mental","temporal","temporal-rejuvenescer","verdadeiro"].includes(type))return null;
    const value=Math.max(0,Math.trunc(Number(amount)||0));
    const status=actor.status||={};
    if(type==="mental"){
        const before=Number(status.pmAtual??status.pdAtual??actor.pm??0);
        status.pmAtual=status.pdAtual=Math.max(0,before-value);
        return "PM: "+before+" → "+status.pmAtual;
    }
    if(type.startsWith("temporal")){
        const before=Number(actor.age)||0;
        actor.age=Math.max(0,before+(type==="temporal"?value:-value));
        return "Idade: "+before+" → "+actor.age;
    }
    const before=Number(status.pvMax??actor.pv??status.pvAtual??0);
    status.pvMax=Math.max(0,before-value);
    if(isPlayer){
        actor.ecoV3||={};
        actor.ecoV3.trueDamage=(Number(actor.ecoV3.trueDamage)||0)+before-status.pvMax;
    }
    return "PV máximos: "+before+" → "+status.pvMax;
}
function applyPendingDamageToTarget(
    type,
    entity
){

    if(!pendingDamageApplication){

        return;

    }
    if(type==="player"||type==="enemy"){
        const damage=pendingDamageApplication,context=currentTableCampaign.combat?.damageContext;
        const confirmed=context?.active&&(type==="enemy"?context.targetEnemyId=== (entity.enemyId||entity.id):context.targetCharacterId===entity.characterId);
        if(!confirmed&&!damage.isRitual&&(damage.attackerCharacterId||damage.attackerEnemyId)){
            const observer=damage.attackerEnemyId?combatModel("enemy",damage.attackerEnemyId):combatModel("player",damage.attackerCharacterId);
            if(!seesCombatTarget(observer,combatModel(type,entity.characterId||entity.enemyId||entity.id))){addLocalDamageNotice("O alvo está furtivo para o atacante.");return;}
        }
        const redirected=protectionTarget(type,entity);
        if(redirected?.entity){type=redirected.type;entity=redirected.entity;}
    }


    if(type==="player")vulnerableDamage(combatModel(type,entity.characterId),pendingDamageApplication);
    if(type==="player"&&entity?.onlinePresence&&currentTableRole==="master"){
        if(!window.ECO_ONLINE_TABLE?.queueDamage(entity,pendingDamageApplication)){
            addLocalDamageNotice("Resolva primeiro o acerto online contra este jogador.");
            return;
        }
        const message=currentTableCampaign.chatMessages?.find(item=>item.id===pendingDamageApplication.messageId);
        if(message)message.applied=true;
        saveTableCampaign();
        cancelDamageTargetSelection();
        return;
    }

    const targetPosition=Number(entity?.position)||0;
    if(!window.ECO_ZONES?.enabled()&&targetPosition&&!(pendingDamageApplication.targetPositions||[1,2,3,4,5,6]).includes(targetPosition)){
        addLocalDamageNotice(`Alvo fora da distância de ${pendingDamageApplication.attackName}. Posições permitidas: ${(pendingDamageApplication.targetPositions||[]).join(", ")}.`);
        return;
    }

    const specialType=pendingDamageApplication.damageType;
    if(["mental","temporal","temporal-rejuvenescer","verdadeiro"].includes(specialType)){
        const actor=type==="player"?getLiveCharacter(entity.characterId):entity;
        if(!actor)return;
        const reduction=type==="player"?pendingCharacterDamageReduction(actor):0;
        const amount=Math.max(0,pendingDamageApplication.damage-reduction);
        const detail=applySpecialDamage(actor,specialType,amount,type==="player");
        if(type==="player")saveDamagedCharacter(actor);
        const message=currentTableCampaign.chatMessages?.find(m=>m.id===pendingDamageApplication.messageId);
        if(message){message.applied=true;message.appliedAt=Date.now()}
        const context=currentTableCampaign.combat?.damageContext;
        if(context?.active){context.active=false;context.consumed=true}
        saveTableCampaign();cancelDamageTargetSelection();renderCombatPositions();renderPublicChat();
        addSystemChatMessage((actor.name||"Alvo")+" • "+detail);
        return;
    }
    if(type==="enemy"){
        applyDamageToEnemy(entity);
        return;
    }

    if(type==="npc"){
        const npc=(currentTableCampaign.npcs||[]).find(item=>String(item.npcId||item.id)===String(entity.npcId||entity.id))||entity;
        npc.status=npc.status||{pvAtual:Number(npc.pv)||0,pvMax:Number(npc.pv)||0};
        const before=Math.max(0,Number(npc.status.pvAtual)||0),damage=Math.max(0,Number(pendingDamageApplication.damage)||0);
        npc.status.pvAtual=Math.max(0,before-damage);
        const message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===pendingDamageApplication.messageId);
        if(message){message.applied=true;message.appliedAt=Date.now();message.appliedTarget={type:"npc",npcId:npc.npcId||npc.id,name:npc.name||"NPC"};message.damageApplication={originalDamage:damage,damageReduction:0,finalDamage:damage,pvBefore:before,pvAfter:npc.status.pvAtual};}
        saveTableCampaign();cancelDamageTargetSelection();renderCombatPositions();renderPublicChat();addSystemChatMessage(`${npc.name||"O NPC"} sofreu ${damage} de dano. PV: ${before} → ${npc.status.pvAtual}.`);
        return;
    }


    /*
        Por enquanto apenas personagens.
    */

    if(
        type !== "player" ||
        !entity?.characterId
    ){

        addLocalDamageNotice(
            "Nesta etapa, o dano automático só pode ser aplicado em personagens jogadores."
        );

        return;

    }


    const character =
        getLiveCharacter(
            entity.characterId
        );


    if(!character){

        addLocalDamageNotice(
            "Não foi possível encontrar a ficha desse personagem."
        );

        return;

    }


    const lifeMode =
        character.lifeMode === "body"
            ? "body"
            : "classic";


    if(lifeMode === "body"){
        const originalDamage=Math.max(0,Number(pendingDamageApplication.damage)||0),damageReduction=pendingCharacterDamageReduction(character);
        startBodyDamageDistribution("player",character,originalDamage,damageReduction);
        return;

    }


    applyClassicDamageToCharacter(
        character
    );

}

const BODY_PART_LABELS={head:"Cabeça",chest:"Torso",heart:"Coração",leftArm:"Braço esquerdo",rightArm:"Braço direito",leftLeg:"Perna esquerda",rightLeg:"Perna direita"};
function initializeEnemyBody(enemy){
    enemy.lifeMode="body";
    enemy.body=enemy.body&&typeof enemy.body==="object"?enemy.body:{};
    enemy.bodyMaximums=enemy.bodyMaximums&&typeof enemy.bodyMaximums==="object"?enemy.bodyMaximums:{};
    const maximums={head:Number(enemy.head)||0,chest:Number(enemy.torso)||0,leftArm:Number(enemy.limb)||0,rightArm:Number(enemy.limb)||0,leftLeg:Number(enemy.limb)||0,rightLeg:Number(enemy.limb)||0};
    const needsMigration=Number(enemy.bodySystemVersion||0)<2;
    Object.entries(maximums).forEach(([id,max])=>{
        const legacyId=id==="chest"?"torso":id;
        const oldMaximum=Math.max(0,Number(enemy.bodyMaximums[id]??enemy.bodyMaximums[legacyId])||0);
        const fixedMaximum=oldMaximum>0?oldMaximum:Math.max(0,max);
        const savedCurrent=enemy.body[id]??enemy.body[legacyId];
        enemy.bodyMaximums[id]=fixedMaximum;
        enemy.body[id]=needsMigration&&oldMaximum<=0?fixedMaximum:Math.min(fixedMaximum,Math.max(0,Number(savedCurrent??fixedMaximum)||0));
    });
    delete enemy.body.torso;
    delete enemy.bodyMaximums.torso;
    enemy.bodySystemVersion=2;
    return enemy;
}
function bodyDamageParts(target,type){
    if(type==="enemy")initializeEnemyBody(target);
    const body=target.body&&typeof target.body==="object"?target.body:{},states=target.bodyState&&typeof target.bodyState==="object"?target.bodyState:{};
    return ["head","chest","leftArm","rightArm","leftLeg","rightLeg"].map(id=>{const state=states[id]||{};const missing=state.type==="missing";const current=missing?0:Math.max(0,Number(state.type==="prosthetic"?state.currentPV:body[id])||0);return{id,label:BODY_PART_LABELS[id],current,state};});
}
function applyDamageAmountToBodyPart(current,remaining){return Math.min(Math.max(0,Number(current)||0),Math.max(0,Number(remaining)||0));}
function startBodyDamageDistribution(type,target,originalDamage,damageReduction){
    const reducedDamage=ampararDamage(target,Math.max(0,originalDamage-damageReduction)),temporaryBefore=Math.max(0,Number(target.body?.temporaryPV)||0,Number(target.status?.pvTemp)||0),temporaryAbsorbed=Math.min(temporaryBefore,reducedDamage);
    saveConditionModel(target,type);
    pendingBodyDamageApplication={type,targetId:type==="player"?target.id:(target.enemyId||target.id),messageId:pendingDamageApplication.messageId,attackName:pendingDamageApplication.attackName,originalDamage,damageReduction,reducedDamage,temporaryBefore,temporaryAbsorbed,remaining:reducedDamage-temporaryAbsorbed,allocations:{}};
    cancelDamageTargetSelection();
    if(type==="player"&&Math.max(0,Number(target.body?.chest)||0)<=0){applyPendingDamageToHeart();finishBodyDamageDistribution();return;}
    if(pendingBodyDamageApplication.remaining<=0){finishBodyDamageDistribution();return;}
    renderBodyDamageDistribution();
}
function applyPendingDamageToHeart(){const state=pendingBodyDamageApplication,target=getPendingBodyDamageTarget();if(!state||state.type!=="player"||!target)return 0;ensureCharacterHeart(target);const before=Math.max(0,Number(target.heart.current)||0),applied=Math.min(before,Math.max(0,Number(state.remaining)||0));target.heart.current=Math.max(0,before-applied);state.allocations.heart=(Number(state.allocations.heart)||0)+applied;state.remaining=Math.max(0,state.remaining-applied);if(target.heart.current<=0&&applied>0)markCharacterDead(target);return applied;}
function getPendingBodyDamageTarget(){const state=pendingBodyDamageApplication;if(!state)return null;return state.type==="player"?getLiveCharacter(state.targetId):(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(state.targetId));}
function renderBodyDamageDistribution(){
    const state=pendingBodyDamageApplication,target=getPendingBodyDamageTarget();if(!state||!target)return;
    document.getElementById("bodyDamageSelector")?.remove();
    const parts=bodyDamageParts(target,state.type),modal=document.createElement("div");modal.id="bodyDamageSelector";modal.className="table-modal";
    modal.innerHTML=`<div class="table-modal-content"><div class="table-modal-header"><div><span class="table-panel-label">DANO POR MEMBROS</span><h2>${escapeTableHTML(target.name||"Alvo")}</h2></div></div><div class="table-panel-card"><h3>Dano restante: ${state.remaining}</h3><p>Escolha um membro. Ele receberá o máximo possível e o restante continuará para o próximo.</p></div><div class="table-panel-list">${parts.map(part=>{const allocated=Number(state.allocations[part.id])||0,current=Math.max(0,part.current-allocated),availability=state.type==="enemy"?(current<=0?"Zerado":"PV disponível: ?"):`PV disponível: ${current}`;return`<button type="button" class="table-panel-card body-damage-part" data-part="${part.id}" ${current<=0?"disabled":""} style="width:100%;text-align:left"><h3>${escapeTableHTML(part.label)}</h3><p>${availability}</p></button>`}).join("")}</div></div>`;
    document.body.appendChild(modal);
    modal.querySelectorAll(".body-damage-part").forEach(button=>button.addEventListener("click",()=>allocatePendingBodyDamage(button.dataset.part)));
}
function allocatePendingBodyDamage(partId){
    const state=pendingBodyDamageApplication,target=getPendingBodyDamageTarget();if(!state||!target)return;
    const part=bodyDamageParts(target,state.type).find(item=>item.id===partId);if(!part)return;
    const already=Number(state.allocations[partId])||0,applied=applyDamageAmountToBodyPart(part.current-already,state.remaining);if(applied<=0)return;
    const availableBefore=Math.max(0,part.current-already);
    if(state.type==="player"&&partId==="chest"&&applied>=availableBefore&&trySoMaisUmPasso(target)){
        const actualApplied=Math.max(0,availableBefore-1);
        state.allocations[partId]=already+actualApplied;
        state.remaining=0;
        state.torsoSurvived=true;
        finishBodyDamageDistribution();
        return;
    }
    state.allocations[partId]=already+applied;state.remaining=Math.max(0,state.remaining-applied);
    if(state.type==="player"&&partId==="chest"&&part.current-already-applied<=0&&state.remaining>0){applyPendingDamageToHeart();finishBodyDamageDistribution();return;}
    const available=bodyDamageParts(target,state.type).reduce((sum,item)=>sum+Math.max(0,item.current-(Number(state.allocations[item.id])||0)),0);
    if(state.remaining<=0||available<=0)finishBodyDamageDistribution();else renderBodyDamageDistribution();
}
function finishBodyDamageDistribution(){
    const state=pendingBodyDamageApplication,target=getPendingBodyDamageTarget();if(!state||!target)return;
    bodyDamageParts(target,state.type).forEach(part=>{const amount=Number(state.allocations[part.id])||0;if(!amount)return;if(part.state.type==="prosthetic")part.state.currentPV=Math.max(0,part.current-amount);else target.body[part.id]=Math.max(0,part.current-amount);});
    if(state.type==="enemy")absorbThreatTemporaryPV(target,state.temporaryAbsorbed);
    if(state.type==="player"&&state.torsoSurvived)target.body.chest=1;
    if(state.type==="player"){target.status=target.status||{};target.body.temporaryPV=Math.max(0,state.temporaryBefore-state.temporaryAbsorbed);target.status.pvTemp=target.body.temporaryPV;if(window.ECO_SHEET_V3){const vitalLoss=Object.entries(state.allocations).reduce((sum,[part,amount])=>sum+(["leftArm","rightArm","leftLeg","rightLeg"].includes(part)?Math.ceil((Number(amount)||0)*.75):(Number(amount)||0)),0);target.status.pvAtual=Math.max(0,(Number(target.status.pvAtual)||0)-vitalLoss);target.body.chest=target.status.pvAtual;window.ECO_SHEET_V3.afterDamage(target)}else saveDamagedCharacter(target);const sourceMessage=(currentTableCampaign.chatMessages||[]).find(item=>item.id===state.messageId);applyApplicatorCondition(target,sourceMessage?.enemyInstanceId);}else{const remainingBodyPV=bodyDamageParts(target,"enemy").reduce((sum,part)=>sum+Math.max(0,Number(part.current)||0),0);if(remainingBodyPV<=0)triggerEnemyLastBreath(target);saveTableCampaign();}
    const context=currentTableCampaign.combat?.damageContext,wideRequestId=context?.wideAttack===true?context.attackRequestId:null;if(context?.active===true){context.active=false;context.consumed=true;context.consumedAt=Date.now();}
    const message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===state.messageId),appliedDamage=state.reducedDamage-state.remaining;
    if(message){message.applied=true;message.appliedAt=Date.now();message.appliedTarget={type:state.type,characterId:state.type==="player"?target.id:null,enemyId:state.type==="enemy"?(target.enemyId||target.id):null,name:target.name||"Alvo"};message.damageApplication={originalDamage:state.originalDamage,damageReduction:state.damageReduction,finalDamage:appliedDamage,bodyDamage:true,allocations:{...state.allocations},unallocatedDamage:state.remaining};}
    saveTableCampaign();document.getElementById("bodyDamageSelector")?.remove();pendingBodyDamageApplication=null;renderCombatPositions();renderPublicChat();refreshOpenCharacterPanel();
    const allocationText=Object.entries(state.allocations).filter(([,amount])=>amount>0).map(([id,amount])=>`${BODY_PART_LABELS[id]}: ${amount}`).join(" • ");
    addSystemChatMessage(`${target.name||"O alvo"} recebeu ${appliedDamage} de dano nos membros${allocationText?` (${allocationText})`:""}.${state.remaining>0?` Restaram ${state.remaining} de dano sem membro disponível.`:""}`);
    if(wideRequestId)setTimeout(()=>window.ECO_CONTINUE_WIDE_ATTACK?.(wideRequestId),0);
    finishPreparedCounter(currentTableCampaign.combat?.damageContext);
}

function consumeFantasmagorico(enemy){
    if(!enemyHasAbility(enemy,"fantasmagorico"))return 0;
    const state=enemyAbilityState(enemy),round=enemyCombatRound(),limit=Math.max(0,Number(enemy.foco)||0),used=Math.max(0,Number(state.fantasmagoricoSceneUses)||0);
    if(state.fantasmagoricoUsedRound===round||used>=limit)return 0;
    state.fantasmagoricoUsedRound=round;state.fantasmagoricoSceneUses=used+1;
    return 15;
}
function consumeCacadaOnEnemyDamage(enemy,attackerCharacterId){
    const state=currentTableCampaign?.combat?.abilityState,targets=state?.cacadaTargets,target=targets?.[String(enemy?.enemyId||enemy?.id)];
    if(!target?.active||String(target.characterId)!==String(attackerCharacterId))return false;
    enemy.conditions=Array.isArray(enemy.conditions)?enemy.conditions:[];
    if(!enemy.conditions.some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition?.id||condition?.name)==="vulneravel"))enemy.conditions.push({id:"vulneravel",name:"Vulnerável",icon:"🎯",description:"Sofre os efeitos da condição Vulnerável.",source:"cacada"});
    target.active=false;target.consumedAt=Date.now();
    addSystemChatMessage(`${enemy.name||"A ameaça"} recebeu Vulnerável pelo efeito de Caçada.`);
    return true;
}
function applyDamageToEnemy(enemy){
    if(!enemy||!pendingDamageApplication)return;
    const enemyId=enemy.enemyId||enemy.id;
    enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(enemyId))||enemy;
    vulnerableDamage(enemy,pendingDamageApplication);
    const originalDamage=Math.max(0,Number(pendingDamageApplication.damage)||0),context=currentTableCampaign.combat?.damageContext,contextMatches=context?.active===true&&String(context.targetEnemyId)===String(enemy.enemyId||enemy.id),ritualImmune=enemyHasAbility(enemy,"apice-do-poder")&&pendingDamageApplication.isRitual&&normalizeEnemyAbilityId(pendingDamageApplication.element)===normalizeEnemyAbilityId(enemy.element),ignoredRD=Math.max(0,Number(pendingDamageApplication.ignoreRD)||0),rawReduction=contextMatches?Math.max(0,Number(context.damageReduction)||0):Math.max(0,Number(enemy.rd)||0),baseReduction=ritualImmune?originalDamage:Math.max(0,rawReduction-ignoredRD),spectralReduction=ritualImmune?0:consumeFantasmagorico(enemy),damageReduction=Math.min(originalDamage,baseReduction+spectralReduction),finalDamage=enemy.lifeMode==="body"?0:ampararDamage(enemy,Math.max(0,originalDamage-damageReduction));
    consumeCacadaOnEnemyDamage(enemy,pendingDamageApplication.attackerCharacterId);
    if(enemy.lifeMode==="body"){startBodyDamageDistribution("enemy",enemy,originalDamage,damageReduction);return;}
    enemy.status=enemy.status&&typeof enemy.status==="object"?enemy.status:{};
    const before=Math.max(0,Number(enemy.status.pvAtual??enemy.pv)||0);
    enemy.status.pvAtual=Math.max(0,before-absorbThreatTemporaryPV(enemy,finalDamage));
    enemy.status.pvMax=Math.max(0,Number(enemy.status.pvMax??enemy.pv)||0);
    if(enemy.status.pvAtual<=0)triggerEnemyLastBreath(enemy);
    const wideRequestId=contextMatches&&context.wideAttack===true?context.attackRequestId:null;if(contextMatches){context.active=false;context.consumed=true;context.consumedAt=Date.now();}
    const after=enemy.status.pvAtual,message=(currentTableCampaign.chatMessages||[]).find(item=>item.id===pendingDamageApplication.messageId);
    if(message){message.applied=true;message.appliedAt=Date.now();message.appliedTarget={type:"enemy",enemyId:enemy.enemyId||enemy.id,name:enemy.name||"Ameaça"};message.damageApplication={originalDamage,damageReduction,finalDamage,pvBefore:before,pvAfter:after};}
    saveTableCampaign();cancelDamageTargetSelection();renderCombatPositions();renderPublicChat();addSystemChatMessage(`${enemy.name||"A ameaça"} recebeu ${finalDamage} de dano após RD ${damageReduction}. PV atual: ${before} → ${after}.`);if(wideRequestId)setTimeout(()=>window.ECO_CONTINUE_WIDE_ATTACK?.(wideRequestId),0);
    finishPreparedCounter(currentTableCampaign.combat?.damageContext);
}

/*==========================================================
=              DANO EM PV CLÁSSICO
==========================================================*/

function applyClassicDamageToCharacter(
    character
){

    if(
        !character ||
        !pendingDamageApplication
    ){

        return;

    }


    if(
        !character.status ||
        typeof character.status !== "object"
    ){

        character.status = {};

    }

    ensureCharacterHeart(character);


    const originalDamage =
        Math.max(
            0,
            Number(
                pendingDamageApplication.damage
            ) || 0
        );


const normalDamageReduction = pendingCharacterDamageReduction(character);

const damageContext=currentTableCampaign?.combat?.damageContext;
const canUseReactionRD=Boolean(damageContext&&damageContext.active===true&&damageContext.consumed!==true&&damageContext.targetCharacterId===character.id);

const damageReduction = normalDamageReduction;
    const reducedDamage=ampararDamage(character,Math.max(0,originalDamage-damageReduction));
    const temporaryPVBefore =
        Math.max(
            0,
            Number(character.status.pvTemp) || 0,
            Number(character.body?.temporaryPV) || 0
        );


    const currentPVBefore =
        Math.max(
            0,
            Number(
                character.status.pvAtual
            ) || 0
        );


    /*
        PV temporário absorve primeiro.
    */

    const temporaryAbsorbed =
        Math.min(
            temporaryPVBefore,
            reducedDamage
        );


    const damageAfterTemporary =
        Math.max(
            0,
            reducedDamage -
            temporaryAbsorbed
        );


    const actualPVLost =
        Math.min(
            currentPVBefore,
            damageAfterTemporary
        );

    const heartBefore=Math.max(0,Number(character.heart?.current)||0);
    const heartDamage=Math.min(heartBefore,Math.max(0,damageAfterTemporary-currentPVBefore));


    character.status.pvTemp =
        Math.max(
            0,
            temporaryPVBefore -
            temporaryAbsorbed
        );

    character.body=character.body||{};
    character.body.temporaryPV=character.status.pvTemp;


    character.status.pvAtual =
        Math.max(
            0,
            currentPVBefore -
            damageAfterTemporary
        );

    const survivedTorso=currentPVBefore>0&&character.status.pvAtual<=0&&trySoMaisUmPasso(character),appliedHeartDamage=survivedTorso?0:heartDamage;
    character.heart.current=Math.max(0,heartBefore-appliedHeartDamage);
    if(character.heart.current<=0&&appliedHeartDamage>0)markCharacterDead(character);
    if(window.ECO_SHEET_V3)window.ECO_SHEET_V3.updateLifeConditions(character);


    const application =
        {

            originalDamage,

            damageReduction,

            reducedDamage,

            temporaryAbsorbed,

            actualPVLost:survivedTorso?Math.max(0,currentPVBefore-1):actualPVLost,

            heartDamage:appliedHeartDamage,

            heartBefore,

            heartAfter:character.heart.current,

            usedReactionDamageReduction:
    Boolean(
        canUseReactionRD
    ),

reaction:
    canUseReactionRD
        ? damageContext.reaction
        : null,

            pvBefore:
                currentPVBefore,

            pvAfter:
                character.status.pvAtual,

            temporaryBefore:
                temporaryPVBefore,

            temporaryAfter:
                character.status.pvTemp

                

        };

        


    const saved =
        saveDamagedCharacter(
            character
        );


    if(!saved){

        addLocalDamageNotice(
            "Não foi possível salvar o dano na ficha."
        );

        return;

    }


    finishDamageApplication(
        character,
        application
    );

    finishPreparedCounter(currentTableCampaign.combat?.damageContext);
}

/*==========================================================
=              SALVAR PERSONAGEM FERIDO
==========================================================*/

function saveDamagedCharacter(
    updatedCharacter
){

    if(!updatedCharacter?.id){

        return false;

    }

    if(window.ECO_SHEET_V3&&Number(updatedCharacter.ecoV3?.version)>=3){
        window.ECO_SHEET_V3.syncVitals(updatedCharacter,false);
    }


    let characters = [];


    try{

        characters =
            JSON.parse(
                localStorage.getItem(
                    TABLE_CHARACTER_STORAGE
                ) || "[]"
            );

    }
    catch(error){

        console.error(
            "Erro ao carregar fichas para aplicar dano:",
            error
        );

        return false;

    }


    if(!Array.isArray(characters)){

        return false;

    }


    const characterIndex =
        characters.findIndex(
            character =>
                String(character.id) ===
                String(updatedCharacter.id)
        );


    if(characterIndex === -1){

        return false;

    }


    characters[characterIndex] =
        updatedCharacter;


    tableCharacters =
        characters;


    localStorage.setItem(
        TABLE_CHARACTER_STORAGE,
        JSON.stringify(
            characters
        )
    );


    if(
        String(currentTableCharacter?.id) ===
        String(updatedCharacter.id)
    ){

        currentTableCharacter =
            updatedCharacter;
        window.ECO_ONLINE_TABLE?.sync();

    }


    return true;

}

function applyApplicatorCondition(character,attackerEnemyId){
    if(!character||!attackerEnemyId)return false;const enemy=(currentTableCampaign.enemies||[]).find(item=>String(item.enemyId||item.id)===String(attackerEnemyId));if(!enemy||!enemyHasAbility(enemy,"aplicador"))return false;
    const conditions=Array.isArray(character.conditions)?character.conditions:[],dying=Number(character.status?.pvAtual??1)<=0||conditions.some(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)==="morrendo");if(!dying)return false;
    const conditionId=({sangue:"sangramento",morte:"envenenamento",energia:"chamas",conhecimento:"vulneravel"})[normalizeEnemyAbilityId(enemy.element)];if(!conditionId)return false;const definition=ENEMY_CONDITION_CATALOG.find(item=>item.id===conditionId);if(!definition)return false;
    const existing=conditions.find(condition=>normalizeEnemyAbilityId(typeof condition==="string"?condition:condition.id||condition.name)===conditionId);if(existing&&definition.stackable&&typeof existing==="object")existing.stacks=Math.max(1,Number(existing.stacks)||1)+1;else if(!existing)conditions.push({...definition,source:"aplicador",sourceEnemyId:enemy.enemyId||enemy.id});character.conditions=conditions;saveDamagedCharacter(character);addSystemChatMessage(`${enemy.name} aplicou ${definition.name} em ${character.name}.`);return true;
}

/*==========================================================
=              FINALIZAR APLICAÇÃO DO DANO
==========================================================*/

function finishDamageApplication(
    character,
    application
){

    const damageData = {
        ...pendingDamageApplication
    };

    const receivedDamage=Math.max(0,Number(application?.reducedDamage??application?.actualDamage??application?.finalDamage)||0);
    const abilities=[character?.abilities,character?.acquiredAbilities,character?.habilidades].find(Array.isArray)||[];
    if(receivedDamage>=20&&abilities.some(ability=>normalizeEnemyAbilityId(typeof ability==="string"?ability:ability.id||ability.name)==="dor-e-uma-bencao")){
        character.nextRoundTemporaryPA=Math.max(0,Number(character.nextRoundTemporaryPA)||0)+1;
        saveDamagedCharacter(character);
        addSystemChatMessage(`${character.name} ativou Dor é uma Bênção e receberá +1 PA temporário no próximo turno.`);
    }

    applyApplicatorCondition(character,damageData.attackerEnemyId);

    const damageContext =
    currentTableCampaign
        ?.combat
        ?.damageContext;


if(
    damageContext &&
    damageContext.active === true &&
    damageContext.targetCharacterId ===
    character.id
){

    damageContext.consumed =
        true;

    damageContext.active =
        false;

    damageContext.consumedAt =
        Date.now();

}

    markDamageMessageAsApplied(
        damageData.messageId,
        character,
        application
    );

saveTableCampaign();
    cancelDamageTargetSelection();


    refreshCurrentTableCharacter();

    renderCombatPositions();

    refreshOpenCharacterPanel();


    const details = [];


    details.push(
        `${damageData.attackName || "Ataque"} causou ${application.originalDamage} de dano em ${character.name || "Personagem"}.`
    );


if(application.damageReduction > 0){

    if(
        application.usedReactionDamageReduction &&
        application.reaction === "block"
    ){

        details.push(
            `O Bloqueio aplicou RD ${application.damageReduction}, reduzindo o dano para ${application.reducedDamage}.`
        );

    }
    else{

        details.push(
            `A RD ${application.damageReduction} reduziu o dano para ${application.reducedDamage}.`
        );

    }

}
    else{

        details.push(
            "O alvo não possuía RD."
        );

    }


    if(application.temporaryAbsorbed > 0){

        details.push(
            `${application.temporaryAbsorbed} de dano foi absorvido pelo PV temporário.`
        );

    }


    if(application.actualPVLost > 0){

        details.push(
            `O alvo perdeu ${application.actualPVLost} PV.`
        );

    }

    if(application.heartDamage > 0){details.push(`${application.heartDamage} de dano excedente atingiu o Coração. Coração: ${application.heartBefore} → ${application.heartAfter}.`);if(application.heartAfter<=0)details.push(`${character.name || "O personagem"} morreu.`);}


    if(application.reducedDamage === 0){

        details.push(
            "Todo o dano foi impedido."
        );

    }


    details.push(
        `PV atual: ${application.pvAfter}.`
    );


    addSystemChatMessage(
        details.join(" "), character.id
    );

}

/*==========================================================
=              MARCAR DANO COMO APLICADO
==========================================================*/

function markDamageMessageAsApplied(
    messageId,
    targetCharacter,
    application
){

    refreshCurrentTableCampaign();


    const messages =
        Array.isArray(
            currentTableCampaign.chatMessages
        )
            ? currentTableCampaign.chatMessages
            : [];


    const message =
        messages.find(
            item =>
                item.id ===
                messageId
        );


    if(!message){

        return false;

    }


    message.applied =
        true;


    message.appliedAt =
        Date.now();


    message.appliedTarget = {

        type:"player",

        characterId:
            targetCharacter.id,

        name:
            targetCharacter.name ||
            "Personagem"

    };


    message.damageApplication = {

        originalDamage:
            application.originalDamage,

        damageReduction:
            application.damageReduction,

        finalDamage:
            application.reducedDamage,

        temporaryAbsorbed:
            application.temporaryAbsorbed,

        pvLost:
            application.actualPVLost,

        pvBefore:
            application.pvBefore,

        pvAfter:
            application.pvAfter

    };


    saveTableCampaign();

    renderPublicChat();


    return true;

}

/*==========================================================
=              AVISO LOCAL DE DANO
==========================================================*/

function addLocalDamageNotice(
    text
){

    document
        .querySelector(
            ".damage-selection-notice"
        )
        ?.remove();


    const notice =
        document.createElement(
            "div"
        );


    notice.className =
        "damage-selection-notice";


    notice.innerHTML = `

        <strong>
            Aplicar dano
        </strong>

        <span>
            ${escapeTableHTML(
                text
            )}
        </span>

        <button
            type="button"
            class="damage-selection-cancel">

            Cancelar

        </button>

    `;


    document.body.appendChild(
        notice
    );


    notice
        .querySelector(
            ".damage-selection-cancel"
        )
        ?.addEventListener(
            "click",
            cancelDamageTargetSelection
        );

}

/*==========================================================
=              CANCELAR SELEÇÃO DE DANO
==========================================================*/

function cancelDamageTargetSelection(){

    pendingDamageApplication =
        null;


    document
        .querySelector(
            ".table-play-area"
        )
        ?.classList
        .remove(
            "selecting-damage-target"
        );


    document
        .querySelectorAll(
            ".damage-target-selectable, .damage-target-out-of-range"
        )
        .forEach(element => {

            element.classList.remove(
                "damage-target-selectable"
            );

            element.classList.remove("damage-target-out-of-range");

        });


    document
        .querySelector(
            ".damage-selection-notice"
        )
        ?.remove();

}
