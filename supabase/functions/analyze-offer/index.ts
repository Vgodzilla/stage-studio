import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"};
const json=(o:unknown,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 try{
  const sb=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:req.headers.get("Authorization")??""}}});
  const{data:{user}}=await sb.auth.getUser();if(!user)return json({error:"Non connecté"},401);
  const{url,texte}=await req.json();
  let offre=(texte||"").trim();
  if(!offre){
   const u=new URL(url);if(!["http:","https:"].includes(u.protocol))return json({error:"URL invalide"},400);
   const r=await fetch(u,{headers:{"User-Agent":"Mozilla/5.0 StageStudio"}});
   offre=(await r.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,12000);
   if(offre.length<300)return json({error:"Page illisible (JavaScript/connexion requise). Collez le texte de l'offre."},422);
  }
  const{data:p}=await sb.from("profiles").select("*").eq("user_id",user.id).maybeSingle();
  if(!p?.cv_texte)return json({error:"Renseignez d'abord votre profil."},400);
  const prompt=`Tu aides un étudiant français en géomatique/SIG/aménagement à candidater à un stage. À partir de l'OFFRE et du PROFIL, réponds UNIQUEMENT en JSON avec les clés : poste, entreprise, lieu, missions (tableau), competences (tableau), adequation (texte court honnête avec points faibles), cv_adapte (texte), lettre (texte), email (texte), linkedin (message court), questions (tableau). N'invente AUCUNE expérience, diplôme ou compétence absents du profil ; reformule et réordonne seulement.\n\nOFFRE:\n${offre}\n\nPROFIL:\n${p.nom} - ${p.titre} - ${p.contact}\n${p.cv_texte}`;
  const base=Deno.env.get("LLM_BASE_URL")??"https://api.openai.com/v1";
  const ai=await fetch(base+"/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+Deno.env.get("LLM_API_KEY")},body:JSON.stringify({model:Deno.env.get("LLM_MODEL")??"gpt-4o-mini",response_format:{type:"json_object"},messages:[{role:"user",content:prompt}]})});
  if(!ai.ok)return json({error:"Erreur IA "+ai.status},502);
  const c=(await ai.json()).choices[0].message.content;
  return json(JSON.parse(c));
 }catch(e){return json({error:String(e)},500)}
});