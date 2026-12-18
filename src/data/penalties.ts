import type { PenaltyCard, SpiceLevel, TargetGender } from "../types";

function p(spice: SpiceLevel, target: TargetGender, drink: string, text: string, n: number, timer?: number): PenaltyCard {
  return {
    id: `p${spice}-${String(n).padStart(2, "0")}`,
    kind: "penalty",
    spiceLevel: spice,
    targetGender: target,
    drink,
    text,
    ...(timer ? { timerSeconds: timer } : {}),
  };
}

export const penalties: PenaltyCard[] = [
  p(1, "self", "2 POŽIRKI", "Dva požirka. Ne bluzi, kr spij.", 1),
  p(1, "self", "3 POŽIRKI", "Trije požirki. Zadnji mal počasnejši, da te vidi soba.", 2),
  p(1, "self", "1 ŠOT", "En lahek šot. Ajde, brez pogajanj.", 3),
  p(1, "self", "2 POŽIRKI", "Dva požirka v enem zamahu. Potem utihni.", 4),
  p(1, "self", "3 POŽIRKI", "Trije požirki. Med njimi ne smeš rečt »še enkrat«.", 5),
  p(1, "any", "1 ŠOT", "{target}, en lahek šot. Piješ ti. Ne serji.", 6),
  p(1, "self", "2 POŽIRKI", "Dva požirka z zaprtimi očmi. Kozarec daš dol šele, ko je prazno.", 7),
  p(1, "self", "3 POŽIRKI", "Trije požirki na glas. Vsak požirek rečeš »gas«.", 8),
  p(1, "any", "1 ŠOT", "{target} šteje do tri. Na tri spiješ en lahek šot. Če ne šteje, piješ takoj.", 9),

  p(2, "self", "4 POŽIRKI", "Štirje požirki. Brez odmora, brez blefa.", 1),
  p(2, "self", "1 ŠOT", "En šot. Držiš ga v zraku, dokler soba ne reče »na zdravje«.", 2),
  p(2, "self", "2 ŠOTA", "Dva šota. Drugi mal počasnejši, da se vidi, da boli.", 3),
  p(2, "self", "4 POŽIRKI", "Štirje požirki iz istega kozarca. Zadnji mal hitreje.", 4),
  p(2, "self", "1 ŠOT", "En šot brez grimase. Če se zgrbiš, še en požirek.", 5),
  p(2, "any", "2 ŠOTA", "{target} izbere roko. S to roko spiješ dva šota. Druga roka ostane na mizi.", 6),
  p(2, "self", "4 POŽIRKI", "Štirje požirki, vsak z drugim imenom iz sobe. Ne ponoviš.", 7),
  p(2, "self", "1 ŠOT", "En šot. Pred njim rečeš »to je moja kazen, ne vaša«.", 8),
  p(2, "any", "2 ŠOTA", "{target}, ti gledaš. Dva šota, oba do konca. Če zapreš oči, začnem znova.", 9),

  p(3, "self", "2 ŠOTA", "Dva šota. Drugi takoj za prvim. Brez vode vmes.", 1),
  p(3, "self", "POL NA EX", "Pol kozarca na ex. Roke dol šele, ko je prazno.", 2),
  p(3, "self", "ŠOT BREZ ROK", "En šot brez rok. Nekdo ti drži kozarec, ti samo piješ. Če noče nihče držat, piješ z rokami, ampak dva.", 3),
  p(3, "self", "2 ŠOTA", "Dva šota stoje. Med njima se ne smeš usest.", 4),
  p(3, "self", "POL NA EX", "Pol kozarca na ex, oči zaprte. Odpreš jih šele na dnu.", 5),
  p(3, "any", "2 ŠOTA", "{target} reče »zdaj«. Na ta »zdaj« spiješ dva šota. Če ne reče, piješ takoj.", 6),
  p(3, "self", "ŠOT BREZ ROK", "Šot brez rok, z zaprtimi očmi. Kdo drži kozarec, se zmenite. Če noče nihče, piješ z rokami dva šota.", 7),
  p(3, "self", "2 ŠOTA", "Dva šota. Med njima na glas poveš, zakaj karta ni šla skozi. En stavek, brez sramu.", 8),
  p(3, "any", "POL NA EX", "{target} drži kozarec. Ti spiješ pol na ex. Če noče držat, piješ sam, ampak do dna.", 9),

  p(4, "self", "3 ŠOTE", "Trije šoti. Tretji mal počasnejši, da te vidi cela soba.", 1),
  p(4, "self", "NA EX", "Cel kozarec na ex. Roke dol šele, ko je prazno.", 2),
  p(4, "self", "ŠOT NA SLEPO", "Šot z zaprtimi očmi in brez rok. Nekdo drži kozarec. Če noče nihče, piješ tri šote z rokami.", 3),
  p(4, "self", "2 ŠOTA", "Dva šota na ex, en za drugim. Med njima ni stavka.", 4),
  p(4, "self", "NA EX", "Cel kozarec na ex. Pred prvim požirkom rečeš »gas«.", 5),
  p(4, "any", "3 ŠOTE", "{target} šteje šote. Trije. Če izgubi štetje, začneš znova.", 6),
  p(4, "self", "ŠOT NA SLEPO", "En šot, oči zaprte, roke za hrbtom. Soba drži kozarec. Če noče nihče, piješ dva šota z rokami.", 7),
  p(4, "self", "3 ŠOTE", "Trije šoti. Po vsakem rečeš ime nekoga v sobi, ki te nocoj gleda predolgo.", 8),
  p(4, "any", "NA EX", "{target} reče »ex«. Na to spiješ cel kozarec. Če ne reče, piješ takoj in še šot.", 9),

  p(5, "self", "DVOJNI ŠOT", "Dvojni šot na ex. Brez sramu, brez odmora.", 1),
  p(5, "self", "KOZAREC NA EX", "Cel kozarec na ex, takoj za njim še en šot. Roke dol šele na koncu.", 2),
  p(5, "self", "NA EX + ŠOT", "Na ex cel kozarec, potem šot. Med njima samo »fak«.", 3),
  p(5, "self", "DVOJNI ŠOT", "Dvojni šot na ex, oči zaprte. Odpreš jih, ko je prazno.", 4),
  p(5, "self", "KOZAREC NA EX", "Cel kozarec na ex stoje sredi sobe. Nihče te ne drži. Če se usedeš, še šot.", 5),
  p(5, "any", "DVOJNI ŠOT", "{target} drži kozarec. Ti spiješ dvojni šot na ex. Če noče držat, piješ sam in še požirek.", 6),
  p(5, "self", "NA EX + ŠOT", "Na ex cel kozarec plus šot. Pred startom rečeš »to je kaos, ne debata«.", 7),
  p(5, "self", "DVOJNI ŠOT", "Dvojni šot na ex brez rok. Kdo drži, se zmenite. Če noče nihče, piješ z rokami kozarec na ex.", 8),
  p(5, "any", "KOZAREC NA EX", "{target} šteje od tri do nič. Na nič spiješ cel kozarec na ex. Če ne šteje, začneš takoj.", 9),
];
