import {Snake, actions, greedy, train} from './engine.mjs'
import {renderer} from './art.mjs'

const $ = id=>document.getElementById(id)
const all = selector=>document.querySelectorAll(selector)
const paths = {
  chart:'M3 18V6 M3 18H21 M6 14L11 9 14 12 21 5',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  pad:'M7 5H17Q20 5 21 11L22 17Q21 22 17 18L15 16H9L7 18Q3 22 2 17L3 11Q4 5 7 5ZM6 11H10M8 9V13M16 12h.2M18 10h.2',
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  code:'M8 6L2 12 8 18M16 6L22 12 16 18M14 4L10 20',
  play:'M6 4L20 12 6 20Z',pause:'M7 5V19M17 5V19',
  step:'M4 5L14 12 4 19ZM19 5V19',reset:'M4 4V10H10M4 10A8 8 0 1 1 5 17',
  dice:'M4 3H20Q21 3 21 4V20Q21 21 20 21H4Q3 21 3 20V4Q3 3 4 3M8 8h.5M16 16h.5M12 12h.5',
  close:'M5 5L19 19M19 5L5 19',open:'M6 18L18 6M6 6H18V18',
  Left:'M18 21V13Q18 8 13 8H4M10 2L4 8 10 14',Straight:'M12 22V3M4 11L12 3 20 11',Right:'M6 21V13Q6 8 11 8H20M14 2L20 8 14 14'
}
const icon = name=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='pause'?4:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const draw=renderer($('board'))
const fmt=n=>n.toLocaleString('en-US')
const pad=n=>String(n).padStart(2,'0')
const num=n=>Number(n.toFixed(2))
const bits=row=>actions.filter((_,i)=>Math.floor(row/9)&(4>>i)).join(', ')||'None'
const bearing=row=>['Behind left','Left','Ahead left','Behind','On head','Ahead','Behind right','Right','Ahead right'][row%9]
const boards=[1700,42,321,1000,230,6500,7,9000]
let run,bench,policy,game,selected,decision,state,recorded,view,point
let boardIndex=0,playing=false,mode='trained',quiz=false,answer='',pending=null
let elapsed=0,last=0,lastReward=0,flash=0,frame=0,randomSeed=0
let metric='apples',session=null,trainer=null,trainingTimer=0
const value=(id,text)=>{$(id).textContent=text}
const setActive=(selector,fn)=>all(selector).forEach(el=>el.setAttribute('aria-pressed',fn(el)))

function decide(){
  state=game.state()
  selected=state
  randomSeed=(Math.imul(1103515245,randomSeed)+12345)>>>0
  decision=mode==='random'?Math.floor(randomSeed*3/4294967296):greedy(policy.q[state])
}
function paint(){
  draw(game,reduced.matches?0:performance.now(),flash>performance.now()?lastReward:0,
    !playing&&!quiz&&mode!=='human'?decision:null)
}
function update(){
  const end=game.end
  document.querySelector('[data-mode="trained"]').textContent=mode!=='trained'||policy===recorded?'Trained AI':policy.session?'Local AI':'Game '+fmt(policy.game)
  const human=mode==='human',random=mode==='random'
  const values=policy.q[state]
  const reveal=!quiz||answer
  $('restore').hidden=policy===recorded||mode!=='trained'
  value('score',game.score)
  value('moves',game.steps)
  value('live',end?'Finished':quiz?'Predict':playing?(human?'Playing':random?'Random':'AI playing'):'Paused')
  $('play').innerHTML=end?icon('reset')+' Replay':playing?icon('pause')+' Pause':icon('play')+' Play'
  $('play').disabled=quiz&&!answer
  $('step').disabled=!!end||human||(quiz&&!answer)
  $('seed').innerHTML=icon('dice')+' Seed '+boards[boardIndex]
  $('finish').hidden=!end
  if(end){
    value('reason',{wall:'Hit the wall',body:'Body collision',limit:'Move limit',full:'Board cleared'}[end])
    value('result',`${game.score} apples in ${game.steps} moves`)
  }
  setActive('[data-mode]',el=>el.dataset.mode===mode)
  value('choiceTitle',end?'Final move':human?'Your move':quiz?'Predict the turn':'Next move')
  value('row','Q row '+pad(state))
  const control=(human||quiz&&!answer)&&!end
  const tag=control?'button':'div'
  const cards=actions.map((a,i)=>{
    const chosen=!human&&reveal&&i===decision
    const label=human?['←','↑','→'][i]:random?'⅓':reveal?values[i].toFixed(2):'?'
    return `<${tag} class="action ${chosen?'best':''} ${control?'manual':''} ${bits(state).includes(a)?'danger':''}" data-a="${i}">${icon(a)}${a}<strong>${label}</strong></${tag}>`
  }).join('')
  const keys=$('moveset')
  if(human&&!end&&keys.querySelector('button')&&keys.dataset.mode==='human'){
    for(const card of keys.children)card.classList.toggle('danger',bits(state).includes(actions[card.dataset.a]))
  }else keys.innerHTML=cards
  keys.dataset.mode=mode
  let msg
  if(end)msg=`Final reward: ${lastReward}. The row above records the last decision.`
  else if(human)msg='Tap a turn or use the arrow keys. Left and right are relative to the snake’s heading.'
  else if(random)msg='Each turn has a one-in-three chance. This player ignores both danger and food.'
  else if(quiz&&!answer)msg='Which turn will the frozen policy take? Choose a card to reveal its scores.'
  else if(quiz)msg=answer
  else msg=`<b>${actions[decision]}</b> wins with a Q-value of ${values[decision].toFixed(2)}. ${values.filter(v=>v===values[decision]).length>1?'Ties go to the first action.':'The highest score sets the next move.'}`
  $('explain').innerHTML=msg
  $('senses').innerHTML=`<div>Apple direction <b>${bearing(state)}</b></div><div>Blocked turns <b>${bits(state)}</b></div>`
  $('guess').hidden=human||random||!!end
  value('guess',quiz?(answer?'Take this step':'Cancel prediction'):'Predict the next move')
  value('footnote',`12 × 12 board   /   ${human?'Manual control':random?'Uniform random':(policy.session?'Browser run':'Python policy')+' · Game '+fmt(policy.game)}`)
  paint()
}
function tick(now){
  frame=0
  if(!playing||view!=='arena')return
  elapsed+=Math.min(150,now-last)
  last=now
  const interval=(mode==='human'?330:235)/Number($('speed').value)
  if(elapsed>=interval){
    elapsed%=interval
    move()
  }else if(!reduced.matches)paint()
  if(playing)frame=requestAnimationFrame(tick)
}
function pause(){
  playing=false
  cancelAnimationFrame(frame)
  frame=0
}
function start(){
  if(playing||game.end||view!=='arena')return
  quiz=false
  playing=true
  last=performance.now()
  elapsed=0
  update()
  frame=requestAnimationFrame(tick)
}
function reset(auto=false){
  pause()
  quiz=false
  answer=''
  pending=null
  flash=0
  randomSeed=boards[boardIndex]
  game=new Snake(randomSeed)
  decide()
  if(auto)start()
  else update()
}
function move(){
  if(game.end)return
  lastReward=game.step(mode==='human'?(pending??1):decision)
  pending=null
  flash=lastReward?performance.now()+320:0
  if(game.end)pause()
  else decide()
  update()
}
function single(){
  pause()
  quiz=false
  move()
}
function manual(a){
  if(game.end)return
  if(!playing){pending=a;move();start()}
  else pending=a
}
function route(){
  pause()
  view=location.hash.slice(1)
  if(!['training','table'].includes(view))view='arena'
  for(const id of ['training','table','arena'])$(id).hidden=view!==id
  all('nav a').forEach(a=>{
    if(a.hash==='#'+view)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  if(view==='arena'){selected=state;update()}
  if(view==='training')plot()
  if(view==='table')table()
  window.scrollTo(0,0)
}
function listen(){
  window.addEventListener('hashchange',route)
  $('play').onclick=()=>{if(game.end)reset(true);else if(playing){pause();update()}else start()}
  $('restore').onclick=()=>{policy=recorded;reset()}
  $('again').onclick=()=>reset(true)
  $('reset').onclick=()=>reset(playing)
  $('step').onclick=single
  $('seed').onclick=()=>{boardIndex=(boardIndex+1)%boards.length;reset(playing)}
  all('[data-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode
    if(mode==='trained')policy=recorded
    reset(mode!=='human'&&!reduced.matches)
  })
  $('guess').onclick=()=>{
    if(quiz&&answer)return single()
    pause()
    quiz=!quiz
    answer=''
    update()
    if(quiz)$('moveset').querySelector('button').focus({preventScroll:true})
  }
  $('moveset').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const a=Number(b.dataset.a)
    if(mode==='human')manual(a)
    else if(quiz){
      answer=`${a===decision?'Correct.':'The policy chose '+actions[decision]+'.'} Its best value is ${policy.q[state][decision].toFixed(2)}.${policy.q[state].every(v=>v===0)?' All three tie, so left comes first.':''}`
      update()
      $('guess').focus({preventScroll:true})
    }
  }
  for(const id of ['help','lesson','rule'])$(id).onclick=()=>{
    pause()
    update()
    $('guide').showModal()
    $('guide').scrollTop=0
  }
  $('close').onclick=()=>$('guide').close()
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();update()}})
  document.addEventListener('keydown',e=>{
    if($('guide').open||view!=='arena'||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('select,input'))return
    const a=['ArrowLeft','ArrowUp','ArrowRight'].indexOf(e.key)
    if(a!==-1&&mode==='human'){e.preventDefault();if(!e.repeat)manual(a);return}
    if(e.key===' '&&e.target.matches('button:focus-visible,a:focus-visible'))return
    const id={' ':'play',n:'step',r:'reset'}[e.key.toLowerCase()]
    if(id&&!e.repeat){e.preventDefault();$(id).click()}
  })
  all('[data-metric]').forEach(b=>b.onclick=()=>{metric=b.dataset.metric;plot()})
  $('slider').oninput=e=>{point=Number(e.target.value);plot()}
  $('watch').onclick=()=>{
    policy=session?{...session.at(-1),session:true}:run.snapshots[point]
    mode='trained'
    reset()
    location.hash='arena'
  }
  $('session').onclick=trainSession
  $('reference').onclick=()=>{
    clearTimeout(trainingTimer)
    trainer=null
    session=null
    plot()
  }
  $('cells').onclick=e=>{
    if(!e.target.matches('button'))return
    selected=Number(e.target.dataset.state)
    decode()
    if(innerWidth<=740)document.querySelector('.detail').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'nearest'})
  }
}

function curve(points,key,small=false){
  const w=small?220:660,h=small?90:252,l=small?0:48,r=small?214:628,b=small?84:210
  const max=Math.max(1,...run.curve.map(p=>p[key]),...points.map(p=>p[key]))
  const ceiling=Math.ceil(max/(small?1:4))*(small?1:4)
  const x=g=>l+g/5750*(r-l)
  const y=n=>b-n/ceiling*(b-12)
  const path=points.map(p=>x(p.game)+','+y(p[key])).join(' ')
  const end=points.at(-1)
  const id=small?'tiny':'area'
  const tint=small?'#b7a3ff':'#baff72'
  let grid=''
  if(!small){
    for(let i=0;i<=4;i++){
      const v=i*ceiling/4
      grid+=`<path d="M${l} ${y(v)}H${r}" stroke="#39374d"/><text x="${l-10}" y="${y(v)+5}" text-anchor="end">${v}</text>`
    }
    for(const g of [0,1500,3000,4500,5750])grid+=`<text x="${x(g)}" y="240" text-anchor="middle">${fmt(g)}</text>`
    if(!session)grid+=`<path d="M${x(run.snapshots[point].game)} 6V${b}" stroke="#f3f1ff" stroke-dasharray="4 3"/>`
  }
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Rolling ${key} per game, from ${points[0][key]} to ${end[key]}"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${tint}" stop-opacity=".34"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></linearGradient></defs>${grid}
    <polygon points="${x(points[0].game)},${b} ${path} ${x(end.game)},${b}" fill="url(#${id})"/>
    <polyline points="${path}" stroke="${tint}" fill="none" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="${x(end.game)}" cy="${y(end[key])}" r="4" fill="${tint}"/></svg>`
}
function plot(){
  const data=session||run.curve
  const end=data.at(-1),item=run.snapshots[point]
  setActive('[data-metric]',b=>b.dataset.metric===metric)
  value('plotName',session?'Browser training':'Python training')
  $('metrics').innerHTML=[['Games',fmt(end.game)],['Exploration',num(100*end.epsilon)+'%'],[metric==='apples'?'Apples / game':'Moves / game',end[metric].toFixed(2)]].map(([k,v])=>`<div class="label">${k}<b>${v}</b></div>`).join('')
  $('graph').innerHTML=curve(data,metric)
  value('graphNote','Rolling mean over the last 100 games, including exploration. '+(session?'This local run uses a different random generator. It does not overwrite the Python model.':'The vertical marker shows your checkpoint. Evaluation uses a separate set of games.'))
  $('reference').hidden=!session
  $('slider').hidden=$('sliderLabel').hidden=!!session
  $('watch').disabled=!!trainer
  $('session').disabled=!!trainer
  $('session').innerHTML=icon('play')+(trainer?'Training…':'Train from zero')
  if(!session)$('slider').setAttribute('aria-valuetext','Game '+item.game)
  value('selection',session?(trainer?'Learning in this tab…':'Local run complete'):`Game ${fmt(item.game)} · ${num(item.validation)} apples on validation${item.game===run.best?' · Best':''}`)
}
function trainSession(){
  trainer=train()
  session=[]
  function advance(){
    const result=trainer.next()
    if(result.done)trainer=null
    else{
      session.push(result.value)
      trainingTimer=setTimeout(advance,55)
    }
    plot()
  }
  advance()
}
function table(){
  value('memory',(policy.session?'Local':'Python')+' · '+fmt(policy.game)+' games')
  const values=policy.q.map(row=>Math.max(...row))
  const min=Math.min(...values),span=Math.max(...values)-min||1
  $('cells').innerHTML=values.map((v,i)=>{
    const p=(v-min)/span
    const color=`hsl(${259-177*p} 74% 72%)`
    const seen=policy.q[i].some(n=>n!==0)
    return `<button aria-label="Row ${i}" style="--color:${color}" data-state="${i}" class="${seen?'':'empty'}">${pad(i)}</button>`
  }).join('')
  decode()
}
function decode(){
  setActive('[data-state]',b=>Number(b.dataset.state)===selected)
  const values=policy.q[selected]
  value('decoded','Row '+pad(selected))
  const reference=run.snapshots.map(p=>({game:p.game,value:Math.max(...p.q[selected])}))
  const low=Math.min(0,...reference.map(d=>d.value)),high=Math.max(0,...reference.map(d=>d.value))
  const y=n=>64-(n-low)/(high-low||1)*56
  const line=reference.map(d=>(4+d.game/5750*288)+','+y(d.value)).join(' ')
  $('history').innerHTML=`<div class="line">Best Q in the Python run <b>${num(reference.at(-1).value)}</b></div>
    <svg viewBox="0 0 296 74" role="img" aria-label="Row ${selected} best score from 0 to ${num(reference.at(-1).value)}">
      <path d="M4 ${y(0)}H292" stroke="#565268" stroke-dasharray="4 4"/>
      <polyline points="${line}" fill="none" stroke="#b6a1ff" stroke-width="2" stroke-linejoin="round"/>
      ${reference.map(d=>`<circle cx="${4+d.game/5750*288}" cy="${y(d.value)}" r="2.6" fill="#c5baff"><title>Game ${d.game} · ${num(d.value)}</title></circle>`).join('')}
    </svg><div class="line">Game 0 <span>5,750</span></div>`
  $('decodedValues').innerHTML=actions.map((a,i)=>`<div class="readout ${i===greedy(values)?'best':''}">${a}<b>${values[i].toFixed(4)}</b></div>`).join('')
  const visited=run.visits[selected].reduce((a,b)=>a+b)
  value('decoder',`Apple: ${bearing(selected)}. Blocked: ${bits(selected)}. ${policy.session||policy.game!==5750?'':fmt(visited)+' visits during training.'} ${values.every(n=>n===0)?'All scores are zero. The tie breaks left.':''}`)
}
async function load(file){
  const res=await fetch(file)
  if(!res.ok)throw Error('Missing '+file)
  return res.json()
}
async function init(){
  run=await load('run.json')
  bench=await load('benchmark.json')
  recorded=policy=run.snapshots.find(p=>p.game===run.best)
  point=run.snapshots.indexOf(recorded)
  $('slider').value=point
  const g=bench.greedy.summary,r=bench.random.summary
  value('mean',g.mean.toFixed(2))
  $('spark').innerHTML=curve(run.curve,'apples',true)
  $('checkpoint').innerHTML=`<span>Python · ${fmt(run.best)} games</span><span>200 test games</span>`
  $('scores').innerHTML='<table><tr><th>Metric</th><th>Random</th><th>Trained</th></tr>'+[['Mean apples','mean'],['Median apples','median'],['Mean moves','steps'],['Best game','best']].map(([label,k])=>`<tr><th>${label}</th><td>${num(r[k])}</td><td>${num(g[k])}</td></tr>`).join('')+'</table>'
  value('limits',`The trained snake hit its body ${g.endings.body} times and the wall ${g.endings.wall} times. ${g.endings.limit} games reached the move limit. It only sees immediate danger.`)
  const e=run.example
  $('formula').innerHTML=`Game ${fmt(e.game)} · Move ${e.step} · Row ${e.state} · ${actions[e.action]}<b>Target = ${e.reward} + 0.9 × ${num(e.future)} ≈ ${num(e.reward+.9*e.future)}</b><b>${num(e.before)} + 0.2 × (${num(e.reward+.9*e.future)} − ${num(e.before)}) ≈ ${num(e.after)}</b>`
  $('status').hidden=true
  reset()
  listen()
  route()
  if(view==='arena'&&!reduced.matches)start()
}
init().catch(err=>{
  $('status').hidden=false
  $('status').innerHTML='The learning run could not load. <button class="text" id="retry">Try again</button>'
  $('retry').onclick=()=>location.reload()
  console.error(err)
})
