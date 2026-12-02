import { signGroups, signNames, signUrl, type SignId } from '../content/traffic-signs'

export function createSignLibrary() {
  const dialog = document.querySelector<HTMLDialogElement>('#sign-library')!
  const group = dialog.querySelector('select')!
  const list = dialog.querySelector('ul')!
  for (const [value,name] of Object.entries(signGroups)) group.add(new Option(name,value))
  function render() {
    const ids = (Object.keys(signNames) as SignId[]).filter(id => id.startsWith(group.value))
    list.replaceChildren(...ids.map(id => {
      const row = document.createElement('li')
      const image = new Image(76,76)
      image.src = signUrl(id)
      image.alt = ''
      const code = document.createElement('span')
      code.textContent = id.split('_')[0]
      row.append(image,code,document.createTextNode(signNames[id]))
      return row
    }))
  }
  group.addEventListener('change',render)
  document.getElementById('open-signs')!.addEventListener('click',() => {
    if (!list.childElementCount) render()
    dialog.showModal()
  })
}
