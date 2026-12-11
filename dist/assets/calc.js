(function(){
var root=document.getElementById('calc');if(!root)return;
var NET=JSON.parse(root.dataset.net);
var OFFICE=[['do 50 m²',150,190],['do 100 m²',300,380],['do 150 m²',450,570]];
var $=function(s){return root.querySelector(s)},$$=function(s){return[].slice.call(root.querySelectorAll(s))};
var type=$('#k-type'),size=$('#k-size');
var zl=function(n){return n.toLocaleString('pl-PL')+' zł'};
function sizes(){
 var t=type.value,list=t==='b'?OFFICE:NET[t],h='';
 list.forEach(function(r,i){h+='<option value="'+i+'">'+r[0]+'</option>'});
 if(t==='d'||t==='b')h+='<option value="x">'+(t==='d'?'powyżej 200 m²':'powyżej 150 m²')+' (wycena indywidualna)</option>';
 size.innerHTML=h;
 $$('#k-extra .opt').forEach(function(o,i){var off=t==='b'&&i!==3;o.classList.toggle('off',off);if(off)o.querySelector('input').checked=false});
}
function calc(){
 var t=type.value,custom=size.value==='x',min=0,max=0,parts=[];
 var out=$('#r-net'),outG=$('#r-gross'),agd=$('#r-agd');
 var list=t==='b'?OFFICE:NET[t];
 var up=[0,0],ups=[];
 $$('[data-up]').forEach(function(i){var q=+i.value||0;if(q>0){var p=i.dataset.up.split(',');up[0]+=q*p[0];up[1]+=q*p[1];ups.push(q+'× '+i.dataset.l)}});
 var ag=$$('[data-agd]:checked').map(function(i){return i.dataset.agd});
 var base=null;
 if(!custom){
  var r=list[+size.value];min=r[1];max=r[2];base=[min,max];
  var pn=0,px=0,fn=0,fx=0;
  $$('#k-extra input:checked').forEach(function(i){
   if(i.dataset.pct){var p=i.dataset.pct.split(',');pn+=+p[0]/100;px+=+p[1]/100}
   if(i.dataset.fix){var f=i.dataset.fix.split(',');fn+=+f[0];fx+=+f[1]}
   parts.push(i.parentNode.textContent.trim());
  });
  min=Math.round(min*(1+pn)+fn);max=Math.round(max*(1+px)+fx);
 }
 var lo=min+up[0],hi=max+up[1],txt;
 if(custom&&up[1]===0){out.textContent='wycena indywidualna';outG.textContent='wycena indywidualna';txt='wycena indywidualna'}
 else{
  var note=custom?' + wycena sprzątania indywidualna':'';
  var show=function(a,b,v){var x=v?Math.round(a*1.23):a,y=v?Math.round(b*1.23):b;return 'od '+zl(x)+' do '+zl(y)};
  out.textContent=show(lo,hi,0)+(custom?' (tylko tapicerka)':'');outG.textContent=show(lo,hi,1)+(custom?' (tylko tapicerka)':'');
  txt=show(lo,hi,0)+' netto / '+show(lo,hi,1)+' brutto'+note;
 }
 agd.textContent=ag.length?'Do wyceny osobno: '+ag.join(', ')+'.':'';
 var s=[type.options[type.selectedIndex].text,size.options[size.selectedIndex].text].concat(parts,ups,ag.map(function(a){return a+' (do wyceny)'}));
 $('#k-summary').value=s.join('; ')+' → '+txt;
}
type.addEventListener('change',function(){sizes();calc()});
root.addEventListener('input',calc);root.addEventListener('change',calc);
sizes();calc();
})();
