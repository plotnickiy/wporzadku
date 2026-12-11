(function(){
var CFG={endpoint:'',email:'wporzadku.org@gmail.com'};
var $=function(s,c){return(c||document).querySelector(s)},$$=function(s,c){return[].slice.call((c||document).querySelectorAll(s))};
// mobile menu
var b=$('.burger'),m=$('#menu');
b.addEventListener('click',function(){var o=m.classList.toggle('open');b.setAttribute('aria-expanded',o)});
var dd=$('.dd-btn');dd.addEventListener('click',function(){var p=dd.parentNode,o=p.classList.toggle('open');dd.setAttribute('aria-expanded',o)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){m.classList.remove('open');dd.parentNode.classList.remove('open')}});
// price toggle (netto/brutto), remembered
var mode=localStorage.getItem('wp-mode')||'gross';
function setMode(x){mode=x;document.body.classList.toggle('net',x==='net');$$('.toggle button').forEach(function(t){t.classList.toggle('on',t.dataset.mode===x)});try{localStorage.setItem('wp-mode',x)}catch(e){}document.dispatchEvent(new Event('wp-mode'))}
$$('.toggle button').forEach(function(t){t.addEventListener('click',function(){setMode(t.dataset.mode)})});setMode(mode);
// forms
$$('[data-form]').forEach(function(f){
 f.addEventListener('submit',function(e){
  e.preventDefault();var msg=$('.form-msg',f);msg.className='form-msg';
  if(!f.checkValidity()){f.reportValidity();return}
  if(f.website&&f.website.value)return;
  var d=new FormData(f);d.delete('website');var subj=f.dataset.subject+' – W porządku';
  if(CFG.endpoint){
   fetch(CFG.endpoint,{method:'POST',body:d,headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;msg.textContent='Dziękujemy! Odezwiemy się wkrótce.';msg.classList.add('ok');f.reset()}).catch(function(){msg.textContent='Nie udało się wysłać. Zadzwoń: 793 550 334.';msg.classList.add('err')});
  }else{
   var body='';d.forEach(function(v,k){if(k!=='rodo')body+=k+': '+v+'\n'});body+='\nZgoda RODO: tak';
   location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body);
   msg.textContent='Otwieramy Twój program pocztowy. Możesz też napisać na WhatsApp lub zadzwonić: 793 550 334.';msg.classList.add('ok');
  }
 });
});
})();
