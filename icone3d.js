/* Icone 3D sulle tessere della Home (stesso stile di Villa Silvana).
   icone3d.webp: 8 icone per riga, 4 righe, nell'ordine di ORD.
   Le tessere senza icona tengono la loro emoji. */
(function () {
  var ORD = 'ospiti alloggiati anagrafica fascicoli condizioni posti bina turni scadenzario conformita privacy cadute consegne consarg terapia guardaroba animazione parametri glicemia vaccinazioni presidi trasporti temp prep merci tracc sicurezza'.split(' ');
  var st = document.createElement('style');
  st.textContent =
    '.dash-nav-icon.i3d{width:52px;height:52px;margin:0 auto;font-size:0!important;background:url(icone3d.webp) 0 0/800% 400% no-repeat;filter:drop-shadow(0 2px 2px rgba(0,0,0,.12))}' +
    '#dashNavGrid .dash-nav-icon:not(.i3d){height:52px;line-height:52px;font-size:40px}body.app-op #dashNavGrid .dash-nav-icon:not(.i3d),body.app-anim #dashNavGrid .dash-nav-icon:not(.i3d){height:64px;line-height:64px;font-size:46px}' +
    'body.app-op #dashNavGrid .dash-nav-icon.i3d,body.app-anim #dashNavGrid .dash-nav-icon.i3d{width:64px;height:64px}';
  document.head.appendChild(st);
  function applica() {
    var tiles = document.querySelectorAll('.dash-nav-item[id^="tile-"]');
    for (var k = 0; k < tiles.length; k++) {
      var id = tiles[k].id.slice(5), i = ORD.indexOf(id);
      var ic = tiles[k].querySelector('.dash-nav-icon');
      if (i < 0 || !ic || ic.classList.contains('i3d')) continue;
      ic.setAttribute('data-emoji', ic.textContent);
      ic.textContent = '';
      ic.setAttribute('aria-hidden', 'true');
      ic.classList.add('i3d');
      ic.style.backgroundPosition = ((i % 8) * 100 / 7) + '% ' + (Math.floor(i / 8) * 100 / 3) + '%';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applica); else applica();
  window.addEventListener('load', applica);
})();
