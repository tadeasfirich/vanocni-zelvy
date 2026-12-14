# Vánoční želvy

Vánoční hodina informatiky pro 5. a 6. ročník: želví grafika s bloky. Žák naprogramuje želvu Žofku,
ať nakreslí stromeček, posadí na něj hvězdu, ozdobí ho a nadělí dárky. Každý hotový tvar přiletí
do náhledu stromečku vpravo. Na konci si žák stáhne vánoční obrázek se svým jménem a přáníčkem
a pošle ho e-mailem i s krátkou reflexí.

Inspirováno cvičením *Želví grafika* na Umíme informatiku (Základy, Obrázky s opakováním, Kreslení,
Vzory s opakováním).

## Spuštění

1. V repozitáři otevři **Settings → Pages**.
2. *Source:* **Deploy from a branch**, větev **main**, složka **/ (root)**, uložit.
3. Za minutu běží na `https://tadeasfirich.github.io/vanocni-zelvy/`. Ten odkaz pošli žákům.

Bez build kroku, bez přihlašování. Blockly je přibalené ve složce `vendor/`, takže nic nestahuje z CDN
(jen písmo Carlito z Google Fonts, bez něj se použije záložní písmo).

**Režim učitele:** `https://tadeasfirich.github.io/vanocni-zelvy/?ucitel` odemkne všechny úlohy
a přidá tlačítko *Ukázat řešení*. Hodí se na panel a na kontrolu.

## Postup úloh (17)

| Kapitola | Úloha | Co se mění |
|---|---|---|
| Stromeček | Špička, prostřední patro, spodní patro, kmen | úhel **daný → volitelný → psaný** (120°, 90°) |
| Hvězda na špičku | Hvězda | první opakování, vše dané (5 × běž 100, otoč vpravo 144°) |
| Ozdoby | Baňka, vločka, šestiúhelník | počet opakování **daný → volitelný → psaný** |
| | Hvězda z čtverců, rozeta, mandala po 5° | opakování s posunem a vlastní blok *nakresli čtverec / trojúhelník*, zase dané → volitelné → psané |
| Dárečky | Krabice, dlouhý dárek | vše psané; v opakování dva různé kroky |
| Mistrovské ozdoby | Kruh z čtverců, hvězda z hvězd, oprava vločky | opakování uvnitř opakování (6. ročník) |
| Moje ozdoba | Volné plátno | barvy, zvednout/položit pero, podmínkou je opakování |

Úloha je hotová, když kresba sedí na šedý vzor (porovnání po pixelech, nezáleží na tom, jakou cestou
žák k obrázku došel). Kde je to podstatou úlohy, aplikace navíc chce blok *opakuj*. Po neúspěchu
napíše, co je špatně (např. „60° je úhel uvnitř trojúhelníku…“), po druhém nabídne nápovědu,
po třetím dovolí úlohu přeskočit.

Hvězda je jako první ozdoba: tradice ji sice dává až nakonec, zdobiči ji ale nasazují hned po
světýlkách, aby při tom neshodili ozdoby. Didakticky je hvězda zároveň nejlepší první opakování.

## Ukládání

Všechno se ukládá do `localStorage` prohlížeče (program každé úlohy, hotové kresby, rychlost, reflexe).
Když žák omylem zavře okno, po otevření odkazu si klikne na svoje jméno a pokračuje. Na jednom počítači
může mít práci uloženou víc žáků, nic se nepřepíše. V anonymním okně se neukládá, aplikace na to upozorní.

## Úpravy

- `js/config.js` – podpis na přáníčku, předmět e-mailu, případně e-mail učitele (když je prázdný,
  žáci adresu opisují z tabule).
- `js/levels.js` – zadání, řešení, nápovědy, které bloky jsou dané / volitelné / psané.

## Struktura

```
index.html        rozvržení
css/app.css       Tadeášův design (kobalt, Carlito, mono popisky)
js/app.js         běh aplikace, krokování, vyhodnocení, odevzdání
js/levels.js      kapitoly a úlohy
js/blocks.js      bloky pro Blockly
js/turtle.js      želva, kreslení, porovnání se vzorem
js/tree.js        stromeček z hotových kreseb
js/card.js        vánoční obrázek ke stažení
js/store.js       ukládání do prohlížeče
vendor/blockly    Blockly 11.2.2 (Apache 2.0)
```
