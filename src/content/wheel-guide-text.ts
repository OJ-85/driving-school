export const wheelGuideText = {
  fi: {
    title: 'Ratti käytössä',
    wheel: 'Ratti', gas: 'Kaasupoljin', brake: 'Jarrupoljin', clutch: 'Kytkinpoljin',
    guide: 'Ohjeissa näkyy ratin painike tai poljin. Jos toiminnolle ei ole ratin painiketta, käytä näppäimistöä.',
    manual: 'Kytkin seuraa polkimen asentoa. Voit tarkistaa asennon mittaristosta.',
    lift: 'Nosta kytkintä hitaasti', lane: 'Auto seuraa tässä harjoituksessa omaa kaistaansa.',
    buttonLift: (key:string) => 'Nosta kytkintä painikkeella (' + key + '). Kytkin jää valitsemaasi asentoon.',
  },
  sv: {
    title: 'Ratt ansluten',
    wheel: 'Ratt', gas: 'Gaspedal', brake: 'Bromspedal', clutch: 'Kopplingspedal',
    guide: 'Anvisningarna visar en rattknapp eller en pedal. Använd tangentbordet om en funktion saknar rattknapp.',
    manual: 'Kopplingen följer pedalens läge. Du kan kontrollera läget på instrumentpanelen.',
    lift: 'Släpp upp kopplingen långsamt', lane: 'Bilen följer sitt körfält i den här övningen.',
    buttonLift: (key:string) => 'Släpp upp kopplingen med knappen (' + key + '). Kopplingen stannar i det läge du väljer.',
  },
  en: {
    title: 'Wheel connected',
    wheel: 'Steering wheel', gas: 'Accelerator pedal', brake: 'Brake pedal', clutch: 'Clutch pedal',
    guide: 'Prompts show the wheel button or pedal to use. Use the keyboard for actions without a wheel button.',
    manual: 'The clutch follows the pedal position. Check the dashboard to see how far it is pressed.',
    lift: 'Raise the clutch slowly', lane: 'The car follows its lane in this exercise.',
    buttonLift: (key:string) => 'Raise the clutch with the button (' + key + '). The clutch stays where you set it.',
  },
}
