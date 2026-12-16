/* FuegoSur · Guías (datos de Outerpedia, MIT © 2026 Sevih, traducidos y ordenados por el bot) */
(function(){
  var IMG="https://img.outerpedia.com/images/";
  var EI={fire:"img/el-fire.webp",water:"img/el-water.webp",earth:"img/el-earth.webp",light:"img/el-light.webp",dark:"img/el-dark.webp"};
  var EN={fire:"Fuego",water:"Agua",earth:"Tierra",light:"Luz",dark:"Oscuridad"};
  var EC={fire:"--fire",water:"--water",earth:"--earth",light:"--light",dark:"--dark"};
  var CI={striker:"img/cl-striker.webp",defender:"img/cl-defender.webp",ranger:"img/cl-ranger.webp",mage:"img/cl-mage.webp",healer:"img/cl-healer.webp"};
  var CN={striker:"Atacante",defender:"Defensor",ranger:"Ranger",mage:"Mago",healer:"Sanador"};
  var CC={"general-guides":"#8fb4ff","adventure":"#ffb35c","chaos-rift":"#c48bff","guild-raid":"#ffd36b","world-boss":"#ff7a6b","dimensional-singularity":"#6be3ff","joint-challenge":"#7dff9e","special-request":"#ff9bd2","irregular-extermination":"#ff6b9b","skyward-tower":"#9bc7ff","adventure-license":"#e2c58f","monad-gate":"#b2a1ff","other":"#c5ccd9"};
  var STAT=[["hp","Vida"],["atk","Ataque"],["def","Defensa"],["speed","Velocidad"],["buff_chance","Efectividad"],["buff_resist","RES"],["critical_rate","Tasa CRIT"],["damage_boost","Daño +"]];
  var SKT={first:"Básica",second:"Habilidad 2",ultimate:"Definitiva"};
  var main=document.getElementById("gu-main"),crumb=document.getElementById("gu-crumb");
  var IDX=null,FSC=(window.FS&&window.FS.CHARS)||[];
  var OWN=(window.FS&&window.FS.owned)||{};
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function nz(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
  function q(k){return new URLSearchParams(location.search).get(k)}
  function go(p){history.pushState(null,"",p);render();scrollTo({top:0,behavior:"instant"in window?"instant":"auto"})}
  function img(src,cls,alt,fb){return '<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt||"")+'" loading="lazy" decoding="async" onerror="this.onerror=null;'+(fb?"this.src='"+fb+"'":"this.style.visibility='hidden'")+'">'}
  function fecha(d){if(!d)return"";try{return new Date(d+"T12:00:00").toLocaleDateString("es",{day:"numeric",month:"short",year:"numeric"})}catch(e){return d}}
  function num(n){return n==null?"—":Number(n).toLocaleString("es")}

  /* texto con marcas: **negrita**, [[E:fire|Fuego]], [[C:defender|Defensor]], [[D:Quemadura]], [[B:Inmunidad]], [[P:id|Nombre]] */
  function txt(t){
    var h=esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
    h=h.replace(/\[\[E:(\w+)\|([^\]]+)\]\]/g,function(_,e,n){return '<span class="gx ge" style="--ec:var('+(EC[e]||"--mut")+')">'+(EI[e]?'<img src="'+EI[e]+'" alt="">':"")+n+'</span>'});
    h=h.replace(/\[\[C:(\w+)\|([^\]]+)\]\]/g,function(_,c,n){return '<span class="gx cl">'+(CI[c]?'<img src="'+CI[c]+'" alt="">':"")+n+'</span>'});
    h=h.replace(/\[\[D:([^\]]+)\]\]/g,'<span class="gx db">$1</span>').replace(/\[\[B:([^\]]+)\]\]/g,'<span class="gx bf">$1</span>');
    h=h.replace(/\[\[P:(\d+)\|([^\]]+)\]\]/g,'<a class="gx pj" href="personaje.html?id=$1">$2</a>');
    return h.split(/\n{2,}/).map(function(p){return "<p>"+p.replace(/\n/g,"<br>")+"</p>"}).join("");
  }
  function pj(c,small){
    var f=c.id&&FSC.filter(function(x){return x.id===c.id})[0];
    var src=c.id?IMG+"characters/portrait/CT_"+c.id+".webp":"";
    var mine=c.id&&OWN[c.id];
    var inner=(src?img(src,"gp-img",c.n):'<span class="gp-img gp-none">?</span>')+(f&&f.e?'<span class="gp-el" style="--ec:var('+(EC[{Fuego:"fire",Agua:"water",Tierra:"earth",Luz:"light",Oscuridad:"dark"}[f.e]]||"--mut")+')"></span>':"")+(mine?'<em class="gp-own" title="Lo tienes">✓</em>':"")+'<span class="gp-n">'+esc(c.n)+'</span>';
    return c.id?'<a class="gp'+(small?" sm":"")+(mine?" has":"")+'" href="personaje.html?id='+encodeURIComponent(c.id)+'">'+inner+'</a>':'<span class="gp'+(small?" sm":"")+'">'+inner+'</span>';
  }

  function carga(){
    if(IDX)return Promise.resolve(IDX);
    return fetch("guias/indice.json").then(function(r){return r.json()}).then(function(d){IDX=d;return d});
  }

  /* ---------- portada de guías: categorías ---------- */
  function hub(){
    crumb.innerHTML="";
    var total=IDX.guias.length;
    var rec=IDX.guias.filter(function(g){return g.up}).sort(function(a,b){return a.up<b.up?1:-1}).slice(0,6);
    main.innerHTML='<div class="gu-search"><input id="gu-q" type="search" placeholder="Busca una guía o jefe: Gustav, Amadeus, torre…" aria-label="Buscar guías"><span class="gu-count">'+total+' guías</span></div><div id="gu-qres"></div>'+
      '<h2 class="gu-h">Categorías</h2><div class="gu-cats">'+IDX.cats.map(function(c){
        return '<a class="gu-cat" href="guias.html?c='+c.id+'" style="--cc:'+(CC[c.id]||"#8fb4ff")+'"><span class="gu-ci">'+img("img/guias/"+c.icon+".webp","",c.n)+'</span><span class="gu-ct"><b>'+esc(c.n)+'</b><small>'+esc(c.d)+'</small></span><em>'+c.c+'</em></a>'}).join("")+'</div>'+
      '<a class="gu-jefes" href="jefes.html"><b>Equipos rápidos para la raid del gremio y el jefe mundial</b><span>La página Jefes resume los equipos de la temporada actual →</span></a><h2 class="gu-h">Actualizadas hace poco</h2><div class="gu-list">'+rec.map(card).join("")+'</div>';
    var inp=document.getElementById("gu-q"),res=document.getElementById("gu-qres");
    inp.addEventListener("input",function(){var v=nz(inp.value.trim());if(v.length<2){res.innerHTML="";return}
      var r=IDX.guias.filter(function(g){return nz(g.t+" "+g.d).indexOf(v)>=0}).slice(0,12);
      res.innerHTML=r.length?'<div class="gu-list">'+r.map(card).join("")+'</div>':'<p class="gu-empty">No encontré guías con «'+esc(inp.value)+'». Prueba con el nombre del jefe.</p>'});
  }
  function catN(id){var c=IDX.cats.filter(function(x){return x.id===id})[0];return c?c.n:id}
  function card(g){
    var pic=g.bi?IMG+"ui/boss/MT_"+g.bi+".webp":(g.icon?IMG+"ui/guides/"+g.icon+".webp":"");
    var cat=IDX.cats.filter(function(x){return x.id===g.cat})[0];
    return '<a class="gu-g" href="guias.html?g='+encodeURIComponent(g.id)+'" style="--cc:'+(CC[g.cat]||"#8fb4ff")+';--ec:var('+(EC[g.el]||"--line")+')">'+
      '<span class="gu-gi">'+(pic?img(pic,"",g.t,cat?"img/guias/"+cat.icon+".webp":""):"")+(g.el&&EI[g.el]?'<img class="gu-ge" src="'+EI[g.el]+'" alt="'+EN[g.el]+'">':"")+'</span>'+
      '<span class="gu-gt"><small>'+esc(catN(g.cat))+(g.up?' · '+fecha(g.up):"")+'</small><b>'+esc(g.t.replace(/^[^:：]+[:：]\s*/,"")||g.t)+'</b><span>'+esc(g.d.replace(/\[\[[A-Z]:(?:\w+\|)?([^\]]+)\]\]/g,"$1").replace(/\*\*/g,""))+'</span></span></a>';
  }

  /* ---------- lista de una categoría ---------- */
  function cat(id){
    var c=IDX.cats.filter(function(x){return x.id===id})[0];
    if(!c){hub();return}
    crumb.innerHTML='<a href="guias.html">Guías</a><span>›</span><b>'+esc(c.n)+'</b>';
    var L=IDX.guias.filter(function(g){return g.cat===id}).sort(function(a,b){return (a.o-b.o)||(a.t<b.t?-1:1)});
    var els=[];L.forEach(function(g){if(g.el&&els.indexOf(g.el)<0)els.push(g.el)});
    main.innerHTML='<div class="gu-head" style="--cc:'+(CC[id]||"#8fb4ff")+'"><span class="gu-ci">'+img("img/guias/"+c.icon+".webp","",c.n)+'</span><div><h2>'+esc(c.n)+'</h2><p>'+esc(c.d)+'</p></div></div>'+
      (els.length>1?'<div class="chips gu-f" role="group" aria-label="Filtrar por elemento"><button class="chip" aria-pressed="true" data-e="">Todos</button>'+els.map(function(e){return '<button class="chip" aria-pressed="false" data-e="'+e+'"><img src="'+EI[e]+'" alt="">'+EN[e]+'</button>'}).join("")+'</div>':"")+
      '<div class="gu-list" id="gu-l">'+L.map(card).join("")+'</div>';
    [].forEach.call(main.querySelectorAll(".gu-f .chip"),function(b){b.addEventListener("click",function(){
      [].forEach.call(main.querySelectorAll(".gu-f .chip"),function(x){x.setAttribute("aria-pressed",x===b)});
      var e=b.dataset.e;document.getElementById("gu-l").innerHTML=L.filter(function(g){return !e||g.el===e}).map(card).join("")})});
  }

  /* ---------- una guía ---------- */
  function bossPanel(b){
    var st=STAT.filter(function(s){return b.stats&&b.stats[s[0]]!=null}).map(function(s){var v=b.stats[s[0]];if(s[0]==="critical_rate"||s[0]==="damage_boost")v=(v/10)+"%";else v=num(v);return '<div><small>'+s[1]+'</small><b>'+v+'</b></div>'}).join("");
    return '<section class="gu-boss" style="--ec:var('+(EC[b.el]||"--line")+')">'+
      '<div class="gb-top">'+img(IMG+"ui/boss/MT_"+b.icon+".webp","gb-img",b.n)+'<div><div class="eyebrow">Jefe</div><h3>'+esc(b.n)+'</h3><div class="gb-tags">'+(b.el?'<span class="gx ge" style="--ec:var('+EC[b.el]+')"><img src="'+EI[b.el]+'" alt="">'+EN[b.el]+'</span>':"")+(b.cl?'<span class="gx cl"><img src="'+(CI[b.cl]||"")+'" alt="">'+(CN[b.cl]||b.cl)+'</span>':"")+(b.rage&&b.rage.length?'<span class="gx db">Furia cada '+b.rage[0]+' turnos</span>':"")+'</div></div></div>'+
      (st?'<div class="gb-stats">'+st+'</div><p class="gb-note">Valores máximos del jefe según Outerpedia.</p>':"")+
      (b.inm&&b.inm.length?'<div class="gb-inm"><b>Es inmune a</b><div>'+b.inm.map(function(x){return '<span class="gx im">'+esc(x)+'</span>'}).join("")+'</div></div>':"")+
      (b.sk&&b.sk.length?'<details class="gb-sk"><summary>Habilidades del jefe ('+b.sk.length+')</summary>'+b.sk.map(function(s){return '<div class="gb-s"><h4>'+esc(s.n)+(SKT[s.t]?' <small>'+SKT[s.t]+'</small>':s.t&&s.t.indexOf("rage")===0?' <small>Furia</small>':' <small>Pasiva</small>')+'</h4>'+txt(s.d)+'</div>'}).join("")+'</details>':"")+
    '</section>';
  }
  function bloque(b,prefijo){
    var h="",nav=[];
    function sec(id,t,body){nav.push([prefijo+id,t]);h+='<section class="gu-sec" id="'+prefijo+id+'"><h3>'+t+'</h3>'+body+'</section>'}
    if(b.txt&&b.txt.length)sec("info","Cómo funciona",b.txt.map(function(x){return txt(x.x)}).join(""));
    if(b.tips&&b.tips.length)sec("tips","Consejos clave",'<ul class="gu-tips">'+b.tips.map(function(t){return "<li>"+txt(t).replace(/^<p>|<\/p>$/g,"")+"</li>"}).join("")+'</ul>');
    if(b.rec&&b.rec.length)sec("rec","Personajes recomendados",b.rec.map(function(s){return (s.t?'<h4 class="gu-h4">'+esc(s.t)+'</h4>':"")+'<div class="gu-recs">'+s.g.map(function(g){return '<div class="gu-rec"><div class="gu-rc">'+g.c.map(function(c){return pj(c,true)}).join("")+'</div>'+(g.r?'<div class="gu-rr">'+txt(g.r)+'</div>':"")+'</div>'}).join("")+'</div>'}).join(""));
    if(b.teams&&b.teams.length)sec("eq","Equipos",'<p class="gu-tip">Cada columna es un puesto del equipo. El primero es la mejor opción; los de abajo, alternativas.</p>'+b.teams.map(function(t){return (t.t?'<h4 class="gu-h4">'+esc(t.t)+'</h4>':"")+'<div class="gu-team">'+t.s.map(function(sl,i){return '<div class="gu-slot"><span class="gu-sn">Puesto '+(i+1)+'</span>'+sl.map(function(c,j){return pj(c,j>0)}).join("")+'</div>'}).join("")+'</div>'+(t.n?'<div class="gu-rr">'+txt(t.n)+'</div>':"")}).join(""));
    if(b.vid&&b.vid.length)sec("vid","Videos",'<div class="gu-vids">'+b.vid.map(function(v){return '<a class="gu-v" href="https://www.youtube.com/watch?v='+encodeURIComponent(v.id)+'" target="_blank" rel="noopener">'+img("https://i.ytimg.com/vi/"+v.id+"/mqdefault.jpg","",v.t)+'<span><b>'+esc(v.t)+'</b><small>'+esc(v.a)+'</small></span></a>'}).join("")+'</div>');
    return {h:h,nav:nav};
  }
  function guia(id){
    main.innerHTML='<p class="gu-empty">Cargando guía…</p>';
    fetch("guias/g/"+encodeURIComponent(id)+".json").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(g){
      var c=IDX.cats.filter(function(x){return x.id===g.cat})[0]||{n:g.cat,icon:""};
      crumb.innerHTML='<a href="guias.html">Guías</a><span>›</span><a href="guias.html?c='+g.cat+'">'+esc(c.n)+'</a><span>›</span><b>'+esc(g.t.replace(/^[^:：]+[:：]\s*/,""))+'</b>';
      document.title=g.t+" · Guías FuegoSur";
      var b=bloque(g,"");
      var vers="";
      if(g.ver&&g.ver.length){
        vers='<section class="gu-sec" id="ver"><h3>Por temporada</h3><div class="chips" id="gu-vc" role="group" aria-label="Elegir temporada">'+g.ver.map(function(v,i){return '<button class="chip" aria-pressed="'+(i===0)+'" data-i="'+i+'">'+esc(v.v)+'</button>'}).join("")+'</div><div id="gu-vb"></div></section>';
        b.nav.push(["ver","Por temporada"]);
      }
      main.innerHTML='<article class="gu-art" style="--cc:'+(CC[g.cat]||"#8fb4ff")+'"><header class="gu-ah"><span class="gu-ci">'+img("img/guias/"+c.icon+".webp","",c.n)+'</span><div><div class="eyebrow">'+esc(c.n)+(g.up?' · actualizada el '+fecha(g.up):"")+'</div><h2>'+esc(g.t)+'</h2>'+(g.d?'<div class="gu-ad">'+txt(g.d)+'</div>':"")+'</div></header>'+
        (b.nav.length>1?'<nav class="gu-toc" aria-label="Secciones de la guía">'+b.nav.map(function(n){return '<a href="#'+n[0]+'">'+n[1]+'</a>'}).join("")+'</nav>':"")+
        '<div class="gu-cols"><div class="gu-body">'+b.h+vers+(b.h||vers?"":'<p class="gu-empty">Esta guía todavía no tiene texto. Mira los datos del jefe.</p>')+
        '<div class="gu-ask"><img src="https://img.outerpedia.com/images/download/Emotes/T_Chat_Emoticon_35.webp" alt="" onerror="this.remove()"><div><b>¿Dudas con este jefe?</b><span>Pregúntale a Tamya y mándale foto de tus personajes: te arma el equipo.</span></div><button type="button" class="chip" id="gu-tamya">Preguntar a Tamya</button></div></div>'+
        (g.boss&&g.boss.length?'<aside class="gu-side">'+g.boss.map(bossPanel).join("")+'</aside>':"")+'</div>'+
        '<p class="gu-src">Fuente: <a href="https://outerpedia.com/es/guides/'+esc(g.cat)+'/'+esc(g.slug)+'" target="_blank" rel="noopener">guía de Outerpedia</a>'+(g.a?" por "+esc(g.a):"")+'. Ordenada y traducida para FuegoSur.</p></article>';
      if(g.ver&&g.ver.length){
        var vb=document.getElementById("gu-vb");
        function pinta(i){vb.innerHTML=bloque(g.ver[i],"v"+i+"-").h||'<p class="gu-empty">Sin datos para esta temporada.</p>'}
        pinta(0);
        [].forEach.call(document.querySelectorAll("#gu-vc .chip"),function(x){x.addEventListener("click",function(){[].forEach.call(document.querySelectorAll("#gu-vc .chip"),function(y){y.setAttribute("aria-pressed",y===x)});pinta(+x.dataset.i)})});
      }
      var tb=document.getElementById("gu-tamya");
      if(tb)tb.addEventListener("click",function(){var t=document.getElementById("cb-t"),i=document.getElementById("cb-i");if(t&&i){var w=document.getElementById("cb-w");if(w&&w.hidden)t.click();i.value="¿Cómo le gano a "+(g.boss&&g.boss[0]?g.boss[0].n:g.t)+"? ("+g.t+")";i.focus()}});
    }).catch(function(){main.innerHTML='<p class="gu-empty">No encontré esa guía. <a href="guias.html">Volver a las guías</a>.</p>'});
  }

  function render(){
    carga().then(function(){
      var g=q("g"),c=q("c");
      document.title="Guías · Guía FuegoSur";
      if(g)guia(g);else if(c)cat(c);else hub();
    }).catch(function(){main.innerHTML='<p class="gu-empty">No se pudieron cargar las guías. Revisa tu conexión y recarga la página.</p>'});
  }
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a[href^='guias.html']");
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
    e.preventDefault();go(a.getAttribute("href"));
  });
  window.addEventListener("popstate",render);
  render();
})();
