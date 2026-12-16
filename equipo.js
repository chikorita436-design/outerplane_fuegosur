/* FuegoSur · Catálogo de equipo (datos del juego vía Outerpedia, MIT © 2026 Sevih) */
(function(){
  var IMG="https://img.outerpedia.com/images/";
  var EI={fire:"img/el-fire.webp",water:"img/el-water.webp",earth:"img/el-earth.webp",light:"img/el-light.webp",dark:"img/el-dark.webp"};
  var CI={striker:"img/cl-striker.webp",defender:"img/cl-defender.webp",ranger:"img/cl-ranger.webp",mage:"img/cl-mage.webp",healer:"img/cl-healer.webp"};
  var CN={striker:"Atacante",defender:"Defensor",ranger:"Ranger",mage:"Mago",healer:"Sanador"};
  var TABS=[["armas","Armas"],["acc","Accesorios"],["tal","Talismanes"],["sets","Sets de armadura"],["ee","Exclusivos"]];
  var FSC=(window.FS&&window.FS.CHARS)||[];
  var D=null,st={tab:"armas",cl:"",main:"",q:"",craft:false};
  var root=document.getElementById("eq-main");
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function nz(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
  function im(src,cls,alt){return '<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt||"")+'" loading="lazy" decoding="async" onerror="this.onerror=null;this.style.visibility=\'hidden\'">'}
  try{var h=new URLSearchParams(location.search);if(h.get("t"))st.tab=h.get("t");if(h.get("q"))st.q=h.get("q")}catch(e){}

  function pas(p){return (p||[]).map(function(x){return '<div class="eq-p"><b>'+esc(x.n)+(x.lv>1?' <small>con confianza '+x.lv+'</small>':"")+'</b><span>'+esc(x.d)+'</span></div>'}).join("")}
  function src(s){if(!s||!s.length)return "";return '<div class="eq-src"><small>Dónde sale</small>'+s.map(function(x){return x.t==="jefe"?'<span class="eq-s"'+(x.el?' style="--ec:var(--'+({fire:"fire",water:"water",earth:"earth",light:"light",dark:"dark"}[x.el])+')"':"")+'>'+(x.el&&EI[x.el]?'<img src="'+EI[x.el]+'" alt="">':"")+esc(x.n)+(x.m?' <i>· '+esc(x.m)+'</i>':"")+'</span>':'<span class="eq-s tienda">'+esc(x.n)+'</span>'}).join("")+'</div>'}
  function card(x,kind){
    return '<article class="eq-c g-'+esc(x.g||"")+'"><div class="eq-ch">'+'<span class="eq-ic">'+im(IMG+"equipment/"+x.icon+".webp","",x.n)+'</span><div class="eq-cn"><h3>'+esc(x.n)+'</h3><div class="eq-tags">'+(x.st?'<span class="eq-star">'+x.st+'★</span>':"")+(x.cl?'<span class="eq-cl"><img src="'+CI[x.cl]+'" alt="">'+esc(x.cln||CN[x.cl])+' exclusivo</span>':(kind!=="tal"?'<span class="eq-cl">Cualquier clase</span>':""))+(x.craft?'<span class="eq-cr">Se fabrica</span>':"")+'</div></div></div>'+
      (x.main&&x.main.length?'<div class="eq-main"><small>Estadística principal posible</small><div>'+x.main.map(function(m){return '<span class="eq-m'+(st.main&&m===st.main?" on":"")+'">'+esc(m)+'</span>'}).join("")+'</div></div>':"")+
      pas(x.p)+src(x.src)+'</article>';
  }
  function setcard(s){s.n=/ Set$/.test(s.n)?"Set "+s.n.replace(/ Set$/,"").replace(/^./,function(c){return c.toLowerCase()}).replace(/^./,function(c){return c.toUpperCase()}):s.n;
    return '<article class="eq-c eq-set"><div class="eq-ch"><span class="eq-ic">'+im(IMG+"equipment/"+s.icon+".webp","",s.n)+'</span><div class="eq-cn"><h3>'+esc(s.n)+'</h3></div></div>'+
      '<table class="eq-t"><thead><tr><th>Piezas</th><th>Sin mejorar (T0)</th><th>Al máximo (T4)</th></tr></thead><tbody>'+
      (s.p2&&s.p2[0]?'<tr><th>2</th><td>'+esc(s.p2[0])+'</td><td><b>'+esc(s.p2[1])+'</b></td></tr>':"")+
      (s.p4&&s.p4[0]?'<tr><th>4</th><td>'+esc(s.p4[0])+'</td><td><b>'+esc(s.p4[1])+'</b></td></tr>':"")+'</tbody></table>'+
      (s.p2&&s.p2[0]&&s.p4&&s.p4[0]&&/\+/.test(s.p4[0])?'<p class="eq-note">Con 4 piezas se suman los dos bonos.</p>':"")+'</article>';
  }
  function eecard(e){
    var c=FSC.filter(function(x){return x.id===e.c})[0];
    return '<article class="eq-c eq-ee"><div class="eq-ch"><a class="eq-ic eq-pj" href="personaje.html?id='+encodeURIComponent(e.c)+'">'+im(IMG+"characters/portrait/CT_"+e.c+".webp","",c?c.full:"")+'</a><div class="eq-cn"><h3>'+esc(e.n)+'</h3><div class="eq-tags"><a class="eq-cl" href="personaje.html?id='+encodeURIComponent(e.c)+'">'+esc(c?c.full:"Personaje")+'</a></div></div>'+im(IMG+"equipment/"+e.icon+".webp","eq-eei",e.n)+'</div>'+pas(e.p)+'</article>';
  }

  function lista(){
    var L=D[st.tab]||[],q=nz(st.q);
    if(st.tab==="armas"||st.tab==="acc"){
      L=L.filter(function(x){return (!st.cl||x.cl===st.cl||(!x.cl&&st.cl==="_"))&&(!st.main||x.main.indexOf(st.main)>=0)&&(!st.craft||x.craft)})
    }
    if(q)L=L.filter(function(x){var c=st.tab==="ee"&&FSC.filter(function(y){return y.id===x.c})[0];return nz(x.n+" "+(x.alias||[]).join(" ")+" "+(x.p||[]).map(function(p){return p.n+" "+p.d}).join(" ")+" "+(c?c.full:"")+" "+(x.src||[]).map(function(s){return s.n}).join(" ")).indexOf(q)>=0});
    var f=st.tab==="sets"?setcard:st.tab==="ee"?eecard:function(x){return card(x,st.tab)};
    document.getElementById("eq-n").textContent=L.length+" "+(L.length===1?"resultado":"resultados");
    document.getElementById("eq-l").innerHTML=L.length?L.map(f).join(""):'<p class="gu-empty">Nada coincide con esos filtros. Prueba quitando alguno.</p>';
  }
  function pinta(){
    var mainOpts=[];
    if(st.tab==="armas"||st.tab==="acc")(D[st.tab]||[]).forEach(function(x){x.main.forEach(function(m){if(mainOpts.indexOf(m)<0)mainOpts.push(m)})});
    var cls=st.tab==="armas"||st.tab==="acc";
    root.innerHTML='<div class="eq-tabs" role="tablist" aria-label="Tipo de equipo">'+TABS.map(function(t){return '<button role="tab" class="eq-tab" aria-selected="'+(t[0]===st.tab)+'" data-t="'+t[0]+'">'+t[1]+' <small>'+(D[t[0]]||[]).length+'</small></button>'}).join("")+'</div>'+
      '<div class="eq-bar"><input id="eq-q" type="search" value="'+esc(st.q)+'" placeholder="'+(st.tab==="ee"?"Busca personaje o efecto…":"Busca nombre, efecto o jefe que lo suelta…")+'" aria-label="Buscar equipo">'+
      (cls?'<select id="eq-main" aria-label="Estadística principal"><option value="">Cualquier estadística principal</option>'+mainOpts.sort().map(function(m){return '<option'+(m===st.main?" selected":"")+'>'+esc(m)+'</option>'}).join("")+'</select><label class="eq-chk"><input type="checkbox" id="eq-cr"'+(st.craft?" checked":"")+'> Solo los que se fabrican</label>':"")+'<span class="gu-count" id="eq-n"></span></div>'+
      (cls?'<div class="chips eq-cls" role="group" aria-label="Clase"><button class="chip" aria-pressed="'+(!st.cl)+'" data-c="">Todas las clases</button><button class="chip" aria-pressed="'+(st.cl==="_")+'" data-c="_">Cualquier clase</button>'+Object.keys(CN).map(function(c){return '<button class="chip" aria-pressed="'+(st.cl===c)+'" data-c="'+c+'"><img src="'+CI[c]+'" alt="">'+CN[c]+'</button>'}).join("")+'</div>':"")+
      (st.tab==="sets"?'<p class="eq-intro">Los sets se ponen en las 4 piezas de armadura (casco, armadura, guantes y botas). Al subir el Rompe límite (T0 → T4) el bono crece.</p>':st.tab==="tal"?'<p class="eq-intro">Los talismanes salen sobre todo de la Torre Skyward. Su efecto mejora al subirles la confianza del personaje.</p>':st.tab==="ee"?'<p class="eq-intro">Cada personaje tiene su equipo exclusivo. El segundo efecto se activa con confianza 10.</p>':"")+
      '<div class="eq-list" id="eq-l"></div>';
    [].forEach.call(root.querySelectorAll(".eq-tab"),function(b){b.addEventListener("click",function(){st.tab=b.dataset.t;st.main="";st.cl="";pinta()})});
    [].forEach.call(root.querySelectorAll(".eq-cls .chip"),function(b){b.addEventListener("click",function(){st.cl=b.dataset.c;[].forEach.call(root.querySelectorAll(".eq-cls .chip"),function(x){x.setAttribute("aria-pressed",x===b)});lista()})});
    var qi=document.getElementById("eq-q");qi.addEventListener("input",function(){st.q=qi.value;lista()});
    var ms=document.getElementById("eq-main");if(ms)ms.addEventListener("change",function(){st.main=ms.value;lista()});
    var cr=document.getElementById("eq-cr");if(cr)cr.addEventListener("change",function(){st.craft=cr.checked;lista()});
    lista();
  }
  fetch("equipo-data.json").then(function(r){return r.json()}).then(function(d){D=d;pinta()}).catch(function(){root.innerHTML='<p class="gu-empty">No se pudo cargar el equipo. Recarga la página.</p>'});
})();
