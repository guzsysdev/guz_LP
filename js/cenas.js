// Ilustrações animadas desenhadas em canvas: não há imagens para baixar,
// só cálculo no navegador. Cada cena devolve a luz (0 a 1) de cada ponto.

const aBayer8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
// Luz branca, como na prancha Sinal: só a intensidade de cada ponto desenha a forma
const sLuz    = '#F2F5F5';
const aAneis  =[[0.4, 0.024, 0.75, 0.5], [0.52, 0.055, 1, 0.32], [0.72, 0.014, 0.8, 0.22], [0.92, 0.014, 0.65, 0.14]];
const oAtlas  = {};

function fnBayer(piI, piJ){
   return (aBayer8[(piJ & 7) * 8 + (piI & 7)] + 0.5) / 64;
}

function fnHash(pnA, pnB){
   const nS = Math.sin(pnA * 127.1 + pnB * 311.7) * 43758.5453;
   return nS - Math.floor(nS);
}

function fnFr(pnV){
   return pnV - Math.floor(pnV);
}

function fnSs(pnA, pnB, pnV){
   const nK = Math.min(1, Math.max(0, (pnV - pnA) / (pnB - pnA)));
   return nK * nK * (3 - 2 * nK);
}

// Cor RGBA empacotada para escrita direta no buffer de pixels (little-endian)
function fiCor(psHex, pnAlfa){
   const iN = parseInt(psHex.slice(1), 16);
   return ((Math.round(pnAlfa * 255) << 24) | ((iN & 255) << 16) | (iN & 0xFF00) | ((iN >> 16) & 255)) >>> 0;
}

// Escrever os pontos num buffer e entregar uma vez por quadro custa bem menos
// que milhares de fillRect; o buffer é reaproveitado enquanto o tamanho não muda
function foBuf(poCtx){
   const oCv = poCtx.canvas;
   const iW  = oCv.width;
   const iH  = oCv.height;
   let oBuf  = oCv.oBuf;
   if(!oBuf || oBuf.iW !== iW || oBuf.iH !== iH){
      const oImg = poCtx.createImageData(iW, iH);
      oBuf       = { oImg, aPx: new Uint32Array(oImg.data.buffer), iW, iH };
      oCv.oBuf   = oBuf;
   } else {
      oBuf.aPx.fill(0);
   }
   oBuf.nEsc = poCtx.getTransform().a;
   return oBuf;
}

function fCaixa(poBuf, pnX, pnY, pnW, pnH, piCor){
   const nEsc = poBuf.nEsc;
   const iX0  = Math.max(0, Math.round(pnX * nEsc));
   const iY0  = Math.max(0, Math.round(pnY * nEsc));
   const iX1  = Math.min(poBuf.iW, Math.round((pnX + pnW) * nEsc));
   const iY1  = Math.min(poBuf.iH, Math.round((pnY + pnH) * nEsc));
   for(let iY = iY0; iY < iY1; iY++){
      const iBase = iY * poBuf.iW;
      for(let iX = iX0; iX < iX1; iX++){
         poBuf.aPx[iBase + iX] = piCor;
      }
   }
}

// Letras da água-viva desenhadas uma vez e depois só copiadas: fillText por quadro é caro
function foAtlasLetras(psCor, pnEsc){
   const sChave = psCor + pnEsc;
   if(oAtlas[sChave]){
      return oAtlas[sChave];
   }
   const sGlifos = '.:+?%S#@';
   const iCw     = 9;
   const iCh     = 13;
   const oCv     = document.createElement('canvas');
   oCv.width     = Math.ceil(iCw * pnEsc * 8);
   oCv.height    = Math.ceil(iCh * pnEsc);
   const oCtx    = oCv.getContext('2d');
   oCtx.scale(pnEsc, pnEsc);
   oCtx.font         = '500 12px ui-monospace, Menlo, Consolas, monospace';
   oCtx.textBaseline = 'top';
   oCtx.fillStyle    = psCor;
   for(let iI = 0; iI < 8; iI++){
      oCtx.fillText(sGlifos[iI], iI * iCw, 0);
   }
   oAtlas[sChave] = { oCv, nW: iCw * pnEsc, nH: iCh * pnEsc };
   return oAtlas[sChave];
}

function fnRuido(pnX, pnY, pnT){
   return Math.sin(pnX * 0.007 + 1.3) + Math.sin(pnY * 0.013 + pnX * 0.004) + Math.sin(pnX * 0.017 - pnY * 0.009 + pnT * 0.12);
}

// Grade de pontos com pontilhado ordenado (Bayer): define o visual das cenas de pontos
function fPontos(poCtx, pnW, pnH, pnT, pnPasso, pfCena){
   const iNx   = Math.ceil(pnW / pnPasso);
   const iNy   = Math.ceil(pnH / pnPasso);
   const nLado = pnPasso * 0.52;
   const lGal  = pfCena === fnGaleria;
   const aNiv  = [[], [], [], []];
   for(let iJ = 0; iJ < iNy; iJ++){
      for(let iI = 0; iI < iNx; iI++){
         const nL = pfCena((iI + 0.5) * pnPasso, (iJ + 0.5) * pnPasso, pnW, pnH, pnT);
         if(nL > fnBayer(iI, iJ)){
            aNiv[nL > 0.6 ? 2 : nL > 0.25 ? 1 : 0].push(iI * pnPasso, iJ * pnPasso);
            continue;
         }
         const nX = iI * pnPasso;
         const nY = iJ * pnPasso;
         const nR = fnRuido(nX, nY, pnT);
         // Poeira de pontos no fundo; na galeria só à direita, longe do texto do topo
         const lLugar = !lGal || (pnW > 760 && nX > Math.max(pnW * 0.56, fnIniGaleria(pnW) + pnW * 0.18) && nY > 110);
         if(nL < (lGal ? 0.12 : 0.018) && nR > 0.9 && lLugar && fnHash(iI + 7, iJ + 3) < (nR - 0.9) * 0.065){
            aNiv[3].push(nX, nY);
         }
      }
   }
   const oBuf = foBuf(poCtx);
   [0.34, 0.55, 0.77, 0.8].forEach((nAlfa, iK) => {
      const iCor = fiCor(sLuz, nAlfa);
      const aQ   = aNiv[iK];
      for(let iN = 0; iN < aQ.length; iN += 2){
         fCaixa(oBuf, aQ[iN], aQ[iN + 1], nLado, nLado, iCor);
      }
   });
   poCtx.putImageData(oBuf.oImg, 0, 0);
}

// Onde a galeria começa a aparecer: depois do texto da chamada, que fica
// na coluna central de 1360 px; em telas largas a coluna se afasta da borda
function fnIniGaleria(pnW){
   return Math.max(pnW * 0.36, Math.max(0, (pnW - 1360) / 2) + 1360 * 0.44);
}

// Galeria de arcos vista em perspectiva, avançando com o tempo
function fnGaleria(pnPx, pnPy, pnW, pnH, pnT){
   const lPeq = pnW < 760;
   // No largo a galeria é esticada na horizontal para ocupar mais do topo
   const nEst = lPeq ? 1 : 1.3;
   const nX   = -(pnPx - pnW * (lPeq ? 0.5 : 0.66)) / (pnH * nEst);
   const nY   = (pnPy - pnH * (lPeq ? 0.3 : 0.47)) / pnH;
   const nR   = 0.62;
   const nF   = 0.46;
   const nAlt = 0.42;
   let nZ     = nR / Math.max(1e-4, Math.abs(nX));
   let iTipo  = nX < 0 ? 1 : 2;
   if(nY > 0){
      const nZf = nF / nY;
      if(nZf < nZ){
         nZ    = nZf;
         iTipo = 3;
      }
   } else if(nZ * nY < -nAlt){
      const nA = nX * nX + nY * nY;
      const nB = 2 * nY * nAlt;
      const nQ = nAlt * nAlt - nR * nR;
      nZ       = (-nB + Math.sqrt(Math.max(0, nB * nB - 4 * nA * nQ))) / (2 * nA);
      iTipo    = 4;
   }
   const nZt  = nZ + pnT * 0.16;
   const nXm  = nZ * nX;
   const nYm  = nZ * nY;
   const nVao = 0.95;
   const nP   = fnFr(nZt / nVao);
   let nL     = 0.04;
   if(iTipo === 1){
      const nQ = (nP - 0.3) / 0.7;
      if(nQ > 0){
         const nTopo = -0.16 - 0.36 * Math.sqrt(Math.max(0, 1 - (2 * nQ - 1) * (2 * nQ - 1)));
         nL          = nYm > nTopo && nYm < 0.36 ? (Math.abs(nQ - 0.5) < 0.025 ? 0.12 : 0.97) : 0.13;
      } else {
         nL = nP > 0.25 ? 0.5 : 0.07 + 0.1 * (Math.sin(nP * 90) > 0.3 ? 1 : 0);
      }
   } else if(iTipo === 3){
      const nQ = fnFr((nZt + (nXm + nR) * 0.45) / nVao);
      nL       = nQ > 0.34 && nQ < 0.96 ? 0.62 - (nXm + nR) * 0.3 : 0.07;
   } else if(iTipo === 2){
      const nQ = fnFr((nZt + 2 * nR * 0.45) / nVao);
      nL       = nP < 0.2 ? 0.16 : nQ > 0.34 && nQ < 0.96 && nYm > 0.02 ? 0.34 : 0.06;
   } else {
      nL = nP < 0.12 ? 0.34 * fnSs(nR, -nR, nXm) + 0.06 : 0.05 + 0.1 * fnSs(nR, -nR, nXm);
   }
   const nR2 = nX * nX + nY * nY;
   nL        = nL * (1 - fnSs(6, 14, nZ)) + 0.9 * fnSs(6, 14, nZ);
   nL       += 0.28 * Math.exp(-nR2 * 26);
   const nIni = fnIniGaleria(pnW);
   return lPeq ? nL * (1 - fnSs(pnH * 0.4, pnH * 0.56, pnPy)) : nL * fnSs(nIni, nIni + pnW * 0.2, pnPx);
}

// Celular aceso no escuro; é estática, desenhada uma vez só
function fnTela(pnPx, pnPy, pnW, pnH){
   const nX    = (pnPx - pnW * 0.5) / pnH;
   const nY    = (pnPy - pnH * 0.44) / pnH;
   const nHw   = 0.185;
   const nTopo = -0.36;
   const nBase = 0.33;
   const nCr   = 0.035;
   const nAx   = Math.abs(nX) - (nHw - nCr);
   const nAy   = Math.abs(nY - (nTopo + nBase) / 2) - ((nBase - nTopo) / 2 - nCr);
   const nFora = Math.hypot(Math.max(nAx, 0), Math.max(nAy, 0)) - nCr;
   if(Math.max(nFora, nAx - nCr, nAy - nCr) < 0){
      if(Math.hypot(Math.max(nAx, 0), Math.max(nAy, 0)) > nCr - 0.013){
         return 0.3;
      }
      const nS = (nY - nTopo) / (nBase - nTopo);
      if(Math.abs(nS - 0.045) < 0.011 && Math.abs(nX) < 0.045){
         return 0.02;
      }
      if(nS > 0.11 && nS < 0.15 && nX < 0.03 && nX > -0.15){
         return 0.03;
      }
      if(nS > 0.2 && nS < 0.5 && Math.abs(nX) < 0.15){
         const nM = 0.44 - 0.1 * Math.abs(Math.sin(nX * 21 + 1));
         return nS > nM ? 0.1 : Math.hypot(nX - 0.075, (nS - 0.275) * 0.69) < 0.03 ? 1 : 0.42;
      }
      for(let iK = 0; iK < 3; iK++){
         const nC = 0.58 + iK * 0.095;
         if(Math.abs(nS - nC) < 0.011 && nX > -0.09 && nX < 0.13 - iK * 0.04){
            return 0.06;
         }
         if(Math.hypot(nX + 0.128, (nS - nC) * 0.69) < 0.02){
            return 0.06;
         }
      }
      if(nS > 0.86 && nS < 0.925 && Math.abs(nX) < 0.15){
         return 0.03;
      }
      return 0.95;
   }
   const nChao = nY - nBase;
   let nL      = 0.24 * Math.exp(-Math.max(0, nFora) * 11);
   if(nChao > 0){
      const nSp = nHw + nChao * 1.15;
      nL        = Math.max(nL, 0.8 * (1 - fnSs(nSp * 0.72, nSp * 1.12, Math.abs(nX + nChao * 0.25))) * Math.exp(-nChao * 4.2));
   }
   return nL;
}

// Esfera com anéis inclinados e luas em órbita
function fnOrbita(pnPx, pnPy, pnW, pnH, pnT){
   const nU     = Math.min(pnH, pnW * 0.95);
   const nX     = (pnPx - pnW * 0.5) / nU;
   const nY     = (pnPy - pnH * 0.5) / nU;
   const nAng   = -0.32;
   const nXr    = nX * Math.cos(nAng) - nY * Math.sin(nAng);
   const nYr    = nX * Math.sin(nAng) + nY * Math.cos(nAng);
   const nRaio  = Math.hypot(nX, nY);
   const nEsf   = 0.28;
   const nE     = Math.hypot(nXr, nYr / 0.27);
   const lFrente = nYr > 0;
   let nL       = 0;
   if(nRaio < nEsf){
      const nNz = Math.sqrt(nEsf * nEsf - nRaio * nRaio) / nEsf;
      nL        = Math.max(0.03, (-nX / nEsf) * 0.62 + (-nY / nEsf) * 0.5 + nNz * 0.62);
      nL       *= 0.86 + 0.14 * Math.sin(nYr * 90 + Math.sin(nXr * 14) * 2);
   }
   if(lFrente || nRaio > nEsf){
      const nAngE = Math.atan2(nYr / 0.27, nXr);
      aAneis.forEach(([nRa, nEsp, nBrilho, nVel], iK) => {
         if(Math.abs(nE - nRa) < nEsp){
            nL = Math.max(nL, nBrilho * (0.78 + 0.22 * Math.sin(nAngE * 2 + iK * 2)));
         }
         const nG  = pnT * nVel + iK * 1.9 + 0.6;
         const nLx = Math.cos(nG) * nRa;
         const nLy = Math.sin(nG) * nRa * 0.27;
         if(iK > 1 && Math.hypot(nXr - nLx, nYr - nLy) < 0.032){
            nL = 1;
         }
      });
   }
   return nL;
}

// Água-viva em caracteres de texto
function fMedusa(poCtx, pnW, pnH, pnT){
   const iCw    = 9;
   const iCh    = 13;
   const oAtl   = foAtlasLetras(sLuz, poCtx.getTransform().a);
   const nPulso = 1 + 0.05 * Math.sin(pnT * 1.4);
   const nCx    = pnW * 0.5;
   const nCy    = pnH * 0.4;
   // Em quadros estreitos (o do contato) a largura manda, para o sino não ser cortado nas bordas
   const nU     = Math.min(pnH, pnW * 0.95);
   for(let iJ = 0; iJ * iCh < pnH; iJ++){
      for(let iI = 0; iI * iCw < pnW; iI++){
         const nPx    = iI * iCw;
         const nPy    = iJ * iCh;
         const nX0    = (nPx - nCx) / nU;
         const nY0    = (nPy - nCy) / nU;
         const nX     = nX0 * 0.94 + nY0 * 0.28;
         const nY     = nY0 * 0.94 - nX0 * 0.28;
         const nRx    = 0.36 * nPulso;
         const nRy    = 0.34 / nPulso;
         const nE     = Math.hypot(nX / nRx, nY / nRy);
         const nBorda = 0.05 + 0.022 * Math.cos(nX * 62);
         let nL       = 0;
         if(nE < 1 && nY < nBorda){
            const nArco  = nX / (nRx * Math.sqrt(Math.max(0.02, 1 - (nY / nRy) * (nY / nRy) * (nY < 0 ? 1 : 0))));
            const nCost  = Math.abs(Math.sin(Math.asin(Math.max(-1, Math.min(1, nArco))) * 7));
            nL           = 0.14 + 0.5 * Math.pow(nCost, 3) * (0.75 - nY) + 0.5 * fnSs(0.8, 1, nE) + 0.3 * fnSs(-0.05, -0.4, nX + nY) + 0.4 * fnSs(nBorda - 0.045, nBorda, nY);
         } else if(nY >= nBorda - 0.02 && nY < 0.66){
            for(let iK = 0; iK < 11; iK++){
               const nBase  = (iK - 5) * 0.05;
               const nOnda  = Math.sin(nY * 11 + iK * 1.7 - pnT * 1.1) * 0.05 * (nY + 0.1) * 2;
               const nGross = iK % 3 === 1 ? 0.017 : 0.008;
               const nDist  = Math.abs(nX - nBase * (1 - nY * 0.35) - nOnda);
               const nComp  = 0.34 + 0.3 * fnHash(iK, 3);
               if(nDist < nGross && nY < nComp){
                  nL = Math.max(nL, (iK % 3 === 1 ? 0.72 : 0.5) * (1 - nY / nComp * 0.75));
               }
            }
         }
         if(nL > 0.1){
            const nV          = Math.min(0.999, nL + (fnHash(iI, iJ) - 0.5) * 0.16);
            poCtx.globalAlpha = 0.35 + 0.65 * Math.min(1, nL);
            poCtx.drawImage(oAtl.oCv, Math.max(0, Math.floor(nV * 8)) * oAtl.nW, 0, oAtl.nW, oAtl.nH, nPx, nPy, iCw, iCh);
            continue;
         }
         const nR = fnRuido(nPx, nPy, pnT);
         const nQ = fnHash(iI + 7, iJ + 3);
         if(nR > 0.9 && nQ < (nR - 0.9) * 0.55){
            poCtx.globalAlpha = 0.35 + 0.65 * fnHash(iJ, iI);
            poCtx.drawImage(oAtl.oCv, (nQ < 0.05 ? 2 : nQ < 0.4 ? 1 : 0) * oAtl.nW, 0, oAtl.nW, oAtl.nH, nPx, nPy, iCw, iCh);
         }
      }
   }
   poCtx.globalAlpha = 1;
}

// Lua sobre o mar em linhas de varredura
function fLua(poCtx, pnW, pnH, pnT){
   const iPasso = 6;
   const nCx    = pnW * 0.54;
   const nCy    = pnH * 0.34;
   const nRaio  = Math.min(pnW, pnH) * 0.25;
   const nHz    = pnH * 0.68;
   const oBuf   = foBuf(poCtx);
   const aCores = [fiCor(sLuz, 0.74), fiCor(sLuz, 0.74), fiCor(sLuz, 0.8)];
   for(let iJ = 0; iJ * iPasso < pnH; iJ++){
      const nY    = iJ * iPasso + 2;
      const lMar  = nY > nHz;
      const nProf = (nY - nHz) / (pnH - nHz);
      const nNuvem = Math.abs(nY - nCy - nRaio * 0.32) < 14 ? 22 * Math.cos((nY - nCy - nRaio * 0.32) / 9) : 0;
      const nDesl = lMar ? Math.sin(nY * 0.16 - pnT * 1.3) * 16 * (0.25 + nProf) + Math.sin(nY * 0.41 + pnT) * 7 : nNuvem;
      const nDy   = lMar ? 0 : (nY - nCy) / nRaio;
      for(let iI = 0; iI * 3 < pnW; iI++){
         const nX = iI * 3;
         let nL   = 0;
         let iK   = 1;
         if(!lMar){
            const nDx = (nX - nCx - nDesl) / nRaio;
            const nR  = Math.hypot(nDx, nDy);
            if(nR < 1){
               nL = 1.05 - 0.45 * fnSs(-0.5, 1, nDy) - 0.3 * fnSs(0.35, 0.2, Math.hypot(nDx - 0.3, nDy + 0.28)) - 0.25 * fnSs(0.3, 0.12, Math.hypot(nDx + 0.35, nDy - 0.2));
               if(nR > 0.93){
                  iK = nDx > 0 ? 2 : 0;
               }
            } else {
               nL = 0.17 * Math.exp(-(nR - 1) * 3.4);
            }
         } else {
            const nHw = nRaio * (1.5 - nProf * 0.5) * (0.55 + 0.45 * Math.sin(nY * 0.33 - pnT * 0.9) * Math.sin(nY * 0.117 + 1));
            const nD  = Math.abs(nX - nCx - nDesl) / nHw;
            nL        = Math.max(0.2 * (1 - nProf * 0.6) * (0.5 + 0.5 * Math.sin(nX * 0.03 + nY * 0.5 + pnT)), (0.95 - nProf * 0.45) * (1 - fnSs(0.4, 1.05, nD)));
            if(nD > 0.62 && nD < 1){
               iK = nX > nCx + nDesl ? 2 : 0;
            }
         }
         if(nL > fnHash(iI, iJ) * 0.6 + fnBayer(iI, iJ) * 0.4){
            fCaixa(oBuf, nX, nY, 3, 2.2, aCores[iK]);
         }
      }
   }
   poCtx.putImageData(oBuf.oImg, 0, 0);
}

// Cortina de fios de luz caindo e se abrindo no chão
function fCortina(poCtx, pnW, pnH, pnT){
   const iFios = 58;
   const nY0   = pnH * 0.6;
   poCtx.fillStyle = sLuz;
   for(let iI = 0; iI < iFios; iI++){
      const nU      = iI / (iFios - 1);
      const nX0     = pnW * (0.12 + 0.5 * nU);
      const nNucleo = Math.exp(-Math.pow((nU - 0.42) / 0.27, 2));
      for(let nY = 0; nY < pnH; nY += 2){
         const nS     = Math.max(0, (nY - nY0) / (pnH - nY0));
         const nCurva = Math.pow(nS, 1.7);
         const nPulso = 9 * Math.exp(-Math.pow((nY - (nY0 - 60)) / 26, 2)) * Math.sin(pnT * 1.1 + nU * 5);
         const nX     = nX0 + nPulso + nCurva * pnW * (nU * 1.05 - 0.22) + Math.sin(nY * 0.09 + iI) * 0.8 + nS * 5 * (fnHash(iI, nY) - 0.5);
         const nL     = (0.34 + 0.66 * nNucleo) * (1 - nS * 0.62);
         if(fnHash(iI * 3 + 1, nY) > nL + (nS > 0 ? 0.05 : 0.42)){
            continue;
         }
         poCtx.globalAlpha = 0.24 + 0.54 * nL;
         poCtx.fillRect(nX, nY, 1.1 + 2.6 * nNucleo * (1 - nS * 0.6), 1.7);
      }
   }
   poCtx.globalAlpha = 1;
}

// Cena em pixels (como a galeria) desenhada com as letras da água-viva
function fLetrasPx(poCtx, pnW, pnH, pnT, pfCampo, pnCorte){
   const iCw  = 9;
   const iCh  = 13;
   const oAtl = foAtlasLetras(sLuz, poCtx.getTransform().a);
   for(let iJ = 0; iJ * iCh < pnH; iJ++){
      for(let iI = 0; iI * iCw < pnW; iI++){
         const nPx = iI * iCw;
         const nPy = iJ * iCh;
         const nL  = pfCampo(nPx + iCw / 2, nPy + iCh / 2, pnW, pnH, pnT);
         if(nL > pnCorte){
            const nV          = Math.min(0.999, nL + (fnHash(iI, iJ) - 0.5) * 0.16);
            poCtx.globalAlpha = 0.3 + 0.7 * Math.min(1, nL);
            poCtx.drawImage(oAtl.oCv, Math.max(0, Math.floor(nV * 8)) * oAtl.nW, 0, oAtl.nW, oAtl.nH, nPx, nPy, iCw, iCh);
         }
      }
   }
   poCtx.globalAlpha = 1;
}

// Desenhos dos serviços: coordenadas centradas e na escala do quadro, sem ruído em volta
function fLetrasU(poCtx, pnW, pnH, pnT, pfCampo){
   const iCw  = 9;
   const iCh  = 13;
   const oAtl = foAtlasLetras(sLuz, poCtx.getTransform().a);
   const nU   = Math.min(pnW, pnH * 1.3) * 0.82;
   for(let iJ = 0; iJ * iCh < pnH; iJ++){
      for(let iI = 0; iI * iCw < pnW; iI++){
         const nPx = iI * iCw;
         const nPy = iJ * iCh;
         const nL  = pfCampo((nPx + iCw / 2 - pnW * 0.5) / nU, (nPy + iCh / 2 - pnH * 0.5) / nU, pnT);
         if(nL > 0.1){
            const nV          = Math.min(0.999, nL + (fnHash(iI, iJ) - 0.5) * 0.16);
            poCtx.globalAlpha = 0.35 + 0.65 * Math.min(1, nL);
            poCtx.drawImage(oAtl.oCv, Math.max(0, Math.floor(nV * 8)) * oAtl.nW, 0, oAtl.nW, oAtl.nH, nPx, nPy, iCw, iCh);
         }
      }
   }
   poCtx.globalAlpha = 1;
}

// Distância até um retângulo de cantos arredondados (negativa por dentro)
function fnRet(pnX, pnY, pnBx, pnBy, pnR){
   const nQx = Math.abs(pnX) - pnBx + pnR;
   const nQy = Math.abs(pnY) - pnBy + pnR;
   return Math.hypot(Math.max(nQx, 0), Math.max(nQy, 0)) + Math.min(Math.max(nQx, nQy), 0) - pnR;
}

function fnSeg(pnX, pnY, pnAx, pnAy, pnBx, pnBy){
   const nDx = pnBx - pnAx;
   const nDy = pnBy - pnAy;
   const nK  = Math.max(0, Math.min(1, ((pnX - pnAx) * nDx + (pnY - pnAy) * nDy) / (nDx * nDx + nDy * nDy)));
   return Math.hypot(pnX - pnAx - nK * nDx, pnY - pnAy - nK * nDy);
}

// Traço: 1 em cima da linha, caindo até 0 na espessura pedida
function fnTraco(pnD, pnE){
   return Math.max(0, 1 - Math.abs(pnD) / pnE);
}

// Bots: um balão digitando e outro respondendo
function fnBots(pnX, pnY, pnT){
   const nAx = -0.13;
   const nAy = -0.11 + 0.012 * Math.sin(pnT * 0.9);
   const nBx = 0.15;
   const nBy = 0.17 + 0.012 * Math.sin(pnT * 0.9 + 1.6);
   const nD1 = fnRet(pnX - nAx, pnY - nAy, 0.25, 0.12, 0.07);
   const nD2 = fnRet(pnX - nBx, pnY - nBy, 0.22, 0.1, 0.06);
   let nL    = Math.max(fnTraco(nD1, 0.028) * 0.9, fnTraco(nD2, 0.028) * 0.9);
   nL        = Math.max(nL, fnTraco(fnSeg(pnX, pnY, nAx - 0.15, nAy + 0.11, nAx - 0.22, nAy + 0.2), 0.018) * 0.85);
   nL        = Math.max(nL, fnTraco(fnSeg(pnX, pnY, nBx + 0.13, nBy + 0.09, nBx + 0.2, nBy + 0.18), 0.018) * 0.85);
   if(nD1 < -0.02){
      nL = Math.max(nL, 0.13 + 0.1 * fnSs(0.12, -0.12, pnY - nAy));
      for(let iK = 0; iK < 3; iK++){
         const nP = 0.35 + 0.65 * Math.max(0, Math.sin(pnT * 2.2 - iK * 0.9));
         if(Math.hypot(pnX - nAx - (iK - 1) * 0.09, pnY - nAy) < 0.03){
            nL = Math.max(nL, nP);
         }
      }
   }
   if(nD2 < -0.02){
      nL = Math.max(nL, 0.12);
      nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, nBx - 0.16, nBy - 0.035, nBx + 0.13, nBy - 0.035), 0.016) * 0.6);
      nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, nBx - 0.16, nBy + 0.035, nBx + 0.05, nBy + 0.035), 0.016) * 0.6);
   }
   return nL;
}

// Aplicativos: celular levemente inclinado, lista rolando na tela
function fnApps(pnX, pnY, pnT){
   const nCos = Math.cos(-0.16);
   const nSen = Math.sin(-0.16);
   const nOy  = 0.012 * Math.sin(pnT * 0.8);
   const nU   = pnX * nCos - (pnY - nOy) * nSen;
   const nV   = pnX * nSen + (pnY - nOy) * nCos;
   const nD   = fnRet(nU, nV, 0.16, 0.33, 0.05);
   let nL     = fnTraco(nD, 0.028) * 0.95;
   nL         = Math.max(nL, fnTraco(fnSeg(nU, nV, -0.04, -0.3, 0.04, -0.3), 0.012) * 0.8);
   nL         = Math.max(nL, 0.24 * Math.exp(-Math.pow(pnX / 0.3, 2) - Math.pow((pnY - 0.43) / 0.03, 2)));
   if(nD < -0.03 && nV > -0.27 && nV < 0.29){
      nL       = Math.max(nL, 0.12);
      const nS = fnFr((nV + 0.3 + pnT * 0.03) / 0.1);
      if(nS > 0.2 && nS < 0.75){
         if(Math.abs(nU + 0.09) < 0.03){
            nL = Math.max(nL, 0.7);
         } else if(nU > -0.04 && nU < 0.11 - 0.05 * (Math.floor((nV + pnT * 0.03) / 0.1) & 1)){
            nL = Math.max(nL, nS < 0.45 ? 0.55 : 0.32);
         }
      }
   }
   return nL;
}

// Sites: janela de navegador com página e cursor passeando
function fnSites(pnX, pnY, pnT){
   const nD = fnRet(pnX, pnY, 0.4, 0.27, 0.03);
   let nL   = fnTraco(nD, 0.026) * 0.9;
   if(nD > 0.01){
      return nL;
   }
   nL = Math.max(nL, 0.1, fnTraco(pnY + 0.2, 0.012) * 0.7);
   for(let iK = 0; iK < 3; iK++){
      if(Math.hypot(pnX + 0.36 - iK * 0.04, pnY + 0.235) < 0.013){
         nL = Math.max(nL, 0.8);
      }
   }
   nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, -0.18, -0.235, 0.24, -0.235), 0.012) * 0.38);
   nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, -0.33, -0.11, 0.02, -0.11), 0.022) * 0.85);
   nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, -0.33, -0.05, -0.02, -0.05), 0.012) * 0.45);
   nL = Math.max(nL, fnTraco(fnSeg(pnX, pnY, -0.33, -0.015, -0.08, -0.015), 0.012) * 0.45);
   if(fnRet(pnX + 0.27, pnY - 0.06, 0.06, 0.025, 0.012) < 0){
      nL = Math.max(nL, 0.6 + 0.3 * Math.sin(pnT * 1.5));
   }
   if(fnRet(pnX - 0.2, pnY + 0.05, 0.14, 0.11, 0.015) < 0){
      nL = Math.max(nL, 0.18 + 0.32 * fnSs(0.4, 1, Math.sin(pnX * 18 + pnY * 18 - pnT * 1.2)));
   }
   for(let iK = 0; iK < 3; iK++){
      nL = Math.max(nL, fnTraco(fnRet(pnX + 0.26 - iK * 0.26, pnY - 0.19, 0.1, 0.045, 0.012), 0.012) * 0.5);
   }
   const nDx = pnX - (0.05 + 0.18 * Math.sin(pnT * 0.35));
   const nDy = pnY - (0.07 + 0.07 * Math.sin(pnT * 0.6));
   if(nDx > 0 && nDy > 0 && nDy < 0.07 && nDx < nDy * 0.62){
      nL = 1;
   }
   return nL;
}

// Sistemas: pontos em volta de um centro, ligados, com sinais correndo pelas ligações
function fnRede(pnX, pnY, pnT){
   const iN  = 7;
   const aP  = [[0, 0]];
   const aLi = [];
   for(let iK = 0; iK < iN; iK++){
      const nA = iK * 2 * Math.PI / iN + pnT * 0.04;
      const nR = 0.3 * (1 + 0.14 * Math.sin(iK * 1.7));
      aP.push([Math.cos(nA) * nR * 1.25, Math.sin(nA) * nR]);
   }
   for(let iK = 1; iK <= iN; iK++){
      aLi.push([0, iK]);
      aLi.push([iK, iK % iN + 1]);
      if(iK % 2){
         aLi.push([iK, (iK + 2) % iN + 1]);
      }
   }
   let nL = 0;
   aLi.forEach((aE, iIdx) => {
      const aA = aP[aE[0]];
      const aB = aP[aE[1]];
      const nF = fnFr(pnT * 0.12 + fnHash(iIdx, 2));
      nL       = Math.max(nL, fnTraco(fnSeg(pnX, pnY, aA[0], aA[1], aB[0], aB[1]), 0.016) * 0.45);
      if(Math.hypot(pnX - aA[0] - (aB[0] - aA[0]) * nF, pnY - aA[1] - (aB[1] - aA[1]) * nF) < 0.022){
         nL = 1;
      }
   });
   aP.forEach((aPt, iK) => {
      const nD = Math.hypot(pnX - aPt[0], pnY - aPt[1]) - (iK ? 0.035 : 0.055);
      nL       = Math.max(nL, fnTraco(nD, 0.02) * 0.95);
      if(nD < -0.014){
         nL = Math.max(nL, 0.3 + (iK ? 0 : 0.2 * Math.sin(pnT * 1.4)));
      }
   });
   return nL;
}

const oCenas = {
   galeria: (poCtx, pnW, pnH, pnT) => fLetrasPx(poCtx, pnW, pnH, pnT, fnGaleria, 0.12),
   bots:    (poCtx, pnW, pnH, pnT) => fLetrasU(poCtx, pnW, pnH, pnT, fnBots),
   apps:    (poCtx, pnW, pnH, pnT) => fLetrasU(poCtx, pnW, pnH, pnT, fnApps),
   sites:   (poCtx, pnW, pnH, pnT) => fLetrasU(poCtx, pnW, pnH, pnT, fnSites),
   rede:    (poCtx, pnW, pnH, pnT) => fLetrasU(poCtx, pnW, pnH, pnT, fnRede),
   tela:    (poCtx, pnW, pnH, pnT) => fPontos(poCtx, pnW, pnH, pnT, 4, fnTela),
   orbita:  (poCtx, pnW, pnH, pnT) => fPontos(poCtx, pnW, pnH, pnT, 4, fnOrbita),
   medusa:  fMedusa,
   lua:     fLua,
   cortina: fCortina,
};

// Controle: só desenha o que está na tela, para quando a aba some
// e respeita quem pediu menos movimento no sistema
(function fIniciarCenas(){
   const aCanvas    = Array.from(document.querySelectorAll('canvas[data-cena]'));
   const oMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
   const aEstaticas = ['tela'];
   const oVisivel   = new Map();
   let nTempo       = 0;
   let pTimer       = null;
   if(!aCanvas.length){
      return;
   }
   function fDesenhar(poEl){
      const iW = poEl.clientWidth;
      const iH = poEl.clientHeight;
      if(!iW || !iH){
         return;
      }
      // Escala inteira: em 125% ou 150% do Windows evita desenhar pixels que não aparecem
      const iEsc = Math.min(2, Math.floor(window.devicePixelRatio || 1) || 1);
      if(poEl.width !== iW * iEsc || poEl.height !== iH * iEsc){
         poEl.width  = iW * iEsc;
         poEl.height = iH * iEsc;
      }
      const oCtx = poEl.getContext('2d');
      oCtx.setTransform(iEsc, 0, 0, iEsc, 0, 0);
      oCtx.clearRect(0, 0, iW, iH);
      oCenas[poEl.dataset.cena](oCtx, iW, iH, nTempo);
      poEl.dataset.desenhada = '1';
   }
   function fQuadro(){
      if(document.hidden){
         return;
      }
      nTempo += 0.09;
      aCanvas.forEach((oEl) => {
         if(oVisivel.get(oEl) && !aEstaticas.includes(oEl.dataset.cena)){
            fDesenhar(oEl);
         }
      });
   }
   function fLigar(){
      clearInterval(pTimer);
      pTimer = null;
      if(!oMovimento.matches){
         pTimer = setInterval(fQuadro, 90);
      }
   }
   const oObsVis = new IntersectionObserver((paEntradas) => {
      paEntradas.forEach((oEnt) => {
         oVisivel.set(oEnt.target, oEnt.isIntersecting);
         // Desenho inicial só quando a cena aparece: a página abre mais leve
         if(oEnt.isIntersecting && !oEnt.target.dataset.desenhada){
            fDesenhar(oEnt.target);
         }
      });
   }, { rootMargin: '200px 0px' });
   const oObsTam = new ResizeObserver((paEntradas) => {
      paEntradas.forEach((oEnt) => {
         if(oEnt.target.dataset.desenhada){
            fDesenhar(oEnt.target);
         }
      });
   });
   aCanvas.forEach((oEl) => {
      oObsVis.observe(oEl);
      oObsTam.observe(oEl);
   });
   oMovimento.addEventListener('change', fLigar);
   fLigar();
})();
