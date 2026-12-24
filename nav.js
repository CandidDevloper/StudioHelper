// shared top navigation: one list for every page
(function(){
  const pages=[['index.html','Album maker'],['reel.html','Reel maker'],['beforeafter.html','Before / After'],['invite.html','E-invite'],['select.html','Photo selection'],['studio.html','Studio Manager']];
  const here=location.pathname.split('/').pop()||'index.html',nav=document.getElementById('appnav');
  if(nav)nav.innerHTML=pages.map(([h,t])=>`<a href="${h}"${h===here?' aria-current="page"':''}>${t}</a>`).join('');
})();
