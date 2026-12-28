const el = id => document.getElementById(id)
const put = (id, value) => el(id).textContent = value
let report
function rows(id, entries) {
  el(id).replaceChildren()
  for (const [title, value, tone] of entries) {
    const row = document.createElement('div')
    row.className = 'row'
    const tag = document.createElement('span')
    tag.textContent = value
    tag.className = tone || ''
    row.append(document.createTextNode(title), tag)
    el(id).append(row)
  }
  if (!entries.length) put(id, 'None found')
}
function render(data, name) {
  report = data
  const score = data.score
  const band = score >= 60 ? 2 : score >= 25 ? 1 : 0
  el('report').style.setProperty('--tone', ['#55e2b1','#ffbf63','#ff826f'][band])
  el('report').style.setProperty('--arc', score + '%')
  put('status', name)
  put('score',score)
  put('level',['LOW','MODERATE','HIGH'][band] + ' RISK')
  put('subject',data.subject || '(No subject)')
  put('sender','From · ' + (data.from.join(', ') || 'Unknown'))
  put('reply','Reply-To · ' + (data.reply_to.join(', ') || 'Not specified'))
  rows('checks', Object.entries(data.checks).map(([k,v])=>[k.toUpperCase(),v.toUpperCase(),v]))
  rows('findings',data.findings.map(f=>[f.reason,'+'+f.points]))
  rows('route',data.hops.map((h,i)=>[h,'#'+(i+1)]))
  rows('items',[...data.urls.map(u=>[u,'URL']),...data.attachments.map(a=>[a,'FILE'])])
  el('report').hidden=false
}
let request = 0
const recent = []
el("recent").onchange = () => {
  ++request
  const item = recent[Number(el("recent").value)]
  if(item) render(item.data,item.name)
}
el("clear").onclick = () => {
  ++request
  recent.length = 0
  report = null
  el("recent").replaceChildren()
  el("history").hidden = el("report").hidden = true
  for(const id of ["score","level","subject","sender","reply","checks","findings","route","items"]) put(id,"")
  put("status","Session cleared. Open an email or load the sample.")
}
async function load(file) {
  const current = ++request
  el('report').hidden=true
  put('status','Analyzing…')
  try {
    if(file && (!/\.eml$/i.test(file.name) || !file.size || file.size>5242880))
      throw Error('Choose a non-empty .eml file up to 5 MiB.')
    const response = file ? await fetch('/analyze',{method:'POST',headers:{'Content-Type':'message/rfc822'},body:file}) : await fetch('/sample')
    if(!response.ok) throw Error('Unable to read this message. Check the email format.')
    const result = await response.json()
    if(current!==request) return
    const name = file ? file.name : "Sample · demo.eml"
    recent.unshift({name,data:result})
    recent.splice(5)
    el("recent").replaceChildren(...recent.map((item,i)=>new Option(item.name+" · "+item.data.score+"/100",String(i))))
    el("history").hidden=false
    render(result,name)
  } catch(error) {
    if(current===request) put('status',error.message)
  }
}
el('upload').onclick=()=>el('file').click()
el('file').onchange=e=>{
  const file=e.target.files[0]
  if(file) load(file)
  e.target.value=''
}
el('demo').onclick=()=>load()
el('print').onclick=()=>window.print()
el('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  link.download='phishlens-report.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
if(window.snapshot){
  el('actions').hidden=true
  render(window.snapshot.data,window.snapshot.name)
} else load()
