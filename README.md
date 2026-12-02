# Ajovuoro

Suomenkielisen ajoharjoittelupelin ensimmäinen ympäristö on Koivukadun tasa-arvoinen risteys. Aja suoraan risteyksen yli, tarkista sivukadut ja sovita nopeutesi oikealta tulevaan liikenteeseen. Harjoitus käynnistyy selaimen **Aloita harjoitus** -painikkeesta. Ylänuoli käyttää kaasua, alanuoli jarrua ja sivunuolet kääntävät katsetta. Esc keskeyttää ajon tauolle.

Ajon päätyttyä voit avata oman uusintasi, vaihtaa yläkuvan ja ohjaamon välillä sekä siirtyä suoraan kirjattuun virheeseen. Puhtaan ajon jälkeen voit verrata sitä erilliseen esimerkkivirheeseen. Harjoitus seuraa yhtä väistämistilannetta. [Toteutussuunnitelma](PLAN.md) yhdistää viipaleet alkuperäiseen backlogiin ja sisältää viiden pelaajan kokeen arviointikriteerin.

## Kehitys

Asenna Node.js 24 ja aja projektihakemistossa:

```sh
npm ci
npm run dev
```

`npm test` ajaa simulaation Vitestillä ilman selainta. `npm run build` tarkistaa TypeScript-tyypit ja tuottaa staattisen sivuston hakemistoon `dist/`.

Skenaario ja sääntöviite ovat hakemistossa `src/content/`. Ydin `src/sim/intersection.ts` laskee jokaisen 1/60 sekunnin askeleen selaimesta riippumatta.

Playwright CLI:llä voi toistaa selaintestin kehityspalvelinta vasten. Testi ajaa virheellisen ja puhtaan suorituksen, tarkistaa tauon, molemmat uusintakamerat, aikajanan ja paluun omaan palautteeseen.

```sh
playwright-cli open http://localhost:5173 --browser=msedge
playwright-cli run-code --filename tests/browser-flow.js
playwright-cli close
```
