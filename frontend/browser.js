async function inspectFile(file) {
  const mail = await PhishMIME.default.parse(await file.arrayBuffer())
  const headers = mail.headers.map(h=>[h.originalKey,h.value])
  const values = key => mail.headers.filter(h=>h.key===key).map(h=>h.value)
  if(!headers.length || !mail.headers.some(h=>['from','to','date','subject','message-id','received','mime-version','content-type'].includes(h.key)))
    throw Error('No recognizable email headers. Choose an RFC 822 message.')
  const from = values('from'), reply_to = values('reply-to')
  const domain = address => (address?.address || '').split('@')[1]?.toLowerCase() || ''
  const sender = domain(mail.from), reply = domain(mail.replyTo?.[0])
  const auth = values('authentication-results')[0] || ''
  const checks = {}, findings = [], files = [], mismatches = []
  function flag(points,reason,evidence,recommendation,confidence='High'){
    if(evidence) findings.push({points,reason,evidence,recommendation,confidence,severity:points>=20?'High':'Medium'})
  }
  if(sender && reply && sender!==reply)
    flag(20,'Replies go to a different domain',sender+' → '+reply,'Confirm the reply address independently.')
  if(from.length>1) flag(20,'Multiple From headers',from.join(' / '),'Inspect all sender fields.')
  for(const [method,weight] of Object.entries({spf:15,dkim:15,dmarc:25})){
    const result=auth.match(new RegExp('\\b'+method+'\\s*=\\s*([a-z]+)','i'))?.[1].toLowerCase() || 'unknown'
    checks[method]=result
    if(['fail','softfail'].includes(result))
      flag(weight,method.toUpperCase()+' reported '+result,auth,'Verify the reporting gateway.','Reported')
  }
  for(const item of mail.attachments){
    const bytes=item.content
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    files.push({name:item.filename || '(unnamed)',mime:item.mimeType,size:bytes.byteLength,
      sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')})
  }
  const attachments=files.map(f=>f.name)
  flag(30,'Potentially executable attachment',attachments.filter(n=>/\.(exe|scr|js|vbs|bat|cmd|ps1|lnk|iso|docm|xlsm)$/i.test(n)).join(', '),'Keep files closed and review their hashes.','Medium')
  const links=Object.create(null)
  const domains=new Set([sender,reply])
  function add(raw,label=''){
    if(!/^https?:\/\//i.test(raw)) return
    let target
    try { target=new URL(raw) } catch { return }
    links[raw]=target.hostname
    domains.add(raw.split('/')[2].split('@').pop().split(':')[0].toLowerCase())
    if(!/^(?:https?:\/\/)?[^\s/]+\.[^\s/]+(?:\/\S*)?$/i.test(label)) return
    try {
      const shown=new URL(label.includes('://')?label:'https://'+label)
      if(shown.hostname!==target.hostname) mismatches.push(shown.hostname+' → '+target.hostname)
    } catch { /* A non-URL label has no comparable hostname. */ }
  }
  for(const match of (mail.text||'').matchAll(/https?:\/\/[^\s<>"']+/gi)) add(match[0])
  const texts=[mail.text?.trim()]
  if(mail.html){
    // Template contents stay inert. Never attach email markup to the document.
    const template=document.createElement('template')
    template.innerHTML=mail.html
    const tree=template.content
    tree.querySelectorAll('script,style,noscript').forEach(n=>n.remove())
    tree.querySelectorAll('a[href]').forEach(n=>add(n.getAttribute('href').trim(),n.textContent.trim()))
    tree.querySelectorAll('br,p,div,li,tr').forEach(n=>n.before('\n'))
    texts.push(tree.textContent.trim())
  }
  const urls=Object.keys(links), hosts=[...new Set(Object.values(links))]
  if(urls.length>2000) throw Error('More than 2,000 links. Use the Python analyzer for this message.')
  flag(10,'Unencrypted HTTP link',urls.filter(u=>/^http:/i.test(u)).join(', '),'Avoid opening unfamiliar links.')
  flag(15,'Numeric or internationalized link host',hosts.filter(h=>h.includes('xn--')||/^[\d.]+$/.test(h)).join(', '),'Confirm the expected host.')
  flag(25,'Link text and destination differ',mismatches.join(', '),'Check for approved redirect services.')
  const mixed=[...domains].filter(d=>d.split('.').some(l=>/[a-z]/.test(l)&&/[аеорсхуіјкмтвαορχ]/.test(l)))
  flag(20,'Possible mixed-script lookalike',mixed.join(', '),'Compare spelling with a verified domain.','Medium')
  return {subject:mail.subject||'',headers,from,reply_to,checks,files,attachments,links,urls,mismatches,
    preview:[...new Set(texts.filter(Boolean))].join('\n\n'),hops:values('received').reverse(),findings,
    score:Math.min(100,findings.reduce((sum,f)=>sum+f.points,0))}
}
