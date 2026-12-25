export const N = 12, LIMIT = 600
export const actions = ['Left', 'Straight', 'Right']
export const dirs = [[0,-1],[1,0],[0,1],[-1,0]]
export const greedy = row => row.indexOf(Math.max(...row))
export const fresh = () => Array.from({length:72}, () => [0,0,0])

export class Snake {
  constructor(seed) {
    this.seed = seed
    this.body = [[6,6],[5,6],[4,6],[3,6]]
    this.heading = 1
    this.steps = this.score = 0
    this.end = ''
    this.apple = this.spawn()
  }
  spawn() {
    this.seed = (Math.imul(1664525,this.seed) + 1013904223) >>> 0
    let k = Math.floor(this.seed * (N*N-this.body.length) / 4294967296)
    for (const i of this.body.map(([x,y]) => y*N+x).sort((a,b)=>a-b)) {
      if (i <= k) k++
    }
    return [k%N,Math.floor(k/N)]
  }
  target(action) {
    const [dx,dy] = dirs[(this.heading+action+3)%4]
    return [this.body[0][0]+dx,this.body[0][1]+dy]
  }
  collision([x,y]) {
    if (x<0 || x>=N || y<0 || y>=N) return 'wall'
    for(let i=0;i<this.body.length-1;i++) {
      if (this.body[i][0]===x && this.body[i][1]===y) return 'body'
    }
    return ''
  }
  state() {
    const [u,v] = dirs[this.heading]
    const dx = this.apple[0]-this.body[0][0], dy = this.apple[1]-this.body[0][1]
    const mask = actions.reduce((m,_,a) => 2*m + Number(!!this.collision(this.target(a))),0)
    return mask*9+(Math.sign(dy*u-dx*v)+1)*3+1+Math.sign(dx*u+dy*v)
  }
  step(action) {
    if (this.end || ![0,1,2].includes(action)) throw Error('Invalid move')
    const pos = this.target(action)
    this.steps++
    this.end = this.collision(pos)
    if (this.end) return -10
    this.heading = (this.heading+action+3)%4
    this.body.unshift(pos)
    const ate = pos[0]===this.apple[0] && pos[1]===this.apple[1]
    if (ate) {
      this.score++
      this.apple = this.body.length === N*N ? null : this.spawn()
    } else this.body.pop()
    if (!this.apple) this.end = 'full'
    else if (this.steps>=LIMIT) this.end='limit'
    return ate ? 10 : 0
  }
}

// A separate, repeatable browser experiment. The reference run uses NumPy's PCG64.
export function* train() {
  const q = fresh()
  let seed = 42
  const random = () => ((seed = (Math.imul(seed,1103515245)+12345) >>> 0) / 4294967296)
  const scores = [], lengths = []
  const rolling = a => a.slice(-100).reduce((s,n)=>s+n,0)/100
  for (let game=1; game<=5750; game++) {
    const env = new Snake((42+Math.imul(game-1,2654435761))>>>0)
    const epsilon = Math.max(.01,1-.99*(game-1)/4999)
    let s = env.state()
    while (!env.end) {
      const a = random()<epsilon ? Math.floor(random()*3) : greedy(q[s])
      const reward = env.step(a)
      const next = env.end ? null : env.state()
      q[s][a] += .2*(reward+(env.end ? 0 : .9*Math.max(...q[next]))-q[s][a])
      s = next
    }
    scores.push(env.score)
    lengths.push(env.steps)
    if (game%100===0 || game===5750) yield {q,game,epsilon,apples:rolling(scores),steps:rolling(lengths)}
  }
}
