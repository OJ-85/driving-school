export const clipDriveText = {
  fi: {
    drive:'Aja tilanne itse', back:'Palaa riskiklipin palautteeseen', start:'Ota auto hallintaan',
    help:'Ajo on aluksi tauolla klipin ensimmäisessä kuvassa. Voit tarkistaa tilanteen ennen kuin jatkat.',
    blocked:'Ajamiseen tarvitset näppäimistön tai peliohjaimen. Kytke laite ja paina näppäintä tai ohjaimen painiketta.',
    speed:(n:number)=>'Nopeus klipin alussa on ' + n + ' km/h.',
    partial:'Palaute koskee omaa ajoasi. Voit myös aloittaa harjoituksen alusta.', full:'Aja koko harjoitus',
  },
  sv: {
    drive:'Kör själv', back:'Tillbaka till responsen på riskklippet', start:'Ta över körningen',
    help:'Körningen är pausad vid klippets första bild. Titta på situationen innan du fortsätter.',
    blocked:'Du behöver ett tangentbord eller en spelkontroll för att köra. Anslut enheten och tryck på en tangent eller knapp.',
    speed:(n:number)=>'Hastigheten i början av klippet är ' + n + ' km/h.',
    partial:'Responsen gäller din del av körningen. Du kan också börja från början.', full:'Kör hela övningen',
  },
  en: {
    drive:'Drive this situation', back:'Back to clip feedback', start:'Take control',
    help:'The drive opens paused at the first frame of the clip. Check the scene before you take control.',
    blocked:'Driving requires a keyboard or gamepad. Connect one and press a key or button.',
    speed:(n:number)=> 'Speed at the start of the clip is ' + n + ' km/h.',
    partial:'Feedback covers your part of the drive. You can also start from the beginning.', full:'Drive the whole exercise',
  },
}
