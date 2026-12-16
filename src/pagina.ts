// Vista aérea do bairro: quadras, telhados, zonas proibidas hachuradas e
// o quadricóptero percorrendo a trilha tracejada da rota simulada.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 957 — Drones Inteligentes (simulação)</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#17300f;background:#5d8440}
  .bairro{max-width:1020px;margin:0 auto;padding:22px 18px 34px}
  header{text-align:center;color:#f2f7e4}
  header h1{margin:0;font-size:30px;letter-spacing:2px;text-transform:uppercase}
  header p{margin:6px 0 0;font-style:italic;color:#dcebc4}
  .aviso{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;background:#fff3cf;
    border:2px dashed #a8842c;border-radius:4px;padding:9px 12px;margin:16px 0;text-align:center;color:#5a4510}
  .palco{display:grid;grid-template-columns:1fr 290px;gap:20px;align-items:start}
  @media(max-width:820px){.palco{grid-template-columns:1fr}}
  .mapa{background:#7fae5a;border:6px solid #41602a;border-radius:6px;box-shadow:0 16px 34px rgba(0,0,0,.35)}
  .mapa svg{display:block;width:100%;height:auto}
  .painel{background:#f7f3df;border:1px solid #c9b48a;border-radius:6px;padding:16px 18px;
    box-shadow:0 10px 22px rgba(0,0,0,.3)}
  .painel h2{margin:0 0 10px;font-size:15px;letter-spacing:2px;text-transform:uppercase;color:#41602a}
  .painel label{display:block;font-size:12.5px;letter-spacing:1px;text-transform:uppercase;color:#5d6b45;margin-top:12px}
  .painel input[type=range]{width:100%;accent-color:#173a5e}
  .painel output{font-family:ui-monospace,monospace;font-size:13px}
  button{margin-top:16px;width:100%;background:#173a5e;color:#eef4ff;border:2px solid #0e2742;
    border-radius:6px;font-family:Georgia,serif;font-size:16px;letter-spacing:1px;padding:10px;cursor:pointer}
  button:hover{background:#1f4a78}
  .placar{font-family:ui-monospace,monospace;font-size:13px;margin-top:14px;line-height:1.65}
  .veredito{margin-top:10px;padding:9px;border-radius:4px;font-size:14px}
  .ok{background:#dcebc4;border:1px solid #5d8440}
  .ruim{background:#f6d5cf;border:1px solid #c0392b}
  ol.rota{margin:10px 0 0;padding-left:22px;font-size:13.5px;line-height:1.55}
  .erro{color:#c0392b;font-family:ui-monospace,monospace;font-size:13px;margin-top:8px}
  footer{margin-top:24px;text-align:center;color:#dcebc4;font-style:italic;font-size:13px}
</style>
</head>
<body>
<div class="bairro">
  <header>
    <h1>Vista Aérea · ARA 957</h1>
    <p>Drones Inteligentes — voo autônomo, mapeamento e entrega aérea, em simulação rotulada.</p>
  </header>
  <div class="aviso">SIMULAÇÃO: bairro, entregas e zonas proibidas fictícios. Não comanda drone real,
  não consulta espaço aéreo e não substitui planejamento de voo nem regras de aviação.</div>
  <div class="palco">
    <div class="mapa"><svg id="ceu" viewBox="0 0 820 640" role="img"
      aria-label="Vista aérea de bairro fictício com quadras, telhados, zonas proibidas e quadricóptero seguindo trilha tracejada"></svg></div>
    <aside class="painel">
      <h2>Torre de controle de brinquedo</h2>
      <label>Bateria inicial <output id="o-bat">92%</output></label>
      <input id="bat" type="range" min="25" max="100" value="92">
      <label>Vento leste→oeste <output id="o-vento">2,5 m/s</output></label>
      <input id="vento" type="range" min="0" max="12" step="0.5" value="2.5">
      <label>Reserva de retorno <output id="o-res">20%</output></label>
      <input id="res" type="range" min="5" max="50" value="20">
      <button id="voar" type="button">Replanejar voo simulado</button>
      <div class="placar" id="placar"></div>
      <div class="veredito ok" id="veredito"></div>
      <ol class="rota" id="rota"></ol>
      <div class="erro" id="erro"></div>
    </aside>
  </div>
  <footer>Modelo local e privado em 127.0.0.1:9570 · sem rede, sem telemetria, sem drone de verdade.</footer>
</div>
<script>
var svg=document.getElementById("ceu");
function X(x){return 40+(x/760)*740} function Y(y){return 640-(40+(y/620)*560)}
function el(nome,attrs){var e=document.createElementNS("http://www.w3.org/2000/svg",nome);
  for(var k in attrs)e.setAttribute(k,attrs[k]);return e}
function desenharBairro(){
  svg.innerHTML="";
  svg.appendChild(el("rect",{width:820,height:640,fill:"#7fae5a"}));
  for(var qx=0;qx<6;qx++)for(var qy=0;qy<5;qy++){
    var x=52+qx*122,y=84+qy*104;
    svg.appendChild(el("rect",{x:x,y:y,width:104,height:86,fill:"#8fbc68",stroke:"#5d8440","stroke-width":2}));
    svg.appendChild(el("rect",{x:x+12,y:y+10,width:34,height:26,fill:"#c96f4a"}));
    svg.appendChild(el("rect",{x:x+58,y:y+44,width:34,height:26,fill:"#d9a05b"}));
    svg.appendChild(el("circle",{cx:x+82,cy:y+18,r:9,fill:"#4e7d34"}));
  }
}
var anim=null;
function mostrar(p){
  desenharBairro();
  p.zonasProibidas.forEach(function(z){
    svg.appendChild(el("circle",{cx:X(z.x),cy:Y(z.y),r:(z.raio/760)*740,fill:"#c0392b",
      "fill-opacity":0.28,stroke:"#c0392b","stroke-width":2.5,"stroke-dasharray":"7 5"}));
    var t=el("text",{x:X(z.x),y:Y(z.y)+4,"text-anchor":"middle","font-family":"monospace",
      "font-size":11,fill:"#7b1d12"});t.textContent=z.nome;svg.appendChild(t);
  });
  var pontos=p.rota.map(function(w){return X(w.x)+","+Y(w.y)}).join(" ");
  svg.appendChild(el("polyline",{points:pontos,fill:"none",stroke:"#fff","stroke-width":5,"stroke-linejoin":"round"}));
  svg.appendChild(el("polyline",{points:pontos,fill:"none",stroke:"#173a5e","stroke-width":2.5,
    "stroke-dasharray":"9 6","stroke-linejoin":"round"}));
  p.rota.forEach(function(w,i){
    var cor=(w.tipo==="base"||w.tipo==="retorno")?"#173a5e":w.tipo==="desvio"?"#e67e22":"#c0392b";
    svg.appendChild(el("circle",{cx:X(w.x),cy:Y(w.y),r:8,fill:cor,stroke:"#fff","stroke-width":2}));
    var t=el("text",{x:X(w.x)+12,y:Y(w.y)-10,"font-family":"Georgia,serif","font-size":12,fill:"#17300f"});
    t.textContent=w.nome;svg.appendChild(t);
  });
  // Quadricóptero: corpo, quatro braços e hélices girando sobre a trilha.
  var drone=el("g",{});
  drone.innerHTML='<circle r="16" fill="rgba(0,0,0,.18)" cy="5"/>'
    +'<line x1="-15" y1="-15" x2="15" y2="15" stroke="#222" stroke-width="4"/>'
    +'<line x1="15" y1="-15" x2="-15" y2="15" stroke="#222" stroke-width="4"/>'
    +'<circle cx="-15" cy="-15" r="8" fill="none" stroke="#333" stroke-width="2"/>'
    +'<circle cx="15" cy="-15" r="8" fill="none" stroke="#333" stroke-width="2"/>'
    +'<circle cx="-15" cy="15" r="8" fill="none" stroke="#333" stroke-width="2"/>'
    +'<circle cx="15" cy="15" r="8" fill="none" stroke="#333" stroke-width="2"/>'
    +'<rect x="-8" y="-6" width="16" height="12" rx="3" fill="#173a5e"/>'
    +'<circle r="3" fill="#ffd34d"/>';
  svg.appendChild(drone);
  var trechos=[],total=0;
  for(var i=1;i<p.rota.length;i++){
    var a=p.rota[i-1],b=p.rota[i];
    var d=Math.hypot(X(b.x)-X(a.x),Y(b.y)-Y(a.y));
    trechos.push({a:a,b:b,d:d,inicio:total});total+=d;
  }
  if(anim)cancelAnimationFrame(anim);
  var t0=performance.now();
  function passo(agora){
    var s=((agora-t0)/9000)%1*total;
    for(var j=0;j<trechos.length;j++){
      var tr=trechos[j];
      if(s<=tr.inicio+tr.d||j===trechos.length-1){
        var f=tr.d?Math.min(1,(s-tr.inicio)/tr.d):0;
        var px=X(tr.a.x)+(X(tr.b.x)-X(tr.a.x))*f;
        var py=Y(tr.a.y)+(Y(tr.b.y)-Y(tr.a.y))*f;
        drone.setAttribute("transform","translate("+px+","+py+")");
        break;
      }
    }
    anim=requestAnimationFrame(passo);
  }
  anim=requestAnimationFrame(passo);
  document.getElementById("placar").innerHTML=
    "distância: "+p.distanciaTotalM+" m<br>tempo: "+p.tempoTotalS+" s<br>"+
    "bateria: "+p.bateriaInicialPct+"% → "+p.bateriaFinalPct+"%<br>"+
    "ordem: "+p.ordemEntregas.join(" → ");
  var v=document.getElementById("veredito");
  v.textContent=p.veredito;v.className="veredito "+(p.viavel?"ok":"ruim");
  document.getElementById("rota").innerHTML=p.rota.map(function(w){
    return "<li>["+w.tipo+"] "+w.nome+"</li>"}).join("");
}
function ligar(id,outId,fmt){
  var inp=document.getElementById(id);
  inp.addEventListener("input",function(){
    document.getElementById(outId).textContent=fmt(inp.value)});
}
ligar("bat","o-bat",function(v){return v+"%"});
ligar("vento","o-vento",function(v){return String(v).replace(".",",")+" m/s"});
ligar("res","o-res",function(v){return v+"%"});
document.getElementById("voar").addEventListener("click",function(){
  var corpo={bateriaPct:Number(document.getElementById("bat").value),
    reservaPct:Number(document.getElementById("res").value),
    vento:{vx:-Number(document.getElementById("vento").value),vy:1}};
  fetch("/api/planejar",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(corpo)}).then(function(r){return r.json()}).then(function(p){
      if(p.erro)throw new Error(p.erro);
      document.getElementById("erro").textContent="";mostrar(p);
    }).catch(function(e){document.getElementById("erro").textContent="erro: "+e.message});
});
fetch("/api/demo").then(function(r){return r.json()}).then(mostrar)
  .catch(function(e){document.getElementById("erro").textContent="erro: "+e.message});
</script>
</body>
</html>
`;
