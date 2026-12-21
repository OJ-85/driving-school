import { reviews, vehiclesAct } from './finlex-reviews.json'
import type { LessonLanguage } from './lesson-translations'

export const trafficAct = {title:'Tieliikennelaki 729/2018', url:'https://www.finlex.fi/fi/lainsaadanto/2018/729'}

export const trafficActEditions = {
  fi: {...trafficAct, language:'fi'},
  sv: {title:'Vägtrafiklag 729/2018', url:'https://www.finlex.fi/sv/lagstiftning/2018/729', language:'sv'},
  en: {title:'Road Traffic Act 729/2018 (in Finnish)', url:trafficAct.url, language:'fi'},
}

export const vehicleActEditions = {
  fi:{title:'Ajoneuvolaki 82/2021', url:'https://www.finlex.fi/fi/lainsaadanto/2021/82'},
  sv:{title:'Fordonslag 82/2021', url:'https://www.finlex.fi/sv/lagstiftning/2021/82'},
  en:{title:'Vehicles Act 82/2021 (in Finnish)', url:'https://www.finlex.fi/fi/lainsaadanto/2021/82'},
}

const sections: Record<string, {sv:string, en:string}> = {
  '8 § sekä liitteet 3.2 ja 3.4, B5 ja D2': {sv:'8 § samt bilagorna 3.2 och 3.4, B5 och D2', en:'section 8 and Annexes 3.2 and 3.4, B5 and D2'},
  '8 § ja tiemerkintä K3': {sv:'8 § och vägmarkering K3', en:'section 8 and road marking K3'},
  '3 ja 74 § sekä liite 2, kohta 2': {sv:'3 och 74 § samt bilaga 2, punkt 2', en:'sections 3 and 74 and Annex 2, point 2'},
  '5 ja 74 § sekä liite 2, kohta 2': {sv:'5 och 74 § samt bilaga 2, punkt 2', en:'sections 5 and 74 and Annex 2, point 2'},
  '3, 8, 19, 30, 48 ja 65 § sekä liitteet 3.1 ja 3.3': {sv:'3, 8, 19, 30, 48 och 65 § samt bilagorna 3.1 och 3.3', en:'sections 3, 8, 19, 30, 48 and 65 and Annexes 3.1 and 3.3'},
  '8 ja 19 § sekä harjoituksen reitti': {sv:'8 och 19 § samt övningens rutt', en:'sections 8 and 19 and the route in this exercise'},
  '11 § 1 mom.': {sv:'11 § 1 mom.', en:'section 11, subsection 1'},
  '11 § 2 mom. ja harjoituksen havainnointitavoite': {sv:'11 § 2 mom. och övningens observationsmål', en:'section 11, subsection 2 and the observation objective in this exercise'},
  '11 § 3 mom.': {sv:'11 § 3 mom.', en:'section 11, subsection 3'},
  '11 § ja harjoituksen havainnointitavoite': {sv:'11 § och övningens observationsmål', en:'section 11 and the observation objective in this exercise'},
  '5 ja 29 § sekä liitteen 3.3 merkki C32': {sv:'5 och 29 § samt märke C32 i bilaga 3.3', en:'sections 5 and 29 and sign C32 in Annex 3.3'},
  'Liite 3.3, C32': {sv:'Bilaga 3.3, C32', en:'Annex 3.3, C32'},
  '5 ja 29 § sekä harjoituksen tilannenopeustavoite': {sv:'5 och 29 § samt övningens hastighetsmål', en:'sections 5 and 29 and the speed target for this exercise'},
  '20, 35 ja 48 § sekä liite 3.5, E9 ja E10': {sv:'20, 35 och 48 § samt bilaga 3.5, E9 och E10', en:'sections 20, 35 and 48 and Annex 3.5, E9 and E10'},
  'Liite 3.5, E9 ja E10': {sv:'Bilaga 3.5, E9 och E10', en:'Annex 3.5, E9 and E10'},
  'Liite 3.5, E30': {sv:'Bilaga 3.5, E30', en:'Annex 3.5, E30'},
  '3, 19, 30, 35 ja 48 § sekä merkit B3 ja B4': {sv:'3, 19, 30, 35 och 48 § samt märkena B3 och B4',en:'sections 3, 19, 30, 35 and 48 and signs B3 and B4'},
  '30 §, 2 mom.': {sv:'30 § 2 mom.',en:'section 30, subsection 2'},
  '30 §, 2 mom. ja harjoituksen tilatavoite': {sv:'30 § 2 mom. och övningens mål för mötesavstånd',en:'section 30, subsection 2 and the meeting-clearance target in this exercise'},
  'Harjoituksen sivuvaratavoite': {sv:'Övningens mål för sidoavstånd',en:'Side-clearance target in this exercise'},
  'Liite 3.2, merkki B4': {sv:'Bilaga 3.2, märke B4',en:'Annex 3.2, sign B4'},
  '3 § ja liite 3.2, merkki B3': {sv:'3 § och bilaga 3.2, märke B3',en:'section 3 and Annex 3.2, sign B3'},
  'Osuuden nopeusrajoitus': {sv:'Hastighetsgränsen på avsnittet', en:'Speed limit on this section'},
  'Ajoneuvon paikka ajoradalla': {sv:'Fordonets plats på körbanan', en:'Vehicle position on the carriageway'},
  'Kohtaaminen maantiellä': {sv:'Möte på landsväg', en:'Meeting oncoming traffic on a rural road'},
  'Tieliikennelaki 41 §': {sv:'Vägtrafiklagen 41 §', en:'Road Traffic Act, section 41'},
  '41 § 2 mom.': {sv:'41 § 2 mom.', en:'section 41, subsection 2'},
  '41 § 2 mom. ja harjoituksen havainnointitavoite': {sv:'41 § 2 mom. och övningens observationsmål', en:'section 41, subsection 2 and the observation target in this exercise'},
  '41 § 1 mom. ja harjoitusauton varmistaminen': {sv:'41 § 1 mom. och säkring av övningsbilen', en:'section 41, subsection 1 and securing the training car'},
  'Autosta poistumisen havainnointi': {sv:'Observationer före urstigning', en:'Observations before getting out of the car'},
  'Harjoitusauton pysäköinti': {sv:'Parkering av övningsbilen', en:'Parking the training car'},
  '74 § ja liite 2, kohdat 1 ja 4': {sv:'74 § och bilaga 2, punkterna 1 och 4', en:'section 74 and Annex 2, points 1 and 4'},
  '28 ja 74 § sekä liite 2, kohta 2': {sv:'28 och 74 § och bilaga 2, punkt 2', en:'sections 28 and 74 and Annex 2, point 2'},
  '27 ja 74 § sekä liite 2, kohta 2': {sv:'27 och 74 § och bilaga 2, punkt 2', en:'sections 27 and 74 and Annex 2, point 2'},
  '24 ja 74 § sekä liite 2, kohta 2': {sv:'24 och 74 § och bilaga 2, punkt 2', en:'sections 24 and 74 and Annex 2, point 2'},
  '5 ja 74 § sekä liite 2, kohta 3': {sv:'5 och 74 § och bilaga 2, punkt 3', en:'sections 5 and 74 and Annex 2, point 3'},
  '74 § ja liite 2, kohta 4': {sv:'74 § och bilaga 2, punkt 4', en:'section 74 and Annex 2, point 4'},
  '48 ja 74 § sekä liite 2, kohta 4': {sv:'48 och 74 § och bilaga 2, punkt 4', en:'sections 48 and 74 and Annex 2, point 4'},
  '8 ja 74 § sekä liite 2, kohta 7 ja liite 3.2, B5': {sv:'8 och 74 § och bilaga 2, punkt 7 och bilaga 3.2, B5', en:'sections 8 and 74 and Annex 2, point 7 and Annex 3.2, B5'},
  '8 ja 74 § sekä liite 3.2, B5': {sv:'8 och 74 § och bilaga 3.2, B5', en:'sections 8 and 74 and Annex 3.2, B5'},
  '24 § 2 mom. 1 kohta ja 52 §': {sv:'24 § 2 mom. 1 punkten och 52 §', en:'section 24, subsection 2, point 1 and section 52'},
  '8 ja 24 §, tiemerkintä M1': {sv:'8 och 24 §, vägmarkering M1', en:'sections 8 and 24, road marking M1'},
  '8, 24 ja 52 §, tiemerkintä M1': {sv:'8, 24 och 52 §, vägmarkering M1', en:'sections 8, 24 and 52, road marking M1'},
  '4 § ja 24 § 4 mom.': {sv:'4 § och 24 § 4 mom.', en:'section 4 and section 24, subsection 4'},
  '24 §, 4 mom.': {sv:'24 § 4 mom.', en:'section 24, subsection 4'},
  '24 § ja liite 3.2, B1 ja B2': {sv:'24 § och bilaga 3.2, B1 och B2', en:'section 24 and Annex 3.2, B1 and B2'},
  '24 § 1 mom. ja liite 3.2, B2': {sv:'24 § 1 mom. och bilaga 3.2, B2', en:'section 24, subsection 1 and Annex 3.2, B2'},
  '49 § 3 mom. 2 kohta': {sv:'49 § 3 mom. 2 punkten', en:'section 49, subsection 3, point 2'},
  '49 § 4 mom.': {sv:'49 § 4 mom.', en:'section 49, subsection 4'},
  'Harjoituksen havaintotehtävä': {sv:'Övningens observationsuppgift', en:'Observation task in this exercise'},
  '3, 5, 19 ja 48 § sekä merkki B5': {sv:'3, 5, 19 och 48 § samt märke B5', en:'sections 3, 5, 19 and 48 and sign B5'},
  'B5 ja harjoituksen havainnointitavoite': {sv:'B5 och övningens observationsmål', en:'B5 and the observation objective in this exercise'},
  '17 § 1 mom.': {sv:'17 § 1 mom.', en:'section 17, subsection 1'},
  '17 § 1 mom. ja harjoituksen taukopaikka': {sv:'17 § 1 mom. och rastplatsen i övningen', en:'section 17, subsection 1 and the rest area in this exercise'},
  '5 § ja harjoituksen tilannenopeustavoite': {sv:'5 § och övningens mål för situationsanpassad hastighet', en:'section 5 and the exercise target for speed in these conditions'},
  '19 § 3 mom.': {sv:'19 § 3 mom.', en:'section 19, subsection 3'},
  '98 § 2 mom.': {sv:'98 § 2 mom.', en:'section 98, subsection 2'},
  '19 § ja harjoituksen reitti': {sv:'19 § och övningens rutt', en:'section 19 and the route in this exercise'},
  'Harjoituksen nopeusrajoitus': {sv:'Övningens hastighetsbegränsning', en:'Speed limit in this exercise'},
  '20, 30–33 ja 48 § sekä merkintä K3': {sv:'20, 30–33 och 48 § samt vägmarkering K3', en:'sections 20, 30–33 and 48 and road marking K3'},
  '32 § 2 mom. 2 ja 3 kohta': {sv:'32 § 2 mom. 2 och 3 punkten', en:'section 32, subsection 2, points 2 and 3'},
  '33 § 1 mom.': {sv:'33 § 1 mom.', en:'section 33, subsection 1'},
  '8 § sekä liitteet 3.3 ja 4.1, C32 ja K3': {sv:'8 § samt bilagorna 3.3 och 4.1, C32 och K3', en:'section 8 and Annexes 3.3 and 4.1, C32 and K3'},
  '32 § 2 mom. 1–3 kohta ja liite 4.1, K1': {sv:'32 § 2 mom. 1–3 punkten och bilaga 4.1, K1', en:'section 32, subsection 2, points 1–3 and Annex 4.1, K1'},
  '32 § ja harjoituksen havainnointitavoite': {sv:'32 § och övningens observationsmål', en:'section 32 and the observation objective in this exercise'},
  '33 § ja harjoituksen havainnointitavoite': {sv:'33 § och övningens observationsmål', en:'section 33 and the observation objective in this exercise'},
  '33 § ja harjoituksen paluuvälitavoite': {sv:'33 § och övningens mål för avstånd efter omkörningen', en:'section 33 and the clearance objective when returning to the lane'},
  '20 ja 30–33 §': {sv:'20 och 30–33 §', en:'sections 20 and 30–33'},
  'Harjoituksen ajoreitti': {sv:'Övningens körsträcka', en:'Driving route in this exercise'},
  '8, 19 ja 48 § sekä liitteet 3.3 (C32) ja 3.6 (opastusmerkit)': {
    sv:'8, 19 och 48 § samt bilaga 3.3 (C32) och bilaga 3.6 (informationsmärken)',
    en:'sections 8, 19 and 48 and Annexes 3.3 (C32) and 3.6 (guide signs)'},
  '3, 8, 19 ja 48 § sekä liitteet 3.3 (C32) ja 3.6 (tilapäinen viitoitus)': {
    sv:'3, 8, 19 och 48 § samt bilaga 3.3 (C32) och bilaga 3.6 (tillfällig vägvisning)',
    en:'sections 3, 8, 19 and 48 and Annexes 3.3 (C32) and 3.6 (temporary direction signs)'},
  'liite 3.6 (opastusmerkit)': {sv:'bilaga 3.6 (informationsmärken)', en:'Annex 3.6 (guide signs)'},
  '8 ja 48 § sekä liite 3.6 (tilapäinen viitoitus)': {sv:'8 och 48 § samt bilaga 3.6 (tillfällig vägvisning)', en:'sections 8 and 48 and Annex 3.6 (temporary direction signs)'},
  'Tieliikennelaki 3 ja 8 §': {sv:'Vägtrafiklagen 3 och 8 §', en:'Road Traffic Act, sections 3 and 8'},
  'Harjoituksen reittivalinta': {sv:'Övningens vägval', en:'Route choice in this exercise'},
  'Harjoituksen ajorata': {sv:'Övningens körbana', en:'Carriageway in this exercise'},
  'Tieliikennelaki 19 §': {sv:'Vägtrafiklagen 19 §', en:'Road Traffic Act, section 19'},
  'Tieliikennelaki 48 §': {sv:'Vägtrafiklagen 48 §', en:'Road Traffic Act, section 48'},
  '8, 20, 35, 48 ja 59–61 § sekä liite 3.3, C32': {sv:'8, 20, 35, 48 och 59–61 § samt bilaga 3.3, C32', en:'sections 8, 20, 35, 48 and 59–61 and Annex 3.3, C32'},
  '8 § ja liite 3.3, C32 ja C34': {sv:'8 § och bilaga 3.3, C32 och C34', en:'section 8 and Annex 3.3, C32 and C34'},
  '35 § ja 48 §': {sv:'35 och 48 §', en:'sections 35 and 48'},
  '3–5 §': {sv:'3–5 §', en:'sections 3–5'},
  '74 § ja liite 2, kohta 1': {sv:'74 § och bilaga 2, punkt 1', en:'section 74 and Annex 2, point 1'},
  '74 § ja liite 2, kohta 3': {sv:'74 § och bilaga 2, punkt 3', en:'section 74 and Annex 2, point 3'},
  '74 § ja liite 2, kohdat 1–3': {sv:'74 § och bilaga 2, punkterna 1–3', en:'section 74 and Annex 2, points 1–3'},
  '74 § ja liite 2, kohdat 1–4': {sv:'74 § och bilaga 2, punkterna 1–4', en:'section 74 and Annex 2, points 1–4'},
  '21, 22, 24 ja 48 § sekä merkinnät K3 ja M1': {sv:'21, 22, 24 och 48 § samt vägmarkeringarna K3 och M1', en:'sections 21, 22, 24 and 48 and road markings K3 and M1'},
  '24 §, 2 mom., 3 kohta': {sv:'24 § 2 mom. 3 punkten', en:'section 24, subsection 2, point 3'},
  '3, 5, 34, 36–38 ja 48 §': {sv:'3, 5, 34, 36–38 och 48 §', en:'sections 3, 5, 34, 36–38 and 48'},
  '34, 36–38 ja 48 §': {sv:'34, 36–38 och 48 §', en:'sections 34, 36–38 and 48'},
  '35 § ja harjoituksen havainnointitavoite': {sv:'35 § och övningens observationsmål', en:'section 35 and the observation objective in this exercise'},
  '34 § ja harjoituksen havainnointitavoite': {sv:'34 § och övningens observationsmål', en:'section 34 and the observation objective in this exercise'},
  '20 § ja harjoituksen turvavälitavoite': {sv:'20 § och övningens mål för säkerhetsavstånd', en:'section 20 and the following-distance objective in this exercise'},
  '38 § ja harjoituksen tavoiteruutu': {sv:'38 § och övningens målruta', en:'section 38 and the target bay in this exercise'},
  'Harjoituksen tavoitekaista': {sv:'Övningens målkörfält', en:'Target lane in this exercise'},
  'Harjoituksen tavoiteruutu': {sv:'Övningens målruta', en:'Target bay in this exercise'},
  'Harjoituksen suuntaustavoite': {sv:'Övningens mål för bilens riktning', en:'Alignment objective in this exercise'},
  'Harjoituksen peruutustavoite': {sv:'Övningens mål för backning', en:'Reversing objective in this exercise'},
  '27 §, 1 mom.': {sv:'27 § 1 mom.', en:'section 27, subsection 1'},
  '27 §, 2 mom.': {sv:'27 § 2 mom.', en:'section 27, subsection 2'},
  '24 §, 2 mom., 1 kohta': {sv:'24 § 2 mom. 1 punkten', en:'section 24, subsection 2, point 1'},
  '3 § ja harjoituksen havainnointitavoite': {sv:'3 § och övningens observationsmål', en:'section 3 and the observation objective in this exercise'},
  '21, 22, 24 ja 48 § sekä merkinnät K3, L4 ja M1': {sv:'21, 22, 24 och 48 § samt vägmarkeringarna K3, L4 och M1', en:'sections 21, 22, 24 and 48 and road markings K3, L4 and M1'},
  '48 § sekä merkit B5 ja D2': {sv:'48 § samt märkena B5 och D2', en:'section 48 and signs B5 and D2'},
  'Merkki B5': {sv:'Märke B5', en:'Sign B5'},
  'Merkki D2': {sv:'Märke D2', en:'Sign D2'},
  'Harjoituksen havainnointitavoite': {sv:'Övningens observationsmål', en:'Observation objective in this exercise'},
  'Harjoituksen ajolinja': {sv:'Övningens körlinje', en:'Driving line in this exercise'},
  'Harjoituksen sivuutusväli liikkeellelähdössä': {sv:'Övningens säkerhetsavstånd vid start från vägkanten', en:'Clearance criterion for pulling out in this exercise'},
  'Harjoituksen sivuutusväli pysäkillä': {sv:'Övningens säkerhetsavstånd vid hållplatsen', en:'Bus-stop clearance criterion for this exercise'},
  'Harjoituksen sivuutusväli kaistanvaihdossa': {sv:'Övningens säkerhetsavstånd vid körfältsbyte', en:'Lane-change clearance criterion for this exercise'},
  '35 § ja harjoituksen reitti': {sv:'35 § och övningens rutt', en:'section 35 and the route in this exercise'},
  'Harjoituksen reitti ja 35 §': {sv:'Övningens rutt och 35 §', en:'Route in this exercise and section 35'},
  'Harjoituksen taloudellisen ajon tavoite': {sv:'Övningens mål för ekonomisk körning', en:'Economical driving target for this exercise'},
  'Tieliikennelaki 5 § ja harjoituksen tilannenopeustavoite': {sv:'Vägtrafiklagen 5 § och övningens mål för situationsanpassad hastighet', en:'Road Traffic Act section 5 and the exercise target for speed in these conditions'},
  'Harjoituksen reitti': {sv:'Övningens rutt', en:'Route in this exercise'},
  '24 §, 1 mom.': {sv:'24 § 1 mom.', en:'section 24, subsection 1'},
  '24 § 2 mom. 4 kohta': {sv:'24 § 2 mom. 4 punkten', en:'section 24, subsection 2, point 4'},
  '37 § 2 mom. 12 kohta ja 3 mom.': {sv:'37 § 2 mom. 12 punkten och 3 mom.', en:'section 37, subsection 2, point 12 and subsection 3'},
  '10 § 1 mom.': {sv:'10 § 1 mom.', en:'section 10, subsection 1'},
  '26 §, 1 mom.': {sv:'26 § 1 mom.', en:'section 26, subsection 1'},
  '48 § 1 mom. 1 kohta ja 2 mom.': {sv:'48 § 1 mom. 1 punkten och 2 mom.', en:'section 48, subsection 1, point 1 and subsection 2'},
  '48 § 1 mom. 2 kohta ja 2 mom.': {sv:'48 § 1 mom. 2 punkten och 2 mom.', en:'section 48, subsection 1, point 2 and subsection 2'},
  '48 § 1 mom. 3 kohta ja 2 mom.': {sv:'48 § 1 mom. 3 punkten och 2 mom.', en:'section 48, subsection 1, point 3 and subsection 2'},
  '59 ja 60 § sekä harjoituksen reitti': {sv:'59 och 60 § samt övningens rutt', en:'sections 59 and 60 and the route in this exercise'},
  '59 § 2 mom.': {sv:'59 § 2 mom.', en:'section 59, subsection 2'},
  '59 § 4 mom.': {sv:'59 § 4 mom.', en:'section 59, subsection 4'},
  '48 § 1 mom. 4 kohta ja 2 mom.': {sv:'48 § 1 mom. 4 punkten och 2 mom.', en:'section 48, subsection 1, point 4 and subsection 2'},
  '48 § 2 mom.': {sv:'48 § 2 mom.', en:'section 48, subsection 2'},
  '25 § sekä liitteet 3.2 ja 4.2, B5 ja L2': {sv:'25 § samt bilagorna 3.2 och 4.2, B5 och L2', en:'section 25 and Annexes 3.2 and 4.2, B5 and L2'},
  '4 ja 25 § sekä liitteet 3.2 ja 4.2, B5 ja L2': {sv:'4 och 25 § samt bilagorna 3.2 och 4.2, B5 och L2', en:'sections 4 and 25 and Annexes 3.2 and 4.2, B5 and L2'},
  'liite 3.3, C37 ja C38 sekä liite 3.5, E2': {sv:'bilaga 3.3, C37 och C38 samt bilaga 3.5, E2', en:'Annex 3.3, C37 and C38, and Annex 3.5, E2'},
  '37 § 2 mom. 1 kohta': {sv:'37 § 2 mom. 1 punkten', en:'section 37, subsection 2, point 1'},
  '37 § 2 mom. 2 kohta': {sv:'37 § 2 mom. 2 punkten', en:'section 37, subsection 2, point 2'},
  '37 § ja liite 3.3, C37 ja C38': {sv:'37 § och bilaga 3.3, C37 och C38', en:'section 37 and Annex 3.3, C37 and C38'},
  '2 § sekä liitteet 3.3 ja 3.5, C38 ja E2': {sv:'2 § samt bilagorna 3.3 och 3.5, C38 och E2', en:'section 2 and Annexes 3.3 and 3.5, C38 and E2'},
  '2 ja 8 § sekä liitteet 3.3 ja 3.5, C38 ja E2': {sv:'2 och 8 § samt bilagorna 3.3 och 3.5, C38 och E2', en:'sections 2 and 8 and Annexes 3.3 and 3.5, C38 and E2'},
  '38 § 6 ja 7 kohta sekä harjoituksen tavoiteruutu': {sv:'38 § 6 och 7 punkten samt övningens målruta', en:'section 38, points 6 and 7 and the target bay in this exercise'},
  '40 § 1 mom. ja liite 3.8, H19': {sv:'40 § 1 mom. och bilaga 3.8, H19', en:'section 40, subsection 1 and Annex 3.8, H19'},
  '40 § 2 mom. ja liite 3.8, H19': {sv:'40 § 2 mom. och bilaga 3.8, H19', en:'section 40, subsection 2 and Annex 3.8, H19'},
  '38 § 6 kohta': {sv:'38 § 6 punkten', en:'section 38, point 6'},
  '38 § 4 ja 6 kohta': {sv:'38 § 4 och 6 punkten', en:'section 38, points 4 and 6'},
  'Tieliikennelaki, liite 3.3, C37': {sv:'Vägtrafiklagen, bilaga 3.3, C37', en:'Road Traffic Act, Annex 3.3, C37'},
  '2 § ja liite 3.3, merkit C37 ja C38': {sv:'2 § och bilaga 3.3, märkena C37 och C38', en:'section 2 and Annex 3.3, signs C37 and C38'},
  'Harjoituksen pysäköintipaikka': {sv:'Övningens parkeringsplats', en:'Parking space in this exercise'},
  '28 § 1 mom.': {sv:'28 § 1 mom.', en:'section 28, subsection 1'},
  '24 § ja 28 § 1 mom.': {sv:'24 § och 28 § 1 mom.', en:'section 24 and section 28, subsection 1'},
  'Liite 3.2, B6': {sv:'Bilaga 3.2, B6', en:'Annex 3.2, B6'},
  'liite 3.2, B5 ja liite 4.2, L2': {sv:'bilaga 3.2, B5 och bilaga 4.2, L2', en:'Annex 3.2, B5 and Annex 4.2, L2'},
  'liite 3.2, B6 ja liite 4.2, L1': {sv:'bilaga 3.2, B6 och bilaga 4.2, L1', en:'Annex 3.2, B6 and Annex 4.2, L1'},
  'Harjoituksen havainnointitehtävä': {sv:'Övningens observationsuppgift', en:'Observation task in this exercise'},
  'Harjoituksen turvaväli sähköpotkulautailijaan': {sv:'Övningens säkerhetsavstånd till elsparkcyklisten', en:'E-scooter clearance criterion for this exercise'},
  'Harjoituksen turvaväli pyöräilijään': {sv:'Övningens säkerhetsavstånd till cyklisten', en:'Cyclist clearance criterion for this exercise'},
  'Harjoituksen turvaväli risteyksessä': {sv:'Övningens säkerhetsavstånd i korsningen', en:'Junction clearance in this exercise'},
  'Harjoituksen turvaväli toiseen autoon': {sv:'Övningens säkerhetsavstånd till en annan bil', en:'Practice clearance between cars'},
}

// Standard references combine a list of sections and/or one annex. Keep
// subsections, signal points and exercise-specific wording in the table.
export function sectionLabel(section:string, language:LessonLanguage) {
  if (language === 'fi') return section
  const custom = sections[section]?.[language]
  if (custom) return custom

  const provision = /^(\d+(?:, \d+)*(?: ja \d+)?) §(?: (ja|sekä) (.+))?$/.exec(section)
  let label = ''
  if (provision) {
    const numbers = provision[1]
    label = language === 'sv' ? numbers.replace(' ja ',' och ') + ' §'
      : (/^\d+$/.test(numbers) ? 'section ' : 'sections ') + numbers.replace(' ja ',' and ')
    if (!provision[2]) return label
    label += language === 'en' ? ' and ' : provision[2] === 'sekä' ? ' samt ' : ' och '
  }
  const annex = /^liite (\d+(?:\.\d+)?(?:, [A-Z]\d+(?:\.\d+)?(?:–[A-Z]\d+)?)?)$/.exec(provision?.[3] ?? section)
  if (!annex) return section
  return label + (language === 'sv' ? 'bilaga ' : 'Annex ') + annex[1]
}

function reviewDates(kind:'rules'|'questions'|'signGroups'|'clips') {
  return new Map<string,string>(reviews.flatMap(review =>
    Object.keys(review[kind] ?? {}).map(id=>[id,review.checked] as const)))
}
export const signGroupReviewDates = reviewDates('signGroups')
export const clipReviewDates = reviewDates('clips')
export const questionReviewDates = reviewDates('questions')
for (const review of vehiclesAct.reviews) {
  for (const id of Object.keys(review.questions)) questionReviewDates.set(id,review.checked)
}
export const ruleReviewDates = reviewDates('rules')

export function lawReviewLabel(isoDate:string, language:LessonLanguage = 'fi') {
  const day = new Date(isoDate+'T00:00:00Z').toLocaleDateString({fi:'fi-FI',sv:'sv-FI',en:'en-GB'}[language],{timeZone:'UTC'})
  return {fi:'Lakiviite tarkistettu ',sv:'Laghänvisningen kontrollerad ',en:'Legal reference checked '}[language] + day
}
