/* FuegoSur · Planificador de equipos (efectos del juego vía Outerpedia, MIT © 2026 Sevih) */
(function(){
  var IMG="https://img.outerpedia.com/images/";
  var FS=window.FS||{},CH=FS.CHARS||[],OWN=FS.owned||{};
  var EI={Fuego:"img/el-fire.webp",Agua:"img/el-water.webp",Tierra:"img/el-earth.webp",Luz:"img/el-light.webp",Oscuridad:"img/el-dark.webp"};
  var EV={Fuego:"--fire",Agua:"--water",Tierra:"--earth",Luz:"--light",Oscuridad:"--dark"};
  var CI={Atacante:"img/cl-striker.webp",Defensor:"img/cl-defender.webp",Ranger:"img/cl-ranger.webp",Mago:"img/cl-mage.webp",Sanador:"img/cl-healer.webp"};
  var CHN={start:"Inicio",join:"Unión",finish:"Final"};
  var BUCK=[["team","Buffs para el equipo","Lo que el equipo recibe de sus compañeros."],["debuff","Debuffs al enemigo","Lo que el equipo le pone al jefe."],["burst","Con la Ráfaga","Efectos extra al usar las Ráfagas (AP)."],["chain","En la cadena","Efectos al atacar en cadena."],["dual","En el ataque doble","Efectos del ataque de apoyo."]];
  var P=null,team=[null,null,null,null],name="",pick=-1,f={q:"",e:"",c:"",mine:false};
  var root=document.getElementById("tp-main");
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function nz(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")}
  function byId(id){return CH.filter(function(c){return c.id===id})[0]}
  function load(){try{var u=new URLSearchParams(location.search),t=u.get("t");if(t){team=t.split(",").slice(0,4).map(function(x){return byId(x)?x:null});while(team.length<4)team.push(null);name=u.get("n")||"";return}var s=JSON.parse(localStorage.getItem("fs-planner")||"null");if(s&&s.t){team=s.t;name=s.n||""}}catch(e){}}
  function save(){try{localStorage.setItem("fs-planner",JSON.stringify({t:team,n:name}))}catch(e){}}
  function link(){var u=location.origin+location.pathname+"?t="+team.map(function(x){return x||""}).join(",")+(name?"&n="+encodeURIComponent(name):"");return u}
  function valid(ch,pos){if(!ch||ch==="join")return true;if(ch==="start")return pos===0;if(ch==="finish")return pos===3;return true}
  function por(c,cls){return '<img class="'+cls+'" src="'+esc(c.p||IMG+"characters/portrait/CT_"+c.id+".webp")+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'}

  function slot(i){
    var id=team[i],c=id&&byId(id),d=id&&P.c[id];
    if(!c)return '<button type="button" class="tp-slot tp-empty" data-pick="'+i+'"><span class="tp-plus">+</span><b>Puesto '+(i+1)+'</b><small>Elegir personaje</small></button>';
    var ch=d&&d.ch,ok=valid(ch,i);
    return '<div class="tp-slot" style="--ec:var('+(EV[c.e]||"--line")+')"><button type="button" class="tp-x" data-del="'+i+'" aria-label="Quitar a '+esc(c.full)+'">×</button>'+
      '<button type="button" class="tp-ph" data-pick="'+i+'" aria-label="Cambiar a '+esc(c.full)+'">'+por(c,"tp-img")+(OWN[id]?'<em class="gp-own">✓</em>':"")+'</button>'+
      '<a class="tp-n" href="personaje.html?id='+encodeURIComponent(id)+'">'+esc(c.full)+'</a><div class="tp-m"><img src="'+EI[c.e]+'" alt="'+esc(c.e)+'"><img src="'+CI[c.c]+'" alt="'+esc(c.c)+'">'+esc(c.c)+'</div>'+
      (ch?'<span class="tp-ch'+(ok?"":" bad")+'" title="'+(ok?"Bien ubicado en la cadena":"Mejor en otro puesto de la cadena")+'">'+CHN[ch]+(ok?"":" · muévelo")+'</span>':"")+
      '<div class="tp-mv"><button type="button" data-mv="'+i+'|-1" aria-label="Mover a la izquierda"'+(i===0?" disabled":"")+'>←</button><button type="button" data-mv="'+i+'|1" aria-label="Mover a la derecha"'+(i===3?" disabled":"")+'>→</button></div></div>';
  }
  function resumen(){
    var ids=team.filter(Boolean);
    if(!ids.length)return '<p class="tp-hint">Elige personajes para ver qué buffs y debuffs aporta el equipo.</p>';
    var els={},cls={};ids.forEach(function(id){var c=byId(id);els[c.e]=(els[c.e]||0)+1;cls[c.c]=(cls[c.c]||0)+1});
    var avisos=[];
    if(ids.length===4&&!cls.Sanador)avisos.push("No tienes sanador: cuidado en peleas largas.");
    if(ids.length===4&&!cls.Atacante&&!cls.Mago&&!cls.Ranger)avisos.push("Nadie hace daño principal.");
    team.forEach(function(id,i){if(id&&P.c[id]&&!valid(P.c[id].ch,i))avisos.push(byId(id).full+" es de "+CHN[P.c[id].ch]+": ponlo "+(P.c[id].ch==="start"?"primero":"último")+" para que active su cadena.")});
    var h='<div class="tp-sum"><div><small>Elementos</small><div class="tp-pills">'+Object.keys(els).map(function(e){return '<span class="tp-pill" style="--ec:var('+EV[e]+')"><img src="'+EI[e]+'" alt="">'+e+' ×'+els[e]+'</span>'}).join("")+'</div></div><div><small>Clases</small><div class="tp-pills">'+Object.keys(cls).map(function(c){return '<span class="tp-pill"><img src="'+CI[c]+'" alt="">'+c+' ×'+cls[c]+'</span>'}).join("")+'</div></div></div>'+
      (avisos.length?'<ul class="tp-warn">'+avisos.map(function(a){return "<li>"+esc(a)+"</li>"}).join("")+'</ul>':"");
    BUCK.forEach(function(b){
      var map={};
      team.forEach(function(id,i){if(!id||!P.c[id])return;var fx=P.c[id].fx[b[0]]||[];if(b[0]==="chain"&&!valid(P.c[id].ch,i))return;fx.forEach(function(k){(map[k]=map[k]||[]).push(id)})});
      var ks=Object.keys(map);
      h+='<section class="tp-b"><h3>'+b[1]+' <small>'+ks.length+'</small></h3><p>'+b[2]+'</p>'+(ks.length?'<div class="tp-fx">'+ks.map(function(k){var e=P.e[k];return '<span class="tp-e'+(e.x?" deb":"")+'" title="'+esc(e.d)+'">'+(e.i?'<img src="'+IMG+"ui/effect/"+e.i+'.webp" alt="" onerror="this.remove()">':"")+esc(e.n)+'<span class="tp-who">'+map[k].map(function(id){var c=byId(id);return por(c,"")}).join("")+'</span></span>'}).join("")+'</div>':'<p class="tp-none">Nadie del equipo aporta esto.</p>')+'</section>';
    });
    return h;
  }
  function picker(){
    var L=CH.filter(function(c){return (!f.e||c.e===f.e)&&(!f.c||c.c===f.c)&&(!f.mine||OWN[c.id])&&(!f.q||nz(c.full).indexOf(nz(f.q))>=0)});
    document.getElementById("tp-grid").innerHTML=L.length?L.map(function(c){var d=P.c[c.id],en=team.indexOf(c.id)>=0;return '<button type="button" class="tp-pk'+(en?" in":"")+'" data-id="'+c.id+'" style="--ec:var('+(EV[c.e]||"--line")+')"'+(en?' aria-pressed="true"':"")+'>'+por(c,"")+(OWN[c.id]?'<em class="gp-own">✓</em>':"")+'<span>'+esc(c.full)+'</span>'+(d&&d.ch?'<small>'+CHN[d.ch]+'</small>':"")+'</button>'}).join(""):'<p class="tp-hint">Ningún personaje con esos filtros.</p>';
  }
  function abrir(i){
    pick=i;var dl=document.getElementById("tp-dlg");
    document.getElementById("tp-dt").textContent="Puesto "+(i+1)+": elige personaje";
    picker();if(dl.showModal)dl.showModal();else dl.setAttribute("open","");
    setTimeout(function(){document.getElementById("tp-q").focus()},30);
  }
  function pinta(){
    save();
    root.innerHTML='<div class="tp-top"><input id="tp-name" type="text" maxlength="40" placeholder="Nombre del equipo (opcional)" value="'+esc(name)+'" aria-label="Nombre del equipo"><div class="tp-act"><button type="button" class="chip" id="tp-share">Copiar link</button><button type="button" class="chip" id="tp-wa">WhatsApp</button><button type="button" class="chip" id="tp-ask">Preguntar a Tamya</button><button type="button" class="chip" id="tp-reset">Vaciar</button></div></div>'+
      '<p class="tp-hint">El orden de izquierda a derecha es el orden de la cadena: los de <b>Inicio</b> van primero y los de <b>Final</b>, últimos.</p>'+
      '<div class="tp-slots">'+[0,1,2,3].map(slot).join("")+'</div><div id="tp-res">'+resumen()+'</div>';
    var nm=document.getElementById("tp-name");nm.addEventListener("input",function(){name=nm.value;save()});
    document.getElementById("tp-reset").addEventListener("click",function(){team=[null,null,null,null];name="";pinta()});
    document.getElementById("tp-share").addEventListener("click",function(e){var b=e.currentTarget;var u=link();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){b.textContent="¡Link copiado!"},function(){prompt("Copia este link:",u)});setTimeout(function(){b.textContent="Copiar link"},1800)});
    document.getElementById("tp-wa").addEventListener("click",function(){var ns=team.filter(Boolean).map(function(id){return byId(id).full}).join(" + ");window.open("https://wa.me/?text="+encodeURIComponent((name?name+": ":"Mi equipo: ")+ns+"\n"+link()),"_blank","noopener")});
    document.getElementById("tp-ask").addEventListener("click",function(){var t=document.getElementById("cb-t"),i=document.getElementById("cb-i"),w=document.getElementById("cb-w");if(!t||!i)return;if(w&&w.hidden)t.click();i.value="¿Qué te parece este equipo"+(name?" ("+name+")":"")+": "+team.filter(Boolean).map(function(id){return byId(id).full}).join(", ")+"? ¿Qué cambiarías?";i.focus()});
  }
  root.addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.dataset.pick!=null)abrir(+b.dataset.pick);
    else if(b.dataset.del!=null){team[+b.dataset.del]=null;pinta()}
    else if(b.dataset.mv){var p=b.dataset.mv.split("|"),i=+p[0],j=i+(+p[1]);var t=team[i];team[i]=team[j];team[j]=t;pinta()}
  });
  function initDlg(){
    var dl=document.getElementById("tp-dlg");
    var els=Object.keys(EI),cls=Object.keys(CI);
    document.getElementById("tp-f").innerHTML='<button type="button" class="chip" data-e="" aria-pressed="true">Todos</button>'+els.map(function(e){return '<button type="button" class="chip" data-e="'+e+'" aria-pressed="false"><img src="'+EI[e]+'" alt="">'+e+'</button>'}).join("")+'<span class="tp-sep"></span>'+'<button type="button" class="chip" data-c="" aria-pressed="true">Todas</button>'+cls.map(function(c){return '<button type="button" class="chip" data-c="'+c+'" aria-pressed="false"><img src="'+CI[c]+'" alt="">'+c+'</button>'}).join("")+'<span class="tp-sep"></span><button type="button" class="chip" id="tp-mine" aria-pressed="false">Solo los míos ✓</button>';
    document.getElementById("tp-f").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
      if(b.id==="tp-mine"){f.mine=!f.mine;b.setAttribute("aria-pressed",f.mine)}
      else if(b.dataset.e!=null){f.e=b.dataset.e;[].forEach.call(this.querySelectorAll("[data-e]"),function(x){x.setAttribute("aria-pressed",x===b)})}
      else if(b.dataset.c!=null){f.c=b.dataset.c;[].forEach.call(this.querySelectorAll("[data-c]"),function(x){x.setAttribute("aria-pressed",x===b)})}
      picker()});
    var q=document.getElementById("tp-q");q.addEventListener("input",function(){f.q=q.value;picker()});
    document.getElementById("tp-grid").addEventListener("click",function(e){var b=e.target.closest(".tp-pk");if(!b||pick<0)return;var id=b.dataset.id,o=team.indexOf(id);if(o>=0)team[o]=team[pick];team[pick]=id;dl.close?dl.close():dl.removeAttribute("open");pinta()});
    document.getElementById("tp-close").addEventListener("click",function(){dl.close?dl.close():dl.removeAttribute("open")});
    dl.addEventListener("click",function(e){if(e.target===dl)dl.close()});
  }
  fetch("planificador-data.json").then(function(r){return r.json()}).then(function(d){P=d;load();initDlg();pinta()}).catch(function(){root.innerHTML='<p class="gu-empty">No se pudo cargar el planificador. Recarga la página.</p>'});
})();
