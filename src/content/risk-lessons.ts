import type { Lesson } from '../learning/lessons'

export const stoppingDistanceLesson: Lesson = {
  number: 20, area: 'Pysähtymismatkat', title: 'Lähtönopeuden ja pidon vaikutus pysähtymismatkaan',
  goal: 'Jarruta samalla tavalla jokaisessa ajossa. Vertaa palautteesta ennen jarrutusta kuljettua matkaa ja varsinaista jarrutusmatkaa.',
  summary: 'Jarrutit kuivalla asfaltilla ja jäällä kummastakin lähtönopeudesta. Vertaa omia pysähtymismatkojasi edistymisnäkymän taulukossa.',
  tasks: [
    { id:'course-braking-dry', entryKmh:20 }, { id:'course-braking-dry', entryKmh:50 },
    { id:'course-braking-ice', entryKmh:20 }, { id:'course-braking-ice', entryKmh:50 },
  ],
}

export const riskLessons: Lesson[] = [
  {
    number: 17, area: 'Liukas rata', title: 'Väistö ja kaarre liukkaalla',
    goal: 'Sovita nopeus ennen ohjausliikettä. Väistä este lumella ja aja jäinen kaarre reunaviivojen välissä.',
    summary: 'Palasit väistön jälkeen omalle ajolinjalle ja selvitit jäisen kaarteen. Uusinnasta näet, missä aloitit ohjauksen ja millä nopeudella tulit kaarteeseen.',
    tasks: [{ id:'course-avoidance-snow' }, { id:'course-corner-ice' }],
  },
  {
    number: 18, area: 'Pimeällä ajo', title: 'Näkeminen hämärässä ja pimeässä',
    goal: 'Seuraa suojatien reunoja hämärässä. Valaisemattomalla maantiellä vaihda ajovaloja ja ilmoita pientareen jalankulkijasta.',
    summary: 'Annoit jalankulkijalle tilaa hämärässä ja havaitsit pientareella kulkijan häikäisemättä vastaantulijaa.',
    tasks: [{ id:'koivula-pedestrian-dusk' }, { id:'metsatie-night-meeting' }],
  },
  {
    number: 19, area: 'Vaaratilanteiden ennakointi', title: 'Näkemäeste suojatiellä ja risteyksessä',
    goal: 'Tunnista, mikä peittää näkymän lähestyessäsi. Valitse pysähtymis- ja havainnointipaikka, josta näet näkemäesteen taakse.',
    summary: 'Pysähdyit pakettiauton rinnalle ja tarkistit lumivallin peittämän sivukadun ennen ylitystä.',
    tasks: [{ id:'koivula-stopped-at-crossing' }, { id:'koivula-snowbank-yield' }],
  },
  stoppingDistanceLesson,
]
