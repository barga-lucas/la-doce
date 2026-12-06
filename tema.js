
(function(){
  var d=document, h=d.documentElement, l=d.getElementById('hoja-dia');
  var g=null; try{ g=localStorage.getItem('canchero-tema'); }catch(e){}
  var dia = g==='dia';
  h.setAttribute('data-tema', dia?'dia':'noche');
  var m=d.querySelector('meta[name="theme-color"]');
  if(m) m.setAttribute('content', dia?'#f1f5f8':'#101d28');
  if(l) l.media = dia ? 'all' : 'not all';
})();
