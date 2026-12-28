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
function block(parent, tag, content) {
  const node = document.createElement(tag)
  node.textContent = content
  parent.append(node)
  return node
}

function headers(query='') {
  if(!report) return
  const raw = report.headers.map(([key,value])=>key+': '+value)
  put('headers',raw.filter(line=>line.toLowerCase().includes(query.toLowerCase())).join('\n') || 'No matching headers')
}

function evidence(data) {
  put('preview',data.preview || 'No readable text body')
  el('filter').value=''
  headers()
  const list=el('findings')
  list.replaceChildren()
  for(const f of data.findings) {
    const entry=block(list,'section','')
    block(entry,'b','+'+f.points+'  ·  '+f.reason)
    block(entry,'small',f.severity+' severity  /  Confidence: '+f.confidence)
    block(entry,'code',f.evidence)
    block(entry,'p',f.recommendation)
  }
  if(!data.findings.length) put('findings','No rules matched. Review manually.')
  const items=el('items')
  items.replaceChildren()
  for(const url of data.urls) block(items,'code',url)
  for(const file of data.files) {
    const entry=block(items,'section','')
    block(entry,'b',file.name)
    block(entry,'small',file.mime+' · '+(file.size===null?'Nested content':file.size+' bytes'))
    block(entry,'code','SHA-256  '+(file.sha256 || 'Unavailable'))
  }
  if(!data.files.length && !data.urls.length) put('items','No links or attachments')
  const groups=[
    ['Sender',data.from],['Reply-To',data.reply_to],
    ['Hosts',Object.entries(data.links).map(([url,host])=>host+' → '+url)],
    ['Files',data.files.map(f=>f.name+' → '+(f.sha256 || 'No digest'))]
  ]
  const branches=el('branches')
  branches.replaceChildren()
  for(const [title,values] of groups){
    const button=block(branches,'button',title+' · '+values.length)
    button.onclick=()=>{
      for(const child of branches.children) child.className=''
      button.className='selected'
      el('edges').replaceChildren()
      for(const value of values) block(el('edges'),'code',value)
      if(!values.length) put('edges','None found')
    }
    if(title==='Sender') button.onclick()
  }
}
el('filter').oninput=()=>headers(el('filter').value)
el('theme').onclick=()=>{
  const light=document.body.classList.toggle('light')
  put('theme',light?'Dark mode':'Light mode')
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
  rows('route',data.hops.map((h,i)=>[h,'#'+(i+1)]))
  evidence(data)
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
  el("filter").value=""
  el("recent").replaceChildren()
  el("history").hidden = el("report").hidden = true
  for(const id of ["score","level","subject","sender","reply","checks","findings","route","items","headers","edges","branches","preview"]) put(id,"")
  put("status","Session cleared. Open an email or load the sample.")
}
async function load(file) {
  const current = ++request
  el('report').hidden=true
  put('status','Analyzing…')
  try {
    if(file && (!/\.eml$/i.test(file.name) || !file.size || file.size>5242880))
      throw Error('Choose a non-empty .eml file up to 5 MiB.')
    let result
    if(typeof inspectFile==='function'){
      result=file ? await inspectFile(file) : window.snapshot.data
    } else {
      const response = file ? await fetch('/analyze',{method:'POST',headers:{'Content-Type':'message/rfc822'},body:file}) : await fetch('/sample')
      if(!response.ok) throw Error('Unable to read this message. Check the email format.')
      result = await response.json()
    }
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
window.onbeforeprint=()=>{if(report) headers()}
el('print').onclick=()=>{
  headers()
  window.print()
}
window.onafterprint=()=>{if(report) headers(el('filter').value)}
el('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  link.download='phishlens-report.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
if(typeof inspectFile==='function'){
  const drop=el('drop')
  drop.hidden=false
  drop.onclick=el('upload').onclick
  drop.ondragover=e=>{ e.preventDefault(); drop.className='over' }
  drop.ondragleave=()=>{ drop.className='' }
  drop.ondrop=e=>{
    e.preventDefault()
    drop.className=''
    const files=e.dataTransfer.files
    if(files.length===1) return load(files[0])
    else { ++request; el('report').hidden=true; put('status','Drop one .eml at a time.') }
  }
  load()
} else if(window.snapshot){
  el('actions').hidden=true
  render(window.snapshot.data,window.snapshot.name)
} else load()
