import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Snake,greedy,train} from './engine.mjs'

const load = name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const run=load('run.json'), results=load('benchmark.json')
const q=run.snapshots.find(p=>p.game===run.best).q

test('browser matches all 200 Python game outcomes',()=>{
  for(const [seed,score,steps,end] of results.greedy.games){
    const e=new Snake(seed)
    while(!e.end)e.step(greedy(q[e.state()]))
    assert.deepEqual([e.score,e.steps,e.end],[score,steps,end])
  }
})
test('recorded update and game log agree',()=>{
  const {before,reward,future,after}=run.example
  assert.equal(before+.2*(reward+.9*future-before),after)
  assert.equal(run.visits.flat().reduce((s,n)=>s+n),readFileSync(new URL('../model/episodes.csv',import.meta.url),'utf8').trim().split('\n').slice(1).reduce((s,row)=>s+Number(row.split(',')[4]),0))
})
test('session training learns, with no edits to the published table',()=>{
  const copy=JSON.stringify(q)
  const history=[...train()]
  assert.ok(history.at(-1).apples>history[0].apples)
  assert.equal(history.at(-1).game,5750)
  assert.equal(JSON.stringify(q),copy)
})
