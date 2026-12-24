var KEY="lifeos",S,page="home",query="",editing=null,view={},timer=null,saveOk=true;
function iso(d){return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function day(n){var d=new Date();d.setDate(d.getDate()+(n||0));return iso(d)}
function fr(s){return s?new Date(s+"T12:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"}):""}
var seq=0;function uid(){return Date.now().toString(36)+(seq++)+Math.random().toString(36).slice(2,6)}
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}

/* ---------- données ---------- */
function blank(){var s={activity:[],checks:{},settings:{week:5,theme:"auto",hidden:[]}};Object.keys(SCHEMA).forEach(function(k){s[k]=[]});return s}
function item(c,o){o.id=o.id||uid();o.created=o.created||day();o.updated=day();if(SCHEMA[c].status&&!o.status)o.status=SCHEMA[c].status[0];S[c].push(o);return o}
function start(){S=read(KEY);if(S&&S.tasks)return;S=blank();var old=read("qg"),goals={};
 var names=old&&old.goals?old.goals:[["job","Trouver un job rapidement"],["it","Travailler dans l'informatique"],["rail","Travailler comme annonceur"],["cyber","Me former en cybersécurité"],["vie","Ma vie et mes démarches"]];
 names.forEach(function(g){goals[g[0]]=item("goals",{title:g[1],term:"Court",kind:g[0]==="vie"?"Personnel":"Professionnel",priority:g[0]==="job"?"Haute":"Normale"}).id});
 if(old&&old.tasks){old.tasks.forEach(function(t){item("tasks",{title:t.t,goal:goals[t.g],status:t.s,notes:[t.note,t.link].filter(Boolean).join(" · "),priority:"Normale"})});
  (old.apps||[]).forEach(function(a){var m={"Postulé":"Envoyé","Relancé":"En attente","Embauché":"Accepté","Refus":"Refusé"};item("jobs",{title:a.t,status:m[a.s]||a.s,due:a.due,sent:a.sent})});S.settings.week=old.week||5}
 else{[["job","Préparer un CV court"],["job","Envoyer 5 candidatures"],["job","M'inscrire dans 3 agences d'intérim"],["vie","Faire mon actualisation France Travail"],["rail","Postuler comme annonceur-sentinelle"],["it","Mettre à jour mon CV développeur"],["it","Mettre à jour mon portfolio"],["cyber","Commencer la formation cyber"]].forEach(function(t){item("tasks",{title:t[1],goal:goals[t[0]],priority:"Normale"})})}
 if(!S.courses.length){var c=item("courses",{title:"Parcours cybersécurité gratuit",org:"En ligne",status:"À commencer"}).id;
  ["Cisco : Introduction to Cybersecurity (netacad.com)","Linux : Bandit (overthewire.org)","TryHackMe : débuter (en partie gratuit)","Root-Me : premiers challenges","PortSwigger : sécurité web"].forEach(function(t){item("modules",{title:t,course:c})})}
 persist()}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(S));saveOk=true;
 var b=read(KEY+"-auto")||[];if(!b.length||b[0].date!==day()){b.unshift({date:day(),data:JSON.stringify(S)});localStorage.setItem(KEY+"-auto",JSON.stringify(b.slice(0,5)))}}catch(e){saveOk=false}}
function log(text,type){S.activity.unshift({date:day(),text:text,type:type||""});S.activity=S.activity.slice(0,500)}
function save(){persist();render()}
function by(c,id){return S[c].filter(function(x){return x.id===id})[0]}
function setStatus(c,x,v){x.status=v;x.updated=day();
 if(c==="jobs"){if(v==="Envoyé"){x.sent=x.sent||day();x.due=day(4)}else if(v==="En attente")x.due=day(7);else if(v!=="À étudier"&&v!=="À postuler")x.due=""}
 var done=["Fait","Atteint","Terminé","Terminée"].indexOf(v)>=0;x.doneAt=done?day():"";
 log((x.title||x.company)+" → "+v,done?c:"");save()}

/* ---------- calculs ---------- */
function isDone(x){return ["Fait","Atteint","Terminé","Terminée","Abandonné"].indexOf(x.status)>=0}
function ratio(l){return l.length?Math.round(l.reduce(function(n,x){return n+(isDone(x)?1:x.status==="En cours"&&x._leaf?0.5:0)},0)/l.length*100):0}
function leaves(c,field,id){return S[c].filter(function(x){return x[field]===id}).map(function(x){return{status:x.status,_leaf:1}})}
function progress(c,x){if(isDone(x))return 100;if(c==="goals")return ratio(leaves("tasks","goal",x.id).concat(leaves("goals","parent",x.id)));
 if(c==="projects")return ratio(leaves("tasks","project",x.id));if(c==="courses")return ratio(leaves("modules","course",x.id));
 if(c==="savings")return Math.min(100,Math.round((+x.saved||0)/(+x.target||1)*100));return null}
function global(){var l=S.goals.filter(function(g){return g.status!=="Abandonné"});return l.length?Math.round(l.reduce(function(n,g){return n+progress("goals",g)},0)/l.length):0}
function since(list,field,n){return list.filter(function(x){return x[field]&&x[field]>day(-n)&&x[field]<=day()})}
function hours(n){return since(S.sessions,"due",n).reduce(function(a,x){return a+(+x.hours||0)},0)}
function xp(){return S.tasks.filter(isDone).length*10+S.goals.filter(function(g){return g.status==="Atteint"}).length*50+Object.keys(S.checks).length*5+S.modules.filter(isDone).length*15}
function streak(id){var n=0,i=S.checks[id+"|"+day()]?0:-1;while(S.checks[id+"|"+day(i)]){n++;i--}return n}
function month(off){var d=new Date();d.setDate(1);d.setMonth(d.getMonth()+off);return iso(d).slice(0,7)}
function balance(m){return S.money.reduce(function(n,x){var dm=(x.due||x.created).slice(0,7),hit=x.repeat==="Chaque mois"?dm<=m:dm===m;return hit?n+(x.type==="Revenu"?1:-1)*(+x.amount||0):n},0)}
function openTasks(){var w={Urgente:0,Haute:1,Normale:2,Basse:3};return S.tasks.filter(function(t){return !isDone(t)}).sort(function(a,b){
 var la=a.due&&a.due<=day()?0:1,lb=b.due&&b.due<=day()?0:1;return la-lb||(w[a.priority]||0)-(w[b.priority]||0)||(a.due||"9").localeCompare(b.due||"9")})}
function stale(){return S.goals.filter(function(g){if(g.status!=="En cours")return false;var l=S.tasks.filter(function(t){return t.goal===g.id});return g.updated<day(-14)&&!l.some(function(t){return t.updated>=day(-14)&&t.status!=="À faire"})})}
function tips(){var r=[],due=S.jobs.filter(function(j){return j.due&&j.due<=day()}),n=since(S.jobs,"sent",7).length,itv=S.jobs.filter(function(j){return j.status==="Entretien"})[0],t=openTasks()[0];
 if(itv)r.push("Prépare ton entretien "+(itv.company||itv.title)+" : relis l'annonce, note 3 exemples concrets et 2 questions.");
 if(due.length)r.push(due.length+" candidature(s) à relancer aujourd'hui.");
 if(n<S.settings.week)r.push("Il reste "+(S.settings.week-n)+" candidature(s) pour ton objectif de la semaine.");
 if(t)r.push("Prochaine action : "+t.title+".");
 var m=S.modules.filter(function(x){return !isDone(x)})[0];if(m)r.push("30 minutes de formation : "+m.title+".");
 stale().slice(0,2).forEach(function(g){r.push("« "+g.title+" » stagne : ajoute une petite étape faisable en 15 minutes.")});return r}
function review(){return "Bilan au "+fr(day())+"\nTâches terminées (7 j) : "+since(S.tasks,"doneAt",7).length+"\nCandidatures envoyées : "+since(S.jobs,"sent",7).length+"\nEntretiens en cours : "+S.jobs.filter(function(j){return j.status==="Entretien"}).length+"\nHeures de formation : "+hours(7)+"\nProgression globale : "+global()+" %\nProchaines étapes :\n- "+tips().slice(0,3).join("\n- ")}

/* ---------- fichiers (IndexedDB) ---------- */
function idb(mode,fn){return new Promise(function(ok,ko){var o=indexedDB.open(KEY,1);o.onupgradeneeded=function(){o.result.createObjectStore("files")};o.onerror=function(){ko(o.error)};
 o.onsuccess=function(){var t=o.result.transaction("files",mode),r=fn(t.objectStore("files"));t.oncomplete=function(){ok(r.result)};t.onerror=function(){ko(t.error)}}})}

/* ---------- interface ---------- */
function el(tag,props){var e=document.createElement(tag);Object.assign(e,props||{});for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c!=null&&c!==false)e.append(c)}return e}
function btn(t,fn,cls){return el("button",{type:"button",textContent:t,onclick:fn,className:cls||""})}
function choice(opts,val,fn){var s=el("select");opts.forEach(function(o){var p=Array.isArray(o)?o:[o,o];s.append(el("option",{value:p[0],textContent:p[1],selected:String(p[0])===String(val)}))});if(fn)s.onchange=function(){fn(s.value)};return s}
function bar(p){var i=el("i");i.style.width=p+"%";return el("div",{className:"bar"},i)}
function go(p){page=p;editing=null;query="";render();scrollTo(0,0)}
function edit(c,x,preset){editing={c:c,x:x,preset:preset||{}};render();scrollTo(0,0)}
function download(name,text,type){var a=el("a",{href:URL.createObjectURL(new Blob([text],{type:type})),download:name});document.body.append(a);a.click();a.remove()}
function ics(x){var d=x.due.replace(/-/g,""),t=x.time?"T"+x.time.replace(":","")+"00":"",esc=function(s){return String(s).replace(/([,;\\])/g,"\\$1").replace(/\n/g," ")};
 download("rappel.ics",["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//lifeos//FR","BEGIN:VEVENT","UID:"+x.id+"@lifeos","DTSTAMP:"+day().replace(/-/g,"")+"T000000Z",(t?"DTSTART:":"DTSTART;VALUE=DATE:")+d+t,"SUMMARY:"+esc(x.title||x.company),"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Rappel","TRIGGER:"+(t?"-PT30M":"PT9H"),"END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n"),"text/calendar")}
function card(c,x){var s=SCHEMA[c],p=progress(c,x),late=x.due&&x.due<=day()&&!isDone(x)&&c!=="sessions"&&c!=="money"&&c!=="notes";
 var e=el("div",{className:"card"},el("b",{textContent:x.title||x.company||"Sans titre"}));
 var info=[x.company,x.location,x.contract,x.org,x.category,x.level&&x.level+(x.needed?" (visé : "+x.needed+")":""),x.amount&&(x.type==="Revenu"?"+":"−")+x.amount+" €",x.hours&&x.hours+" h",x.target&&(x.saved||0)+" / "+x.target+" €",x.budget&&"Budget "+x.budget+" €",x.time,x.priority&&x.priority!=="Normale"&&x.priority].filter(Boolean).join(" · ");
 if(info)e.append(el("small",{textContent:info}));
 if(x.due)e.append(el("small",{className:late?"late":"",textContent:(c==="jobs"?"Relance : ":"")+fr(x.due)}));
 var par=x.parent&&by(c,x.parent),ref=x.course&&by("courses",x.course)||x.goal&&by("goals",x.goal);
 if(par||ref)e.append(el("small",{textContent:par?"Sous : "+par.title:ref.title}));
 if(x.body||x.notes)e.append(el("small",{textContent:x.body||x.notes}));
 if(p!==null)e.append(bar(p),el("small",{textContent:p+" %"}));
 var r=el("div",{className:"row"});
 if(s.status)r.append(choice(s.status,x.status,function(v){setStatus(c,x,v)}));
 if(c==="habits"){var k=x.id+"|"+day();r.append(btn(S.checks[k]?"✓ Fait aujourd'hui":"Valider aujourd'hui",function(){if(S.checks[k])delete S.checks[k];else S.checks[k]=1;save()},S.checks[k]?"go":""),el("small",{textContent:streak(x.id)+" jour(s) de suite"}))}
 if(/^https:\/\//.test(x.link||""))r.append(el("a",{href:x.link,target:"_blank",rel:"noopener",textContent:"Ouvrir"}));
 ["cv","letter","doc"].concat(c==="docs"?["id"]:[]).forEach(function(k){var d=by("docs",x[k]);if(d&&d.fileName)r.append(btn("📎 "+d.fileName,function(){openFile(d)}))});
 if(x.due&&!isDone(x)&&["tasks","events","jobs","docs","goals"].indexOf(c)>=0)r.append(btn("Au calendrier",function(){ics(x)}));
 r.append(btn("Modifier",function(){edit(c,x)}));e.append(r);return e}
function openFile(d){idb("readonly",function(s){return s.get(d.id)}).then(function(f){if(!f){alert("Fichier absent de cet appareil.");return}var a=el("a",{href:URL.createObjectURL(f),download:d.fileName});document.body.append(a);a.click();a.remove()})}
function form(){var c=editing.c,x=editing.x,v=x||editing.preset,s=SCHEMA[c],inputs={},f=el("form");
 s.fields.forEach(function(d){var k=d[0],i;
  if(d[2]==="list")i=choice(d[3],v[k]||d[3][0]);
  else if(d[2]==="ref")i=choice([["","—"]].concat(S[d[3]].filter(function(o){return o!==x}).map(function(o){return[o.id,o.title||o.company]})),v[k]||"");
  else if(d[2]==="long")i=el("textarea",{value:v[k]||""});
  else if(d[2]==="file")i=el("input",{type:"file"});
  else{i=el("input",{type:d[2]||"text",value:v[k]||""});if(d[2]==="number")i.step="any"}
  inputs[k]=i;f.append(el("label",{},d[1],i))});
 f.append(el("div",{className:"row"},el("button",{className:"go",textContent:"Enregistrer"}),btn("Annuler",function(){editing=null;render()}),
  x&&btn("Supprimer",function(){if(!confirm("Supprimer définitivement ?"))return;S[c]=S[c].filter(function(o){return o!==x});Object.keys(SCHEMA).forEach(function(k){S[k].forEach(function(o){SCHEMA[k].fields.forEach(function(d){if(d[2]==="ref"&&o[d[0]]===x.id)o[d[0]]=""})})});if(c==="docs")idb("readwrite",function(st){return st.delete(x.id)});editing=null;save()})));
 f.onsubmit=function(e){e.preventDefault();var o={},file=null;s.fields.forEach(function(d){if(d[2]==="file")file=inputs[d[0]].files[0];else o[d[0]]=inputs[d[0]].value.trim()});
  if(!o.title&&!o.company){alert("Ajoute au moins un titre.");return}
  var t=x?Object.assign(x,o,{updated:day()}):item(c,o);if(c==="sessions"&&!t.due)t.due=day();
  log((x?"Modifié : ":"Ajouté : ")+(t.title||t.company));
  if(file){t.fileName=file.name;idb("readwrite",function(st){return st.put(file,t.id)}).catch(function(){alert("Le fichier n'a pas pu être enregistré.")})}
  editing=null;save()};
 return f}

/* ---------- pages ---------- */
var NAV=[["home","Accueil"],["jobs","Emploi"],["tasks","Tâches"],["assist","Assistant"],["more","Plus"]];
var v;function add(){for(var i=0;i<arguments.length;i++)if(arguments[i])v.append(arguments[i])}
function H(t){add(el("h2",{textContent:t}))}function P(t){add(el("small",{textContent:t}))}function C(t){add(el("div",{className:"card",textContent:t}))}
function cards(c,l,empty){if(!l.length&&empty)P(empty);l.forEach(function(x){add(card(c,x))})}
var BLOCKS={
 progress:["Progression globale",function(){var x=xp();C("Objectifs : "+global()+" % · Niveau "+(Math.floor(x/100)+1)+" ("+x+" XP)\nRécompense : "+(x>=500?"🏆 Or":x>=200?"🥈 Argent":x>=50?"🥉 Bronze":"à débloquer à 50 XP"));add(bar(global()));P(S.goals.filter(function(g){return g.status==="En cours"}).length+" objectif(s) en cours · "+S.goals.filter(function(g){return g.status==="Atteint"}).length+" atteint(s)")}],
 tips:["Conseils du jour",function(){tips().slice(0,3).forEach(C)}],
 today:["Priorités du jour et urgences",function(){cards("tasks",openTasks().slice(0,3),"Rien à faire : ajoute une tâche.")}],
 deadlines:["Prochaines échéances",function(){var l=[];["tasks","events","goals","docs","courses","projects","jobs"].forEach(function(c){S[c].forEach(function(x){if(x.due&&!isDone(x)&&x.due<=day(14))l.push(x.due+"|"+fr(x.due)+" — "+(x.title||x.company))})});C(l.sort().slice(0,8).map(function(s){return s.split("|")[1]}).join("\n")||"Rien dans les 14 prochains jours.")}],
 pending:["Candidatures en attente",function(){cards("jobs",S.jobs.filter(function(j){return ["Envoyé","En attente","Entretien"].indexOf(j.status)>=0}).slice(0,3),"Aucune pour le moment.")}],
 courses:["Formations en cours",function(){cards("courses",S.courses.filter(function(c){return c.status!=="Terminée"}).slice(0,2),"Aucune formation.")}],
 stats:["Semaine et mois",function(){C("7 jours : "+since(S.tasks,"doneAt",7).length+" tâches · "+since(S.jobs,"sent",7).length+"/"+S.settings.week+" candidatures · "+hours(7)+" h\n30 jours : "+since(S.tasks,"doneAt",30).length+" tâches · "+since(S.jobs,"sent",30).length+" candidatures · "+hours(30)+" h")}],
 activity:["Activités récentes",function(){C(S.activity.slice(0,5).map(function(a){return fr(a.date)+" — "+a.text}).join("\n")||"Rien pour le moment.")}],
 review:["Bilan de la semaine",function(){C(review())}]};
function listPage(c){var s=SCHEMA[c];add(btn("+ Ajouter : "+s.one,function(){edit(c,null)},"go"));
 var l=S[c].slice();if(c==="tasks")l=openTasks().concat(S.tasks.filter(isDone));else if(c==="events"||c==="docs")l.sort(function(a,b){return(a.due||"9").localeCompare(b.due||"9")});else l.reverse();
 if(c==="events"){var r=view.range||7;add(el("div",{className:"row"},choice([[1,"Jour"],[7,"Semaine"],[31,"Mois"],[9999,"Tout"]],r,function(x){view.range=+x;render()})));l=l.concat(S.tasks.filter(function(t){return t.due&&!isDone(t)})).filter(function(e){return r===9999||e.due>=day()&&e.due<day(r)}).sort(function(a,b){return((a.due||"")+(a.time||"")).localeCompare((b.due||"")+(b.time||""))});
  if(!l.length)P("Rien sur cette période.");l.forEach(function(x){add(card(S.tasks.indexOf(x)>=0?"tasks":"events",x))});return}
 if(s.kanban){var k=view[c]!=="list";add(el("div",{className:"row"},btn(k?"Voir en liste":"Voir en Kanban",function(){view[c]=k?"list":"kanban";render()})));
  if(k){var wrap=el("div",{className:"kan"});s.status.forEach(function(st){var col=el("div",{},el("h2",{textContent:st+" ("+l.filter(function(x){return x.status===st}).length+")"}));l.filter(function(x){return x.status===st}).forEach(function(x){col.append(card(c,x))});wrap.append(col)});add(wrap);return}}
 cards(c,l,"Rien pour le moment.")}
function chart(title,fn){H(title);var vals=[-5,-4,-3,-2,-1,0].map(function(o){return[month(o),fn(month(o))]}),max=Math.max.apply(null,vals.map(function(a){return Math.abs(a[1])}).concat(1));
 var c=el("div",{className:"card chart"});vals.forEach(function(a){var i=el("i");i.style.height=Math.round(Math.abs(a[1])/max*60)+"px";if(a[1]<0)i.style.background="var(--warn)";c.append(el("div",{},String(a[1]),i,a[0].slice(5)+"/"+a[0].slice(2,4)))});add(c)}
function count(c,f){return function(m){return S[c].filter(function(x){return(x[f]||"").slice(0,7)===m}).length}}
var PAGES={
 home:function(){P(new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}));Object.keys(BLOCKS).forEach(function(k){if(S.settings.hidden.indexOf(k)<0){H(BLOCKS[k][0]);BLOCKS[k][1]()}})},
 more:function(){var g=el("div",{className:"grid"});Object.keys(SCHEMA).filter(function(k){return k!=="jobs"&&k!=="tasks"}).map(function(k){return[k,SCHEMA[k].name]}).concat([["focus","Concentration"],["stats","Statistiques"],["search","Recherche"],["settings","Réglages"]]).forEach(function(a){g.append(btn(a[1],function(){go(a[0])}))});add(g)},
 search:function(){var i=el("input",{type:"search",placeholder:"Chercher partout",value:query}),out=el("div");function run(){query=i.value;out.replaceChildren();if(query.length<2)return;var q=query.toLowerCase();Object.keys(SCHEMA).forEach(function(c){S[c].forEach(function(x){if(Object.keys(x).some(function(k){return k!=="id"&&String(x[k]).toLowerCase().indexOf(q)>=0}))out.append(el("small",{textContent:SCHEMA[c].name}),card(c,x))})})}i.oninput=run;add(i,out);run()},
 assist:function(){P("Assistant hors ligne : il applique des règles à tes données, ce n'est pas une IA.");H("Idées → tâches");var t=el("textarea",{placeholder:"Une idée par ligne"});add(t,btn("Créer les tâches",function(){var l=t.value.split("\n").map(function(s){return s.trim()}).filter(Boolean);l.forEach(function(s){item("tasks",{title:s,priority:/urgent/i.test(s)?"Urgente":"Normale"})});if(l.length){log(l.length+" tâche(s) créée(s)");go("tasks");persist()}},"go"),
   btn("Créer comme objectifs",function(){var l=t.value.split("\n").map(function(s){return s.trim()}).filter(Boolean);l.forEach(function(s){item("goals",{title:s,term:"Court",kind:"Personnel",priority:"Normale"})});if(l.length){go("goals");persist()}}));
  H("Priorités proposées");cards("tasks",openTasks().slice(0,3),"Aucune tâche.");H("Prochaines étapes");tips().forEach(C);H("Objectifs qui stagnent (14 jours)");cards("goals",stale(),"Aucun.");H("Bilan hebdomadaire");C(review());add(btn("Enregistrer ce bilan dans mes notes",function(){item("notes",{title:"Bilan du "+fr(day()),category:"Compte rendu",due:day(),body:review()});log("Bilan enregistré");go("notes");persist()}))},
 focus:function(){var disp=el("div",{className:"card big",id:"clock"}),sel=choice([["","Sans formation"]].concat(S.courses.map(function(c){return[c.id,c.title]})),view.fc||"",function(x){view.fc=x}),len=choice([[15,"15 minutes"],[25,"25 minutes"],[50,"50 minutes"]],view.len||25,function(x){view.len=+x;render()});
  add(disp,el("label",{},"Durée",len),el("label",{},"Formation travaillée",sel),btn(timer?"Arrêter":"Démarrer",function(){if(timer){clearInterval(timer.id);timer=null}else{var m=view.len||25;timer={end:Date.now()+m*6e4,min:m};timer.id=setInterval(tick,500)}render()},"go"));tick();P("Garde l'écran ouvert. Avec une formation choisie, les heures sont ajoutées à la fin.")},
 stats:function(){C("Candidatures : "+S.jobs.length+" · Entretiens : "+S.jobs.filter(function(j){return j.status==="Entretien"}).length+"\nHeures de formation : "+hours(36500)+"\nCompétences avancées ou maîtrisées : "+S.skills.filter(function(s){return LEVELS.indexOf(s.level)>=2}).length+"\nProjets terminés : "+S.projects.filter(isDone).length+" · Objectifs atteints : "+S.goals.filter(function(g){return g.status==="Atteint"}).length);
  chart("Tâches terminées",count("tasks","doneAt"));chart("Candidatures envoyées",count("jobs","sent"));chart("Heures de formation",function(m){return S.sessions.filter(function(x){return(x.due||"").slice(0,7)===m}).reduce(function(a,x){return a+(+x.hours||0)},0)});chart("Solde du mois (€)",balance);chart("Habitudes validées",function(m){return Object.keys(S.checks).filter(function(k){return k.split("|")[1].slice(0,7)===m}).length});
  C("Prévision du mois prochain (opérations mensuelles) : "+S.money.filter(function(x){return x.repeat==="Chaque mois"}).reduce(function(n,x){return n+(x.type==="Revenu"?1:-1)*(+x.amount||0)},0)+" €");
  H("Mon parcours");C(S.activity.slice(0,100).map(function(a){return fr(a.date)+" — "+a.text}).join("\n")||"Ton historique apparaîtra ici.");add(btn("Exporter en PDF (imprimer)",function(){window.print()}))},
 settings:function(){H("Thème");add(choice([["auto","Automatique"],["light","Clair"],["dark","Sombre"]],S.settings.theme,function(x){S.settings.theme=x;save()}));
  H("Candidatures visées par semaine");add(choice([3,5,10,15],S.settings.week,function(x){S.settings.week=+x;save()}));
  H("Blocs de l'accueil");Object.keys(BLOCKS).forEach(function(k){var i=el("input",{type:"checkbox",checked:S.settings.hidden.indexOf(k)<0,onchange:function(){S.settings.hidden=S.settings.hidden.filter(function(h){return h!==k});if(!i.checked)S.settings.hidden.push(k);persist()}});add(el("label",{className:"row"},i,BLOCKS[k][0]))});
  H("Sauvegarde");P("Les données restent sur cet appareil. Exporte une copie chaque semaine. Les fichiers joints ne sont pas inclus : garde les originaux.");
  var z=el("textarea",{placeholder:"Colle ici une sauvegarde"}),f=el("input",{type:"file",accept:".json,application/json",onchange:function(){if(f.files[0])f.files[0].text().then(function(t){z.value=t})}});
  add(el("div",{className:"row"},btn("Exporter (JSON)",function(){download("lifeos-"+day()+".json",JSON.stringify(S),"application/json")}),btn("Afficher le texte",function(){z.value=JSON.stringify(S);z.select()})),f,z,btn("Restaurer",function(){restore(z.value)}));
  H("Sauvegardes automatiques");(read(KEY+"-auto")||[]).forEach(function(b){add(btn("Restaurer le "+fr(b.date),function(){restore(b.data)}))})}};
function restore(t){var d;try{d=JSON.parse(t);if(!Array.isArray(d.tasks)||!d.settings)throw 0}catch(e){alert("Sauvegarde illisible.");return}if(confirm("Remplacer toutes les données actuelles ?")){S=Object.assign(blank(),d);save()}}
function tick(){var c=document.getElementById("clock"),left=timer?Math.max(0,Math.round((timer.end-Date.now())/1000)):(view.len||25)*60;
 if(c)c.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
 if(timer&&!left){clearInterval(timer.id);var m=timer.min;timer=null;var course=view.fc&&by("courses",view.fc);if(course){item("sessions",{title:"Concentration",course:course.id,hours:Math.round(m/60*100)/100,due:day()})}log("Séance de "+m+" min terminée");persist();render();alert("Séance terminée. Fais une pause.")}}
function render(){v=document.getElementById("v");v.replaceChildren();var n=document.getElementById("n");n.replaceChildren();
 document.documentElement.dataset.theme=S.settings.theme;
 NAV.forEach(function(a){n.append(btn(a[1],function(){go(a[0])},page===a[0]?"sel":""))});
 var title=editing?(editing.x?"Modifier":"Ajouter")+" : "+SCHEMA[editing.c].one:page==="home"?"LIFE OS":SCHEMA[page]?SCHEMA[page].name:{more:"Tous les modules",assist:"Assistant",focus:"Concentration",stats:"Mon évolution",search:"Recherche",settings:"Réglages"}[page];
 add(el("h1",{textContent:title}));if(!saveOk)add(el("small",{className:"late",textContent:"Sauvegarde impossible : quitte la navigation privée ou libère de la place."}));
 if(editing)add(form());else if(PAGES[page])PAGES[page]();else listPage(page)}
start();render();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
