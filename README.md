# Ajovuoro

Suomenkielisen ajoharjoittelupelin ensimmäinen ympäristö on Koivukadun tasa-arvoinen risteys. [Toteutussuunnitelma](PLAN.md) yhdistää viipaleet alkuperäiseen backlogiin.

## Kehitys

Asenna Node.js 24 ja aja projektihakemistossa:

```sh
npm ci
npm run dev
```

`npm test` ajaa simulaation Vitestillä ilman selainta. `npm run build` tarkistaa TypeScript-tyypit ja tuottaa staattisen sivuston hakemistoon `dist/`.

Skenaario ja sääntöviite ovat hakemistossa `src/content/`. Ydin `src/sim/intersection.ts` laskee jokaisen 1/60 sekunnin askeleen selaimesta riippumatta.
