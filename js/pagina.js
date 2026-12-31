// Interações das páginas: Discord, formulário de contato e exemplo de conversa do bot

const sDiscord   = '.chicolinguica123';
const sDiscordId = '1358155054280081650';
const sEmail     = 'guzsysdev@gmail.com';

// As páginas em inglês ficam em en/ e usam os mesmos scripts; o idioma vem do lang do html
const lIngles = document.documentElement.lang.startsWith('en');

const oTextos = lIngles ? {
   sCopiado: 'copied',
   sAssunto: 'Contact from the website',
   sRespPara: 'Reply to: ',
   aDemo: [
      { sPergunta: 'What are your opening hours?', sResposta: 'We are open Monday to Friday, 8 am to 6 pm. Anything else I can help with?' },
      { sPergunta: 'I want to track my order',     sResposta: 'Sure. Send me the order number and I will check the status right now.' },
      { sPergunta: 'Talk to a person',             sResposta: 'Okay, I have let the team know. Someone will pick up the conversation here shortly.' },
   ],
} : {
   sCopiado: 'copiado',
   sAssunto: 'Contato pelo site',
   sRespPara: 'Responder para: ',
   aDemo: [
      { sPergunta: 'Qual o horário de atendimento?', sResposta: 'Atendemos de segunda a sexta, das 8h às 18h. Posso ajudar em mais alguma coisa?' },
      { sPergunta: 'Quero acompanhar meu pedido',    sResposta: 'Claro. Me informe o número do pedido e eu consulto o status agora.' },
      { sPergunta: 'Falar com uma pessoa',           sResposta: 'Certo, já avisei a equipe. Alguém continua a conversa por aqui em instantes.' },
   ],
};

// O perfil do Discord só tem link pelo ID numérico; sem ele, o botão copia o nome
function fMostrarDiscord(plCopiado){
   const sAviso = 'Discord: ' + sDiscord + (plCopiado ? ' (' + oTextos.sCopiado + ')' : '');
   document.querySelectorAll('[data-aviso]').forEach((oEl) => {
      oEl.textContent = sAviso;
   });
   document.querySelectorAll('[data-discord-rotulo]').forEach((oEl) => {
      oEl.textContent = sDiscord + (plCopiado ? ' ' + oTextos.sCopiado : '');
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
   const sCorpo    = sMensagem + '\n\n' + oTextos.sRespPara + sRemet;
   window.location.href = 'mailto:' + sEmail + '?subject=' + encodeURIComponent(oTextos.sAssunto) + '&body=' + encodeURIComponent(sCorpo);
}

function fEscolherDemo(poBotao){
   const iIdx      = Number(poBotao.dataset.demoMsg);
   const oItem     = oTextos.aDemo[iIdx];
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

function fZoomPag(poPag, pnZoom){
   [...poPag.children].forEach((oEl) => {
      oEl.style.zoom = pnZoom === 1 ? '' : pnZoom;
   });
}

// Repete porque com o zoom as linhas quebram de outro jeito e a altura não cai na proporção exata
function fnMedirZoom(poPag){
   const aFilhos = [...poPag.children];
   const oEst    = getComputedStyle(poPag);
   const nDisp   = window.innerHeight - 64 - parseFloat(oEst.paddingTop) - parseFloat(oEst.paddingBottom);
   let nZoom     = 1;
   for(let iVolta = 0; iVolta < 4; iVolta++){
      const nAlt = aFilhos[aFilhos.length - 1].getBoundingClientRect().bottom - aFilhos[0].getBoundingClientRect().top;
      if(nAlt <= nDisp + 1){
         break;
      }
      nZoom = nZoom * nDisp / nAlt * 0.995;
      fZoomPag(poPag, nZoom);
   }
   return nZoom;
}

// Cada seção tem a altura da tela. Quando o conteúdo não cabe, a escala inteira
// diminui (zoom) em vez de apertar o layout, mantendo o desenho igual em qualquer tela.
// Os quatro serviços usam a mesma escala, para o tamanho não mudar de um para outro
function fEncaixar(){
   const aPags   = [...document.querySelectorAll('.pagina')].filter((oPag) => oPag.children.length);
   const aServ   = aPags.filter((oPag) => oPag.querySelector('.servico'));
   const lLargo  = window.matchMedia('(min-width: 901px)').matches;
   let nZoomServ = 1;
   aPags.forEach((oPag) => {
      fZoomPag(oPag, 1);
   });
   if(!lLargo){
      return;
   }
   aPags.forEach((oPag) => {
      const nZoom = fnMedirZoom(oPag);
      if(aServ.includes(oPag)){
         nZoomServ = Math.min(nZoomServ, nZoom);
      }
   });
   aServ.forEach((oPag) => {
      fZoomPag(oPag, nZoomServ);
   });
}

let pEncaixe = 0;

function fPedirEncaixe(){
   cancelAnimationFrame(pEncaixe);
   pEncaixe = requestAnimationFrame(fEncaixar);
}

const iBarra    = 64;
const oLargo    = window.matchMedia('(min-width: 901px)');
const oSemMovim = window.matchMedia('(prefers-reduced-motion: reduce)');
let tTrava      = 0;
let tIniPass    = 0;

// Posições de rolagem em que cada seção fica inteira logo abaixo da barra fixa;
// a última é o fim da página, para chegar ao rodapé
function faParadas(){
   const iMax = document.documentElement.scrollHeight - window.innerHeight;
   const aPos = [...document.querySelectorAll('.heroi, .pagina')].map((oEl) => {
      const nTopo = oEl.getBoundingClientRect().top + window.scrollY;
      return Math.min(iMax, Math.max(0, Math.round(nTopo - (oEl.classList.contains('heroi') ? 0 : iBarra))));
   });
   aPos.push(iMax);
   return aPos;
}

// Vai para a próxima parada na direção pedida; de uma posição intermediária
// (barra de rolagem arrastada, link) vai para a mais próxima naquela direção
function fPassar(piDir){
   const aPos  = faParadas();
   const nY    = window.scrollY;
   const nAlvo = piDir > 0 ? aPos.find((n) => n > nY + 2) : aPos.slice().reverse().find((n) => n < nY - 2);
   if(nAlvo === undefined){
      return;
   }
   window.scrollTo({ top: nAlvo, behavior: oSemMovim.matches ? 'auto' : 'smooth' });
}

// Um giro da roda = uma seção. O touchpad manda dezenas de eventos por gesto
// (e mais alguns de inércia): a trava se estende enquanto eles chegam, até um limite,
// para um gesto não atravessar várias seções
function fRoda(poEv){
   if(!oLargo.matches || poEv.ctrlKey || Math.abs(poEv.deltaY) < Math.abs(poEv.deltaX)){
      return;
   }
   if(poEv.target.closest('textarea')){
      return;
   }
   poEv.preventDefault();
   const tAgora = performance.now();
   if(tAgora < tTrava){
      tTrava = Math.max(tTrava, Math.min(tIniPass + 1400, tAgora + 220));
      return;
   }
   if(Math.abs(poEv.deltaY) < 4){
      return;
   }
   tIniPass = tAgora;
   tTrava   = tAgora + 750;
   fPassar(Math.sign(poEv.deltaY));
}

function fTecla(poEv){
   const oAlvo = poEv.target;
   if(!oLargo.matches || poEv.altKey || poEv.ctrlKey || poEv.metaKey){
      return;
   }
   if(oAlvo.closest('input, textarea, select, button, [contenteditable]')){
      return;
   }
   const lDesce = poEv.key === 'ArrowDown' || poEv.key === 'PageDown' || (poEv.key === ' ' && !poEv.shiftKey);
   const lSobe  = poEv.key === 'ArrowUp' || poEv.key === 'PageUp' || (poEv.key === ' ' && poEv.shiftKey);
   if(!lDesce && !lSobe){
      return;
   }
   poEv.preventDefault();
   fPassar(lDesce ? 1 : -1);
}

if(document.querySelector('.pagina')){
   fEncaixar();
   window.addEventListener('resize', fPedirEncaixe);
   window.addEventListener('load', fPedirEncaixe);
   document.fonts.ready.then(fPedirEncaixe);
   window.addEventListener('wheel', fRoda, { passive: false });
   window.addEventListener('keydown', fTecla);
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
