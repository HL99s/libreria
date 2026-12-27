'use strict'
// Repository privato con i dati. La chiave deve avere accesso solo a questo.
const API='https://api.github.com/repos/HL99s/libreria-dati', FILE=API+'/contents/collezione.json'
const $=id=>document.getElementById(id)

// ---- dati ----
// serie[id] = {titolo, usciti, prossima, conclusa, ferma, eliminata, t, vol:{numero:[posseduto 0/1, t]}}
// t = momento della modifica: serve a unire le modifiche fatte su dispositivi diversi.
let dati=leggi()
let vista='collezione', aperta=null, inModifica=null

function leggi(){try{const d=JSON.parse(localStorage.getItem('manga'));if(d&&d.serie)return d}catch{}return{versione:1,serie:{}}}
function salvaLocale(){localStorage.setItem('manga',JSON.stringify(dati))}
const dopo=t=>Math.max(Date.now(),(t||0)+1)
const oggi=()=>new Date().toLocaleDateString('sv')
const ha=(s,n)=>!!(s.vol[n]&&s.vol[n][0])
const possedute=s=>Object.keys(s.vol).filter(n=>s.vol[n][0]).map(Number).sort((a,b)=>a-b)
// il prossimo volume conta come uscito quando arriva la sua data
const usciti=s=>Math.max(s.usciti+(s.prossima&&s.prossima<=oggi()?1:0),0,...possedute(s))
const mancanti=s=>{const m=[];for(let n=1;n<=usciti(s);n++)if(!ha(s,n))m.push(n);return m}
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
  const {vol:vx,...mx}=x,{vol:vy,...my}=y,vol={...vy}
  for(const n in vx)if(!vol[n]||vx[n][1]>vol[n][1]||(vx[n][1]===vol[n][1]&&vx[n][0]>vol[n][0]))vol[n]=vx[n]
  serie[id]={...(vince(mx,my)?mx:my),vol}}
 return{versione:1,serie}}

function segna(id,n,si){const s=dati.serie[id];s.vol[n]=[si?1:0,dopo(s.vol[n]&&s.vol[n][1])];cambiato()}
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

// ---- schermate ----
function el(tag,attr={},...figli){
 const n=document.createElement(tag)
 for(const k in attr){const v=attr[k];if(k==='click')n.addEventListener('click',v);else if(v!=null)n.setAttribute(k,v)}
 n.append(...figli.filter(f=>f!=null));return n}
const data=d=>new Date(d+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

function volumi(id,s,numeri,compra){
 return el('div',{class:'volumi'},...numeri.map(n=>{const si=ha(s,n)
  return el('button',{'data-k':id+'/'+n,'aria-pressed':si,'aria-label':'Volume '+n+(si?', posseduto':', mancante'),
   click:()=>{segna(id,n,!si);if(compra)avviso(s.titolo+' '+n+' comprato',()=>segna(id,n,false))}},String(n))}))}

function cartaCollezione(id,s,apri){
 const p=possedute(s).length,u=usciti(s),m=mancanti(s)
 const note=[m.length?(m.length===1?'Manca il ':'Mancano ')+inTesto(m):u?'Completa':'Nessun volume uscito',s.conclusa&&'conclusa',s.ferma&&'non la compro più'].filter(Boolean).join(' · ')
 const barra=el('i');barra.style.width=(u?p/u*100:0)+'%'
 return el('article',{class:'serie'},
  el('button',{class:'testa','data-k':id,'aria-expanded':apri,click:()=>{aperta=apri?'':id;disegna()}},
   el('b',{},s.titolo),el('span',{},p+'/'+u),el('small',{},note),el('span',{class:'barra'},barra)),
  apri?volumi(id,s,Array.from({length:u},(_,i)=>i+1)):null,
  apri?el('button',{class:'testo modifica',click:()=>modifica(id)},'Modifica serie'):null)}

function disegna(){
 const q=norm($('cerca').value.trim()),fuoco=document.activeElement&&document.activeElement.dataset.k
 let l=elenco().filter(([,s])=>norm(s.titolo).includes(q)),carte,vuoto
 if(vista==='collezione'){
  // una sola serie trovata: si apre da sola
  carte=l.map(([id,s])=>cartaCollezione(id,s,aperta===id||(!!q&&l.length===1&&aperta!=='')))
  vuoto=q?'Nessuna serie trovata.':'Nessuna serie. Aggiungi la prima con "+ Serie".'
 }else if(vista==='comprare'){
  carte=l.filter(([,s])=>!s.ferma&&mancanti(s).length).map(([id,s])=>{const m=mancanti(s)
   return el('article',{class:'serie'},el('div',{class:'testa'},el('b',{},s.titolo),el('span',{},String(m.length))),volumi(id,s,m,true))})
  vuoto='Niente da comprare.'
 }else{
  carte=l.filter(([,s])=>!s.ferma&&s.prossima>oggi()).sort((a,b)=>a[1].prossima.localeCompare(b[1].prossima)).map(([id,s])=>
   el('article',{class:'serie'},el('button',{class:'testa','data-k':id,click:()=>modifica(id)},el('b',{},s.titolo+' '+(s.usciti+1)),el('small',{},data(s.prossima)))))
  vuoto='Nessuna uscita in programma. La data si inserisce da "Modifica serie".'}
 $('lista').replaceChildren(...(carte.length?carte:[el('p',{class:'vuoto'},vuoto)]))
 for(const b of document.querySelectorAll('nav button'))b.dataset.vista===vista?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')
 if(fuoco){const b=[...document.querySelectorAll('[data-k]')].find(x=>x.dataset.k===fuoco);if(b)b.focus({preventScroll:true})}}

let timerAvviso
function avviso(t,annulla){
 const a=$('avviso');a.firstElementChild.textContent=t;a.hidden=false
 a.lastElementChild.onclick=()=>{a.hidden=true;annulla()}
 clearTimeout(timerAvviso);timerAvviso=setTimeout(()=>{a.hidden=true},6000)}

document.querySelector('nav').addEventListener('click',e=>{const v=e.target.dataset.vista;if(v){vista=v;disegna();scrollTo(0,0)}})
$('cerca').addEventListener('input',()=>{aperta=null;disegna()})

// ---- aggiungi e modifica ----
function modifica(id){
 inModifica=id;const s=id&&dati.serie[id],passata=s&&s.prossima&&s.prossima<=oggi()
 $('titoloScheda').textContent=s?'Modifica serie':'Nuova serie'
 $('titolo').value=s?s.titolo:$('cerca').value.trim()
 $('usciti').value=s?usciti(s):''
 $('posseduti').value=s?inTesto(possedute(s)):''
 $('prossima').value=s&&!passata?s.prossima||'':''
 $('conclusa').checked=!!(s&&s.conclusa);$('ferma').checked=!!(s&&s.ferma)
 $('elimina').hidden=!s;$('erroreSerie').textContent='';$('scheda').showModal()}
$('nuova').addEventListener('click',()=>modifica(null))
$('annulla').addEventListener('click',()=>$('scheda').close())
$('fSerie').addEventListener('submit',e=>{
 e.preventDefault()
 const titolo=$('titolo').value.trim(),poss=daTesto($('posseduti').value),err=t=>{$('erroreSerie').textContent=t}
 if(!titolo)return err('Scrivi il titolo.')
 if(!poss)return err('Scrivi i volumi così: 1-12, 14')
 if(elenco().some(([id,s])=>id!==inModifica&&norm(s.titolo)===norm(titolo)))return err('Questa serie c\'è già.')
 const id=inModifica||Date.now().toString(36)+Math.random().toString(36).slice(2,6)
 const v=dati.serie[id]||{vol:{}},vol={...v.vol}
 for(const n of new Set([...poss,...possedute(v)])){const si=poss.has(n);if(si!==ha(v,n))vol[n]=[si?1:0,dopo(vol[n]&&vol[n][1])]}
 dati.serie[id]={titolo,usciti:Math.max(+$('usciti').value,...poss),prossima:$('prossima').value,conclusa:$('conclusa').checked,ferma:$('ferma').checked,eliminata:false,t:dopo(v.t),vol}
 $('scheda').close();if(!inModifica){vista='collezione';aperta=id}cambiato()})
$('elimina').addEventListener('click',()=>{
 const id=inModifica,s=dati.serie[id],imposta=v=>{const x=dati.serie[id];x.eliminata=v;x.t=dopo(x.t);cambiato()}
 $('scheda').close();imposta(true);avviso(s.titolo+' eliminata',()=>imposta(false))})

// ---- avvio ----
function avvia(){
 const dentro=chiave()||localStorage.getItem('soloQui')
 $('accesso').hidden=!!dentro;$('app').hidden=!dentro
 if(dentro){disegna();if(chiave())sincronizza();else stato('Solo qui · Collega')}}
avvia()
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
