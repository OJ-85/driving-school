import type { LessonLanguage } from '../content/lesson-translations'
import type { TechnicalCheck } from '../sim/technical-inspection'

const labels = {
  fi:{wheels:['Vasen eturengas','Oikea eturengas','Vasen takarengas','Oikea takarengas'],ignition:'Virta kytketty',running:'Moottori käy'},
  sv:{wheels:['Vänster framdäck','Höger framdäck','Vänster bakdäck','Höger bakdäck'],ignition:'Tändning på',running:'Motorn går'},
  en:{wheels:['Front left tyre','Front right tyre','Rear left tyre','Rear right tyre'],ignition:'Ignition on',running:'Engine running'},
}
type Surface = CanvasRenderingContext2D

function disc(ctx:Surface,x:number,y:number,r:number,fill:string) {
  ctx.fillStyle=fill
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
}

function caption(ctx:Surface,text:string,x:number,y:number,colour='#263b40') {
  ctx.fillStyle=colour
  ctx.font='600 23px system-ui, sans-serif'
  ctx.textAlign='center'
  ctx.fillText(text,x,y)
}

function tyres(ctx:Surface,fault:boolean,language:LessonLanguage) {
  for(const [index,name] of labels[language].wheels.entries()) {
    const x=150+(index%2)*300, y=index<2?77:245
    ctx.save()
    ctx.translate(x,y)
    // The local change in radius is confined to the front right sidewall.
    for(const [radius,colour] of [[61,'#202829'],[56,'#424b4c'],[48,'#323b3c']] as const) {
      ctx.beginPath()
      for(let i=0;i<=120;i++) {
        const angle=i*Math.PI/60
        const offset=fault && index===1 ? 17*Math.exp(-((angle-5.7)**2)/0.046) : 0
        const r=radius+offset
        const px=r*Math.cos(angle), py=r*Math.sin(angle)
        if(i===0) ctx.moveTo(px,py)
        else ctx.lineTo(px,py)
      }
      ctx.fillStyle=colour
      ctx.fill()
    }
    disc(ctx,0,0,35,'#9eacac')
    disc(ctx,0,0,29,'#374347')
    for(let i=0;i<5;i++){
      ctx.rotate(2*Math.PI/5)
      ctx.fillStyle='#bdc9c8'
      ctx.fill(new Path2D('M -4 -28 L 5 -28 L 8 -6 L -7 -6 Z'))
    }
    disc(ctx,0,0,10,'#7c898a')
    ctx.restore()
    caption(ctx,name,x,y+85)
  }
}

function headlights(ctx:Surface,fault:boolean) {
  ctx.fillStyle='#364047'
  ctx.fillRect(0,0,600,340)
  ctx.strokeStyle='#465159'
  ctx.lineWidth=2
  for(let y=35;y<260;y+=40) {
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(600,y); ctx.stroke()
    for(let x=(y%80===35 ? 36 : 94);x<600;x+=116) {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y+40); ctx.stroke()
    }
  }
  ctx.fillStyle='#232c32'
  ctx.fillRect(0,250,600,90)
  for(const x of [165,435]) {
    if(fault && x===435) continue
    ctx.save()
    ctx.translate(x,0)
    const glow=ctx.createRadialGradient(0,160,1,0,167,136)
    glow.addColorStop(0,'#fff6bf')
    glow.addColorStop(0.55,'rgba(255,235,161,0.78)')
    glow.addColorStop(1,'rgba(255,229,148,0)')
    ctx.fillStyle=glow
    ctx.fill(new Path2D('M -139 142 L -5 142 L 34 119 L 140 119 L 140 259 L -139 259 Z'))
    ctx.restore()
  }
  ctx.fillStyle='#435660'
  ctx.fill(new Path2D('M 65 340 Q 76 291 125 283 Q 300 260 475 283 Q 525 291 535 340 Z'))
  for(const x of [124,405]) {
    ctx.fillStyle=fault && x===405?'#546265':'#fff1c1'
    ctx.beginPath()
    ctx.roundRect(x,287,70,12,5)
    ctx.fill()
  }
}

function coolant(ctx:Surface,fault:boolean) {
  ctx.strokeStyle='#3a4b4c'
  ctx.lineWidth=18
  ctx.stroke(new Path2D('M 53 273 Q 118 272 154 244 M 411 100 Q 467 103 534 65'))
  const outline=new Path2D('M 175 96 Q 177 82 195 80 L 245 68 L 245 52 L 307 52 L 307 68 L 409 85 Q 427 88 430 108 L 445 250 Q 446 274 423 280 L 182 280 Q 156 279 158 254 Z')
  ctx.fillStyle='#ecf2e7'
  ctx.fill(outline)
  ctx.save()
  ctx.clip(outline)
  const level=fault?241:167
  ctx.fillStyle='#b84f64'
  ctx.fillRect(148,level,310,121)
  ctx.fillStyle='#e49aaa'
  ctx.fillRect(148,level,310,5)
  ctx.restore()
  ctx.strokeStyle='#70817c'
  ctx.lineWidth=5
  ctx.stroke(outline)
  ctx.fillStyle='#354449'
  ctx.beginPath(); ctx.roundRect(234,34,84,24,7); ctx.fill()
  for(let x=243;x<313;x+=11) {
    ctx.fillStyle='#68797b'
    ctx.fillRect(x,36,3,18)
  }
  for(const [text,y] of [['MAX',133],['MIN',207]] as const) {
    ctx.fillStyle='#25383c'
    ctx.fillRect(347,y-2,91,4)
    caption(ctx,text,489,y+8)
  }
}

function oilPressure(ctx:Surface,fault:boolean,language:LessonLanguage) {
  ctx.fillStyle='#263338'
  ctx.fillRect(0,0,600,340)
  for(const [i,title] of [labels[language].ignition,labels[language].running].entries()) {
    const x=150+i*300
    ctx.save()
    ctx.translate(x,146)
    disc(ctx,0,0,101,'#637274')
    disc(ctx,0,0,96,'#162024')
    disc(ctx,0,0,83,'#202c30')
    const colour=i===0 || fault?'#ff785f':'#435054'
    ctx.strokeStyle=colour
    ctx.fillStyle=colour
    ctx.lineWidth=7
    ctx.lineJoin='round'
    ctx.lineCap='round'
    ctx.stroke(new Path2D('M -46 -9 L -62 -23 L -39 -23 L -27 -12 M -9 -27 L -9 -14 M -23 -27 L 5 -27'))
    ctx.stroke(new Path2D('M -41 -12 L 0 -12 L 14 -5 L 43 -23 L 56 -17 L 21 3 L 14 20 L -24 20 L -41 7 Z'))
    ctx.fill(new Path2D('M 56 -8 Q 69 8 64 14 Q 55 23 50 12 Q 47 7 56 -8 Z'))
    ctx.restore()
    caption(ctx,title,x,305,'#ecf2ec')
  }
}

const drawings=[tyres,headlights,coolant,oilPressure] as const

export function drawInspection(canvas:HTMLCanvasElement,check:TechnicalCheck,language:LessonLanguage) {
  const ctx=canvas.getContext('2d')
  if(!ctx) return
  ctx.setTransform(canvas.width/600,0,0,canvas.height/340,0,0)
  ctx.fillStyle='#e0e7e2'
  ctx.fillRect(0,0,600,340)
  drawings[check.topic](ctx,check.fault,language)
}
