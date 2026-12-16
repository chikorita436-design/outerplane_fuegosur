/* FuegoSur: barra superior, inicio rápido, tier list y herramientas (usa los datos de app.js vía window.FS) */
(function(){
  var FS=window.FS||{};
  function $(i){return document.getElementById(i)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function nz(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
  var page=(location.pathname.split("/").pop()||"index.html").toLowerCase();

  /* ---------- barra superior fija en todas las páginas ---------- */
  var LINKS=[["index.html","Inicio"],["personajes.html","Personajes"],["tierlist.html","Tier list"],["guias.html","Guías"],["equipo.html","Equipo"],["herramientas.html","Herramientas"],["eventos.html","Eventos"],["noticias.html","Noticias"],["codigos.html","Códigos"],["gremio.html","Gremio"]];
  var ACT={"planificador.html":"herramientas.html","jefes.html":"guias.html","fondos.html":"index.html","personaje.html":"personajes.html","armar-equipo.html":"herramientas.html","tiendas.html":"herramientas.html","cada-dia.html":"herramientas.html","cada-semana.html":"herramientas.html","consejos.html":"gremio.html"};
  var on=ACT[page]||page;
  var old=document.querySelector(".opnav");if(old)old.remove();
  var top=document.createElement("header");top.className="fsbar";
  top.innerHTML='<div class="fsbar-in"><a class="fs-logo" href="index.html"><img src="icon-192.png" alt="">FuegoSur<small>Guía del gremio</small></a><nav class="fs-links" aria-label="Principal">'+LINKS.map(function(l){return '<a href="'+l[0]+'"'+(l[0]===on?' aria-current="page"':'')+'>'+l[1]+'</a>'}).join("")+'</nav></div>';
  document.body.insertBefore(top,document.body.firstChild);
  document.body.classList.add("has-fsbar");

  var EI={Fuego:"img/el-fire.webp",Agua:"img/el-water.webp",Tierra:"img/el-earth.webp",Luz:"img/el-light.webp",Oscuridad:"img/el-dark.webp"};
  var CI={Atacante:"img/cl-striker.webp",Defensor:"img/cl-defender.webp",Ranger:"img/cl-ranger.webp",Mago:"img/cl-mage.webp",Sanador:"img/cl-healer.webp"};
  function ico(src,cls){return src?'<img class="'+(cls||"gi")+'" src="'+src+'" alt="" aria-hidden="true">':""}
  /* íconos del juego en los filtros de elemento y clase de la página de personajes */
  [["fe",EI],["fc",CI]].forEach(function(p){var box=document.getElementById(p[0]);if(!box)return;box.querySelectorAll("[data-v]").forEach(function(b){if(b.querySelector("img.gi"))return;var i=b.querySelector("i");if(i)i.remove();b.insertAdjacentHTML("afterbegin",ico(p[1][b.getAttribute("data-v")]));b.classList.add("has-gi")})});
  /* fecha de la última revisión del bot */
  if(window.AUTO&&window.AUTO.asOf){var u=document.querySelector(".upd"),d=new Date(window.AUTO.asOf+"T12:00:00Z");if(u&&!isNaN(d))u.textContent="✓ Actualizado el "+d.toLocaleDateString("es",{day:"numeric",month:"long",year:"numeric"})}
  var CH=FS.CHARS||[],ELC=FS.ELC||{},owned=FS.owned||{};
  function portrait(c,cls){return '<span class="'+(cls||"fp")+'" style="background-image:url(\''+c.p+'\')"></span>'}
  function go(c){location.href="personaje.html?id="+encodeURIComponent(c.id)}
  var TC={S:"#ff5d6c",A:"#f0a43a",B:"#e9d34a",C:"#5fd38a",D:"#5fb2ff",E:"#9a8cff"};
  var TD={S:"Los mejores del juego",A:"Muy buenos",B:"Buenos con equipo",C:"Sirven en casos puntuales",D:"Flojos",E:"Muy flojos"};
  function daySeed(k){var d=Math.floor(Date.now()/864e5),s=d+":"+k,h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h)^s.charCodeAt(i);return h>>>0}
  function shuffle(a,seed){a=a.slice();var s=seed|0;function r(){s=(s+0x6d2b79f5)|0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}

  /* ---------- inicio: accesos rápidos al estilo wiki ---------- */
  if($("fs-quick")){
    var Q=[["personajes.html","Personajes",CH.length+" fichas con arma, set, gemas y simulador","#6fd6ff","img/40678678a6.webp"],
           ["tierlist.html","Tier list","Los mejores para PvE y PvP este mes","#ff6b7a","img/nav-tier.webp"],
           ["herramientas.html","Herramientas","Armar equipo, tiendas y checklists","#47dca0","🛠"],
           ["eventos.html","Eventos del mes","Qué cierra pronto y qué hacer en cada uno","#f0c46a","📅"]];
    $("fs-quick").innerHTML=Q.map(function(q){return '<a class="qk" href="'+q[0]+'" style="--a:'+q[3]+'"><span class="qk-i">'+q[4]+'</span><b>'+q[1]+'</b><span>'+q[2]+'</span></a>'}).join("");
  }

  /* ---------- tier list ---------- */
  if($("tl-hub")){
    var mode=(location.hash==="#pvp")?"pvp":"pve",fe={},fc={},fr={},q="";
    function flag(m){var key=m==="pvp"?"rp":"rk",S=shuffle(CH.filter(function(c){return c[key]==="S"}),daySeed(m)).slice(0,12);
      return '<button type="button" class="flag '+m+'" data-mode="'+m+'" aria-pressed="'+(mode===m)+'"><div class="flag-art">'+S.slice(0,6).map(function(c){return portrait(c,"fa")}).join("")+'<div class="flag-row">'+S.slice(6,12).map(function(c){return portrait(c,"fb")}).join("")+'</div></div><span class="flag-k"><i></i>'+(m==="pvp"?"Arena y RTA":"Historia, jefes y torres")+'</span><h2>Tier list '+(m==="pvp"?"PvP":"PvE")+'</h2><p>'+(m==="pvp"?"Quién gana en la arena: velocidad, control y daño de apertura.":"Quién rinde más contra jefes, en historia y en contenido difícil.")+'</p><span class="flag-cta">Ver '+CH.filter(function(c){return c[key]}).length+' personajes</span></button>'}
    $("tl-hub").innerHTML=flag("pve")+'<div class="vs" aria-hidden="true">VS</div>'+flag("pvp");
    var EL=FS.ELS||[],CL=FS.CLS||[];
    $("tl-filt").innerHTML='<input type="search" id="tl-q" placeholder="Buscar personaje…" aria-label="Buscar personaje"><div class="fgrp">'+EL.map(function(e){return '<button type="button" class="fchip" data-f="e" data-v="'+e+'" aria-pressed="false">'+ico(EI[e])+e+'</button>'}).join("")+'</div><div class="fgrp">'+CL.map(function(c){return '<button type="button" class="fchip" data-f="c" data-v="'+c+'" aria-pressed="false">'+ico(CI[c])+c+'</button>'}).join("")+'</div><div class="fgrp">'+[3,2,1].map(function(r){return '<button type="button" class="fchip" data-f="r" data-v="'+r+'" aria-pressed="false">'+"★".repeat(r)+'</button>'}).join("")+'<button type="button" class="fchip clr" id="tl-clr">Limpiar</button></div>';
    function any(o){for(var k in o)if(o[k])return true;return false}
    function draw(){var key=mode==="pvp"?"rp":"rk";
      document.querySelectorAll("#tl-hub .flag").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.mode===mode)});
      $("tl-title").textContent="Tier list "+(mode==="pvp"?"PvP":"PvE");
      var L=CH.filter(function(c){return c[key]&&(!any(fe)||fe[c.e])&&(!any(fc)||fc[c.c])&&(!any(fr)||fr[c.r])&&(!q||nz(c.full+" "+c.n+" "+(c.nick||"")).indexOf(q)>-1)});
      $("tl-count").textContent=L.length+" personajes";
      $("tl-rows").innerHTML=["S","A","B","C","D","E"].map(function(t){var R=L.filter(function(c){return c[key]===t}).sort(function(a,b){return b.r-a.r||a.full.localeCompare(b.full)});if(!R.length)return "";
        return '<section class="trow" style="--tc:'+TC[t]+'"><div class="tlab"><b>'+t+'</b><span>'+TD[t]+'</span><small>'+R.length+'</small></div><div class="tgrid">'+R.map(function(c){return '<a class="tcard'+(owned[c.id]?" has":"")+'" href="personaje.html?id='+encodeURIComponent(c.id)+'" title="'+esc(c.full)+'" style="--ec:var('+ELC[c.e]+')">'+portrait(c,"tp")+(owned[c.id]?'<em>✓</em>':'')+'<span class="tn">'+esc(c.full)+'</span><span class="tm">'+ico(EI[c.e],"ti")+ico(CI[c.c],"ti")+esc(c.c)+'</span></a>'}).join("")+'</div></section>'}).join("")||'<p class="tl-empty">No hay personajes con esos filtros.</p>'}
    $("tl-hub").addEventListener("click",function(e){var b=e.target.closest("[data-mode]");if(!b)return;mode=b.dataset.mode;history.replaceState(null,"","#"+mode);draw();$("tl-title").scrollIntoView({behavior:"smooth",block:"start"})});
    $("tl-filt").addEventListener("click",function(e){var b=e.target.closest("[data-f]");if(b){var o={e:fe,c:fc,r:fr}[b.dataset.f];o[b.dataset.v]=!o[b.dataset.v];b.setAttribute("aria-pressed",!!o[b.dataset.v]);draw();return}
      if(e.target.id==="tl-clr"){fe={};fc={};fr={};q="";$("tl-q").value="";document.querySelectorAll("#tl-filt [data-f]").forEach(function(x){x.setAttribute("aria-pressed","false")});draw()}});
    $("tl-q").addEventListener("input",function(){q=nz(this.value.trim());draw()});
    draw();
  }


  /* ---------- fondos: galería de imágenes del juego (datos en fondos-data.js) ---------- */
  if($("fgal")&&window.FONDOS){(function(){
    var IMG="https://img.outerpedia.com/images/",FD=window.FONDOS,
      CATS=[["Full:Events","Eventos","w"],["HeroFullArt","Personajes","p"],["Banner","Banners","w"],["Full:Scenario","Historia","w"],["Art","Demiurgos","w"],["Cutin","Cut-in","t"],["Full:Others","Otros","w"],["Emotes","Emoticonos","s"]].filter(function(c){return (FD[c[0]]||[]).length}),
      cur=CATS[0],list=[],shown=0,STEP=36,idx=0;
    function live(cat,f){return cat==="HeroFullArt"&&!/@\d+$/.test(f)}
    function src(cat,f){return live(cat,f)?IMG+"characters/full/"+f+".webp":IMG+"download/"+(cat.indexOf("Full")===0?"Full":cat)+"/"+encodeURIComponent(f)+".webp"}
    function dl(cat,f){return live(cat,f)||cat==="HeroFullArt"?src(cat,f):IMG+"download/"+(cat.indexOf("Full")===0?"Full":cat)+"/"+encodeURIComponent(f)+".png"}
    var CH={};((window.FS&&window.FS.CHARS)||[]).forEach(function(c){CH[c.id]=c.full||c.n});
    function name(cat,f){var m=/(\d{7})/.exec(f);if((cat==="HeroFullArt"||cat==="Cutin"||cat==="Art")&&m&&CH[m[1]])return CH[m[1]];
      return f.replace(/^T_|^IMG_/,"").replace(/_/g," ")}
    $("ftabs").innerHTML=CATS.map(function(c,i){return '<button type="button" data-i="'+i+'" aria-pressed="'+(i===0)+'">'+c[1]+' <small>'+FD[c[0]].length+'</small></button>'}).join("");
    function more(){var g=$("fgal"),h="";list.slice(shown,shown+STEP).forEach(function(x,k){var i=shown+k;
        h+='<button type="button" class="fit '+cur[2]+'" data-i="'+i+'" aria-label="Ver '+esc(name(cur[0],x[0]))+'"><img loading="lazy" src="'+src(cur[0],x[0])+'" alt="" onerror="this.closest(\'.fit\').classList.add(\'off\')"></button>'});
      g.insertAdjacentHTML("beforeend",h);shown=Math.min(shown+STEP,list.length);
      $("fmore").hidden=shown>=list.length;$("fcount").textContent="Mostrando "+shown+" de "+list.length+" imágenes"}
    function pick(i){cur=CATS[i];list=FD[cur[0]].slice();if(cur[0]!=="HeroFullArt"&&cur[0]!=="Cutin"&&cur[0]!=="Emotes")list.sort(function(a,b){return a[0]<b[0]?1:-1});shown=0;$("fgal").className="fgrid g-"+cur[2];$("fgal").innerHTML="";more()}
    $("ftabs").addEventListener("click",function(e){var b=e.target.closest("[data-i]");if(!b)return;$("ftabs").querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b)});pick(+b.dataset.i)});
    $("fmore").addEventListener("click",more);
    var V=$("fview");
    function open(i){idx=(i+list.length)%list.length;var x=list[idx];$("fv-img").src=src(cur[0],x[0]);$("fv-img").alt=name(cur[0],x[0]);
      $("fv-cap").textContent=name(cur[0],x[0])+" · "+x[1]+"×"+x[2];$("fv-dl").href=dl(cur[0],x[0]);if(!V.open)V.showModal()}
    $("fgal").addEventListener("click",function(e){var b=e.target.closest(".fit");if(b)open(+b.dataset.i)});
    $("fv-x").onclick=function(){V.close()};$("fv-prev").onclick=function(){open(idx-1)};$("fv-next").onclick=function(){open(idx+1)};
    V.addEventListener("click",function(e){if(e.target===V)V.close()});
    V.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")open(idx-1);if(e.key==="ArrowRight")open(idx+1)});
    pick(0);
  })()}
  /* ---------- noticias: feed estilo red social ---------- */

  /* ---------- inicio: "Lo nuevo" y video más reciente (todo sale de datos-auto.js) ---------- */
  if(document.getElementById("hnew")){(function(){
    var A=window.AUTO||{},RS=window.RESUMENES||{},F=window.FS||{},now=Date.now();
    function fd(f){return new Date((f.length<=10?f+"T12:00:00Z":f)).toLocaleDateString("es",{day:"numeric",month:"short"})}
    function dl(iso){return Math.ceil((new Date(iso.length<=10?iso+"T23:59:59Z":iso)-now)/864e5)}
    var N=(A.news||[]).filter(function(n){return n.k!=="video"}),up=N.filter(function(n){return n.k==="update"&&!/maintenance|mantenimiento/i.test(n.t)})[0]||N[0];
    if(up){var es=RS[up.t];if(typeof es==="string")es=[up.t,es];
      $("hnew-meta").textContent="Actualización oficial · "+fd(up.f);
      $("hnew-t").textContent=es?es[0]:up.t.replace(/^\[[^\]]*\]\s*/,"");
      var d=es?es[1]:up.d||"";$("hnew-d").textContent=d.length>230?d.slice(0,d.lastIndexOf(" ",228))+"…":d}
    var L=[],B=(F.BAN||[]).filter(function(b){return dl(b.end)>=0}).sort(function(a,b){return a.start<b.start?1:-1})[0];
    if(B){var c=(F.CHARS||[]).filter(function(x){return x.id===B.id})[0];L.push("<b>Banner nuevo:</b> "+esc(c?(c.full||c.n):B.name)+", hasta el "+fd(B.end))}
    var J=(F.JC||[]).filter(function(j){return new Date(j.start)<=now&&dl(j.end)>0})[0];
    if(J)L.push("<b>Desafío Conjunto:</b> "+esc(J.n)+" (quedan "+dl(J.end)+" días)");
    var E=(F.EVENTS||[]).filter(function(e){return dl(e[2])>0}).sort(function(a,b){return a[2]<b[2]?-1:1})[0];
    if(E)L.push("<b>Cierra pronto:</b> "+esc(E[0])+" ("+(dl(E[2])<=1?"hoy":dl(E[2])+" días")+")");
    var C=(F.CODES||[]).filter(function(x){return dl(x[2])>=0});
    if(C.length)L.push('<b>Códigos:</b> '+C.length+' activos, el más nuevo <a href="codigos.html">'+esc(C[C.length-1][0])+'</a>');
    $("hnew-l").innerHTML=L.map(function(x){return "<li>"+x+"</li>"}).join("");
    var P=(A.press||[]).slice(0,3);
    $("hnew-press").innerHTML=P.length?'<h3>En la prensa</h3>'+P.map(function(a){return '<a href="'+esc(a.u)+'" target="_blank" rel="noopener"><span>'+esc(a.src||"Artículo")+' · '+fd(a.f)+'</span>'+esc(RS[a.t]&&typeof RS[a.t]!=="string"?RS[a.t][0].replace(/^[^:]+:\s*/,"").replace(/^./,function(x){return x.toUpperCase()}):a.t)+'</a>'}).join(""):"";
    if(up||L.length)$("hnew").hidden=false;
    var V=(A.news||[]).filter(function(n){return n.k==="video"&&n.y})[0],hv=document.getElementById("hvid");
    if(V&&hv&&hv.dataset.y!==V.y){var nm=V.t.replace(/^\[OUTERPLANE\]\s*/i,"").replace(/\s*\(VA\..*$/,"");
      hv.dataset.y=V.y;hv.style.backgroundImage="url(https://i.ytimg.com/vi/"+V.y+"/maxresdefault.jpg)";hv.setAttribute("aria-label","Reproducir video de "+nm);
      document.getElementById("h-vid").textContent=nm;var tx=document.querySelector(".hvid-tx p.small");if(tx)tx.textContent="Video oficial publicado el "+fd(V.f)+".";
      var lk=document.querySelectorAll(".hvid-tx p.small a")[1];if(lk)lk.remove()}
  })()}
  if(document.getElementById("hvid")){document.getElementById("hvid").addEventListener("click",function(){var b=this,f=document.createElement("iframe");f.className="hvid-play";f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.y+"?autoplay=1&rel=0";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.title="Video de Santa Sweetheart Luna";b.replaceWith(f)})}
  if($("xfeed")){
    var KT={update:["Actualización","#6fd6ff"],dev:["Nota de los devs","#9be15d"],notice:["Aviso","#f0c46a"],event:["Evento","#ff6bd5"],"known-issue":["Problemas conocidos","#ff9b5e"],gremio:["Gremio FuegoSur","#47dca0"],video:["Video","#ff4d6d"],prensa:["Prensa","#b39dff"]};
    var RS=window.RESUMENES||{},A=window.AUTO||{},P=[];
    (A.news||[]).forEach(function(n){var es=RS[n.t];if(typeof es==="string")es=[n.t,es];P.push({f:n.f,k:n.k||"notice",t:es?es[0]:n.t,d:es?es[1]:n.d,es:!!es||n.k==="video",src:"of",i:n.i||[],y:n.y,u:n.u,c:n.c})});
    (A.press||[]).forEach(function(n){var es=RS[n.t];if(typeof es==="string")es=[n.t,es];P.push({f:n.f,k:"prensa",t:es?es[0]:n.t,d:es?es[1]:"",es:true,src:"pr",u:n.u,so:n.src||"Prensa"})});
    (window.NEWS||[]).forEach(function(n){if((A.news||[]).some(function(a){return a.t===n.t}))return;P.push({f:n.f,k:"gremio",t:n.t,d:n.d||"",u:n.u,es:true,src:"g"})});
    P.sort(function(a,b){return a.f<b.f?1:a.f>b.f?-1:0});
    function ago(f){var d=Math.floor((Date.now()-new Date(f+"T12:00:00Z"))/864e5);return d<=0?"hoy":d===1?"hace 1 día":d<7?"hace "+d+" días":new Date(f+"T12:00:00Z").toLocaleDateString("es",{day:"numeric",month:"short"})}
    function med(p){
      if(p.y)return '<button type="button" class="xvid" data-y="'+esc(p.y)+'" aria-label="Reproducir video" style="background-image:url(https://i.ytimg.com/vi/'+esc(p.y)+'/hqdefault.jpg)"><span class="xplay" aria-hidden="true"></span></button>';
      var I=(p.i||[]).slice(0,4);if(!I.length)return "";
      return '<div class="xmed n'+I.length+'">'+I.map(function(u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(u)+'" alt="" onerror="var a=this.parentNode,m=a.parentNode;a.remove();if(!m.children.length)m.remove();else m.className=\'xmed n\'+m.children.length"></a>'}).join("")+'</div>'}
    $("xfeed").addEventListener("click",function(e){var b=e.target.closest(".xvid");if(!b)return;var f=document.createElement("iframe");f.className="xvid";f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.y+"?autoplay=1&rel=0";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;f.title="Video";b.replaceWith(f)});
    var flt="";
    function draw(){var L=P.filter(function(p){return !flt||p.k===flt});
      $("xfeed").innerHTML=L.map(function(p){var k=KT[p.k]||KT.notice,of=p.src==="of";
        var wa="https://api.whatsapp.com/send?text="+encodeURIComponent((p.es&&of?p.t+"\n\n"+p.d:p.t+(p.d?"\n\n"+p.d:""))+"\n\nVía Guía FuegoSur: "+location.origin+location.pathname);
        return '<article class="xpost"><img class="xpav" src="'+(p.src==="pr"?"img/nav-news.webp":of?"img/nav-tier.webp":"icon-192.png")+'" alt=""><div class="xpc"><div class="xph"><b>'+(p.src==="pr"?esc(p.so)+" · artículo":of?(p.y?"OUTERPLANE · video oficial":"OUTERPLANE · aviso oficial"):"Gremio FuegoSur")+'</b><span>'+ago(p.f)+'</span><i class="xk" style="--k:'+k[1]+'">'+k[0]+'</i></div>'+
          '<h3 class="xpt">'+esc(p.t)+'</h3>'+(p.d?'<div class="xbub">'+esc(p.d)+(of&&!p.es?'<em>Texto original en inglés</em>':'')+'</div>':'')+med(p)+(p.c?'<details class="xfull"><summary>Ver el aviso completo aquí</summary><div class="xtxt" lang="en">'+esc(p.c)+'</div>'+(p.u?'<a class="xtr" href="https://translate.google.com/translate?sl=en&tl=es&u='+encodeURIComponent(p.u)+'" target="_blank" rel="noopener">Leerlo traducido al español (Google)</a>':'')+'</details>':'')+
          '<div class="xact">'+(p.y?'<a href="https://www.youtube.com/watch?v='+esc(p.y)+'" target="_blank" rel="noopener">Ver en YouTube</a>':'')+(of&&p.u&&!p.y?'<a href="'+esc(p.u)+'" target="_blank" rel="noopener">Aviso original</a>':'')+(p.src==="pr"?'<a href="'+esc(p.u)+'" target="_blank" rel="noopener">Leer artículo</a>':of?'<a href="https://x.com/outerplane" target="_blank" rel="noopener">Ver en X</a>':(p.u?'<a href="'+esc(p.u)+'" target="_blank" rel="noopener">Abrir enlace</a>':''))+'<a href="'+wa+'" target="_blank" rel="noopener">Compartir por WhatsApp</a></div></div></article>'}).join("")||'<p class="small" style="padding:20px">No hay noticias en esta categoría.</p>'}
    $("xtabs").addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b)return;flt=b.dataset.k;$("xtabs").querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b)});draw()});
    draw();
  }

  /* ---------- herramientas ---------- */
  if($("tools")){
    var T=[["planificador.html","Planificador de equipos","Arma tu equipo de 4 y mira qué buffs, debuffs, Ráfagas y cadena aporta cada uno. Compártelo por link.","#ffb35c","img/guias/CM_Adventure_Cooperation.webp"],
           ["guias.html","Guías de jefes","Grieta del Caos, incursión, jefe del mundo, torre y más: mecánicas, inmunidades y equipos.","#c48bff","img/guias/CM_Adventure_Chaos_Lift.webp"],
           ["equipo.html","Catálogo de equipo","Armas, accesorios, talismanes, sets y exclusivos, con dónde sale cada uno.","#e0524f","img/guias/TI_Item_Craft_Material_10.webp"],
           ["armar-equipo.html","Armar equipo","Elige 4 personajes y te dice qué le falta al equipo: sanador, tanque, cadena y elementos.","#8b7bff","img/e57dd63076.webp"],
           ["tierlist.html","Tier list PvE y PvP","Rankings por modo, con filtros por elemento, clase y estrellas.","#ff6b7a","img/nav-tier.webp"],
           ["personajes.html","Builds y gemas","Arma, accesorio, talismán, set, gemas y simulador de stats de cada personaje.","#6fd6ff","img/40678678a6.webp"],
           ["tiendas.html","Prioridad de tiendas","Qué comprar primero en cada tienda con su moneda.","#f0c46a","img/dc7960ab14.webp"],
           ["cada-dia.html","Checklist diaria","Las tareas del día con progreso que se reinicia solo.","#47dca0","img/17759d4469.webp"],
           ["cada-semana.html","Checklist semanal","Lo que conviene hacer antes del reinicio del lunes.","#47dca0","img/2a1eb1966e.webp"],
           ["jefes.html","Equipos para jefes","Raid del gremio y Jefe Mundial con los equipos recomendados.","#ff9b5e","img/06a967f7a8.webp"],
           ["codigos.html","Códigos activos","Cupones vigentes con botón para copiar y marcar los canjeados.","#f0c46a","img/9da7e05ea6.webp"],
           ["fondos.html","Fondos del juego","Más de 900 ilustraciones de eventos, personajes e historia para descargar.","#8b7bff","img/nav-fondos.webp"]];
    $("tools").innerHTML=T.map(function(t){return '<a class="tool" href="'+t[0]+'" style="--a:'+t[3]+'"><span class="tool-i"><img src="'+t[4]+'" alt=""></span><div><b>'+t[1]+'</b><p>'+t[2]+'</p></div><span class="tool-go" aria-hidden="true">›</span></a>'}).join("");
  }
})();
