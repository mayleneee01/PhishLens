const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const html = fs.readFileSync('demo.html','utf8')
const script = html.split('<script>')[1].split('</script>')[0]
const element = () => ({
  children:[],style:{setProperty(){}}, append(...nodes){this.children.push(...nodes)}, click(){this.clicked=true},
  replaceChildren(...items){this.children=items}
})
const ids = Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],element()]))
let anchor
const ctx = { document:{getElementById:id=>ids[id],createElement:tag=>tag==='a'?(anchor=element()):element(),createTextNode:String},
  window:{}, Option:class {},URL,Blob,setTimeout:fn=>fn() }
vm.runInNewContext(script,ctx)
assert.equal(ids.score.textContent,70)
assert.equal(ids.actions.hidden,true)
ctx.fetch=async()=>({ok:true,json:async()=>ctx.window.snapshot.data})
const live={...ctx,window:{}}; vm.runInNewContext(fs.readFileSync('frontend/app.js','utf8'),live)
;(async()=>{
  for(let i=0;i<6;i++) await live.load({name:i+'.eml',size:100})
  assert.equal(ids.recent.children.length,5)
  ids.branches.children[2].onclick()
  assert.ok(ids.edges.children[0].textContent.includes('help.example.net'))
  ids.filter.value='received:'
  ids.filter.oninput()
  assert.ok(!ids.headers.textContent.includes('Subject:'))
  assert.ok(ids.headers.textContent.includes('Received:'))
  ids.save.onclick()
  assert.ok(anchor.clicked)
  assert.equal(anchor.download,'phishlens-report.json')
  ids.clear.onclick()
  assert.equal(ids.recent.children.length,0)
  assert.equal(ids.subject.textContent,'')
  await live.load({name:'bad.txt',size:1})
  assert.match(ids.status.textContent,/Choose/)
  console.log('Dashboard simulation passed')
})().catch(e=>{console.error(e);process.exitCode=1})
