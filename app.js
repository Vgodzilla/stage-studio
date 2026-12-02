const $=s=>document.querySelector(s);
let user=null;
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeHttpUrl=value=>{try{const u=new URL(value);return["http:","https:"].includes(u.protocol)?u.href:""}catch{return""}};

if(!window.supabase){
 $("#auth").textContent="Impossible de charger Supabase. Vérifiez votre connexion Internet puis rechargez la page.";
}else if(!window.CONFIG?.SUPABASE_URL||!window.CONFIG?.SUPABASE_ANON_KEY||window.CONFIG.SUPABASE_URL.includes("VOTRE-PROJET")||window.CONFIG.SUPABASE_ANON_KEY.includes("VOTRE_CLE")){
 $("#auth").textContent="Configuration manquante : renseignez l’URL et la clé publique Supabase dans config.js.";
}else{
 const sb=supabase.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_ANON_KEY);
 document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>show(b.dataset.tab));
 function show(t){document.querySelectorAll(".tab").forEach(e=>e.hidden=e.id!==t);document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));if(t==="suivi")loadSuivi()}
 async function init(){
  try{
   const{data,error}=await sb.auth.getSession();
   if(error){$("#auth").textContent="Erreur de connexion à Supabase : "+error.message;return}
   user=data.session?.user||null;
   $("#login").hidden=!!user;$("#app").hidden=!user;
   $("#auth").innerHTML=user?`${esc(user.email)} <button id="out1">Quitter</button>`:"";
   if(user){$("#out1").onclick=async()=>{const{error}=await sb.auth.signOut();if(error){$("#auth").textContent="Erreur de déconnexion : "+error.message;return}location.reload()};loadProfil()}
  }catch(error){$("#auth").textContent="Connexion à Supabase impossible : "+error.message}
 }
 $("#btnLogin").onclick=async()=>{
  const email=$("#email").value.trim();
  if(!email){$("#loginMsg").textContent="Saisissez votre adresse e-mail.";return}
  $("#loginMsg").textContent="Envoi du lien…";
  try{
   const{error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});
   $("#loginMsg").textContent=error?"Erreur : "+error.message:"Lien envoyé, vérifiez votre boîte mail.";
  }catch(error){$("#loginMsg").textContent="Erreur : "+error.message}
 };
 async function loadProfil(){
  const{data,error}=await sb.from("profiles").select("*").eq("user_id",user.id).maybeSingle();
  if(error){$("#pMsg").textContent="Erreur de chargement : "+error.message;return}
  if(data){$("#p_nom").value=data.nom||"";$("#p_titre").value=data.titre||"";$("#p_contact").value=data.contact||"";$("#p_cv").value=data.cv_texte||""}
 }
 $("#saveProfil").onclick=async()=>{
  const{error}=await sb.from("profiles").upsert({user_id:user.id,nom:$("#p_nom").value,titre:$("#p_titre").value,contact:$("#p_contact").value,cv_texte:$("#p_cv").value});
  $("#pMsg").textContent=error?"Erreur : "+error.message:"Enregistré ✔";
 };
 $("#go").onclick=async()=>{
  $("#status").textContent="Analyse en cours…";
  try{
   const{data,error}=await sb.functions.invoke("analyze-offer",{body:{url:$("#url").value,texte:$("#texte").value}});
   if(error||data?.error){$("#status").textContent="Erreur : "+(data?.error||error.message);return}
   render(data);$("#status").textContent="Terminé ✔";show("resultat");
  }catch(error){$("#status").textContent="Erreur : "+error.message}
 };
 function render(d){
  const blocks=[["Résumé de l'offre",`${d.poste} – ${d.entreprise} (${d.lieu})\nMissions : ${(d.missions||[]).join("; ")}\nCompétences : ${(d.competences||[]).join(", ")}\nAdéquation : ${d.adequation}`],["CV adapté",d.cv_adapte],["Lettre de motivation",d.lettre],["Email de candidature",d.email],["Message LinkedIn",d.linkedin],["Questions d'entretien probables",(d.questions||[]).join("\n")]];
  $("#out").innerHTML=blocks.map(([t,c],i)=>`<h3>${t}</h3><div class="card" contenteditable id="b${i}">${esc(c)}</div><button onclick="navigator.clipboard.writeText(document.getElementById('b${i}').innerText)">Copier</button>`).join("")+`<button id="save">Enregistrer au suivi</button> <button onclick="print()">Imprimer / PDF</button>`;
  $("#save").onclick=async()=>{
   const{error}=await sb.from("applications").insert({user_id:user.id,url:$("#url").value,poste:d.poste,entreprise:d.entreprise,statut:"À envoyer",resultat:d});
   $("#resultMsg").textContent=error?"Erreur d’enregistrement : "+error.message:"Candidature enregistrée au suivi ✔";
  };
 }
 async function loadSuivi(){
  const{data,error}=await sb.from("applications").select("*").order("created_at",{ascending:false});
  if(error){$("#tbl tbody").innerHTML=`<tr><td colspan="5">Erreur de chargement : ${esc(error.message)}</td></tr>`;return}
  $("#tbl tbody").innerHTML=(data||[]).map(a=>{
   const url=safeHttpUrl(a.url),poste=esc(a.poste),id=esc(a.id);
   const posteCell=url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${poste}</a>`:poste;
   return `<tr><td>${esc(a.created_at?.slice(0,10)||"")}</td><td>${posteCell}</td><td>${esc(a.entreprise)}</td><td><select onchange="upd('${id}',this.value)">${["À envoyer","Envoyée","Relancée","Entretien","Refus","Accepté"].map(s=>`<option ${s===a.statut?"selected":""}>${s}</option>`).join("")}</select></td><td><button onclick="del('${id}')">✕</button></td></tr>`;
  }).join("");
 }
 window.upd=async(id,s)=>{
  const{error}=await sb.from("applications").update({statut:s}).eq("id",id);
  if(error)alert("Erreur de mise à jour : "+error.message);
 };
 window.del=async id=>{
  const{error}=await sb.from("applications").delete().eq("id",id);
  if(error){alert("Erreur de suppression : "+error.message);return}
  loadSuivi();
 };
 init();
}
