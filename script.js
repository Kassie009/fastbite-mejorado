/**
 * FoodDash — script.js
 * Flujo: restaurantes → menú → carrito → formulario → confirmación
 */

(function () {
  'use strict';

  // ─── Datos ────────────────────────────────────────────────────────

  var RESTAURANTES = [
    { id: 'r1', nombre: 'Pizzería Napoli', categoria: 'pizza',        emoji: '🍕', tag: 'Pizza · Italia',        rating: '4.8', tiempo: '20–30 min' },
    { id: 'r2', nombre: 'Sushi Roll',       categoria: 'asiatica',    emoji: '🍣', tag: 'Asiática · Japón',       rating: '4.9', tiempo: '25–40 min' },
    { id: 'r3', nombre: 'Burger Norte',     categoria: 'hamburguesas', emoji: '🍔', tag: 'Burgers · Americana',   rating: '4.6', tiempo: '15–25 min' },
    { id: 'r4', nombre: 'Mamma Mia Express',categoria: 'pizza',        emoji: '🧀', tag: 'Pizza · Clásica',       rating: '4.7', tiempo: '20–35 min' }
  ];

  var MENU = {
    r1: [
      { id: 'm1', nombre: 'Margarita',     precio: 149,  emoji: '🍕', desc: 'Tomate, mozzarella fresca, albahaca' },
      { id: 'm2', nombre: 'Cuatro quesos', precio: 189,  emoji: '🧀', desc: 'Mozzarella, gorgonzola, emmental, parmesano' }
    ],
    r2: [
      { id: 'm3', nombre: 'Maki (12 pzs)', precio: 220,  emoji: '🍣', desc: 'Salmón, atún, pepino, aguacate' },
      { id: 'm4', nombre: 'Yakisoba',       precio: 165,  emoji: '🍜', desc: 'Fideos salteados con verduras y pollo' }
    ],
    r3: [
      { id: 'm5', nombre: 'Clásica + papas', precio: 195, emoji: '🍔', desc: 'Carne angus, lechuga, tomate, papas fritas' },
      { id: 'm6', nombre: 'Veggie',           precio: 175, emoji: '🥬', desc: 'Hamburguesa de garbanzos, aguacate, sprouts' }
    ],
    r4: [
      { id: 'm7', nombre: 'Calzone',     precio: 159,  emoji: '🫓', desc: 'Relleno de jamón, champiñones y ricotta' },
      { id: 'm8', nombre: 'Prosciutto',  precio: 199,  emoji: '🍖', desc: 'Prosciutto crudo, rúcula, parmesano, EVOO' }
    ]
  };

  // ─── Estado ───────────────────────────────────────────────────────

  var restauranteActual = null;
  var pedido = []; // [{ idPlato, nombre, precio, cantidad, emoji }]

  // ─── Elementos DOM ────────────────────────────────────────────────

  var elStepRest = document.getElementById('step-restaurante');
  var elStepProd = document.getElementById('step-productos');
  var elStepRes  = document.getElementById('step-resumen');
  var elStepConf = document.getElementById('step-confirmacion');

  var elListaRest    = document.getElementById('lista-restaurantes');
  var elTituloRest   = document.getElementById('titulo-restaurante');
  var elSubRest      = document.getElementById('subtitulo-restaurante');
  var elListaPlatos  = document.getElementById('lista-platos');
  var elListaResumen = document.getElementById('lista-resumen');
  var elCarritoVacio = document.getElementById('carrito-vacio');
  var elOrderFooter  = document.getElementById('order-footer');
  var elTotal        = document.getElementById('total-delivery');
  var elSubtotal     = document.getElementById('subtotal-val');
  var elCtaTotal     = document.getElementById('cta-total');
  var elMsgConfirm   = document.getElementById('msg-confirm');

  var elCartPill      = document.getElementById('cart-pill');
  var elCartCount     = document.getElementById('cart-count');
  var elCartPillTotal = document.getElementById('cart-pill-total');

  var elToast    = document.getElementById('toast');
  var elToastMsg = document.getElementById('toast-msg');
  var toastTimer = null;

  var elCanvas = document.getElementById('confetti-canvas');
  var ctx = elCanvas.getContext('2d');

  // ─── Utils ────────────────────────────────────────────────────────

  function fmt(n) {
    return '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MXN';
  }

  function totalPedido() {
    return pedido.reduce(function (s, l) { return s + l.precio * l.cantidad; }, 0);
  }

  function totalItems() {
    return pedido.reduce(function (s, l) { return s + l.cantidad; }, 0);
  }

  function lineaPedido(id) {
    for (var i = 0; i < pedido.length; i++) {
      if (pedido[i].idPlato === id) return pedido[i];
    }
    return null;
  }

  // ─── Panel navigation ─────────────────────────────────────────────

  function mostrarPanel(panel) {
    var all = [elStepRest, elStepProd, elStepRes, elStepConf];
    all.forEach(function (p) {
      var on = p === panel;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ─── Cart pill update ─────────────────────────────────────────────

  function actualizarPill() {
    var n = totalItems();
    var t = totalPedido();
    elCartCount.textContent = n;
    elCartPillTotal.textContent = fmt(t);
  }

  function bumpPill() {
    elCartPill.classList.remove('bump');
    void elCartPill.offsetWidth;
    elCartPill.classList.add('bump');
  }

  // ─── Toast ───────────────────────────────────────────────────────

  function showToast(msg) {
    elToastMsg.textContent = msg;
    elToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      elToast.classList.remove('show');
    }, 2200);
  }

  // ─── Micro confetti ───────────────────────────────────────────────

  var particles = [];

  function spawnConfetti() {
    elCanvas.width  = window.innerWidth;
    elCanvas.height = window.innerHeight;
    var colors = ['#ff6b2b', '#f5a623', '#3ecf70', '#fff', '#ffd166'];
    for (var i = 0; i < 38; i++) {
      particles.push({
        x:  Math.random() * elCanvas.width,
        y: -10,
        r:  Math.random() * 6 + 3,
        d:  Math.random() * 25 + 10,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 10,
        vx: Math.random() * 4 - 2,
        vy: Math.random() * 3 + 2,
        life: 1
      });
    }
    if (particles.length > 0) requestAnimationFrame(drawConfetti);
  }

  function drawConfetti() {
    ctx.clearRect(0, 0, elCanvas.width, elCanvas.height);
    particles = particles.filter(function (p) { return p.life > 0; });
    particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, p.tilt, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      p.x  += p.vx;
      p.y  += p.vy;
      p.vy += 0.08;
      p.tilt += 0.1;
      p.life -= 0.018;
    });
    if (particles.length > 0) requestAnimationFrame(drawConfetti);
  }

  // ─── Render restaurantes ──────────────────────────────────────────

  function filtrarRestaurantes(cat) {
    elListaRest.innerHTML = '';
    RESTAURANTES.forEach(function (r) {
      if (cat !== 'todas' && r.categoria !== cat) return;
      var li  = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-rest';
      btn.setAttribute('data-rest', r.id);
      btn.innerHTML =
        '<span class="card-rest__emoji">' + r.emoji + '</span>' +
        '<span class="card-rest__body">' +
          '<strong class="card-rest__name">' + esc(r.nombre) + '</strong>' +
          '<span class="card-rest__meta">' +
            '<span class="card-rest__tag">' + esc(r.tag) + '</span>' +
            '⭐ ' + r.rating + ' · ' + r.tiempo +
          '</span>' +
        '</span>' +
        '<span class="card-rest__arrow">›</span>';
      li.appendChild(btn);
      elListaRest.appendChild(li);
    });
  }

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
  }

  // ─── Abrir menú ───────────────────────────────────────────────────

  function abrirMenu(restId) {
    restauranteActual = restId;
    var r = RESTAURANTES.find(function (x) { return x.id === restId; });
    elTituloRest.textContent = r ? r.nombre : 'Menú';
    if (r) elSubRest.textContent = r.tag + ' · ' + r.tiempo;

    elListaPlatos.innerHTML = '';
    (MENU[restId] || []).forEach(function (pl) {
      var li  = document.createElement('li');
      li.className = 'dish-row';
      var linea = lineaPedido(pl.id);
      var qty   = linea ? linea.cantidad : 0;
      li.innerHTML =
        '<span class="dish-emoji">' + pl.emoji + '</span>' +
        '<span class="dish-info">' +
          '<span class="dish-name">' + esc(pl.nombre) + '</span>' +
          '<span class="dish-desc">' + esc(pl.desc) + '</span>' +
        '</span>' +
        '<span class="dish-price">' + fmt(pl.precio) + '</span>' +
        (qty > 0 ? '<span class="qty-badge" id="qb-' + pl.id + '">' + qty + '</span>' : '<span class="qty-badge" id="qb-' + pl.id + '" style="display:none">' + qty + '</span>') +
        '<button type="button" class="add-btn" data-add="' + pl.id + '" data-nombre="' + esc(pl.nombre) + '" data-precio="' + pl.precio + '" data-emoji="' + pl.emoji + '" aria-label="Añadir ' + esc(pl.nombre) + '">+</button>';
      elListaPlatos.appendChild(li);
    });

    mostrarPanel(elStepProd);
  }

  // ─── Añadir al carrito ────────────────────────────────────────────

  function agregarPlato(id, nombre, precio, emoji) {
    var linea = lineaPedido(id);
    if (linea) {
      linea.cantidad += 1;
    } else {
      pedido.push({ idPlato: id, nombre: nombre, precio: Number(precio), cantidad: 1, emoji: emoji });
    }
    actualizarPill();
    bumpPill();
    showToast(emoji + ' ' + nombre + ' añadido');
    spawnConfetti();

    // actualizar badge en lista platos
    var qb = document.getElementById('qb-' + id);
    if (qb) {
      qb.textContent = lineaPedido(id).cantidad;
      qb.style.display = '';
      qb.style.animation = 'none';
      void qb.offsetWidth;
      qb.style.animation = '';
    }
  }

  // ─── Render resumen ───────────────────────────────────────────────

  function pintarResumen() {
    elListaResumen.innerHTML = '';
    var vacio = pedido.length === 0;
    elCarritoVacio.hidden = !vacio;
    elOrderFooter.hidden  = vacio;

    pedido.forEach(function (l) {
      var li = document.createElement('li');
      li.className = 'summary-line';
      li.setAttribute('data-id', l.idPlato);
      li.innerHTML =
        '<span class="summary-emoji">' + l.emoji + '</span>' +
        '<span class="summary-name">' + esc(l.nombre) + '</span>' +
        '<span class="summary-qty-ctrl">' +
          '<button type="button" class="qty-btn qty-del" data-rm="' + l.idPlato + '" aria-label="Quitar uno">−</button>' +
          '<span class="qty-num">' + l.cantidad + '</span>' +
          '<button type="button" class="qty-btn qty-add" data-qa="' + l.idPlato + '" aria-label="Añadir uno">+</button>' +
        '</span>' +
        '<span class="summary-price">' + fmt(l.precio * l.cantidad) + '</span>';
      elListaResumen.appendChild(li);
    });

    var t = totalPedido();
    if (elSubtotal)  elSubtotal.textContent  = fmt(t);
    if (elTotal)     elTotal.textContent     = fmt(t);
    if (elCtaTotal)  elCtaTotal.textContent  = fmt(t);
  }

  // ─── Eventos ─────────────────────────────────────────────────────

  // Filter chips
  document.querySelector('.filter-bar').addEventListener('click', function (e) {
    var chip = e.target.closest('.filter-chip');
    if (!chip) return;
    document.querySelectorAll('.filter-chip').forEach(function (c) { c.classList.remove('active'); });
    chip.classList.add('active');
    filtrarRestaurantes(chip.getAttribute('data-cat'));
  });

  // Elegir restaurante
  elListaRest.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-rest]');
    if (btn) abrirMenu(btn.getAttribute('data-rest'));
  });

  // Añadir plato
  elListaPlatos.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add]');
    if (!btn) return;
    agregarPlato(
      btn.getAttribute('data-add'),
      btn.getAttribute('data-nombre'),
      btn.getAttribute('data-precio'),
      btn.getAttribute('data-emoji')
    );
    btn.classList.remove('added');
    void btn.offsetWidth;
    btn.classList.add('added');
  });

  // Volver a restaurantes
  document.getElementById('btn-volver-rest').addEventListener('click', function () {
    mostrarPanel(elStepRest);
  });

  // Cart pill → ir al carrito
  elCartPill.addEventListener('click', function () {
    pintarResumen();
    mostrarPanel(elStepRes);
  });

  // Volver al menú desde carrito
  document.getElementById('btn-volver-menu').addEventListener('click', function () {
    if (restauranteActual) abrirMenu(restauranteActual);
    else mostrarPanel(elStepRest);
  });

  // Ir a restaurantes desde carrito vacío
  document.getElementById('btn-ir-menu').addEventListener('click', function () {
    mostrarPanel(elStepRest);
  });

  // Modificar cantidades en resumen
  elListaResumen.addEventListener('click', function (e) {
    var btnRm = e.target.closest('[data-rm]');
    var btnQa = e.target.closest('[data-qa]');
    if (btnRm) {
      var id = btnRm.getAttribute('data-rm');
      var linea = lineaPedido(id);
      if (linea) {
        linea.cantidad -= 1;
        if (linea.cantidad <= 0) {
          pedido = pedido.filter(function (l) { return l.idPlato !== id; });
        }
      }
      actualizarPill();
      pintarResumen();
    }
    if (btnQa) {
      var id2 = btnQa.getAttribute('data-qa');
      var l2 = lineaPedido(id2);
      if (l2) { l2.cantidad += 1; }
      actualizarPill();
      pintarResumen();
    }
  });

  // Confirmar pedido
  document.getElementById('btn-comprar').addEventListener('click', function () {
    var nombre    = (document.getElementById('input-nombre').value    || '').trim();
    var direccion = (document.getElementById('input-direccion').value || '').trim();
    var tel       = (document.getElementById('input-tel').value       || '').trim();

    if (pedido.length === 0) {
      showToast('Añade al menos un plato 🍽️');
      return;
    }
    if (!nombre || !direccion) {
      showToast('Completa nombre y dirección 👆');
      return;
    }

    var metodoPago = document.querySelector('input[name="pago"]:checked').value;
    var rest = RESTAURANTES.find(function (x) { return x.id === restauranteActual; });
    elMsgConfirm.textContent =
      'Tu pedido en ' + (rest ? rest.nombre : 'el restaurante') +
      ' por ' + fmt(totalPedido()) +
      ' está en preparación' + (nombre ? ', ' + nombre : '') + '. ' +
      (direccion ? 'Lo llevamos a: ' + direccion + '. ' : '') +
      'Pago: ' + (metodoPago === 'efectivo' ? 'Efectivo al recibir' : 'Tarjeta al recibir') + '.';

    pedido = [];
    actualizarPill();
    spawnConfetti(); spawnConfetti();
    mostrarPanel(elStepConf);
  });

  // Nuevo pedido
  document.getElementById('btn-nuevo').addEventListener('click', function () {
    restauranteActual = null;
    document.getElementById('input-nombre').value    = '';
    document.getElementById('input-direccion').value = '';
    document.getElementById('input-tel').value       = '';
    if (elCambioInput) elCambioInput.value = '';
    var radioEfectivo = document.querySelector('input[name="pago"][value="efectivo"]');
    if (radioEfectivo) { radioEfectivo.checked = true; onPagoChange(); }
    mostrarPanel(elStepRest);
  });

  // ─── Forma de pago ────────────────────────────────────────────────

  var elCambioGroup = document.getElementById('cambio-group');
  var elCambioInput = document.getElementById('input-cambio');
  var elCambioHint  = document.getElementById('cambio-hint');

  function onPagoChange() {
    var val = document.querySelector('input[name="pago"]:checked').value;
    var esEfectivo = val === 'efectivo';
    elCambioGroup.style.display = esEfectivo ? '' : 'none';
    elCambioHint.textContent = '';
    if (!esEfectivo) elCambioInput.value = '';
  }

  function actualizarVuelto() {
    var con = parseFloat(elCambioInput.value) || 0;
    var total = totalPedido();
    if (con <= 0) { elCambioHint.textContent = ''; return; }
    if (con < total) {
      elCambioHint.textContent = '⚠ El monto es menor al total del pedido';
      elCambioHint.style.color = '#ff5555';
    } else {
      var vuelto = con - total;
      elCambioHint.textContent = 'Tu cambio será: ' + fmt(vuelto);
      elCambioHint.style.color = 'var(--amber)';
    }
  }

  document.querySelectorAll('input[name="pago"]').forEach(function (r) {
    r.addEventListener('change', onPagoChange);
  });
  if (elCambioInput) elCambioInput.addEventListener('input', actualizarVuelto);
  onPagoChange(); // estado inicial

  // ─── Init ─────────────────────────────────────────────────────────
  filtrarRestaurantes('todas');
  actualizarPill();

})();
