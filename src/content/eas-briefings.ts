// Keyed by the upcoming driving lesson so a resumed lesson has the same briefing.
export const easBriefings: Partial<Record<number, {title:string, body:string}>> = {
  2: {
    title: 'Ajokunto ennen lähtöä',
    body: 'Väsymys hidastaa havaintoja jo ennen kuin silmät painuvat kiinni. Jos et tunne itseäsi virkeäksi, siirrä lähtöä tai sovi toisesta kuljettajasta. Tee päätös ennen liikkeellelähtöä.',
  },
  3: {
    title: 'Katse ohjaa autoa',
    body: 'Kun tuijotat auton etukulmaa, seuraava kaarre voi tulla yllätyksenä. Hae katseella seuraava portti jo ennen kuin saavut nykyiselle. Näin ehdit ohjata pienellä, rauhallisella liikkeellä.',
  },
  4: {
    title: 'Katve syntyy lähelläkin',
    body: 'Pieni lapsi voi jäädä auton takana ikkunan alareunan ja peilien näkökentän alle. Tarkista auton ympäristö ennen peruutusta. Jos kadotat kulkijan näkyvistä, pysähdy ja selvitä, missä hän on.',
  },
  5: {
    title: 'Sama risteys, eri näkymä',
    body: 'Rakennuksen kulma voi peittää sinut oikealta lähestyvältä yhtä pitkään kuin hänet sinulta. Valitse lähestymisnopeus sen mukaan, missä saat näköyhteyden ja paljonko pysähtymistilaa silloin jää.',
  },
  6: {
    title: 'Tie lapsen näkökulmasta',
    body: 'Pysäköity auto peittää lapselta näkymän tielle. Sinäkin saatat nähdä lapsen vasta auton keulan kohdalla. Etsi suojatien reunoilta tällaiset katveet ja hidasta jo ennen niitä.',
  },
  7: {
    title: 'Pysähdyspaikka ja havaintopaikka',
    body: 'STOP-merkin pysäytysviivalta voi olla huono näkyvyys risteävälle tielle. Pysähdy viivalle. Jos kulma peittää näkymän, etene siitä varovasti ja varmista vapaa väli ennen liittymistä.',
  },
  8: {
    title: 'Vilkku kertoo aikomuksesta',
    body: 'Ympyrän seuraavalla tulosuunnalla kuljettaja arvioi, jatkuuko matkasi hänen editseen. Oikealle näyttämäsi vilkku auttaa ennakoimaan poistumistasi. Kun itse odotat liittymisväliä, seuraa myös toisen auton ajolinjaa.',
  },
  9: {
    title: 'Vihreän takana voi olla jono',
    body: 'Katso opastimen lisäksi risteyksen toiselle puolelle. Jos joutuisit jonon takia pysähtymään keskelle risteystä, odota tulopuolella, kunnes autollesi on tilaa.',
  },
  10: {
    title: 'Peilikuva muuttuu',
    body: 'Kun viereisellä kaistalla lähestyvä auto katoaa sivupeilistä, se voi jo olla rinnallasi. Tarkista katve ennen sivuttaissiirtymää ja sovita ajolinjasi niin, että molemmille jää tilaa.',
  },
  11: {
    title: 'Pysäkki yhdistää kulkutavat',
    body: 'Sama matka voi alkaa kävellen, jatkua bussilla ja päättyä pyöräillen. Pysäkillä nämä reitit kohtaavat. Mieti pysäkkiä lähestyessäsi, mistä matkustaja saapuu bussille ja mihin bussista poistuva voi kulkea.',
  },
  12: {
    title: 'Vastuu jatkuu pysäköimisen jälkeen',
    body: 'Ovi aukeaa pyöräilijän ajolinjalle hetkessä. Kun olet pysäköinyt, tarkista sivupeili ja katve ennen oven avaamista. Muistuta myös matkustajaa tarkistamaan oma puolensa.',
  },
  13: {
    title: 'Arvioi väli ajassa',
    body: 'Maantiellä auto voi näyttää kaukaiselta ja silti saavuttaa liittymän ennen kuin olet ehtinyt kiihdyttää. Seuraa, kuinka nopeasti se lähestyy kiinteää maamerkkiä. Mieti, ehtisitkö sen eteen häiritsemättä sen kulkua.',
  },
  14: {
    title: 'Kiire vaikuttaa ohituspäätökseen',
    body: 'Takana lähellä ajava voi tehdä odottamisesta epämukavaa. Tee ohituspäätös oman näkyvyytesi, vastaantulijoiden ja paluutilan perusteella. Tarvittaessa anna hitaamman ajoneuvon jatkaa edelläsi.',
  },
  15: {
    title: 'Ennakointi säästää energiaa',
    body: 'Lue suunnistustaulu ajoissa. Kun tiedät kääntymiskohdan, voit nostaa kaasun aikaisemmin ja hidastaa tasaisesti. Näin vältät turhan kiihdytyksen juuri ennen liittymää.',
  },
  16: {
    title: 'Väärä liittymä on korjattavissa',
    body: 'Jos poistumisramppi meni jo ohi, jatka seuraavaan liittymään ja suunnittele sieltä uusi reitti. Äkillinen kaistanvaihto pakottaisi muut reagoimaan juuri silloin, kun päätöksentekoaikaa on vähiten.',
  },
}
