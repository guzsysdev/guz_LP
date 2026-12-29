// Interações das páginas: Discord, formulário de contato e exemplo de conversa do bot

const sDiscord   = '.chicolinguica123';
const sDiscordId = '1358155054280081650';
const sEmail     = 'guzsysdev@gmail.com';

const aDemo = [
   { sPergunta: 'Qual o horário de atendimento?', sResposta: 'Atendemos de segunda a sexta, das 8h às 18h. Posso ajudar em mais alguma coisa?' },
   { sPergunta: 'Quero acompanhar meu pedido',    sResposta: 'Claro. Me informe o número do pedido e eu consulto o status agora.' },
   { sPergunta: 'Falar com uma pessoa',           sResposta: 'Certo, já avisei a equipe. Alguém continua a conversa por aqui em instantes.' },
];

// O perfil do Discord só tem link pelo ID numérico; sem ele, o botão copia o nome
function fMostrarDiscord(plCopiado){
   const sAviso = 'Discord: ' + sDiscord + (plCopiado ? ' (copiado)' : '');
   document.querySelectorAll('[data-aviso]').forEach((oEl) => {
      oEl.textContent = sAviso;
   });
   document.querySelectorAll('[data-discord-rotulo]').forEach((oEl) => {
      oEl.textContent = sDiscord + (plCopiado ? ' copiado' : '');
   });
}

function fAcionarDiscord(){
   if(sDiscordId){
      window.open('https://discord.com/users/' + sDiscordId, '_blank', 'noopener');
      return;
   }
   if(!navigator.clipboard){
      fMostrarDiscord(false);
      return;
   }
   navigator.clipboard.writeText(sDiscord).then(() => fMostrarDiscord(true), () => fMostrarDiscord(false));
}

// Sem servidor por enquanto: o envio abre o e-mail da pessoa já preenchido
function fEnviarContato(poEvento){
   poEvento.preventDefault();
   const oForm     = poEvento.currentTarget;
   const sRemet    = oForm.elements.email.value.trim();
   const sMensagem = oForm.elements.mensagem.value.trim();
   const sAssunto  = 'Contato pelo site';
   const sCorpo    = sMensagem + '\n\nResponder para: ' + sRemet;
   window.location.href = 'mailto:' + sEmail + '?subject=' + encodeURIComponent(sAssunto) + '&body=' + encodeURIComponent(sCorpo);
}

function fEscolherDemo(poBotao){
   const iIdx      = Number(poBotao.dataset.demoMsg);
   const oItem     = aDemo[iIdx];
   const oPergunta = document.querySelector('[data-demo-pergunta]');
   const oResposta = document.querySelector('[data-demo-resposta]');
   if(!oItem || !oPergunta || !oResposta){
      return;
   }
   document.querySelectorAll('[data-demo-msg]').forEach((oEl) => {
      oEl.setAttribute('aria-pressed', oEl === poBotao ? 'true' : 'false');
   });
   oPergunta.textContent = oItem.sPergunta;
   oResposta.textContent = oItem.sResposta;
}

document.querySelectorAll('[data-discord]').forEach((oEl) => {
   oEl.addEventListener('click', fAcionarDiscord);
});

document.querySelectorAll('[data-contato]').forEach((oEl) => {
   oEl.addEventListener('submit', fEnviarContato);
});

document.querySelectorAll('[data-demo-msg]').forEach((oEl) => {
   oEl.addEventListener('click', () => fEscolherDemo(oEl));
});
