/*==========================================================
=                  MESA LOGIN.JS - PARTE 1
==========================================================*/

document.addEventListener(
    "DOMContentLoaded",
    initMesaLogin
);


/*==========================================================
=                  STORAGE
==========================================================*/

const CAMPAIGN_STORAGE =
    "ordem_campaigns";

const CHARACTER_STORAGE =
    "ordem_characters";


let campaigns = [];

let characters = [];

let currentCampaign = null;


/*==========================================================
=                  ELEMENTOS
==========================================================*/

const campaignTitle =
    document.getElementById(
        "campaignTitle"
    );

const campaignDescription =
    document.getElementById(
        "campaignDescription"
    );

const campaignPlayers =
    document.getElementById(
        "campaignPlayers"
    );

const campaignInvite =
    document.getElementById(
        "campaignInvite"
    );

const campaignCover =
    document.getElementById(
        "campaignCover"
    );

const enterPlayer =
    document.getElementById(
        "enterPlayer"
    );

const enterMaster =
    document.getElementById(
        "enterMaster"
    );

const masterPasswordPanel =
    document.getElementById(
        "masterPasswordPanel"
    );

const masterPasswordInput =
    document.getElementById(
        "masterPasswordInput"
    );

const confirmMasterLogin =
    document.getElementById(
        "confirmMasterLogin"
    );

const cancelMasterLogin =
    document.getElementById(
        "cancelMasterLogin"
    );

const masterPasswordError =
    document.getElementById(
        "masterPasswordError"
    );

const playerCharacterPanel =
    document.getElementById(
        "playerCharacterPanel"
    );

const availableCharacters =
    document.getElementById(
        "availableCharacters"
    );

const closeCharacterPanel =
    document.getElementById(
        "closeCharacterPanel"
    );

const createCharacterInTable =
    document.getElementById(
        "createCharacterInTable"
    );


/*==========================================================
=                  INICIALIZAÇÃO
==========================================================*/

function initMesaLogin(){

    loadStorage();

    discoverCampaign();

    bindEvents();

    void restoreCloudCharacters().then(loadCampaignCharacters).then(()=>{
        if(currentCampaign&&!playerCharacterPanel?.classList.contains("hidden")){
            renderAvailableCharacters();
        }
    });

}

/*
    As fichas pessoais ficam no documento privado /users/{uid}. Ao entrar
    pelo mesmo Firebase em outro navegador, restaura apenas fichas desse
    próprio usuário — nunca as fichas privadas dos demais participantes.
*/
function mergeCharacterLocalMedia(incoming,local){
    const merged={...local,...incoming};
    for(const key of ["photo","image","woundedPhoto"])merged[key]=merged[key]||local[key]||"";
    for(const key of ["combatMedia","restMedia"]){
        const localMedia=local[key]&&typeof local[key]==="object"?local[key]:{};
        const incomingMedia=incoming[key]&&typeof incoming[key]==="object"?incoming[key]:{};
        merged[key]={...localMedia,...incomingMedia};
        for(const [mediaKey,mediaValue] of Object.entries(localMedia))if(!merged[key][mediaKey])merged[key][mediaKey]=mediaValue;
    }
    return merged;
}
async function restoreCloudCharacters(){

    if(!window.ECO_CAMPAIGN_INVITES?.connect){
        return;
    }

    try{

        const {api,db,uid}=await window.ECO_CAMPAIGN_INVITES.connect();
        const snapshot=await api.getDoc(api.doc(db,"users",uid));

        if(!snapshot.exists()){
            return;
        }

        const raw=snapshot.data()?.localData?.[CHARACTER_STORAGE];
        const remote=JSON.parse(typeof raw==="string"?raw:"[]");

        if(!Array.isArray(remote)||!remote.length){
            return;
        }

        const merged=new Map(characters.filter(item=>item?.id).map(item=>[String(item.id),item]));

        remote.forEach(item=>{
            if(!item||typeof item!=="object"||!item.id){
                return;
            }

            const id=String(item.id),local=merged.get(id);
            if(!local||Number(item.updatedAt||0)>Number(local.updatedAt||0)){
                merged.set(id,local?mergeCharacterLocalMedia(item,local):item);
            }
        });

        characters=[...merged.values()];
        localStorage.setItem(CHARACTER_STORAGE,JSON.stringify(characters));

    }
    catch(error){

        // Seleção de ficha continua disponível offline ou sem login.
        if(error?.code!=="eco/sign-in"){
            console.warn("Não foi possível restaurar fichas da conta.",error?.code||error?.name);
        }

    }

}

async function loadCampaignCharacters(){
    if(!currentCampaign?.sharedCampaignId||!window.ECO_CAMPAIGN_INVITES?.connect)return;
    try{
        const {api,db}=await window.ECO_CAMPAIGN_INVITES.connect();
        const snapshot=await api.getDocs(api.collection(db,"ecoCampaigns",currentCampaign.sharedCampaignId,"characters"));
        // Cópias canônicas da campanha são apenas cache. Recomeça a partir das
        // fichas pessoais e repõe só as que ainda existem no Firestore, evitando
        // que personagens removidos continuem no seletor após reabrir a campanha.
        const merged=new Map(characters.filter(item=>item?.id&&!(item.sharedCampaignCharacter&&String(item.campaignId)===String(currentCampaign.id))).map(item=>[String(item.id),item]));
        for(const doc of snapshot.docs){
            const data=doc.data();let sheet;
            try{sheet=JSON.parse(data.sheet)}catch{continue}
            if(!sheet||typeof sheet!=="object"||!sheet.id)continue;
            const shared={...sheet,campaignId:currentCampaign.id,sharedCampaignCharacter:true,controllerUid:String(data.controllerUid||"")};
            const local=merged.get(String(shared.id));
            if(!local||Number(shared.updatedAt||0)>=Number(local.updatedAt||0)){
                merged.set(String(shared.id),local?mergeCharacterLocalMedia(shared,local):shared);
            }
        }
        characters=[...merged.values()];
        localStorage.setItem(CHARACTER_STORAGE,JSON.stringify(characters));
    }catch(error){
        if(error?.code!=="eco/sign-in")console.warn("Não foi possível carregar as fichas compartilhadas da campanha.",error?.code||error?.name);
    }
}


/*==========================================================
=                  EVENTOS
==========================================================*/

function bindEvents(){

    enterPlayer?.addEventListener(

        "click",

        openPlayerPanel

    );

    enterMaster?.addEventListener(

        "click",

        openMasterPanel

    );

    cancelMasterLogin?.addEventListener(

        "click",

        closeMasterPanel

    );

    closeCharacterPanel?.addEventListener(

        "click",

        closePlayerPanel

    );

    createCharacterInTable?.addEventListener(
        "click",
        createDraftCharacterInTable
    );

    confirmMasterLogin?.addEventListener(

        "click",

        validateMasterLogin

    );

    masterPasswordInput?.addEventListener(

        "keydown",

        event=>{

            if(event.key==="Enter"){

                validateMasterLogin();

            }

        }

    );

}

function createDraftCharacterInTable(){

    const maxPlayers = Number(currentCampaign?.maxPlayers) || 4;

    if(!Array.isArray(currentCampaign.players)){
        currentCampaign.players = [];
    }

    if(currentCampaign.players.length >= maxPlayers){
        showLoginMessage(
            "Campanha cheia",
            "O limite de jogadores desta campanha já foi atingido."
        );
        return;
    }

    const id = `character_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const character = {
        id,
        campaignId:currentCampaign.id,
        name:"Novo personagem",
        level:1,
        attributes:{corpo:1,foco:1,nexo:1},
        status:{pvAtual:12,pvMax:12,pmAtual:10,pmMax:10,pdAtual:10,pdMax:10,paAtual:4,paMax:4,pvTemp:0},
        lifeMode:"classic",
        conditions:[],
        skills:[],
        attacks:[],
        inventory:[],
        abilities:[],
        assimilations:[],
        ecoV3:{version:0,createdInTable:true,openCreationOnEntry:true},
        createdAt:Date.now(),
        updatedAt:Date.now()
    };

    characters.push(character);
    localStorage.setItem(CHARACTER_STORAGE,JSON.stringify(characters));
    connectCharacterToCurrentCampaign(character);

    localStorage.setItem("eco_open_character_creation",character.id);
    enterMesaAsPlayer(character);

}


/*==========================================================
=                  STORAGE
==========================================================*/

function loadStorage(){

    try{

        campaigns =
            JSON.parse(

                localStorage.getItem(
                    CAMPAIGN_STORAGE
                )

            ) || [];

    }

    catch{

        campaigns = [];

    }

    try{

        characters =
            JSON.parse(

                localStorage.getItem(
                    CHARACTER_STORAGE
                )

            ) || [];

    }

    catch{

        characters = [];

    }

}


/*==========================================================
=              DESCOBRIR CAMPANHA
==========================================================*/

function discoverCampaign(){

    const params =
        new URLSearchParams(
            window.location.search
        );

    const id =
        params.get("campaign");

    if(!id){

        window.location.href =
            "campanhas.html";

        return;

    }

    currentCampaign =
        campaigns.find(

            campaign=>

                String(campaign.id)===String(id)

        );

    if(!currentCampaign){

        window.location.href =
            "campanhas.html";

        return;

    }

    fillCampaign();
    if(currentCampaign.sharedGuest&&enterMaster){
        enterMaster.disabled=true;
        enterMaster.textContent="Acesso de mestre reservado ao dono";
    }

}


/*==========================================================
=              PREENCHER CAMPANHA
==========================================================*/

function fillCampaign(){

    campaignTitle.textContent =
        currentCampaign.name;

    campaignDescription.textContent =
        currentCampaign.description ||
        "Sem descrição.";

    const players =
        currentCampaign.players?.length || 0;

    const maxPlayers =
        currentCampaign.maxPlayers || 4;

    campaignPlayers.textContent =
        `${players} / ${maxPlayers}`;

    campaignInvite.textContent =
        currentCampaign.inviteCode;

    if(currentCampaign.cover){

        campaignCover.innerHTML="";

        const img =
            document.createElement("img");

        img.src =
            currentCampaign.cover;

        campaignCover.appendChild(img);

    }

}

/*==========================================================
=                  MESA LOGIN.JS - PARTE 2
==========================================================*/

/*==========================================================
=              ABRIR PAINEL DO MESTRE
==========================================================*/

function openMasterPanel(){

    if(!masterPasswordPanel){

        return;

    }

    masterPasswordError.textContent = "";

    masterPasswordInput.value = "";

    masterPasswordPanel.classList.remove(
        "hidden"
    );

    setTimeout(
        () => masterPasswordInput.focus(),
        50
    );

}


/*==========================================================
=              FECHAR PAINEL DO MESTRE
==========================================================*/

function closeMasterPanel(){

    masterPasswordPanel?.classList.add(
        "hidden"
    );

    masterPasswordError.textContent = "";

    masterPasswordInput.value = "";

}


/*==========================================================
=              VALIDAR MESTRE
==========================================================*/

function validateMasterLogin(){
    if(!currentCampaign||currentCampaign.sharedGuest)return;

    const password =
        masterPasswordInput?.value || "";

    /*
        Enquanto não tivermos backend,
        a senha fica salva na campanha.

        Se a campanha ainda não tiver senha,
        usamos "mestre" temporariamente.
    */

    const correctPassword =
        currentCampaign.masterPassword ||
        "mestre";

    if(password !== correctPassword){

        masterPasswordError.textContent =
            "Senha incorreta.";

        masterPasswordInput?.focus();

        return;

    }

    enterMesaAsMaster();

}


/*==========================================================
=              ENTRAR COMO MESTRE
==========================================================*/

function enterMesaAsMaster(){

    localStorage.setItem(
        "ordem_table_role",
        "master"
    );

    localStorage.removeItem(
        "ordem_table_character"
    );

    localStorage.setItem(
        "ordem_current_campaign",
        currentCampaign.id
    );

    window.location.href =
        `mesa.html?campaign=${encodeURIComponent(
            currentCampaign.id
        )}&role=master`;

}


/*==========================================================
=              ABRIR PAINEL DO JOGADOR
==========================================================*/

function openPlayerPanel(){

    if(!playerCharacterPanel){

        return;

    }

    renderAvailableCharacters();

    playerCharacterPanel.classList.remove(
        "hidden"
    );

    // Atualiza o seletor ao abri-lo, pois o mestre pode ter removido uma
    // ficha enquanto esta página permanecia aberta em outra aba/navegador.
    void loadCampaignCharacters().then(()=>{
        if(!playerCharacterPanel.classList.contains("hidden"))renderAvailableCharacters();
    });

}


/*==========================================================
=              FECHAR PAINEL DO JOGADOR
==========================================================*/

function closePlayerPanel(){

    playerCharacterPanel?.classList.add(
        "hidden"
    );

}


/*==========================================================
=              FICHAS DISPONÍVEIS
==========================================================*/

function renderAvailableCharacters(){

    if(!availableCharacters){

        return;

    }

    availableCharacters.innerHTML = "";

    const available =
        characters.filter(character => {

            /*
                Mostra:
                - fichas sem campanha;
                - fichas já vinculadas a esta campanha.
            */

            return characterAvailableForCampaign(character,currentCampaign);

        });

    if(available.length === 0){

        availableCharacters.innerHTML = `

            <div class="characters-empty">

                Nenhuma ficha disponível.
                Você pode criar uma nova ficha
                diretamente nesta mesa.

            </div>

        `;

        return;

    }

    available.forEach(character => {

        const card =
            createCharacterChoiceCard(
                character
            );

        availableCharacters.appendChild(
            card
        );

    });

}

function characterAvailableForCampaign(character,campaign){
    if(!character?.campaignId)return true;
    const allowed=new Set([campaign?.id,campaign?.sharedCampaignId,campaign?.sharedCampaignId?`online_${campaign.sharedCampaignId}`:""].filter(Boolean).map(String));
    return allowed.has(String(character.campaignId));
}


/*==========================================================
=              CARD DE PERSONAGEM
==========================================================*/

function createCharacterChoiceCard(character){

    const card =
        document.createElement("button");

    card.type = "button";

    card.className =
        "character-choice-card";

    const photo =
        document.createElement("div");

    photo.className =
        "character-choice-photo";

    if(character.photo){

        const img =
            document.createElement("img");

        img.src = character.photo;

        img.alt =
            character.name || "Personagem";

        photo.appendChild(img);

    }
    else{

        photo.textContent = "👤";

    }

    const info =
        document.createElement("div");

    info.className =
        "character-choice-info";

    info.innerHTML = `

        <strong>
            ${escapeMesaLoginHTML(
                character.name || "Sem nome"
            )}
        </strong>

        <span>
            ${
                character.origin
                    ? escapeMesaLoginHTML(
                        character.origin
                    )
                    : "Sem origem"
            }
        </span>

        <span>
            Nível ${Number(
                character.level
            ) || 1}
        </span>

    `;

    const arrow =
        document.createElement("div");

    arrow.className =
        "character-choice-arrow";

    arrow.textContent = "→";

    card.append(
        photo,
        info,
        arrow
    );

    card.addEventListener(
        "click",
        () => selectCharacter(
            character
        )
    );

    return card;

}


/*==========================================================
=              ESCOLHER PERSONAGEM
==========================================================*/

function selectCharacter(character){

    const maxPlayers =
        Number(
            currentCampaign.maxPlayers
        ) || 4;

    if(
        !Array.isArray(
            currentCampaign.players
        )
    ){

        currentCampaign.players = [];

    }

    const alreadyExists =
        currentCampaign.players.some(
            player =>
                String(player.characterId) ===
                String(character.id)
        );

    if(
        !alreadyExists &&
        currentCampaign.players.length >=
            maxPlayers
    ){

        showLoginMessage(
            "Campanha cheia",
            "O limite de jogadores desta campanha já foi atingido."
        );

        return;

    }

    connectCharacterToCurrentCampaign(
        character
    );

    enterMesaAsPlayer(
        character
    );

}


/*==========================================================
=              VINCULAR FICHA À CAMPANHA
==========================================================*/

function connectCharacterToCurrentCampaign(
    character
){

    character.campaignId =
        currentCampaign.id;

    character.updatedAt =
        Date.now();

    const characterIndex =
        characters.findIndex(
            item => item.id === character.id
        );

    if(characterIndex !== -1){

        characters[characterIndex] =
            character;

    }

    localStorage.setItem(
        CHARACTER_STORAGE,
        JSON.stringify(characters)
    );

    if(
        !Array.isArray(
            currentCampaign.players
        )
    ){

        currentCampaign.players = [];

    }

    const existingPlayer =
        currentCampaign.players.find(
            player =>
                String(player.characterId) ===
                String(character.id)
        );

    if(!existingPlayer){

        currentCampaign.players.push({

            characterId:
                character.id,

            name:
                character.name,

            photo:
                character.photo || "",

            position:null

        });

    }
    else{

        existingPlayer.name =
            character.name;

        existingPlayer.photo =
            character.photo || "";

    }

    saveCurrentCampaign();

}


/*==========================================================
=              ENTRAR COMO JOGADOR
==========================================================*/

function enterMesaAsPlayer(character){

    localStorage.setItem(
        "ordem_table_role",
        "player"
    );

    localStorage.setItem(
        "ordem_table_character",
        character.id
    );

    localStorage.setItem(
        "ordem_current_campaign",
        currentCampaign.id
    );

    window.location.href =
        `mesa.html?campaign=${encodeURIComponent(
            currentCampaign.id
        )}&role=player&character=${encodeURIComponent(
            character.id
        )}`;

}


/*==========================================================
=              SALVAR CAMPANHA
==========================================================*/

function saveCurrentCampaign(){

    const index =
        campaigns.findIndex(
            campaign =>
                String(campaign.id) ===
                String(currentCampaign.id)
        );

    if(index === -1){

        return;

    }

    currentCampaign.updatedAt =
        Date.now();

    campaigns[index] =
        currentCampaign;

    localStorage.setItem(
        CAMPAIGN_STORAGE,
        JSON.stringify(campaigns)
    );

}


/*==========================================================
=              MENSAGEM DO SISTEMA
==========================================================*/

function showLoginMessage(
    title,
    text
){

    const modal =
        document.getElementById(
            "loginMessage"
        );

    const titleElement =
        document.getElementById(
            "loginMessageTitle"
        );

    const textElement =
        document.getElementById(
            "loginMessageText"
        );

    const closeButton =
        document.getElementById(
            "closeLoginMessage"
        );

    if(
        !modal ||
        !titleElement ||
        !textElement ||
        !closeButton
    ){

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

        }
    );

}


/*==========================================================
=              ESC FECHA PAINÉIS
==========================================================*/

document.addEventListener(
    "keydown",
    event => {

        if(event.key !== "Escape"){

            return;

        }

        if(
            masterPasswordPanel &&
            !masterPasswordPanel
                .classList
                .contains("hidden")
        ){

            closeMasterPanel();

            return;

        }

        if(
            playerCharacterPanel &&
            !playerCharacterPanel
                .classList
                .contains("hidden")
        ){

            closePlayerPanel();

        }

    }
);


/*==========================================================
=              PROTEÇÃO HTML
==========================================================*/

function escapeMesaLoginHTML(value){

    return String(value)
        .replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;")
        .replaceAll('"',"&quot;")
        .replaceAll("'","&#039;");

}
