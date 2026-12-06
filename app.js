
(function(){
  // La vuelta a los turnos acompaña el modo de pago que el jugador elige en el formulario.
  var modos=document.querySelectorAll('.pago input[name="modo"]');
  if(!modos.length)return;
  function actualizarVuelta(){
    var elegido=document.querySelector('.pago input[name="modo"]:checked');
    document.querySelectorAll('[data-volver-turnos]').forEach(function(a){
      var url=new URL(a.href);
      if(elegido&&elegido.value==='vaquita')url.searchParams.set('vaquita','1');
      else url.searchParams.delete('vaquita');
      a.href=url.pathname+url.search+url.hash;
    });
  }
  modos.forEach(function(m){m.addEventListener('change',actualizarVuelta);});
  actualizarVuelta();window.addEventListener('pageshow',actualizarVuelta);
})();
(function(){
  // App instalable: el service worker sólo guarda páginas públicas para cuando no hay señal (ver src/web/pwa.ts).
  if (!document.body.classList.contains('landing') && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function(){ Promise.reject().catch(function(){}); });
  }
  var avisar = function(){
    var a = document.getElementById('aviso-sin-red');
    var guardada = document.body && document.body.getAttribute('data-guardada') === '1';
    if (navigator.onLine && !guardada) { if (a) a.remove(); return; }
    if (a) return;
    a = document.createElement('div');
    a.id = 'aviso-sin-red'; a.className = 'aviso warn'; a.setAttribute('role', 'status');
    a.textContent = 'Sin conexión: estás viendo la última versión guardada. Los turnos pueden no estar al día y para reservar hace falta internet.';
    var donde = document.querySelector('main .inner') || document.body;
    donde.insertBefore(a, donde.firstChild);
  };
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  avisar();
})();
(function(){
  // Selector de pago de la vaquita: mantiene "por cuántos pagás" entre el mínimo y los cupos, y actualiza el resumen.
  var pago = document.querySelector('.pago');
  if (!pago) return;
  var total = Number(pago.getAttribute('data-total'));
  var inp = pago.querySelector('input[name="partes"]');
  var res = pago.querySelector('.vaq-resumen');
  var minTxt = pago.querySelector('.vaq-min');
  var $ = function(n){ return '$' + Math.round(n).toLocaleString('es-AR'); };
  function actualizar(){
    var sel = pago.querySelector('input[name="cupos"]:checked');
    if (!sel || !inp) return;
    var cupos = Number(sel.value), cuota = Number(sel.getAttribute('data-cuota')), min = Number(sel.getAttribute('data-min'));
    var p = Math.round(Number(inp.value) || min);
    p = Math.max(min, Math.min(cupos, p));
    inp.value = p; inp.min = min; inp.max = cupos;
    if (minTxt) minTxt.textContent = 'Mínimo ' + min + ' para asegurar el turno (contándote a vos).';
    var monto = Math.min(total, p * cuota), otros = cupos - p;
    var quien = p === 1 ? 'sólo tu parte' : 'vos + ' + (p - 1);
    res.textContent = p >= cupos ? 'Pagás el turno completo: ' + $(monto) + '.'
      : 'Vos pagás ahora ' + $(monto) + ' (' + quien + '). ' + (otros === 1 ? 'El otro paga ' : 'Los otros ' + otros + ' pagan ') + $(cuota) + (otros === 1 ? '' : ' cada uno') + ' con el link.';
  }
  pago.addEventListener('change', actualizar);
  if (inp) inp.addEventListener('input', actualizar);
  Array.prototype.forEach.call(pago.querySelectorAll('.st-btn'), function(b){
    b.addEventListener('click', function(){ inp.value = Number(inp.value) + Number(b.getAttribute('data-paso')); actualizar(); });
  });
  actualizar();
})();
(function(){
  // En la reserva, la barra de confirmación se pega al pie recién cuando el jugador ya bajó de la ficha.
  var acciones = document.querySelector('.acciones-reserva');
  if (!acciones) return;
  // Con histéresis (se pega pasando 240 px, se suelta bajo 200): un scroll que tiembla en el límite no la hace parpadear.
  var pegar = function(){
    var y = window.scrollY;
    if (y > 240) acciones.classList.add('pegada');
    else if (y < 200) acciones.classList.remove('pegada');
  };
  window.addEventListener('scroll', pegar, { passive: true });
  pegar();
})();
(function(){
  // ---------- la escena: cambiar de hora sin recargar ----------
  var datosEl = document.getElementById('escena-datos');
  var datos = null;
  try { datos = datosEl ? JSON.parse(datosEl.textContent) : null; } catch (e) { datos = null; }
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var horas = Array.prototype.slice.call(document.querySelectorAll('.hora'));
  var escenas = Array.prototype.slice.call(document.querySelectorAll('svg.escena'));
  var tira = document.querySelector('.horas');

  function centrar(cur){
    // Mover SÓLO la tira (scrollIntoView también movía la página en celulares).
    if (!cur || !tira) return;
    var w = cur.offsetWidth || 1;
    var ideal = cur.offsetLeft - tira.offsetLeft - (tira.clientWidth - w) / 2;
    tira.scrollLeft = Math.max(0, Math.round(ideal / w) * w);
  }
  function texto(el, t){ if (el && el.textContent !== t) el.textContent = t; }

  function pintar(hd, conLuz){
    // Las otras cámaras comparten la hora de la escena principal.
    Array.prototype.forEach.call(document.querySelectorAll('[data-vista-noche]'), function(svg){
      svg.style.setProperty('--c-alto', hd.cielo.alto);
      svg.style.setProperty('--c-medio', hd.cielo.medio);
      svg.style.setProperty('--c-horiz', hd.cielo.horizonte);
      svg.style.setProperty('--noche', String(hd.cielo.noche));
    });
    // El encabezado de la escena tiene el mismo cielo de fondo: así no se nota dónde empieza el dibujo.
    var vista = document.querySelector('.esc-vista');
    if (vista) {
      vista.style.setProperty('--c-alto', hd.cielo.alto);
      vista.style.setProperty('--c-medio', hd.cielo.medio);
      vista.style.setProperty('--c-horiz', hd.cielo.horizonte);
    }
    escenas.forEach(function(svg){
      svg.style.setProperty('--c-alto', hd.cielo.alto);
      svg.style.setProperty('--c-medio', hd.cielo.medio);
      svg.style.setProperty('--c-horiz', hd.cielo.horizonte);
      svg.style.setProperty('--noche', String(hd.cielo.noche));
      hd.canchas.forEach(function(c){
        var g = svg.querySelector('.ca[data-cancha="' + c.id + '"]');
        var r = svg.querySelector('.rot[data-cancha="' + c.id + '"]');
        if (!g || !r) return;
        var antes = g.classList.contains('ocupada');
        g.setAttribute('class', 'ca ' + c.estado);
        r.setAttribute('class', 'rot ' + c.estado);
        if (conLuz && !antes && c.estado === 'ocupada' && !quieto) {
          g.classList.add('prende');
          setTimeout(function(){ g.classList.remove('prende'); }, 700);
        }
        var a = r.querySelector('.etq-link');
        if (c.href) a.setAttribute('href', c.href); else a.removeAttribute('href');
        var nombre = r.querySelector('.etq-nombre').textContent;
        a.setAttribute('aria-label', nombre + ': ' + c.detalle + (c.accion ? ', ' + c.accion.toLowerCase() : ''));
        texto(r.querySelector('.etq-detalle'), c.detalle);
        texto(r.querySelector('.etq-accion'), c.accion);
        var d = r.querySelector('.etq-desc');
        d.style.display = c.descuentoPct ? '' : 'none';
        texto(d.querySelector('text'), c.descuentoPct ? '−' + c.descuentoPct + '%' : '');
      });
      svg.setAttribute('aria-label', 'El complejo ' + datos.fecha.toLowerCase() + ' a las ' + hd.hora + ': ' + hd.libres + ' canchas libres');
    });
    var cta = document.querySelector('.esc-cta');
    if (cta) { cta.setAttribute('href', hd.cta.href); texto(cta, hd.cta.texto); }
    texto(document.querySelector('.esc-hora'), hd.hora);
    texto(document.querySelector('.esc-libres'), hd.libres === 0 ? 'Todas ocupadas' : hd.libres === 1 ? '1 cancha libre' : hd.libres + ' canchas libres');
  }

  function elegir(link, empujar){
    var h = Number(link.getAttribute('data-h'));
    var hd = datos && datos.horas.filter(function(x){ return x.h === h; })[0];
    if (!hd) return false;
    horas.forEach(function(x){ x.removeAttribute('aria-current'); });
    link.setAttribute('aria-current', 'true');
    pintar(hd, true);
    centrar(link);
    if (empujar && history.replaceState) history.replaceState(null, '', link.getAttribute('href'));
    return true;
  }

  horas.forEach(function(link){
    link.addEventListener('click', function(e){
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      if (elegir(link, true)) e.preventDefault();
    });
  });
  document.addEventListener('keydown', function(e){
    if (!e.target || !e.target.closest('.horas')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var i = horas.findIndex(function(h){ return h.getAttribute('aria-current') === 'true'; });
    var j = horas[e.key === 'ArrowRight' ? i + 1 : i - 1];
    if (!j) return;
    e.preventDefault();
    if (!elegir(j, true)) location.href = j.href;
    else j.focus({preventScroll:true});
  });
  centrar(document.querySelector('.hora[aria-current="true"]'));

  // El tablero anticipa su hora y prende su cancha; el enlace sigue siendo una reserva normal.
  var tablero = document.querySelector('.entradas');
  var bajoPuntero = null, previa = null;
  function anticiparSalida(fila){
    var hd = fila && datos && datos.horas.find(function(h){ return h.h === Number(fila.getAttribute('data-h')); });
    if (!hd) {
      if (previa) elegir(previa, false);
      previa = null;
    } else {
      if (!previa) previa = document.querySelector('.hora[aria-current="true"]');
      var link = horas.find(function(h){ return Number(h.getAttribute('data-h')) === hd.h; });
      if (link) elegir(link, false);
      var cta = document.querySelector('.esc-cta');
      if (cta) {
        cta.setAttribute('href', fila.getAttribute('href'));
        texto(cta, 'Reservar ' + fila.querySelector('.ent-cancha').firstChild.textContent + ' · ' + hd.hora);
      }
    }
    escenas.forEach(function(svg){
      Array.prototype.forEach.call(svg.querySelectorAll('.ca, .rot'), function(g){
        var elegida = !!(hd && g.getAttribute('data-cancha') === fila.getAttribute('data-cancha'));
        g.classList.toggle('elegida', elegida);
        if (elegida && g.classList.contains('ca') && !quieto) {
          g.classList.add('prende');
          setTimeout(function(){ g.classList.remove('prende'); }, 700);
        }
      });
    });
  }
  function anticiparActual(){
    anticiparSalida(bajoPuntero || (document.activeElement && document.activeElement.closest('.entrada')));
  }
  if (tablero) {
    Array.prototype.forEach.call(tablero.querySelectorAll('.entrada'), function(fila){
      fila.addEventListener('pointerenter', function(e){
        if (e.pointerType !== 'mouse') return;
        bajoPuntero = fila; anticiparActual();
      });
      fila.addEventListener('pointerleave', function(){ bajoPuntero = null; anticiparActual(); });
      // Tocar actualiza la escena y conserva la navegación nativa a la reserva.
      fila.addEventListener('pointerdown', function(){ anticiparSalida(fila); });
      fila.addEventListener('click', function(){ anticiparSalida(fila); });
    });
    tablero.addEventListener('focusin', function(e){ anticiparSalida(e.target.closest('.entrada')); });
    tablero.addEventListener('focusout', function(e){
      if (e.relatedTarget && e.relatedTarget.closest('.horas')) previa = null;
      setTimeout(anticiparActual, 0);
    });
  }

  // ---------- jugadores: corren dentro de su cancha, con una sombra por torre ----------
  var LARGO = 40, ANCHO = 22;
  function camara(svg){
    var p = (svg.getAttribute('data-cam') || '').split(',').map(Number);
    return { hc: p[0], z0: p[1], a: p[2], bx: p[3], by: p[4] };
  }
  function proy(c, x, z, h){ var k = 1 / (z + c.z0); return [c.a * x * k + c.bx, c.a * (c.hc - (h || 0)) * k + c.by]; }
  var mundos = escenas.map(function(svg){
    var cam = camara(svg), canchas = {};
    Array.prototype.forEach.call(svg.querySelectorAll('.ca'), function(g){
      var cj = g.getAttribute('data-caja').split(',').map(Number);
      var id = g.getAttribute('data-cancha');
      var torres = (g.getAttribute('data-torres') || '').split(',').map(function(t){ return t.split(' ').map(Number); });
      var jug = Array.prototype.map.call(g.querySelectorAll('.jug'), function(el){
        var x = +el.getAttribute('data-gx'), z = +el.getAttribute('data-gz');
        return { el: el, cuerpo: el.querySelector('.cuerpo'), cabeza: el.querySelector('.cabeza'), sombras: el.querySelectorAll('.sombra'), x: x, z: z, tx: x, tz: z, eq: el.classList.contains('e1') ? 1 : 0 };
      });
      var pel = g.querySelector('.pelota');
      canchas[id] = { g: g, x0: cj[0] + 3, x1: cj[0] + LARGO - 3, z0: cj[1] + 3, z1: cj[1] + ANCHO - 3, torres: torres, jug: jug,
        pel: pel ? { el: pel, x: +pel.getAttribute('data-gx'), z: +pel.getAttribute('data-gz'), tx: 0, tz: 0, t: 0 } : null };
    });
    return { svg: svg, cam: cam, canchas: canchas };
  });
  if (quieto || !mundos.length) return;
  var ultimo = performance.now();
  function paso(t){
    var dt = Math.min(50, t - ultimo); ultimo = t;
    mundos.forEach(function(m){
      if (!m.svg.getBoundingClientRect().width) return;
      Object.keys(m.canchas).forEach(function(id){
        var c = m.canchas[id];
        if (!c.g.classList.contains('ocupada')) return;
        var b = c.pel, w = c.x1 - c.x0;
        if (b) {
          b.t -= dt;
          if (b.t <= 0) { b.tx = c.x0 + Math.random() * w; b.tz = c.z0 + Math.random() * (c.z1 - c.z0); b.t = 700 + Math.random() * 900; }
          b.x += (b.tx - b.x) * .05; b.z += (b.tz - b.z) * .05;
          var pb = proy(m.cam, b.x, b.z, .3);
          b.el.setAttribute('cx', pb[0].toFixed(1)); b.el.setAttribute('cy', pb[1].toFixed(1));
        }
        c.jug.forEach(function(p){
          if (Math.random() < .02) {
            var persigue = b && Math.random() < .35;
            var mitad = p.eq ? [c.x0 + w * .35, c.x1] : [c.x0, c.x0 + w * .65];
            p.tx = persigue ? b.x + (Math.random() * 4 - 2) : mitad[0] + Math.random() * (mitad[1] - mitad[0]);
            p.tz = persigue ? b.z + (Math.random() * 4 - 2) : c.z0 + Math.random() * (c.z1 - c.z0);
          }
          p.x += (p.tx - p.x) * .022; p.z += (p.tz - p.z) * .022;
          var pie = proy(m.cam, p.x, p.z), cab = proy(m.cam, p.x, p.z, 1.8);
          p.cuerpo.setAttribute('x1', pie[0].toFixed(1)); p.cuerpo.setAttribute('y1', pie[1].toFixed(1));
          p.cuerpo.setAttribute('x2', pie[0].toFixed(1)); p.cuerpo.setAttribute('y2', cab[1].toFixed(1));
          if (p.cabeza) { var rr = +p.cabeza.getAttribute('r'); p.cabeza.setAttribute('cx', pie[0].toFixed(1)); p.cabeza.setAttribute('cy', (cab[1] - rr * 1.1).toFixed(1)); }
          for (var k = 0; k < p.sombras.length; k++) {
            var tw = c.torres[k], dx = p.x - tw[0], dz = p.z - tw[1], d = Math.hypot(dx, dz) || 1;
            var s = proy(m.cam, p.x + dx / d * 1.6, p.z + dz / d * 1.6);
            var sh = p.sombras[k];
            sh.setAttribute('x1', pie[0].toFixed(1)); sh.setAttribute('y1', pie[1].toFixed(1));
            sh.setAttribute('x2', s[0].toFixed(1)); sh.setAttribute('y2', s[1].toFixed(1));
          }
        });
      });
    });
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();
(function(){
  // Modo noche / día: el tema elegido gana sobre el del sistema y queda guardado para la próxima visita.
  var d=document, h=d.documentElement, hoja=d.getElementById('hoja-dia');
  if(!hoja) return;
  var botones=d.querySelectorAll('[data-tema-btn]');
  var tema=h.getAttribute('data-tema')==='dia'?'dia':'noche';
  function pintar(t){
    tema=t;
    hoja.media = t==='dia' ? 'all' : 'not all';
    h.setAttribute('data-tema', t);
    var meta=d.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content', t==='dia'?'#f1f5f8':'#101d28');
    for(var i=0;i<botones.length;i++){
      var b=botones[i];
      b.setAttribute('aria-pressed', t==='dia' ? 'true' : 'false');
      b.setAttribute('aria-label', t==='dia' ? 'Cambiar a modo noche' : 'Cambiar a modo día');
      b.setAttribute('title', t==='dia' ? 'Modo noche' : 'Modo día');
    }
  }
  pintar(tema);
  for(var i=0;i<botones.length;i++){
    botones[i].addEventListener('click', function(){
      var nuevo = tema==='dia' ? 'noche' : 'dia';
      try{ localStorage.setItem('canchero-tema', nuevo); }catch(e){}
      pintar(nuevo);
    });
  }
})();

(function(){
  var demo=document.querySelector('[data-demo]');
  if(!demo) return;
  var hora='20:00', cancha='2', confirmada=false;
  var confirmar=demo.querySelector('[data-demo-confirmar]');
  var reiniciar=demo.querySelector('[data-demo-reiniciar]');
  var resultado=demo.querySelector('[data-demo-resultado]');
  var opciones=demo.querySelectorAll('[data-demo-hora]');
  function dinero(n){return '$'+n.toLocaleString('es-AR');}
  function estado(){
    var precio=cancha==='3'?60000:45000, sena=precio*.3;
    opciones.forEach(function(b){
      var elegida=b.getAttribute('data-demo-hora')===hora&&b.getAttribute('data-demo-cancha')===cancha;
      b.setAttribute('aria-pressed',String(elegida));b.disabled=confirmada;
      b.classList.toggle('confirmada',confirmada&&elegida);
      b.querySelector('b').textContent=confirmada&&elegida?'Confirmada':elegida?'Seleccionado':'Elegir turno';
      b.querySelector('.slot-mas').textContent=elegida?'✓':'+';
    });
    var seleccion=demo.querySelector('[data-demo-seleccion]');
    seleccion.textContent='Cancha '+cancha+' ';
    var h=document.createElement('b');h.textContent=hora;seleccion.appendChild(h);
    demo.querySelector('[data-demo-sena]').textContent=dinero(sena);
    demo.querySelector('[data-demo-saldo]').textContent=dinero(precio-sena);
    confirmar.disabled=confirmada;
    reiniciar.hidden=!confirmada;
    resultado.querySelector('strong').textContent=confirmada?'Cancha '+cancha+' · '+hora+'. Ya está en la agenda.':'La próxima jugada es tuya.';
    resultado.querySelector('p').textContent=confirmada?'Seña simulada: '+dinero(sena)+'. Saldo en la cancha: '+dinero(precio-sena)+'.':'Simulá la reserva y mirá cómo cambia el turno que elegiste.';
  }
  opciones.forEach(function(b){b.addEventListener('click',function(){hora=b.getAttribute('data-demo-hora');cancha=b.getAttribute('data-demo-cancha');estado();});});
  confirmar.addEventListener('click',function(){confirmada=true;estado();reiniciar.focus({preventScroll:true});});
  reiniciar.addEventListener('click',function(){confirmada=false;estado();demo.querySelector('[data-demo-celda="'+cancha+'-'+hora+'"]').focus({preventScroll:true});});
  estado();
})();
(function(){
  var filtros=document.querySelector('.club-filtros');
  if(!filtros)return;
  var selector=document.getElementById('filtro-cancha'), libres=document.getElementById('filtro-libres');
  var tabla=document.querySelector('.tt'), vacio=document.querySelector('.club-filtro-vacio');
  if(!tabla||!selector||!libres)return;
  filtros.hidden=false;
  function filtrar(){
    var id=selector.value, visibles=0;
    tabla.querySelectorAll('thead [data-col]').forEach(function(c){c.hidden=!!id&&c.getAttribute('data-col')!==id;});
    tabla.querySelectorAll('tbody tr').forEach(function(f){
      var n=0;
      f.querySelectorAll('[data-col]').forEach(function(c){
        var mostrar=(!id||c.getAttribute('data-col')===id)&&(!libres.checked||c.getAttribute('data-disponible')==='si');
        c.hidden=!mostrar;if(mostrar&&!c.classList.contains('tt-nada'))n++;
      });
      f.hidden=n===0;visibles+=n;
    });
    tabla.style.setProperty('--tt-cols',id?'1':String(tabla.querySelectorAll('thead [data-col]').length));
    if(vacio)vacio.hidden=visibles!==0;
  }
  selector.addEventListener('change',filtrar);libres.addEventListener('change',filtrar);
})();

(function(){
  var home=document.querySelector('.cl-home');if(!home)return;
  var cancha=document.getElementById('cl-cancha'), horario=document.getElementById('cl-horario');
  // Sólo preferencias de búsqueda, por complejo y pestaña. Nunca datos de la reserva.
  var claveFiltros='canchero-filtros:'+location.pathname;
  function restaurarFiltros(){
    try{
      var guardados=JSON.parse(sessionStorage.getItem(claveFiltros));
      if(!guardados||typeof guardados!=='object')return;
      [cancha,horario].forEach(function(select,i){
        var valor=guardados[i===0?'cancha':'horario'];
        select.value=Array.from(select.options).some(function(o){return o.value===valor;})?valor:'';
      });
    }catch(e){} // El buscador también funciona si el navegador impide guardar preferencias.
  }
  function guardarFiltros(){
    try{sessionStorage.setItem(claveFiltros,JSON.stringify({cancha:cancha.value,horario:horario.value}));}catch(e){}
    filtrar();
  }
  var hayTurnos=home.querySelectorAll('[data-club-hora]').length>0;
  home.querySelectorAll('[data-club-filtros]').forEach(function(e){e.hidden=!hayTurnos;});
  var activos=home.querySelector('[data-club-activos]'), limpiar=home.querySelector('[data-club-limpiar]');
  function coincideHorario(h){return !horario.value||(horario.value==='dia'?h<1080:h>=1080);}
  function filtrar(){
    // Sin controles visibles, ninguna preferencia puede esconder la lista de espera.
    // Lo guardado se conserva para el próximo día que tenga turnos libres.
    if(!hayTurnos){cancha.value='';horario.value='';}
    var total=0, avisos=0;
    home.querySelectorAll('[data-club-cancha]').forEach(function(c){
      var visible=!cancha.value||c.getAttribute('data-club-cancha')===cancha.value;
      var disponibles=0;
      c.hidden=!visible;
      c.querySelectorAll('[data-club-hora]').forEach(function(t){
        var h=Number(t.getAttribute('data-club-hora'));
        var mostrar=coincideHorario(h);
        t.hidden=!mostrar;if(mostrar)disponibles++;if(visible&&mostrar)total++;
      });
      var espera=c.querySelector('.cl-espera');
      if(espera){
        var ocupados=0, conAviso=false;
        espera.querySelectorAll('[data-club-ocupada]').forEach(function(t){
          t.hidden=!coincideHorario(Number(t.getAttribute('data-club-ocupada')));
          if(!t.hidden){ocupados++;if(t.querySelector('a')){conAviso=true;if(visible)avisos++;}}
        });
        espera.hidden=ocupados===0;
        espera.querySelector('summary').textContent='Ver '+ocupados+(ocupados===1?' horario ocupado':' horarios ocupados')+(conAviso?' y lista de espera':'');
      }
      var sinHorario=c.querySelector('[data-club-sin-horario]');
      if(sinHorario)sinHorario.hidden=disponibles>0;
    });
    home.querySelector('[data-club-conteo]').textContent=total+(total===1?' disponible':' disponibles');
    var vacio=home.querySelector('[data-club-vacio]');
    if(vacio){
      vacio.hidden=!hayTurnos||total>0||(!cancha.value&&!horario.value);
      vacio.textContent='No hay turnos libres con esos filtros. '+(avisos?'Podés anotarte en la lista de espera de abajo o limpiar los filtros.':'Probá otra cancha u otro horario, o limpiá los filtros.');
    }
    if(activos){
      activos.hidden=!hayTurnos||(!cancha.value&&!horario.value);
      activos.querySelector('[data-club-resumen]').textContent=[cancha.options[cancha.selectedIndex].text,horario.options[horario.selectedIndex].text].join(' · ');
    }
  }
  if(cancha&&horario){restaurarFiltros();cancha.addEventListener('change',guardarFiltros);horario.addEventListener('change',guardarFiltros);filtrar();window.addEventListener('pageshow',filtrar);}
  if(limpiar&&cancha&&horario)limpiar.addEventListener('click',function(){
    // El botón desaparece al limpiar: devolvemos el foco a un control visible.
    cancha.focus();cancha.value='';horario.value='';guardarFiltros();
  });
  var actual=home.querySelector('.cl-dia[aria-current]');
  if(actual){var tira=actual.parentElement;tira.scrollLeft=Math.max(0,actual.offsetLeft-tira.offsetLeft-tira.clientWidth/2+actual.clientWidth/2);}
  var flotante=home.querySelector('.cl-reservar-movil');
  if(flotante&&'IntersectionObserver' in window){
    new IntersectionObserver(function(entries){flotante.classList.toggle('cl-oculta',entries[0].isIntersecting);},{threshold:0}).observe(document.getElementById('turnos'));
  }
})();

(function(){
  var demo=document.querySelector('[data-demo]'), panel=document.querySelector('.demo-dueno');
  if(!demo||!panel) return;
  var confirmar=demo.querySelector('[data-demo-confirmar]'), cobrar=panel.querySelector('[data-dueno-cobrar]');
  var cobrado=false;
  function dinero(n){return '$'+n.toLocaleString('es-AR');}
  function pintar(){
    var seleccion=demo.querySelector('[data-demo-celda][aria-pressed="true"]');
    var activa=confirmar.disabled, precio=seleccion.dataset.demoCancha==='3'?60000:45000;
    if(!activa) cobrado=false;
    panel.querySelector('[data-dueno-turno]').textContent=activa?'Cancha '+seleccion.dataset.demoCancha+' · '+seleccion.dataset.demoHora+' · Reserva de ejemplo':'Primero simulá una reserva en la agenda.';
    panel.querySelector('[data-dueno-sena]').textContent=activa?dinero(precio*.3):'—';
    panel.querySelector('[data-dueno-saldo]').textContent=activa?dinero(cobrado?0:precio*.7):'—';
    panel.querySelector('[data-dueno-total]').textContent=activa?dinero(cobrado?precio:precio*.3):'—';
    cobrar.disabled=!activa||cobrado;
    cobrar.textContent=cobrado?'Saldo registrado':'Simular cobro del saldo';
    panel.querySelector('[data-dueno-estado]').textContent=!activa?'No hay movimientos en esta simulación.':cobrado?'Reserva saldada. El total ya figura como cobrado en este ejemplo.':'Seña registrada. Queda el saldo para cobrar en la cancha.';
  }
  cobrar.addEventListener('click',function(){cobrado=true;pintar();});
  new MutationObserver(pintar).observe(confirmar,{attributes:true,attributeFilter:['disabled']});
  pintar();
})();
