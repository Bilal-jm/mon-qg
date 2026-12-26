/* Habillage et pages : Aujourd'hui, Semaine, Calendrier, Habitudes, Objectifs */
var NAV=[["home","☀︎","Aujourd'hui"],["week","▤","Semaine"],["+"],["cal","▦","Calendrier"],["habits","♨︎","Habitudes"],["more","•••","Plus"]];
var COLORS=["#8fb4f5","#f4a6c0","#f7d9a8","#94d9bd","#bfaef3","#f5d86b"];
var TERMS={"Court":"Mois","Moyen":"Trimestre","Long":"Année"};
function pills(opts,val,fn){var d=el("div",{className:"pills"});opts.forEach(function(o){d.append(btn(o[1],function(){fn(o[0])},o[0]===val?"sel":""))});return d}
function head(over,title,label,fn){add(el("div",{className:"over",textContent:over}),el("div",{className:"head"},el("h1",{textContent:title}),label&&btn(label,fn,"go")))}
function circle(on,fn,label){var b=btn(on?"✓":"",fn,"circle"+(on?" sel":""));b.setAttribute("aria-label",label);b.setAttribute("aria-pressed",on);return b}
function step(t){return el("div",{className:"step"},circle(isDone(t),function(){setStatus("tasks",t,isDone(t)?"À faire":"Fait")},t.title),el("span",{textContent:t.title}))}
function toggle(h,d){var k=h.id+"|"+d;if(S.checks[k])delete S.checks[k];else{S.checks[k]=1;log("Habitude validée : "+h.title,"habits")}save()}
function habitGrid(d){var g=el("div",{className:"habits"});S.habits.forEach(function(h,i){
 var dots="";for(var n=-6;n<=0;n++)dots+=S.checks[h.id+"|"+day(n)]?"●":"○";
 var c=el("div",{className:"habit"},el("div",{className:"line"},el("span",{className:"ic",textContent:h.icon||"✨"}),circle(!!S.checks[h.id+"|"+d],function(){toggle(h,d)},h.title)),
  el("div",{},btn(h.title,function(){edit("habits",h)},"edit"),el("div",{textContent:"🔥 "+streak(h.id)+" j   "+dots})));
 c.style.background=COLORS[i%COLORS.length];g.append(c)});return g}
function addDays(s,n){var d=new Date(s+"T12:00");d.setDate(d.getDate()+n);return iso(d)}
function dayItems(d){return S.events.filter(function(e){return e.due===d}).sort(function(a,b){return(a.time||"").localeCompare(b.time||"")}).map(function(e){return["events",e]}).concat(S.tasks.filter(function(t){return t.due===d}).map(function(t){return["tasks",t]}))}
function showDay(d){var l=dayItems(d);if(!l.length)P("Rien de prévu.");l.forEach(function(a){add(a[0]==="tasks"?step(a[1]):card("events",a[1]))})}

PAGES.home=function(){head(new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}),"Aujourd'hui");
 var shown=function(k){return S.settings.hidden.indexOf(k)<0};
 if(shown("today")){H("Priorités");var l=openTasks().slice(0,3);if(!l.length)P("Rien à faire : ajoute une tâche avec +.");l.forEach(function(t){add(step(t))})}
 if(S.habits.length){H("Habitudes du jour");add(habitGrid(day()))}
 Object.keys(BLOCKS).forEach(function(k){if(k!=="today"&&shown(k)){H(BLOCKS[k][0]);BLOCKS[k][1]()}})};

PAGES.week=function(){head("Les 7 prochains jours","Semaine");for(var i=0;i<7;i++){var d=day(i);H(new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric"}));showDay(d)}
 var late=S.tasks.filter(function(t){return t.due&&t.due<day()&&!isDone(t)});if(late.length){H("En retard");late.forEach(function(t){add(step(t))})}};

PAGES.cal=function(){var off=view.month||0,sel=view.date||day(),first=new Date();first.setDate(1);first.setMonth(first.getMonth()+off);var m=iso(first).slice(0,7);
 head("Ton mois","Calendrier","+ Rendez-vous",function(){edit("events",null,{due:sel})});
 add(el("div",{className:"head"},btn("‹",function(){view.month=off-1;render()}),el("b",{textContent:first.toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}),btn("›",function(){view.month=off+1;render()})));
 var g=el("div",{className:"card month"});["L","M","M","J","V","S","D"].forEach(function(x){g.append(el("small",{textContent:x}))});
 for(var i=0;i<(first.getDay()+6)%7;i++)g.append(el("span"));
 var last=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 for(var n=1;n<=last;n++){(function(d){g.append(btn(String(+d.slice(8)),function(){view.date=d;render()},d===sel?"sel":dayItems(d).length?"has":""))})(m+"-"+String(n).padStart(2,"0"))}
 add(g);H(fr(sel));showDay(sel);add(btn("Voir tout l'agenda",function(){go("events")}))};

PAGES.habits=function(){var d=view.day||day(),best=S.habits.reduce(function(n,h){return Math.max(n,streak(h.id))},0),done=0,perfect=0,possible=0;
 for(var i=0;i<30;i++){var x=day(-i),active=S.habits.filter(function(h){return h.created<=x||S.checks[h.id+"|"+x]}),c=active.filter(function(h){return S.checks[h.id+"|"+x]}).length;done+=c;possible+=active.length;if(active.length&&c===active.length)perfect++}
 head("Un jour après l'autre","Mes habitudes","+ Habitude",function(){edit("habits",null)});
 var t=el("div",{className:"tiles"});[["🔥",best,"meilleure série en cours"],["🏆",perfect,"journées parfaites (30 j)"],["📈",(possible?Math.round(done/possible*100):0)+" %","de réussite (30 j)"]].forEach(function(a){t.append(el("div",{},a[0],el("b",{textContent:a[1]}),el("small",{textContent:a[2]})))});add(t);
 var monday=addDays(d,-((new Date(d+"T12:00").getDay()+6)%7)),w=el("div",{className:"week"});
 ["L","M","M","J","V","S","D"].forEach(function(letter,i){var x=addDays(monday,i),b=btn(letter,function(){view.day=x;render()},x===d?"sel":"");b.disabled=x>day();w.append(b)});
 add(el("div",{className:"card"},el("div",{className:"head"},btn("‹",function(){view.day=addDays(d,-7);render()}),el("b",{textContent:d===day()?"Aujourd'hui":fr(d)}),btn("›",function(){view.day=addDays(d,7)>day()?day():addDays(d,7);render()})),el("br"),w));
 if(!S.habits.length){P("Commence petit, avec 2 ou 3 habitudes.");add(btn("Ajouter des exemples",function(){[["Postuler à 1 offre","💼"],["30 min de cyber","🔐"],["Se lever à heure fixe","⏰"],["Marcher 20 min","🚶"]].forEach(function(a){item("habits",{title:a[0],icon:a[1]})});save()},"go"))}
 add(habitGrid(d))};

PAGES.goals=function(){var term=view.term||"",reached=!!view.reached;
 head("Du grand objectif au petit pas","Objectifs","+ Objectif",function(){edit("goals",null)});
 add(pills([["","Tous"],["Année","Année"],["Trimestre","Trimestre"],["Mois","Mois"],["Semaine","Semaine"]],term,function(x){view.term=x;render()}),el("br"),pills([[false,"En cours"],[true,"Atteints"]],reached,function(x){view.reached=x;render()}));
 var l=S.goals.filter(function(g){return(g.status==="Atteint")===reached&&g.status!=="Abandonné"&&(!term||(TERMS[g.term]||g.term)===term)});
 if(!l.length)P("Aucun objectif ici.");
 l.forEach(function(g){var steps=S.tasks.filter(function(t){return t.goal===g.id}),n=steps.filter(isDone).length,next=steps.filter(function(t){return!isDone(t)})[0],p=progress("goals",g),open=view.open===g.id;
  var c=el("div",{className:"card goal"},el("span",{className:"pct",textContent:p+"%"}),el("small",{},el("span",{className:"dot"}),(g.kind||"Personnel")+(g.due?" · ⏳ "+fr(g.due):"")),el("b",{textContent:g.title}),bar(p));
  if(open)steps.forEach(function(t){c.append(step(t))});else if(next){var s=step(next);s.lastChild.textContent="Prochaine étape : "+next.title;c.append(s)}
  c.append(el("div",{className:"row"},btn(n+"/"+steps.length+" étapes "+(open?"▴":"▾"),function(){view.open=open?"":g.id;render()}),btn("+ Étape",function(){edit("tasks",null,{goal:g.id})}),btn("Modifier",function(){edit("goals",g)}),
   btn(g.status==="Atteint"?"Rouvrir":"Atteint ✓",function(){setStatus("goals",g,g.status==="Atteint"?"En cours":"Atteint")})));
  add(c)})};

PAGES.more=function(){head("Tout le reste","Plus");var g=el("div",{className:"grid"});
 [["goals","🎯 Objectifs"],["jobs","💼 Emploi"],["tasks","✅ Tâches"],["courses","🎓 Formations"],["modules","📘 Modules"],["sessions","⏱ Heures"],["skills","🧠 Compétences"],["projects","🛠 Projets"],["notes","📝 Notes"],["money","💶 Finances"],["savings","🏦 Épargne"],["docs","📁 Documents"],["assist","💡 Assistant"],["focus","⌛ Concentration"],["stats","📊 Statistiques"],["search","🔎 Recherche"],["settings","⚙︎ Réglages"]].forEach(function(a){g.append(btn(a[1],function(){go(a[0])}))});add(g)};

function quickAdd(){if(page==="jobs"||page==="tasks"||SCHEMA[page])edit(page,null);else if(page==="cal")edit("events",null,{due:view.date||day()});else edit("tasks",null,{due:day()})}

function render(){v=document.getElementById("v");v.replaceChildren();var n=document.getElementById("n");n.replaceChildren();
 document.documentElement.dataset.theme=S.settings.theme;
 NAV.forEach(function(a){if(a[0]==="+"){var p=btn("+",quickAdd,"plus");p.setAttribute("aria-label","Ajouter");n.append(p);return}
  var b=btn("",function(){go(a[0])},page===a[0]?"sel":"");b.append(el("span",{textContent:a[1]}),a[2]);n.append(b)});
 var moon=btn("☾",function(){S.settings.theme=S.settings.theme==="dark"?"light":"dark";save()},"round"),gear=btn("⚙︎",function(){go("settings")},"round");
 moon.setAttribute("aria-label","Thème");gear.setAttribute("aria-label","Réglages");
 add(el("div",{className:"top"},el("div",{},el("div",{className:"serif",textContent:"Mon LIFE OS"}),el("div",{className:"over",textContent:"avancer · un pas · par jour"})),el("div",{},moon,gear)));
 if(!saveOk)add(el("small",{className:"late",textContent:"Sauvegarde impossible : quitte la navigation privée ou libère de la place."}));
 if(editing){add(el("h1",{textContent:(editing.x?"Modifier":"Ajouter")+" : "+SCHEMA[editing.c].one}),form())}
 else if(PAGES[page]){if(["assist","focus","stats","search","settings"].indexOf(page)>=0)add(el("h1",{textContent:{assist:"Assistant",focus:"Concentration",stats:"Mon évolution",search:"Recherche",settings:"Réglages"}[page]}));PAGES[page]()}
 else{add(el("h1",{textContent:SCHEMA[page].name}));listPage(page)}}
start();
S.goals.forEach(function(g){if(TERMS[g.term])g.term=TERMS[g.term]});
render();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
