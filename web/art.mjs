import {N,dirs} from './engine.mjs'

const W=560,H=350, tile=21, edge=tile*N, left=(W-edge)/2, top=43
const rect=(c,x,y,w,h,color)=>{
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),w,h)
}
function landscape(c){
  let seed=79
  const rng=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const sky=c.createLinearGradient(0,0,0,235)
  ;['#151039','#342265','#684299','#cf6794','#ffa17b','#ffe092'].forEach((v,i)=>sky.addColorStop(i/5,v))
  rect(c,0,0,W,H,sky)
  for(let i=0;i<230;i++){
    const x=rng()*W,y=rng()*130
    rect(c,x,y,1,1,'#ffe2d999')
    if(i%17===0){rect(c,x-1,y,3,1,'#fff6db');rect(c,x,y-1,1,3,'#fff6db')}
  }
  const halo=c.createRadialGradient(451,106,12,451,106,74)
  halo.addColorStop(0,'#ffc9768a')
  halo.addColorStop(1,'#ff9c7200')
  rect(c,368,24,176,176,halo)
  for(let y=-22;y<=22;y+=2){
    const r=Math.floor(Math.sqrt(510-y*y)/2)*2
    rect(c,451-r,106+y,2*r,2,y>6?'#ffdb92':'#fff3bf')
  }
  function cloud(x,y,w,h){
    for(let i=0;i<15;i++){
      const offset=i/15
      const a=Math.floor((Math.sin(offset*3.14)*.68+rng()*.45)*h/3)*3
      const b=Math.round(w*.23)
      const p=x+offset*w
      rect(c,p,y-a,b,a,'#ed8ca8')
      rect(c,p,y-a,b,2,'#ffbeb0')
      rect(c,p,y-a*.5,b,Math.floor(a*.5),'#cc70a6')
    }
    rect(c,x-12,y,w+30,2,'#ffadb3')
    rect(c,x+15,y+5,Math.floor(w*.55),1,'#ffbdb0')
  }
  for(const a of [[-33,97,83,19],[60,132,80,12],[440,124,71,8],[510,83,66,16],[-20,157,94,8],[395,155,100,11],[105,68,46,6]])cloud(...a)
  for(let layer=0;layer<3;layer++){
    const colors=['#985091','#613b84','#392967']
    for(let x=0;x<W;x+=2){
      const ridge= Math.abs(((x+layer*31)%103)-55)*.6+Math.sin(x*.12)*5+Math.cos(x*.32)*3
      let y=Math.round((173+layer*23-ridge+rng()*4)/2)*2
      rect(c,x,y,2,230-y,colors[layer])
      if((x+layer*31)%103<38) rect(c,x,y,2,Math.floor(rng()*11),'#ffb5a33a')
    }
  }
  const water=c.createLinearGradient(0,216,0,350)
  water.addColorStop(0,'#ed8baf');water.addColorStop(.3,'#854b96');water.addColorStop(1,'#292051')
  rect(c,0,216,W,134,water)
  for(let i=0;i<750;i++){
    const x=rng()*W,y=rng()*115+216
    rect(c,x,y,2+Math.floor(rng()*17),1,Math.abs(x-451)<rng()*32?'#ffc691':'#ffc8c644')
  }
  function pine(x,y,h,color){
    rect(c,x-1,y-h,3,h,color)
    for(let i=0;i<6;i++){
      let branch=Math.floor(h*(.05+.033*i))
      for(let j=0;j<=branch;j+=2){
        const width=Math.floor(j*.85)
        rect(c,x-width,y-h+Math.floor(i*h*.124)+j,2*width+1,3,color)
      }
    }
  }
  for(let side=0;side<2;side++){
    const at=x=>side?W-x:x
    for(let j=0;j<3;j++){
      const color=['#382663','#241a49','#15102e'][j]
      const len=155-j*30
      for(let x=0;x<len;x+=2){
        const base=191+42*j+Math.round(x*.26+7*Math.sin(.05*x+j))
        rect(c,at(x),base,2,3+Math.floor(x/5),color)
        if(rng()>.42)pine(at(x),base+4,Math.round(13+rng()*32+j*9),color)
      }
    }
    for(let i=0;i<6;i++)pine(at(i*17),325,140-i*17+rng()*51,'#100e26')
    for(let x=0;x<245;x+=2){
      const base=292+Math.floor(x*.26+7*Math.cos(x*.086)+rng()*6)
      rect(c,at(x),base,2,80,'#100e26')
      rect(c,at(x),base,2,Math.floor(rng()*4),'#4e3971')
      if(rng()<.1)rect(c,at(x),base-3,2,3,'#ff8cb7')
    }
  }
  rect(c,left-12,top-12,edge+24,edge+29,'#120f27')
  rect(c,left-9,top-9,edge+18,edge+18,'#7772a9')
  rect(c,left-8,top-7,edge+16,edge+16,'#38345c')
  rect(c,left-4,top-4,edge+8,edge+8,'#090d1d')
  for(const x of [left-8,left+edge+5])for(const y of [top-8,top+edge+5])rect(c,x,y,3,3,'#dbc9fc')
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    rect(c,left+i*tile,top+j*tile,tile,tile,(i+j)%2?'#14182e':'#191e37')
    rect(c,left+i*tile,top+j*tile,1,1,'#3c4058')
  }
}
const apple=['      gg  ','    bgg   ','    b     ','  rr rrr  ',' rwwrrrrr ',' rwrrrrrr ',' rrrrcrrc ','  rrcrcc  ','  cccccc  ']
function fruit(c,x,y){
  const colors={g:'#b0f559',b:'#ffbc61',r:'#ff465d',c:'#da234f',w:'#fff3bc'}
  apple.forEach((row,j)=>[...row].forEach((cell,i)=>{
    if(colors[cell])rect(c,x+2*i,y+j*2,2,2,colors[cell])
  }))
}
const center=([x,y])=>[left+tile*x+10,top+tile*y+10]

export function renderer(canvas){
  const bg=document.createElement('canvas')
  bg.width=canvas.width=W
  bg.height=canvas.height=H
  landscape(bg.getContext('2d'))
  const c=canvas.getContext('2d')
  return (game,t,reward,showMove)=>{
    c.drawImage(bg,0,0)
    for(let i=0;i<28;i++){
      const x=i%2?409+(i*29)%142:10+(i*29)%134
      const y=187+(i*13)%149+Math.sin(i+t/600)*5
      c.globalAlpha=.5+.45*Math.sin(t/570+i)
      rect(c,x,y,2,2,'#ffea84')
    }
    c.globalAlpha=1
    if(game.apple){
      const [x,y]=center(game.apple)
      c.shadowBlur=9;c.shadowColor='#ff4757';fruit(c,x-10,y-10);c.shadowBlur=0
    }
    if(showMove!==null&&!game.end){
      const [x,y]=center(game.target(showMove))
      c.strokeStyle='#c0fa79';c.setLineDash([3,3]);c.strokeRect(x-8.5,y-8.5,17,17);c.setLineDash([])
    }
    for(let i=game.body.length-1;i>=0;i--){
      const [x,y]=center(game.body[i])
      const color=i===0?'#dcff78':`hsl(${85+73*i/game.body.length},81%,${65-12*i/game.body.length}%)`
      if(i){
        const [a,b]=center(game.body[i-1])
        rect(c,(x+a)/2-6,(y+b)/2-6,13,13,color)
      }
      c.shadowBlur=4;c.shadowColor='#77fa5e55'
      rect(c,x-8,y-8,17,17,color)
      c.shadowBlur=0
      rect(c,x-8,y+6,17,3,'#005f4566')
      rect(c,x-6,y-7,13,2,'#ffffff77')
      if(i===0){
        const [u,v]=dirs[game.heading]
        for(const d of [-4,4]){
          rect(c,x+u*3+v*d-1,y+v*3+u*d-1,3,3,'#151733')
        }
      }
    }
    if(reward){
      const [x,y]=center(game.body[0])
      c.font='bold 13px monospace';c.fillStyle=reward>0?'#d8ff76':'#ff7188'
      c.fillText(reward>0?'+10':'-10',x-10,y-15)
    }
  }
}
