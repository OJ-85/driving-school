import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {transformWithEsbuild} from 'vite'
import {assessmentCases} from './assessment-cases.ts'

const cases=await assessmentCases()
const script='scripts/assessment-review-view.ts'
const {code}=await transformWithEsbuild(await readFile(script,'utf8'),script,{format:'iife',target:'es2022'})
const template=await readFile('scripts/assessment-review.html','utf8')
const data=JSON.stringify(cases).replaceAll('<','\\u003c')
const html=template.replace('<!-- review -->',()=>
  '<script id="cases" type="application/json">'+data+'</script><script>'+code+'</script>')
await mkdir('output',{recursive:true})
const file='output/arviointitarkastus.html'
await writeFile(file,html)
console.log(file,cases.version,cases.drives.length+' ajoa, '+cases.decisions.length+' päätöstä')
