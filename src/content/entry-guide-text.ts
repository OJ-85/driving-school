export const entryGuideText={
  fi:{
    valid:'Hyväksytty',expired:'Vanhentunut',late:'Liian myöhään',distance:'Etäisyys liittymään',
    title:'Liittyminen Harjuntielle',left:'Vasemmalta',right:'Oikealta',clear:'Ohi',inside:'Liittymässä',
    timing:(s:number)=>`Harjoitus hyväksyy katseen viimeisten ${s} sekunnin aikana ennen maantielle ajoa.`,
    approachLeft:'Tarkista lähellä oleva kaista vasemmalta ja kauempi kaista oikealta. Varmista, että ehdit ylittää ensimmäisen kaistan ja liittyä toiselle.',
    approachRight:'Katso molempiin suuntiin. Varmista, että vasemmalta tuleva voi jatkaa jarruttamatta, kun käännyt ja kiihdytät.',
    after:'Vertaa omaa nopeuttasi maantien rajoitukseen ja seuraa ajolinjaasi käännöksen jälkeen.',
  },
  sv:{
    valid:'Godkänd',expired:'För gammal',late:'För sent',distance:'Avstånd till korsningen',
    title:'Infart på Harjuntie',left:'Från vänster',right:'Från höger',clear:'Förbi',inside:'I korsningen',
    timing:(s:number)=>`I övningen räknas en blick under de sista ${s} sekunderna innan du kör ut på landsvägen.`,
    approachLeft:'Kontrollera det närmare körfältet åt vänster och det bortre åt höger. Se till att du hinner korsa det första och köra in i det andra.',
    approachRight:'Titta åt båda hållen. Se till att bilen från vänster kan fortsätta utan att bromsa när du svänger och accelererar.',
    after:'Jämför din hastighet med hastighetsgränsen på landsvägen och följ din körlinje efter svängen.',
  },
  en:{
    valid:'Counted',expired:'Expired',late:'Too late',distance:'Distance to junction',
    title:'Joining Harjuntie',left:'From left',right:'From right',clear:'Past',inside:'In junction',
    timing:(s:number)=>`The exercise counts a look in the last ${s} seconds before you enter the main road.`,
    approachLeft:'Check the near lane to the left and the far lane to the right. Leave time to cross the first lane and join the second.',
    approachRight:'Look both ways. Check that the car from the left can continue without braking as you turn and accelerate.',
    after:'Compare your speed with the main road limit and follow your path after the turn.',
  },
}
