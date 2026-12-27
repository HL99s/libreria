'use strict'
// Repository privato con i dati. La chiave deve avere accesso solo a questo.
const API='https://api.github.com/repos/HL99s/libreria-dati', FILE=API+'/contents/collezione.json'
const $=id=>document.getElementById(id)

// ---- dati ----
// serie[id] = {titolo, altri (altri titoli, per la ricerca), editore, aggiunta (AAAA-MM-GG), cop, copOr, usciti, prossima, conclusa, segui, eliminata, t, vol, ed, cerca}
//  vol   {numero: [0/1, t]}               volumi in edizione regular
//  ed    {"numero|etichetta": [0/1, t]}   altre edizioni; senza numero sono gli extra (fanbook, artbook...)
//  cerca {"numero|etichetta": [0/1, t]}   edizioni da comprare
// cop = nome del file in copertine/ nel repository dei dati; copOr = copertina dell'edizione originale, da sostituire
// segui = la sto completando: i volumi mancanti vanno da soli in "Da comprare"
// t = momento della modifica: serve a unire le modifiche fatte su dispositivi diversi.
let dati=leggi()
let vista='collezione', aperta=null, inModifica=null

function leggi(){try{const d=JSON.parse(localStorage.getItem('manga'));if(d&&d.serie)return d}catch{}return{versione:1,serie:{}}}
function salvaLocale(){localStorage.setItem('manga',JSON.stringify(dati))}
const dopo=t=>Math.max(Date.now(),(t||0)+1)
const oggi=()=>new Date().toLocaleDateString('sv')
const MAPPE=['vol','ed','cerca'],REG='Regular'
const attive=m=>Object.keys(m||{}).filter(k=>m[k][0])
const dividi=k=>{const i=k.indexOf('|');return[k.slice(0,i),k.slice(i+1)]}
const etichette=(m,n)=>attive(m).map(dividi).filter(([x])=>x===String(n)).map(([,e])=>e).sort((a,b)=>(b===REG)-(a===REG)||a.localeCompare(b,'it'))
const regolari=s=>attive(s.vol).map(Number).sort((a,b)=>a-b)
const edizioni=(s,n)=>[...(s.vol[n]&&s.vol[n][0]?[REG]:[]),...etichette(s.ed,n)]
// volumi posseduti in qualsiasi edizione
const possedute=s=>[...new Set([...regolari(s),...attive(s.ed).map(k=>+dividi(k)[0]).filter(Boolean)])].sort((a,b)=>a-b)
// il prossimo volume conta come uscito quando arriva la sua data
const usciti=s=>Math.max(s.usciti+(s.prossima&&s.prossima<=oggi()?1:0),0,...possedute(s))
const mancanti=s=>{const p=new Set(possedute(s)),m=[];for(let n=1;n<=usciti(s);n++)if(!p.has(n))m.push(n);return m}
// [numero, etichetta] da comprare: quelli scelti a mano e, se la serie e' seguita, i mancanti
function daComprare(s){
 const l=attive(s.cerca).map(dividi).map(([n,e])=>[+n,e])
 if(s.segui)for(const n of mancanti(s))if(!l.some(x=>x[0]===n))l.push([n,REG])
 return l.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1],'it'))}
const elenco=()=>Object.entries(dati.serie).filter(([,s])=>!s.eliminata).sort((a,b)=>a[1].titolo.localeCompare(b[1].titolo,'it',{numeric:true}))

// JSON con chiavi ordinate: due copie uguali danno lo stesso testo
function testo(x,r=''){
 if(Array.isArray(x)||x===null||typeof x!=='object')return JSON.stringify(x)
 const k=Object.keys(x).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})),d=r+' '
 return k.length?'{\n'+k.map(i=>d+JSON.stringify(i)+': '+testo(x[i],d)).join(',\n')+'\n'+r+'}':'{}'}
const vince=(a,b)=>a.t!==b.t?a.t>b.t:testo(a)>=testo(b)
function unisci(a,b){
 const serie={}
 for(const id of new Set([...Object.keys(a.serie),...Object.keys(b.serie)])){
  const x=a.serie[id],y=b.serie[id]
  if(!x||!y){serie[id]=x||y;continue}
  const mx={...x},my={...y},uniti={}
  for(const m of MAPPE){
   const a=x[m]||{},u={...y[m]};delete mx[m];delete my[m]
   for(const n in a)if(!u[n]||a[n][1]>u[n][1]||(a[n][1]===u[n][1]&&a[n][0]>u[n][0]))u[n]=a[n]
   if(m==='vol'||Object.keys(u).length)uniti[m]=u}
  serie[id]={...(vince(mx,my)?mx:my),...uniti}}
 return{versione:1,serie}}

function metti(s,mappa,k,si){
 const m=s[mappa]||(s[mappa]={}),v=m[k]
 if(!!(v&&v[0])!==!!si)m[k]=[si?1:0,dopo(v&&v[1])]}
const possiedi=(s,n,e,si)=>e===REG?metti(s,'vol',n,si):metti(s,'ed',n+'|'+e,si)
function comprato(id,n,e){
 const s=dati.serie[id],scelto=attive(s.cerca).includes(n+'|'+e)
 possiedi(s,n,e,true);metti(s,'cerca',n+'|'+e,false);cambiato()
 avviso(s.titolo+' '+n+(e===REG?'':' '+e)+' comprato',()=>{const x=dati.serie[id];possiedi(x,n,e,false);if(scelto)metti(x,'cerca',n+'|'+e,true);cambiato()})}
// "variant, box" -> ['Variant','Box']: iniziale maiuscola, niente doppioni
function daElenco(t){const v=new Map;for(let e of t.split(',')){e=e.replace(/\|/g,' ').replace(/\s+/g,' ').trim();if(e){e=e[0].toUpperCase()+e.slice(1);if(!v.has(norm(e)))v.set(norm(e),e)}}return[...v.values()]}
function cambiato(){localStorage.setItem('daInviare','1');salvaLocale();disegna();programma()}

// "1-3, 7" <-> [1,2,3,7]
function daTesto(t){
 const v=new Set
 for(const p of t.replace(/\s*[-–]\s*/g,'-').split(/[,;\s]+/).filter(Boolean)){
  const m=p.match(/^(\d{1,3})(?:-(\d{1,3}))?$/),a=m&&+m[1],b=m&&+(m[2]||m[1])
  if(!m||a<1||b<a)return null
  for(let n=a;n<=b;n++)v.add(n)}
 return v}
function inTesto(v){
 const r=[];for(const n of v){const u=r[r.length-1];if(u&&u[1]===n-1)u[1]=n;else r.push([n,n])}
 return r.map(([a,b])=>a===b?a:a+'-'+b).join(', ')}

// ---- sincronizzazione ----
const chiave=()=>localStorage.getItem('chiave')
let timer,inCorso=false,ancora=false
function stato(t){$('stato').textContent=t}
function programma(){if(!chiave())return stato('Solo qui · Collega');stato('Da inviare…');clearTimeout(timer);timer=setTimeout(sincronizza,2500)}
class Errore extends Error{}
async function chiama(url,opz={},k=chiave()){
 let r
 try{r=await fetch(url,{...opz,cache:'no-store',headers:{Authorization:'Bearer '+k,Accept:'application/vnd.github+json'}})}
 catch{throw new Errore('Senza rete')}
 if(r.status===401)throw new Errore('Chiave non valida o scaduta')
 if(r.status===403||r.status===429)throw new Errore(r.headers.get('x-ratelimit-remaining')==='0'?'Troppe richieste, riprova più tardi':'La chiave non ha il permesso di scrittura')
 return r}
const codifica=t=>{let s='';for(const b of new TextEncoder().encode(t))s+=String.fromCharCode(b);return btoa(s)}
const decodifica=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0)))

async function sincronizza(){
 if(!chiave())return
 if(inCorso){ancora=true;return}
 inCorso=true;clearTimeout(timer);stato('Sincronizzo…')
 try{
  for(let prova=0;;prova++){
   const r=await chiama(FILE)
   let sha,remoto={serie:{}}
   if(r.ok){const f=await r.json();sha=f.sha
    try{remoto=JSON.parse(decodifica(f.content));if(!remoto.serie)throw 0}catch{throw new Errore('File dei dati illeggibile')}}
   else if(r.status!==404)throw new Errore('GitHub non risponde ('+r.status+')')
   const prima=testo(dati);dati=unisci(dati,remoto)
   const mio=testo(dati);if(mio!==prima){salvaLocale();disegna()}
   if(sha&&mio===testo({versione:1,serie:remoto.serie})){fatto(mio);break}
   const w=await chiama(FILE,{method:'PUT',body:JSON.stringify({message:'Aggiorna collezione',content:codifica(mio+'\n'),...(sha&&{sha})})})
   if(w.ok){fatto(mio);break}
   if(w.status===404)throw new Errore('La chiave non vede il repository dei dati')
   // un altro dispositivo ha scritto nel frattempo: si rilegge e si riprova
   if((w.status===409||w.status===422)&&prova<4){await new Promise(f=>setTimeout(f,300*(prova+1)));continue}
   throw new Errore('Invio non riuscito ('+w.status+')')}
 }catch(e){
  stato((e instanceof Errore?e.message:'Errore imprevisto')+(localStorage.getItem('daInviare')?' · da inviare':''))
  if(!(e instanceof Errore))console.error(e)}
 inCorso=false
 if(ancora){ancora=false;programma()}}
function fatto(inviato){if(testo(dati)===inviato){localStorage.removeItem('daInviare');stato('Sincronizzato')}else ancora=true}

$('fChiave').addEventListener('submit',async e=>{
 e.preventDefault();const k=$('chiave').value.trim(),b=e.submitter;$('erroreChiave').textContent=''
 if(b)b.disabled=true
 try{
  if(!/^[\w-]+$/.test(k))throw new Errore('La chiave contiene caratteri non validi')
  const r=await chiama(API,{},k)
  if(r.status===404)throw new Errore('La chiave non vede il repository libreria-dati: controlla di averlo selezionato')
  if(!r.ok)throw new Errore('GitHub non risponde ('+r.status+')')
  localStorage.setItem('chiave',k);$('chiave').value='';avvia()
 }catch(x){$('erroreChiave').textContent=x.message}
 if(b)b.disabled=false})
$('soloQui').addEventListener('click',()=>{localStorage.setItem('soloQui','1');avvia()})
$('sync').addEventListener('click',()=>{
 if(!chiave()||/^Chiave|^La chiave/.test($('stato').textContent)){$('app').hidden=true;$('accesso').hidden=false;$('chiave').focus()}
 else sincronizza()})
addEventListener('online',sincronizza)
document.addEventListener('visibilitychange',()=>{if(!document.hidden||localStorage.getItem('daInviare'))sincronizza()})

// ---- copertine ----
// Stanno nel repository privato e se ne tiene una copia sul dispositivo. Un file non cambia mai: una copertina nuova ha un nome nuovo.
const immagini=new Map,inArrivo=new Set
const depCopertine=()=>caches.open('copertine')
const urlCopertina=nome=>API+'/contents/copertine/'+nome
function mostraCopertina(nome,blob){
 immagini.set(nome,URL.createObjectURL(blob))
 for(const n of document.querySelectorAll('[data-cop]'))if(n.dataset.cop===nome)n.replaceChildren(el('img',{src:immagini.get(nome),alt:''}))
 const s=inModifica&&dati.serie[inModifica];if(s&&s.cop===nome&&nuovaCopertina===null&&$('scheda').open)anteprima(s)}
async function prendiCopertina(nome){
 const dep=await depCopertine(),k='copertina/'+nome
 let r=await dep.match(k)
 if(!r){
  if(!chiave())return
  r=await fetch(urlCopertina(nome),{headers:{Authorization:'Bearer '+chiave(),Accept:'application/vnd.github.raw+json'}})
  if(!r.ok)return
  const b=await r.blob();r=new Response(b,{headers:{'Content-Type':'image/jpeg'}});await dep.put(k,r.clone())}
 mostraCopertina(nome,new Blob([await r.arrayBuffer()],{type:'image/jpeg'}))}
// scarica quelle che mancano, quattro alla volta
async function caricaCopertine(){
 const coda=elenco().map(([,s])=>s.cop).filter(n=>n&&!immagini.has(n)&&!inArrivo.has(n));coda.forEach(n=>inArrivo.add(n))
 await Promise.all([0,1,2,3].map(async()=>{for(let n;n=coda.shift();){try{await prendiCopertina(n)}catch{}inArrivo.delete(n)}}))}
function copertina(s){
 const src=s.cop&&immagini.get(s.cop)
 return el('span',{class:'cop','data-cop':s.cop||null,'aria-hidden':'true'},src?el('img',{src,alt:''}):s.titolo[0])}
// riduce la foto scelta a 400 pixel di larghezza
async function riduci(file){
 const b=await createImageBitmap(file),l=Math.min(400,b.width),c=el('canvas',{width:l,height:Math.round(b.height*l/b.width)})
 c.getContext('2d').drawImage(b,0,0,c.width,c.height)
 return new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no(new Error('immagine')),'image/jpeg',.85))}
async function inviaCopertina(id,blob){
 const nome=id+'-'+Date.now().toString(36)+'.jpg';let t='';for(const b of new Uint8Array(await blob.arrayBuffer()))t+=String.fromCharCode(b)
 const r=await chiama(urlCopertina(nome),{method:'PUT',body:JSON.stringify({message:'Aggiunge una copertina',content:btoa(t)})})
 if(!r.ok)throw new Errore('Copertina non inviata ('+r.status+')')
 await(await depCopertine()).put('copertina/'+nome,new Response(blob,{headers:{'Content-Type':'image/jpeg'}}));mostraCopertina(nome,blob);return nome}

// ---- schermate ----
function el(tag,attr={},...figli){
 const n=document.createElement(tag)
 for(const k in attr){const v=attr[k];if(k==='click')n.addEventListener('click',v);else if(v!=null)n.setAttribute(k,v)}
 n.append(...figli.filter(f=>f!=null));return n}
const data=d=>new Date(d+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

// ---- ricerca, filtri e ordine ----
const novel=s=>/\bnovel\b/i.test(s.titolo)
const completa=s=>!!s.conclusa&&usciti(s)>0&&!mancanti(s).length
const haSpeciali=s=>attive(s.ed).some(k=>k[0]!=='|')
const FILTRI={complete:['Complete',completa],speciali:['Con speciali',haSpeciali],uno:['Un solo volume',s=>possedute(s).length===1],manga:['Manga',s=>!novel(s)],novel:['Novel',novel]}
const filtri=new Set
const ultima=s=>Math.max(s.t,...MAPPE.flatMap(m=>Object.values(s[m]||{}).map(v=>v[1])))
const ORDINI={titolo:null,volumi:(a,b)=>possedute(b[1]).length-possedute(a[1]).length,recenti:(a,b)=>ultima(b[1])-ultima(a[1]),aggiunta:(a,b)=>(b[1].aggiunta||'').localeCompare(a[1].aggiunta||'')}
let ordine=localStorage.getItem('ordine');if(!(ordine in ORDINI))ordine='titolo'
// ogni parola deve trovarsi nei titoli o nelle edizioni, possedute o da comprare
const parole=()=>norm($('cerca').value).split(/\s+/).filter(Boolean)
const etichetteTutte=s=>[...attive(s.ed),...attive(s.cerca)].map(dividi)
function trovata(s,p){const t=norm([s.titolo,s.altri||'',s.editore||'',...etichetteTutte(s).map(([,e])=>e)].join(' '));return p.every(x=>t.includes(x))}
// edizioni che spiegano perche' la serie e' stata trovata
function trovate(s,p){
 const t=norm([s.titolo,s.altri||'',s.editore||''].join(' ')),resto=p.filter(x=>!t.includes(x));if(!resto.length)return ''
 const l=attive(s.ed).map(dividi).filter(([,e])=>resto.some(x=>norm(e).includes(x))).map(([n,e])=>(n?n+' ':'')+e)
 return l.slice(0,3).join(', ')+(l.length>3?'…':'')}
function strumenti(quante){
 $('strumenti').hidden=vista!=='collezione'||!elenco().length
 $('quante').textContent=quante===1?'1 serie':quante+' serie'
 $('ordine').value=ordine
 $('filtri').replaceChildren(...Object.entries(FILTRI).map(([k,[nome]])=>el('button',{'data-k':'filtro/'+k,'aria-pressed':filtri.has(k),click:()=>{
  if(filtri.has(k))filtri.delete(k);else{filtri.add(k);if(k==='manga')filtri.delete('novel');if(k==='novel')filtri.delete('manga')}
  aperta=null;disegna()}},nome)))}
$('ordine').addEventListener('change',e=>{ordine=e.target.value;localStorage.setItem('ordine',ordine);disegna()})

// ---- riepilogo ----
const GRUPPI=[['Variant',/^variant/],['Limited',/^limited/],['Deluxe',/^deluxe/],['Box',/^(box|cofanetto)/],['Cut price',/^cut price/]]
function riepilogo(){
 const l=elenco().map(x=>x[1]),somma=f=>l.reduce((a,s)=>a+f(s),0),num=n=>n.toLocaleString('it-IT')
 const speciali=l.flatMap(s=>attive(s.ed).map(dividi)).filter(([n])=>n).map(([,e])=>norm(e))
 const regular=somma(s=>regolari(s).length),conta=new Map([[REG,regular],...GRUPPI.map(([g])=>[g,0]),['Altre',0]])
 for(const e of speciali){const g=GRUPPI.find(([,x])=>x.test(e));conta.set(g?g[0]:'Altre',conta.get(g?g[0]:'Altre')+1)}
 const dato=(n,t)=>el('div',{class:'dato'},el('b',{},num(n)),el('span',{},t))
 const barre=(titolo,righe)=>{const max=Math.max(...righe.map(x=>x[1]))
  return el('section',{class:'serie riquadro'},el('h2',{},titolo),el('ul',{class:'barre'},...righe.map(([t,n])=>{
   const i=el('i');i.style.width=n/max*100+'%';return el('li',{},el('span',{},t),el('b',{},num(n)),el('span',{class:'riga-barra','aria-hidden':'true'},i))})))}
 // aggiunte recenti per serie e giorno; se piu' serie hanno lo stesso istante e' un'importazione e non conta
 const istanti=new Map,gruppi=new Map
 const voci=l.flatMap(s=>[...regolari(s).map(n=>[s,n,s.vol[n][1]]),...attive(s.ed).filter(k=>k[0]!=='|').map(k=>[s,+dividi(k)[0],s.ed[k][1]])])
 for(const [s,,t] of voci){if(!istanti.has(t))istanti.set(t,new Set);istanti.get(t).add(s)}
 for(const [s,n,t] of voci){if(istanti.get(t).size>1)continue
  const giorno=new Date(t).toLocaleDateString('sv'),k=giorno+s.titolo,g=gruppi.get(k)||{s,giorno,t:0,n:new Set};g.t=Math.max(g.t,t);g.n.add(n);gruppi.set(k,g)}
 const recenti=[...gruppi.values()].sort((a,b)=>b.t-a.t).slice(0,5)
 const top=l.map(s=>[s.titolo,possedute(s).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,5)
 const editori=new Map;for(const x of l)if(x.editore)editori.set(x.editore,(editori.get(x.editore)||0)+1)
 const edizioniUsate=[...conta].filter(x=>x[1]).sort((a,b)=>(a[0]==='Altre')-(b[0]==='Altre')||b[1]-a[1])
 return[
  el('section',{class:'dati'},dato(l.length,'serie'),dato(somma(s=>possedute(s).length),'volumi diversi'),dato(regular+speciali.length,'copie in tutto'),
   dato(speciali.length,'edizioni speciali'),dato(l.filter(completa).length,'serie complete'),dato(somma(s=>daComprare(s).length),'da comprare')),
  edizioniUsate.length?barre('Copie per edizione',edizioniUsate):null,
  editori.size?barre('Serie per editore',[...editori].sort((a,b)=>b[1]-a[1])):null,
  top.length?barre('Serie con più volumi',top):null,
  recenti.length?el('section',{class:'serie riquadro'},el('h2',{},'Ultimi aggiunti'),el('ul',{class:'recenti'},...recenti.map(g=>
   el('li',{},el('b',{},g.s.titolo+' '+inTesto([...g.n].sort((a,b)=>a-b))),el('small',{},data(g.giorno)))))):null].filter(Boolean)}

function cartaCollezione(id,s,apri,perche){
 const p=possedute(s),m=mancanti(s),u=usciti(s),conta=s.segui||s.usciti>0
 const extra=etichette(s.ed,''),speciali=p.map(n=>[n,edizioni(s,n)]).filter(([,e])=>e.some(x=>x!==REG))
 const cosa=conta&&!m.length&&u?(s.conclusa?'Completa':'In pari'):s.segui?(m.length===1?'Manca il ':'Mancano ')+inTesto(m):p.length?'Ho '+(p.length===1?'il ':'')+inTesto(p):'Nessun volume'
 const note=[cosa,speciali.length&&(speciali.length===1?'1 speciale':speciali.length+' speciali'),extra.length&&(extra.length===1?'1 extra':extra.length+' extra'),perche&&'trovata per: '+perche].filter(Boolean).join(' · ')
 let barra=null
 if(conta){const i=el('i');i.style.width=(u?p.length/u*100:0)+'%';barra=el('span',{class:'barra'},i)}
 const numeri=s.segui?Array.from({length:u},(_,i)=>i+1):p
 return el('article',{class:'serie'},
  el('button',{class:'testa con-cop','data-k':id,'aria-expanded':apri,click:()=>{aperta=apri?'':id;disegna()}},
   copertina(s),el('b',{},s.titolo),el('span',{},conta?p.length+'/'+u:String(p.length)),el('small',{},note),barra),
  apri&&(s.editore||s.aggiunta)?el('p',{class:'dettagli'},[s.editore,s.aggiunta&&'in libreria dal '+data(s.aggiunta)].filter(Boolean).join(' · ')):null,
  apri?el('div',{class:'volumi'},...numeri.map(n=>{const e=edizioni(s,n),sp=e.some(x=>x!==REG)
   return el('button',{'data-k':id+'/'+n,class:!e.length?null:sp?(e.includes(REG)?'ho speciale':'ho solo'):'ho','aria-label':'Volume '+n+': '+(e.join(', ')||'mancante'),click:()=>apriVolume(id,n)},String(n))}),
   el('button',{'data-k':id+'/+',class:'altro','aria-label':'Aggiungi un volume',click:()=>apriVolume(id,null)},'+')):null,
  apri&&(speciali.length||extra.length)?el('dl',{},...speciali.flatMap(([n,e])=>[el('dt',{},String(n)),el('dd',{},e.join(', '))]),
   ...(extra.length?[el('dt',{},'Extra'),el('dd',{},extra.join(', '))]:[])):null,
  apri?el('button',{class:'testo modifica',click:()=>modifica(id)},'Modifica serie'):null)}

function disegna(){
 const p=parole(),q=p.length,fuoco=document.activeElement&&document.activeElement.dataset.k
 let l=elenco().filter(([,s])=>trovata(s,p)),carte,vuoto
 if(vista==='collezione'){
  l=l.filter(([,s])=>[...filtri].every(k=>FILTRI[k][1](s)))
  if(ORDINI[ordine])l.sort(ORDINI[ordine])
  // una sola serie trovata: si apre da sola
  carte=l.map(([id,s])=>cartaCollezione(id,s,aperta===id||(!!q&&l.length===1&&aperta!==''),trovate(s,p)))
  vuoto=q||filtri.size?'Nessuna serie trovata'+(filtri.size?' con questi filtri.':'.'):'Nessuna serie. Aggiungi la prima con "+ Serie".'
 }else if(vista==='comprare'){
  carte=l.filter(([,s])=>daComprare(s).length).map(([id,s])=>{const c=daComprare(s)
   return el('article',{class:'serie'},el('div',{class:'testa con-cop'},copertina(s),el('b',{},s.titolo),el('span',{},String(c.length))),
    el('div',{class:'volumi compra'},...c.map(([n,e])=>el('button',{'data-k':id+'/'+n+'/'+e,'aria-label':'Segna comprato: volume '+n+' '+e,click:()=>comprato(id,n,e)},n+(e===REG?'':' '+e)))))})
  vuoto='Niente da comprare. Per aggiungere un volume, aprilo dalla collezione.'
 }else if(vista==='riepilogo'){carte=riepilogo();vuoto=''
 }else{
  carte=l.filter(([,s])=>s.prossima>oggi()).sort((a,b)=>a[1].prossima.localeCompare(b[1].prossima)).map(([id,s])=>
   el('article',{class:'serie'},el('button',{class:'testa','data-k':id,click:()=>modifica(id)},el('b',{},s.titolo+' '+(s.usciti+1)),el('small',{},data(s.prossima)))))
  vuoto='Nessuna uscita in programma. La data si inserisce da "Modifica serie".'}
 document.querySelector('[data-vista=uscite]').hidden=vista!=='uscite'&&!elenco().some(([,s])=>s.prossima>oggi())
 $('cerca').hidden=vista==='riepilogo';strumenti(l.length)
 $('lista').replaceChildren(...(carte.length?carte:[el('p',{class:'vuoto'},vuoto)]))
 for(const b of document.querySelectorAll('nav button'))b.dataset.vista===vista?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')
 if(fuoco){const b=[...document.querySelectorAll('[data-k]')].find(x=>x.dataset.k===fuoco);if(b)b.focus({preventScroll:true})}
 caricaCopertine()}

let timerAvviso
function avviso(t,annulla){
 const a=$('avviso');a.firstElementChild.textContent=t;a.hidden=false
 a.lastElementChild.onclick=()=>{a.hidden=true;annulla()}
 clearTimeout(timerAvviso);timerAvviso=setTimeout(()=>{a.hidden=true},6000)}

document.querySelector('nav').addEventListener('click',e=>{const v=e.target.dataset.vista;if(v){vista=v;disegna();scrollTo(0,0)}})
$('cerca').addEventListener('input',()=>{aperta=null;disegna()})

// ---- aggiungi e modifica ----
let apertura=0 // cambia a ogni apertura della scheda: chi aspettava per quella di prima si ferma
let nuovaCopertina=null // null = invariata, false = tolta, altrimenti l'immagine scelta
function anteprima(s){
 const src=nuovaCopertina?URL.createObjectURL(nuovaCopertina):nuovaCopertina===null&&s&&s.cop&&immagini.get(s.cop)
 $('anteprima').replaceChildren(src?el('img',{src,alt:'Copertina'}):'?')
 $('togliCopertina').hidden=!src
 $('notaCopertina').textContent=!chiave()?'Per cambiarla collega GitHub.':nuovaCopertina===null&&s&&s.cop&&s.copOr?'È quella dell\'edizione originale: puoi sostituirla con una foto.':''
 $('scegliCopertina').hidden=!chiave()}
$('file').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 const mia=apertura;let b=null;$('salva').disabled=true
 try{b=await riduci(f)}catch{}
 if(mia!==apertura)return
 $('salva').disabled=false;$('erroreSerie').textContent=b?'':'Non riesco a leggere questa immagine.'
 if(b)nuovaCopertina=b
 anteprima(inModifica&&dati.serie[inModifica])})
$('togliCopertina').addEventListener('click',()=>{nuovaCopertina=false;anteprima(null)})
function modifica(id){
 inModifica=id;const s=id&&dati.serie[id],passata=s&&s.prossima&&s.prossima<=oggi()
 $('titoloScheda').textContent=s?'Modifica serie':'Nuova serie'
 $('titolo').value=s?s.titolo:$('cerca').value.trim()
 $('altri').value=s&&s.altri||''
 $('editore').value=s&&s.editore||'';$('aggiunta').value=s?s.aggiunta||'':oggi()
 $('editori').replaceChildren(...[...new Set(elenco().map(([,x])=>x.editore).filter(Boolean))].sort().map(value=>el('option',{value})))
 apertura++;$('salva').disabled=false;$('salva').textContent='Salva'
 nuovaCopertina=null;anteprima(s)
 $('usciti').value=s&&(s.usciti||passata)?usciti(s):''
 $('posseduti').value=s?inTesto(regolari(s)):''
 $('extra').value=s?etichette(s.ed,'').join(', '):''
 $('prossima').value=s&&!passata?s.prossima||'':''
 $('conclusa').checked=!!(s&&s.conclusa);$('segui').checked=!!(s&&s.segui)
 $('elimina').hidden=!s;$('erroreSerie').textContent='';$('scheda').showModal()}
$('nuova').addEventListener('click',()=>modifica(null))
$('annulla').addEventListener('click',()=>$('scheda').close())
$('fSerie').addEventListener('submit',async e=>{
 e.preventDefault()
 if($('salva').disabled)return
 const titolo=$('titolo').value.trim(),poss=daTesto($('posseduti').value),err=t=>{$('erroreSerie').textContent=t}
 if(!titolo)return err('Scrivi il titolo.')
 if(!poss)return err('Scrivi i volumi così: 1-12, 14')
 if(elenco().some(([id,s])=>id!==inModifica&&norm(s.titolo)===norm(titolo)))return err('Questa serie c\'è già.')
 const id=inModifica||Date.now().toString(36)+Math.random().toString(36).slice(2,6)
 let cop
 if(nuovaCopertina){
  const mia=apertura;$('salva').disabled=true;$('salva').textContent='Invio…'
  try{cop=await inviaCopertina(id,nuovaCopertina)}catch(x){if(mia===apertura)err((x instanceof Errore?x.message:'Copertina non inviata')+'. Riprova, oppure annulla.')}
  if(mia!==apertura)return
  $('salva').disabled=false;$('salva').textContent='Salva'
  if(!cop||!$('scheda').open)return}
 const v=dati.serie[id]||{vol:{}},n=+$('usciti').value
 const x={...v,titolo,altri:$('altri').value.trim(),editore:$('editore').value.trim(),aggiunta:$('aggiunta').value,usciti:n?Math.max(n,...poss):0,prossima:$('prossima').value,conclusa:$('conclusa').checked,segui:$('segui').checked,eliminata:false,t:dopo(v.t)}
 delete x.ferma
 if(nuovaCopertina!==null){delete x.copOr;if(cop)x.cop=cop;else delete x.cop}
 for(const k of new Set([...poss,...regolari(v)]))metti(x,'vol',k,poss.has(k))
 const extra=daElenco($('extra').value)
 for(const e of new Set([...extra,...etichette(v.ed,'')]))metti(x,'ed','|'+e,extra.includes(e))
 dati.serie[id]=x
 $('scheda').close();if(!inModifica){vista='collezione';aperta=id}cambiato()})
$('elimina').addEventListener('click',()=>{
 const id=inModifica,s=dati.serie[id],imposta=v=>{const x=dati.serie[id];x.eliminata=v;x.t=dopo(x.t);cambiato()}
 $('scheda').close();imposta(true);avviso(s.titolo+' eliminata',()=>imposta(false))})

// ---- scheda di un volume ----
let volume=null
function apriVolume(id,n){
 const s=dati.serie[id];volume={id,n}
 $('titoloVolume').textContent=s.titolo+(n?' '+n:'')
 const quando=n?[s.vol[n],...Object.keys(s.ed||{}).filter(k=>dividi(k)[0]===String(n)).map(k=>s.ed[k])].filter(v=>v&&v[0]).map(v=>v[1]):[]
 $('quando').textContent=quando.length?'In libreria dal '+data(new Date(Math.min(...quando)).toLocaleDateString('sv')):''
 $('rigaNumero').hidden=!!n;$('numero').required=!n;$('numero').value=''
 $('ho').value=n?edizioni(s,n).join(', '):REG;$('voglio').value=n?etichette(s.cerca,n).join(', '):''
 scelte();$('schedaVolume').showModal()}
// pulsanti rapidi: aggiungono o tolgono l'etichetta dal campo
function scelte(){for(const d of document.querySelectorAll('.scelte[data-per]')){const c=$(d.dataset.per),v=daElenco(c.value)
 d.replaceChildren(...[REG,'Variant','Limited','Deluxe','Box'].map(e=>el('button',{type:'button','aria-pressed':v.includes(e),click:()=>{const x=daElenco(c.value);c.value=(x.includes(e)?x.filter(y=>y!==e):[...x,e]).join(', ');scelte()}},e)))}}
$('ho').addEventListener('input',scelte);$('voglio').addEventListener('input',scelte)
$('annullaVolume').addEventListener('click',()=>$('schedaVolume').close())
$('fVolume').addEventListener('submit',e=>{
 e.preventDefault()
 const {id}=volume,nuovo=!volume.n,n=volume.n||+$('numero').value,s=dati.serie[id],ho=daElenco($('ho').value),voglio=daElenco($('voglio').value).filter(x=>!ho.includes(x))
 // aggiungendo un volume che c'e' gia' non si toglie nulla
 for(const x of new Set([...ho,...edizioni(s,n)]))if(!nuovo||ho.includes(x))possiedi(s,n,x,ho.includes(x))
 for(const x of new Set([...voglio,...etichette(s.cerca,n)]))if(!nuovo||voglio.includes(x)||ho.includes(x))metti(s,'cerca',n+'|'+x,voglio.includes(x))
 $('schedaVolume').close();cambiato()})

// ---- avvio ----
function avvia(){
 const dentro=chiave()||localStorage.getItem('soloQui')
 $('accesso').hidden=!!dentro;$('app').hidden=!dentro
 if(dentro){disegna();if(chiave())sincronizza();else stato('Solo qui · Collega')}}
avvia()

// ---- nuova versione ----
// sw.js cambia a ogni pubblicazione: la versione nuova si scarica da sola e aspetta che si tocchi "Aggiorna".
if('serviceWorker'in navigator){
 let richiesto=false
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(richiesto)location.reload()})
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
  const pronta=()=>{if(reg.waiting&&navigator.serviceWorker.controller)$('nuovaVersione').hidden=false}
  const segui=()=>{const w=reg.installing;if(w)w.addEventListener('statechange',pronta)}
  pronta();segui();reg.addEventListener('updatefound',segui)
  $('aggiorna').addEventListener('click',()=>{richiesto=true;if(reg.waiting)reg.waiting.postMessage('aggiorna');else location.reload()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})})
 }).catch(()=>{})}
