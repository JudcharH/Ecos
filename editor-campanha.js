/*==========================================================
=              EDITOR-CAMPANHA.JS - PARTE 1
==========================================================*/

document.addEventListener(
    "DOMContentLoaded",
    initCampaignEditor
);


/*==========================================================
=                    STORAGE
==========================================================*/

const STORAGE_KEY =
    "ordem_campaigns";


let campaigns = [];

let editingCampaign = null;


/*==========================================================
=                    ELEMENTOS
==========================================================*/

const editorTitle =
    document.getElementById(
        "editorTitle"
    );

const campaignName =
    document.getElementById(
        "campaignEditorName"
    );

const campaignDescription =
    document.getElementById(
        "campaignEditorDescription"
    );

    /*==========================================================
=                    SISTEMA DE RPG
==========================================================*/

const campaignSystem =
    document.getElementById(
        "campaignSystem"
    );


const campaignSystemPreview =
    document.getElementById(
        "campaignSystemPreview"
    );


const campaignSystemIcon =
    document.getElementById(
        "campaignSystemIcon"
    );


const campaignSystemName =
    document.getElementById(
        "campaignSystemName"
    );


const campaignSystemDescription =
    document.getElementById(
        "campaignSystemDescription"
    );


const campaignSystemWarning =
    document.getElementById(
        "campaignSystemWarning"
    );

const campaignMaxPlayers =
    document.getElementById(
        "campaignMaxPlayers"
    );

const campaignVisibility =
    document.getElementById(
        "campaignVisibility"
    );

const campaignCoverInput =
    document.getElementById(
        "campaignCoverInput"
    );

const campaignCoverPreview =
    document.getElementById(
        "campaignCoverPreview"
    );

const removeCampaignCover =
    document.getElementById(
        "removeCampaignCover"
    );

const inviteCode =
    document.getElementById(
        "campaignInviteCode"
    );

const copyInviteCode =
    document.getElementById(
        "copyInviteCode"
    );

const generateInviteCode =
    document.getElementById(
        "generateInviteCode"
    );

const saveButton =
    document.getElementById(
        "saveCampaignEditor"
    );

const descriptionCounter =
    document.getElementById(
        "descriptionCounter"
    );

const saveStatus =
    document.getElementById(
        "saveStatus"
    );

const campaignRosterManager=document.getElementById("campaignRosterManager");
const campaignSheetList=document.getElementById("campaignSheetList");
const campaignOnlinePlayerList=document.getElementById("campaignOnlinePlayerList");
const campaignRosterStatus=document.getElementById("campaignRosterStatus");

    const campaignMasterPassword =
    document.getElementById(
        "campaignMasterPassword"
    );

const campaignMasterPasswordConfirm =
    document.getElementById(
        "campaignMasterPasswordConfirm"
    );

const showMasterPassword =
    document.getElementById(
        "showMasterPassword"
    );

const masterPasswordStrengthFill =
    document.getElementById(
        "masterPasswordStrengthFill"
    );

const masterPasswordStrengthText =
    document.getElementById(
        "masterPasswordStrengthText"
    );


/*==========================================================
=                    INICIALIZAÇÃO
==========================================================*/
function initCampaignEditor(){

    loadCampaigns();

    populateCampaignSystemSelect();

    discoverEditingCampaign();

    bindEvents();

    updateDescriptionCounter();

    updateCampaignSystemPreview();

}

/*==========================================================
=              PREENCHER SISTEMAS DA CAMPANHA
==========================================================*/

function populateCampaignSystemSelect(){

    if(
        !campaignSystem ||
        typeof getAllRPGSystems !==
        "function"
    ){

        return;

    }


    const systems =
        getAllRPGSystems();


    campaignSystem.innerHTML =
        "";


    systems.forEach(system => {

        const option =
            document.createElement(
                "option"
            );


        option.value =
            system.id;


        option.textContent =
            system.enabled
                ? system.name
                : `${system.name} — Em desenvolvimento`;


        /*
            Sistemas futuros aparecem,
            mas ainda não podem ser selecionados.
        */

        option.disabled =
            system.enabled !== true;


        campaignSystem.appendChild(
            option
        );

    });


    campaignSystem.value =
        DEFAULT_RPG_SYSTEM_ID;

}

/*==========================================================
=              PREVIEW DO SISTEMA
==========================================================*/

function updateCampaignSystemPreview(){

    if(!campaignSystem){

        return;

    }


    const system =
        getRPGSystem(
            campaignSystem.value
        );


    if(campaignSystemIcon){

        campaignSystemIcon.textContent =
            system.icon || "◇";


        campaignSystemIcon.style.color =
            system.color || "";

    }


    if(campaignSystemName){

        campaignSystemName.textContent =
            system.name;

    }


    if(campaignSystemDescription){

        campaignSystemDescription.textContent =
            system.description || "";

    }


    if(campaignSystemPreview){

        campaignSystemPreview.style
            .setProperty(
                "--system-color",
                system.color ||
                "#7B2CFF"
            );

    }

}


/*==========================================================
=                    EVENTOS
==========================================================*/

function bindEvents(){

    campaignDescription?.addEventListener(

        "input",

        updateDescriptionCounter

    );

    campaignCoverInput?.addEventListener(

        "change",

        updateCoverPreview

    );

    removeCampaignCover?.addEventListener(

        "click",

        removeCoverImage

    );

    campaignSystem?.addEventListener(
    "change",
    () => {

        updateCampaignSystemPreview();

        markUnsaved();

    }
);

    generateInviteCode?.addEventListener(

        "click",

        generateNewInviteCode

    );

    copyInviteCode?.addEventListener(

        "click",

        copyCurrentInviteCode

    );

    saveButton?.addEventListener(

        "click",

        saveCampaign

    );

    campaignMasterPassword?.addEventListener(
    "input",
    () => {

        updateMasterPasswordStrength();

        markUnsaved();

    }
);

campaignMasterPasswordConfirm?.addEventListener(
    "input",
    markUnsaved
);

showMasterPassword?.addEventListener(
    "change",
    () => {

        const type =
            showMasterPassword.checked
                ? "text"
                : "password";

        campaignMasterPassword.type =
            type;

        campaignMasterPasswordConfirm.type =
            type;

    }
);

}


/*==========================================================
=              DESCOBRIR EDIÇÃO
==========================================================*/

function discoverEditingCampaign(){

    const params =
        new URLSearchParams(
            window.location.search
        );

    const id =
        params.get("id");

    if(!id){

        inviteCode.textContent =
            createInviteCode();

        return;

    }

    editingCampaign =
        campaigns.find(

            campaign =>

                campaign.id === id

        );

    if(!editingCampaign){

        inviteCode.textContent =
            createInviteCode();

        return;

    }

    loadCampaignData();

}


/*==========================================================
=              CARREGAR DADOS
==========================================================*/

function loadCampaignData(){

    editorTitle.textContent =
        "EDITAR CAMPANHA";

    campaignName.value =
        editingCampaign.name;

    campaignDescription.value =
        editingCampaign.description || "";

    campaignMaxPlayers.value =
        editingCampaign.maxPlayers || 6;

    campaignVisibility.value =
        editingCampaign.visibility || "private";

        const editingSystemId =
    normalizeRPGSystemId(
        editingCampaign.systemId
    );


if(campaignSystem){

    campaignSystem.value =
        editingSystemId;

}


updateCampaignSystemPreview();

const campaignPlayers =
    Array.isArray(
        editingCampaign.players
    )
        ? editingCampaign.players
        : [];


const systemIsLocked =
    campaignPlayers.length > 0;


if(campaignSystem){

    campaignSystem.disabled =
        systemIsLocked;

}


campaignSystemWarning
    ?.classList
    .toggle(
        "hidden",
        !systemIsLocked
    );

    inviteCode.textContent =
        editingCampaign.inviteCode;

    if(editingCampaign.cover){

        showCoverImage(
            editingCampaign.cover
        );

    }

    campaignMasterPassword.value =
    editingCampaign.masterPassword || "";

campaignMasterPasswordConfirm.value =
    editingCampaign.masterPassword || "";

updateMasterPasswordStrength();
renderCampaignSheetList();
void loadOnlineCampaignParticipants();

}

function renderCampaignSheetList(){
    if(!campaignRosterManager||!editingCampaign)return;
    campaignRosterManager.classList.remove("hidden");
    if(!campaignSheetList)return;
    const players=Array.isArray(editingCampaign.players)?editingCampaign.players:[];
    campaignSheetList.replaceChildren();
    if(!players.length){
        const empty=document.createElement("p");empty.className="campaign-management-empty";empty.textContent="Nenhuma ficha vinculada a esta campanha.";campaignSheetList.append(empty);return;
    }
    for(const player of players){
        const row=document.createElement("div");row.className="campaign-management-row";
        const identity=document.createElement("div"),name=document.createElement("strong"),detail=document.createElement("small");
        name.textContent=player.name||"Personagem";detail.textContent="Ficha pessoal preservada";identity.append(name,detail);
        const button=document.createElement("button");button.type="button";button.className="campaign-remove-button";button.textContent="Remover ficha";
        button.addEventListener("click",()=>void removeCampaignSheet(String(player.characterId||"")));
        row.append(identity,button);campaignSheetList.append(row);
    }
}

async function loadOnlineCampaignParticipants(){
    if(!campaignOnlinePlayerList||!editingCampaign)return;
    campaignOnlinePlayerList.replaceChildren();
    const loading=document.createElement("p");loading.className="campaign-management-empty";loading.textContent="Buscando participantes online…";campaignOnlinePlayerList.append(loading);
    if(!window.ECO_CAMPAIGN_INVITES?.listParticipants){loading.textContent="Gerenciamento online indisponível nesta versão.";return}
    try{
        const players=await window.ECO_CAMPAIGN_INVITES.listParticipants(editingCampaign);
        campaignOnlinePlayerList.replaceChildren();
        if(!players.length){const empty=document.createElement("p");empty.className="campaign-management-empty";empty.textContent="Nenhum jogador convidado conectado a esta campanha.";campaignOnlinePlayerList.append(empty);return}
        for(const player of players){
            const row=document.createElement("div");row.className="campaign-management-row";
            const identity=document.createElement("div"),name=document.createElement("strong"),detail=document.createElement("small");
            name.textContent=player.name||"Jogador";detail.textContent=player.characterId?"Jogador com ficha vinculada":"Jogador sem ficha ativa";identity.append(name,detail);
            const button=document.createElement("button");button.type="button";button.className="campaign-remove-button";button.textContent="Remover jogador";
            button.addEventListener("click",()=>void removeCampaignParticipant(player));
            row.append(identity,button);campaignOnlinePlayerList.append(row);
        }
        if(campaignRosterStatus)campaignRosterStatus.textContent="Lista online atualizada.";
    }catch(error){
        campaignOnlinePlayerList.replaceChildren();
        const message=document.createElement("p");message.className="campaign-management-empty";
        message.textContent=error?.code==="eco/sign-in"?"Entre na conta do mestre para gerenciar jogadores online.":"Não foi possível carregar a lista online. Verifique a conexão e as regras do Firestore.";
        campaignOnlinePlayerList.append(message);
    }
}

function persistEditedCampaign(){
    const index=campaigns.findIndex(item=>String(item.id)===String(editingCampaign?.id));
    if(index>=0)campaigns[index]=editingCampaign;
    saveCampaignsToStorage();
}

async function removeCampaignSheet(characterId){
    if(!editingCampaign||!characterId)return;
    const player=(editingCampaign.players||[]).find(item=>String(item.characterId)===characterId);
    if(!player)return;
    if(!confirm(`Remover a ficha de ${player.name||"Personagem"} desta campanha?\n\nA ficha pessoal não será apagada.`))return;
    try{
        if(editingCampaign.sharedCampaignId&&window.ECO_CAMPAIGN_INVITES?.removeCampaignCharacter){
            await window.ECO_CAMPAIGN_INVITES.removeCampaignCharacter(editingCampaign,characterId);
        }
        editingCampaign.players=(editingCampaign.players||[]).filter(item=>String(item.characterId)!==characterId);
        persistEditedCampaign();renderCampaignSheetList();
        if(campaignRosterStatus)campaignRosterStatus.textContent="Ficha removida da campanha; a ficha pessoal foi preservada.";
    }catch(error){
        if(campaignRosterStatus)campaignRosterStatus.textContent=window.ECO_CAMPAIGN_INVITES?.errorText?.(error)||error.message||"Não foi possível remover a ficha.";
    }
}

async function removeCampaignParticipant(player){
    if(!editingCampaign||!player?.uid)return;
    if(!confirm(`Remover ${player.name||"este jogador"} da campanha?\n\nO acesso e a ficha compartilhada serão removidos, mas a ficha pessoal dele não será apagada.`))return;
    try{
        await window.ECO_CAMPAIGN_INVITES.removeParticipant(editingCampaign,player.uid);
        if(player.characterId)editingCampaign.players=(editingCampaign.players||[]).filter(item=>String(item.characterId)!==String(player.characterId));
        persistEditedCampaign();renderCampaignSheetList();await loadOnlineCampaignParticipants();
        if(campaignRosterStatus)campaignRosterStatus.textContent=`${player.name||"Jogador"} removido da campanha.`;
    }catch(error){
        if(campaignRosterStatus)campaignRosterStatus.textContent=window.ECO_CAMPAIGN_INVITES?.errorText?.(error)||error.message||"Não foi possível remover o jogador.";
    }
}

/*==========================================================
=          FORÇA DA SENHA DO MESTRE
==========================================================*/

function updateMasterPasswordStrength(){

    if(
        !campaignMasterPassword ||
        !masterPasswordStrengthFill ||
        !masterPasswordStrengthText
    ){

        return;

    }

    const password =
        campaignMasterPassword.value;

    let strength = 0;

    if(password.length >= 4){
        strength++;
    }

    if(password.length >= 8){
        strength++;
    }

    if(/[A-Z]/.test(password)){
        strength++;
    }

    if(/[0-9]/.test(password)){
        strength++;
    }

    if(/[^A-Za-z0-9]/.test(password)){
        strength++;
    }

    const percent =
        Math.min(
            strength * 20,
            100
        );

    masterPasswordStrengthFill.style.width =
        `${percent}%`;

    if(password.length === 0){

        masterPasswordStrengthText.textContent =
            "Nenhuma senha definida";

        return;

    }

    if(strength <= 1){

        masterPasswordStrengthText.textContent =
            "Senha fraca";

    }
    else if(strength <= 3){

        masterPasswordStrengthText.textContent =
            "Senha média";

    }
    else{

        masterPasswordStrengthText.textContent =
            "Senha forte";

    }

}


/*==========================================================
=              CARREGAR STORAGE
==========================================================*/

function loadCampaigns(){

    try{

        const savedCampaigns =
            JSON.parse(
                localStorage.getItem(
                    STORAGE_KEY
                )
            );


        campaigns =
            Array.isArray(
                savedCampaigns
            )
                ? savedCampaigns
                : [];


        let changed =
            false;


        campaigns.forEach(campaign => {

            /*
                Toda campanha criada antes da
                implementação pertence ao
                Sistema Paranormal.
            */

            if(!campaign.systemId){

                campaign.systemId =
                    DEFAULT_RPG_SYSTEM_ID;

                changed =
                    true;

            }
            else{

                const normalized =
                    normalizeRPGSystemId(
                        campaign.systemId
                    );


                if(
                    normalized !==
                    campaign.systemId
                ){

                    campaign.systemId =
                        normalized;

                    changed =
                        true;

                }

            }

        });


        if(changed){

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(
                    campaigns
                )
            );

        }

    }
    catch(error){

        console.error(
            "Erro ao carregar campanhas:",
            error
        );

        campaigns = [];

    }

}
/*==========================================================
=              EDITOR-CAMPANHA.JS - PARTE 2
==========================================================*/

/*==========================================================
=              CONTADOR DESCRIÇÃO
==========================================================*/

function updateDescriptionCounter(){

    if(
        !campaignDescription ||
        !descriptionCounter
    ){

        return;

    }

    const length =
        campaignDescription.value.length;

    descriptionCounter.textContent =
        `${length} / 800`;

}


/*==========================================================
=              PREVIEW DA CAPA
==========================================================*/

async function updateCoverPreview(){

    const file =
        campaignCoverInput?.files?.[0];

    if(!file){

        return;

    }

    const base64 =
        await fileToBase64(file);

    showCoverImage(base64);

}


/*==========================================================
=              MOSTRAR CAPA
==========================================================*/

function showCoverImage(src){

    if(!campaignCoverPreview){

        return;

    }

    campaignCoverPreview.innerHTML = "";

    const img =
        document.createElement("img");

    img.src = src;

    img.alt =
        "Capa da campanha";

    campaignCoverPreview.appendChild(img);

    removeCampaignCover
        ?.classList
        .remove("hidden");

}


/*==========================================================
=              REMOVER CAPA
==========================================================*/

function removeCoverImage(){

    if(!campaignCoverPreview){

        return;

    }

    campaignCoverPreview.innerHTML = `

        <div class="cover-placeholder">

            <span class="cover-icon">
                ✦
            </span>

            <strong>
                Adicionar imagem
            </strong>

            <small>
                PNG, JPG ou WEBP
            </small>

        </div>

    `;

    if(campaignCoverInput){

        campaignCoverInput.value = "";

    }

    if(editingCampaign){

        editingCampaign.cover = "";

    }

    removeCampaignCover
        ?.classList
        .add("hidden");

}


/*==========================================================
=              ARQUIVO PARA BASE64
==========================================================*/

function fileToBase64(file){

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


/*==========================================================
=              GERAR CÓDIGO
==========================================================*/

function createInviteCode(){

    const chars =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let code = "";

    for(let i=0;i<8;i++){

        const index =
            Math.floor(
                Math.random() *
                chars.length
            );

        code += chars[index];

    }

    return code;

}


/*==========================================================
=              GERAR NOVO CÓDIGO
==========================================================*/

function generateNewInviteCode(){

    if(!inviteCode){

        return;

    }

    inviteCode.textContent =
        createInviteCode();

    markUnsaved();

}


/*==========================================================
=              COPIAR CÓDIGO
==========================================================*/

async function copyCurrentInviteCode(){

    const code =
        inviteCode?.textContent?.trim();

    if(!code){

        return;

    }

    try{

        await navigator
            .clipboard
            .writeText(code);

        showEditorMessage(
            "Código copiado",
            `O código ${code} foi copiado.`
        );

    }
    catch{

        showEditorMessage(
            "Código de convite",
            code
        );

    }

}


/*==========================================================
=              MARCAR NÃO SALVO
==========================================================*/

function markUnsaved(){

    if(!saveStatus){

        return;

    }

    saveStatus.textContent =
        "Alterações não salvas";

}


/*==========================================================
=              OUVIR ALTERAÇÕES
==========================================================*/

[
    campaignName,
    campaignDescription,
    campaignSystem,
    campaignMaxPlayers,
    campaignVisibility

].forEach(element => {

    element?.addEventListener(
        "input",
        markUnsaved
    );

});


/*==========================================================
=                    SALVAR CAMPANHA
==========================================================*/

function applyCampaignEditorSettings(campaign,settings){
    return {...campaign,...settings};
}

async function saveCampaign(){

    const name =
        campaignName?.value.trim() || "";

    const description =
        campaignDescription?.value.trim() || "";

    const maxPlayers =
        Number(
            campaignMaxPlayers?.value
        ) || 6;

    const visibility =
        campaignVisibility?.value ||
        "private";

        const selectedSystemId =
    normalizeRPGSystemId(
        campaignSystem?.value
    );


const selectedSystem =
    getRPGSystem(
        selectedSystemId
    );

    const masterPassword =
        campaignMasterPassword?.value || "";

    const masterPasswordConfirm =
        campaignMasterPasswordConfirm?.value || "";

    const currentInviteCode =
        inviteCode?.textContent?.trim() ||
        createInviteCode();


    /*======================================================
    =                    VALIDAÇÕES
    ======================================================*/

    if(!name){

        showEditorMessage(
            "Nome obrigatório",
            "Digite um nome para a campanha."
        );

        campaignName?.focus();

        return;

    }


    if(masterPassword.length < 4){

        showEditorMessage(
            "Senha do mestre",
            "A senha do mestre precisa ter pelo menos 4 caracteres."
        );

        campaignMasterPassword?.focus();

        return;

    }


    if(
        masterPassword !==
        masterPasswordConfirm
    ){

        showEditorMessage(
            "Senhas diferentes",
            "A confirmação da senha do mestre está diferente."
        );

        campaignMasterPasswordConfirm?.focus();

        return;

    }

    if(
    !isValidRPGSystem(
        selectedSystemId
    )
){

    showEditorMessage(
        "Sistema inválido",
        "Selecione um sistema de RPG válido."
    );

    campaignSystem?.focus();

    return;

}


if(
    !isRPGSystemEnabled(
        selectedSystemId
    )
){

    showEditorMessage(
        "Sistema indisponível",
        `${selectedSystem.name} ainda está em desenvolvimento.`
    );

    campaignSystem?.focus();

    return;

}


    /*======================================================
    =                    CAPA
    ======================================================*/

    let cover =
        editingCampaign?.cover || "";

    const file =
        campaignCoverInput?.files?.[0];

    if(file){

        try{

            cover =
                await fileToBase64(file);

        }
        catch(error){

            console.error(
                "Erro ao carregar imagem:",
                error
            );

            showEditorMessage(
                "Erro na imagem",
                "Não foi possível carregar a imagem da campanha."
            );

            return;

        }

    }


    /*======================================================
    =                    EDITANDO
    ======================================================*/

    if(editingCampaign){

        // A campanha pode ter recebido alterações de outra aba enquanto o
        // editor estava aberto (entrada de jogadores, ficha, mesa online).
        // Recarrega o registro mais recente e modifica somente as opções do
        // formulário para não sobrescrever esses dados com uma cópia antiga.
        let latestCampaigns;
        try{
            const stored=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
            latestCampaigns=Array.isArray(stored)?stored:campaigns;
        }catch(error){
            console.error("Não foi possível reler as campanhas antes de salvar.",error);
            latestCampaigns=campaigns;
        }

        const latestIndex=latestCampaigns.findIndex(
            campaign=>String(campaign.id)===String(editingCampaign.id)
        );

        if(latestIndex<0){
            showEditorMessage(
                "Campanha não encontrada",
                "A campanha não foi alterada. Atualize a lista de campanhas e tente novamente."
            );
            return;
        }

        campaigns=latestCampaigns;
        const latestCampaign=campaigns[latestIndex];
        const existingPlayers=Array.isArray(latestCampaign.players)?latestCampaign.players:[];
        const systemId=existingPlayers.length===0
            ?selectedSystemId
            :normalizeRPGSystemId(latestCampaign.systemId);

        editingCampaign=applyCampaignEditorSettings(latestCampaign,{
            name,
            description,
            maxPlayers,
            visibility,
            systemId,
            inviteCode:currentInviteCode,
            masterPassword,
            cover,
            updatedAt:Date.now()
        });
        campaigns[latestIndex]=editingCampaign;

    }


    /*======================================================
    =                    NOVA CAMPANHA
    ======================================================*/

    else{

        const newCampaign = {

            id:createCampaignId(),

            name:name,

            description:description,

            systemId:
    selectedSystemId,

            maxPlayers:maxPlayers,

            visibility:visibility,

            inviteCode:
                currentInviteCode,

            masterPassword:
                masterPassword,

            cover:cover,

            players:[],

            enemies:[],

            npcs:[],

            scene:"",

            music:"",

            musicVolume:.5,

            musicPlaying:false,

            createdAt:Date.now(),

            updatedAt:Date.now()

        };

        campaigns.unshift(
            newCampaign
        );

        editingCampaign =
            newCampaign;

    }


    /*======================================================
    =                    SALVAR
    ======================================================*/

    saveCampaignsToStorage();


    if(saveStatus){

        saveStatus.textContent =
            "Salvo";

    }


    /*======================================================
    =                    FINALIZAÇÃO
    ======================================================*/

    showEditorMessage(
        editingCampaign
            ? "Campanha salva"
            : "Campanha criada",

        "Sua campanha foi salva com sucesso.",

        true
    );

}


/*==========================================================
=              GERAR ID
==========================================================*/

function createCampaignId(){

    if(
        typeof crypto !== "undefined" &&
        crypto.randomUUID
    ){

        return crypto.randomUUID();

    }

    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2)
    );

}


/*==========================================================
=              SALVAR STORAGE
==========================================================*/

function saveCampaignsToStorage(){

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(campaigns)
    );

}


/*==========================================================
=              MENSAGEM DO EDITOR
==========================================================*/

function showEditorMessage(
    title,
    text,
    redirectAfter = false
){

    const modal =
        document.getElementById(
            "editorMessage"
        );

    const titleElement =
        document.getElementById(
            "editorMessageTitle"
        );

    const textElement =
        document.getElementById(
            "editorMessageText"
        );

    const closeButton =
        document.getElementById(
            "closeEditorMessage"
        );

    if(
        !modal ||
        !titleElement ||
        !textElement ||
        !closeButton
    ){

        if(redirectAfter){

            window.location.href =
                "campanhas.html";

        }

        return;

    }

    titleElement.textContent =
        title;

    textElement.textContent =
        text;

    modal.classList.remove(
        "hidden"
    );

    const newButton =
        closeButton.cloneNode(true);

    closeButton.replaceWith(
        newButton
    );

    newButton.addEventListener(
        "click",
        () => {

            modal.classList.add(
                "hidden"
            );

            if(redirectAfter){

                window.location.href =
                    "campanhas.html";

            }

        }
    );

}
