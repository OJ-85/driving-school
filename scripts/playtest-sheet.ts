export interface LearnerLinks {id:string,junction:string,path:string}

// A local, printable sheet. Answers stay on paper and never enter the game.
export function playtestSheet(learners:LearnerLinks[],checksum:string,command:string) {
  const header=(title:string,page:number)=>`<header><b>AJOVUORO</b> <span>PELITESTI · ${page} / 6</span></header>
    <h1>${title}</h1><p class="hash">ZIP · SHA-256 <code>${checksum}</code></p>`
  const lines=(count:number)=>'<div aria-hidden="true" class="line"></div>'.repeat(count)
  const rows=learners.map(({id,junction,path})=>`<tr>
    <th scope="row">${id}</th>
    <td><a href="${junction}" target="_blank" rel="noopener noreferrer">Risteys ${id}</a></td>
    <td><a href="${path}" target="_blank" rel="noopener noreferrer">Tunnit 1–8 · ${id}</a></td>
    <td></td><td></td></tr>`).join('')
  const sheets=learners.map(({id,junction,path},i)=>`<section>
    ${header('Oppija '+id,i+2)}
    <p>Päivä ja kellonaika ____________________ &nbsp; Selain ja versio ____________________</p>
    <p>Laite __________________________________ &nbsp; Ohjaustapa _______________________</p>
    <h2>01 &nbsp; Risteys ja uusinta</h2>
    <a class="address" href="${junction}" target="_blank" rel="noopener noreferrer">${junction}</a>
    <p>Valitse <b>Skenaariot → Valitse harjoitus → Tasa-arvoinen risteys</b>. Jätä liikennetiheydeksi <b>Harjoituksen oletus</b>. Anna ohjaimet oppijalle.</p>
    <blockquote>”Aja tämän risteyksen läpi niin kuin itse ajaisit. Katso sen jälkeen pelin palaute ja uusinta.”</blockquote>
    <p>Jos oikealta tullut auto jarrutti tai autot törmäsivät, valitse <b>Katso uusinta</b>. Muulloin valitse <b>Katso esimerkkivirhe</b>. Avaa <b>Näytä virhehetki</b>.</p>
    <p>□ Oma ajo &nbsp; □ Esimerkki &nbsp; □ Uusinta jäi katsomatta. Syy ____________________</p>
    <blockquote>”Mitä tässä ajossa tapahtui? Miksi? Mitä tekisit vastaavassa tilanteessa?”</blockquote>
    <b>Ensimmäinen vastaus ja ehdotettu toiminta ennen vihjeitä</b>${lines(3)}
    <p>Virhe ja syy selitetty itsenäisesti &nbsp; □ Kyllä &nbsp; □ Ei &nbsp; □ Avoin</p>
    <b>Mahdollinen vihje ja sen jälkeinen vastaus</b>${lines(1)}
    <h2>02 &nbsp; Opetuspolku</h2>
    <a class="address" href="${path}" target="_blank" rel="noopener noreferrer">${path}</a>
    <blockquote>”Suorita opetuspolun tunnit 1–8 pelin omien ohjeiden avulla.”</blockquote>
    <p>Kirjaa joka tunnille I (itsenäinen), A (avustettu), O (ohitettu) tai K (kesken).</p>
    <table class="lessons"><thead><tr>${Array.from({length:8},(_,n)=>'<th>'+(n+1)+'</th>').join('')}</tr></thead>
    <tbody><tr>${'<td></td>'.repeat(8)}</tr></tbody></table>
    <b>Ensimmäinen avun tarve, oppijan yritys ja annettu apu</b>${lines(2)}
    <p>Havainto palautteesta tai uusinnasta ____________________________________</p>
  </section>`).join('')
  return `<!doctype html>
<html lang="fi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Viiden oppijan pelitesti · Ajovuoro</title>
<style>
*{box-sizing:border-box}
body{margin:0;color:#173c31;background:#e6ede8;font:16px/1.35 system-ui,sans-serif}
main{max-width:52rem;margin:auto}
section{padding:clamp(1rem,5vw,3rem);background:white;margin:1.5rem 0;border-radius:12px}
header{display:flex;justify-content:space-between;font-size:.86em;letter-spacing:.1em;border-bottom:3px solid #e6a235;padding-bottom:.5em}
h1{font-size:2em;margin:.4em 0 .1em;line-height:1.1}
h2{font-size:1.3em;margin:1.1em 0 .4em}
p{margin:.65em 0}
a{color:#145c70;font-weight:650;text-underline-offset:.18em}
.hash,code,.address{overflow-wrap:anywhere;font-size:.9em}
.hash{margin:0 0 1.4em}
blockquote{border-left:3px solid #e6a235;padding:.5em .9em;margin:.6em 0;background:#f8f5e9;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:.92em;margin:.8em 0}
th,td{border:1px solid #8da49d;padding:.55em .3em;text-align:center;overflow-wrap:anywhere}
th{background:#edf4ef}
.lessons{table-layout:fixed}
.lessons td,.line{height:1.9em}
.line{border-bottom:1px solid #8da49d}
@page{size:A4;margin:13mm 16mm}
@media print{
 body{font-size:10pt;background:white;color:#111}
 section{margin:0;padding:0;break-before:page}
 section:first-child{break-before:auto}
 main{max-width:none}
 a{color:inherit;text-decoration:none}
}
</style><main><section>
  ${header('Viiden oppijan pelitesti',1)}
  <h2>Ohjaajan yhteenveto</h2>
  <p>Tulosta kuusi sivua. Varaa jokaiselle B-ajokorttia suorittavalle oppijalle oma sivu ja selainprofiili. Käytä vain tunnuksia A–E. Jätä nimet ja muut tunnistetiedot pois. Säilytä vastaukset erillään pelistä.</p>
  <p>Avaa alla olevat linkit testikoneella pelipalvelimen ollessa käynnissä. Pidä yhteenveto ja arviointiohjeet poissa oppijan näkyvistä. Jatka keskeytynyttä tehtävää samassa selaimessa ja profiilissa samalla linkillä.</p>
  <table><thead><tr><th>Oppija</th><th>Vaihe 0</th><th>Opetuspolku</th><th>Selitys ilman vihjettä</th><th>Kaikki tunnit itsenäisesti</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <h2>Vaiheen 0 arviointi</h2>
  <p>Hyväksy selitys, kun oppija kertoo omin sanoin, että kuljettaja meni oikealta tulevan auton eteen, vaikka tämän olisi pitänyt saada ajaa ensin. Pelkkä maininta törmäyksestä tai puuttuneesta katseesta ei riitä.</p>
  <p>Osallistujia ____ / 5 &nbsp; Itsenäisiä selityksiä ____ / 5 &nbsp; □ Avoin &nbsp; □ Ehto täyttyi &nbsp; □ Ei täyttynyt</p>
  <p>Tee päätös vasta viiden osallistujan jälkeen. Vähintään kolme itsenäistä selitystä viidestä täyttää vaiheen 0 ehdon.</p>
  <h2>Opetuspolun havainnot</h2>
  <p>Merkitse koko polku itsenäiseksi vain, jos kaikki kahdeksan tuntia on suoritettu ilman apua. Kirjaa ohitukset ja keskeytykset erikseen. MVP-arviointiin tarvitaan myös sääntötestit ja kohdelaitteen vähintään 30 fps:n mittaus.</p>
  <b>Korjattavat kohdat ja uusintatestin versio</b>${lines(3)}
  <h2>Saman version käynnistys</h2>
  <code>${command}</code>
</section>${sheets}</main></html>`
}
