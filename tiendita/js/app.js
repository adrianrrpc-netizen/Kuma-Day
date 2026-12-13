// La Tiendita: vender rápido, ver cuánto se vendió, cuidar lo que queda y anotar lo fiado.
// Todo se guarda en el propio celular (localStorage), funciona sin internet.
(function () {
  "use strict";

  var CLAVE = "tiendita-v1";

  var CATEGORIAS = [
    { id: "papas", nombre: "Papitas", emoji: "🍟" },
    { id: "dulces", nombre: "Dulces", emoji: "🍬" },
    { id: "chicles", nombre: "Chicles y paletas", emoji: "🍭" },
    { id: "juguetes", nombre: "Juguetes", emoji: "🧸" },
    { id: "accesorios", nombre: "Aretes y collares", emoji: "💍" },
    { id: "otros", nombre: "Otros", emoji: "📦" }
  ];

  // Productos de ejemplo según la foto de la tienda. Los precios de los dulces son aproximados.
  function productosIniciales() {
    var lista = [
      ["Cheetos Flamin Hot", 16, "papas", "🔥"],
      ["Cheetos Torciditos", 16, "papas", "🧀"],
      ["Cheetos Jalaqueño", 17, "papas", "🌶️"],
      ["Churrumais", 16, "papas", "🌽"],
      ["Churritos de bolsa", 10, "papas", "🥨"],
      ["Mazapán", 6, "dulces", "🌹"],
      ["Lucas Gusano", 15, "dulces", "🐛"],
      ["Lucas Crayón", 12, "dulces", "🖍️"],
      ["Bibi Frutas", 10, "dulces", "🍓"],
      ["Tamarindo", 5, "dulces", "🟤"],
      ["Dulce de 1 peso", 1, "dulces", "🍬"],
      ["Dulce de 2 pesos", 2, "dulces", "🍬"],
      ["Paleta", 3, "chicles", "🍭"],
      ["Paleta de chile", 5, "chicles", "🌶️"],
      ["Chicle", 1, "chicles", "🫧"],
      ["Juguete colgado", 25, "juguetes", "🧸"],
      ["Aretes", 20, "accesorios", "💎"],
      ["Collar", 30, "accesorios", "📿"]
    ];
    return lista.map(function (p, i) {
      return { id: "p" + (i + 1), nombre: p[0], precio: p[1], cat: p[2], emoji: p[3], costo: null, contar: false, stock: 0, minimo: 3 };
    });
  }

  // ---------- Datos ----------
  var datos = cargar();
  var carrito = []; // [{id, nombre, precio, cant}]
  var catActiva = "todo";
  var fechaVentas = hoyISO();
  var pagoElegido = null;
  var personaAbierta = null;
  var productoEditando = null;
  var productoSurtiendo = null;

  function cargar() {
    try {
      var d = JSON.parse(localStorage.getItem(CLAVE));
      if (d && Array.isArray(d.productos)) {
        d.ventas = d.ventas || [];
        d.fiados = d.fiados || [];
        d.nombre = d.nombre || "La Tiendita";
        return d;
      }
    } catch (e) { /* datos dañados: empezar de nuevo */ }
    return { nombre: "La Tiendita", productos: productosIniciales(), ventas: [], fiados: [] };
  }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
    catch (e) { aviso("⚠️ No se pudo guardar. Descarga una copia en Más."); }
  }

  // ---------- Utilidades ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function dinero(n) {
    n = Math.round((Number(n) || 0) * 100) / 100;
    var entero = n % 1 === 0;
    return "$" + n.toLocaleString("es-MX", { minimumFractionDigits: entero ? 0 : 2, maximumFractionDigits: 2 });
  }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function nuevoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isoDe(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function hoyISO() { return isoDe(new Date()); }
  function sumarDias(iso, n) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2] + n);
    return isoDe(d);
  }
  function horaDe(ms) { return new Date(ms).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" }); }
  function fechaCorta(ms) { return new Date(ms).toLocaleDateString("es-MX", { day: "numeric", month: "short" }); }
  function producto(id) { for (var i = 0; i < datos.productos.length; i++) if (datos.productos[i].id === id) return datos.productos[i]; return null; }
  function catDe(id) { for (var i = 0; i < CATEGORIAS.length; i++) if (CATEGORIAS[i].id === id) return CATEGORIAS[i]; return CATEGORIAS[CATEGORIAS.length - 1]; }
  function ventasDe(iso) { return datos.ventas.filter(function (v) { return v.dia === iso; }); }
  function totalDe(lista, soloCobrado) {
    return lista.reduce(function (s, v) { return s + (soloCobrado && v.fiadoA ? 0 : v.total); }, 0);
  }

  var toastTimer;
  function aviso(txt) {
    var t = $("toast");
    t.textContent = txt; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function vibrar() { if (navigator.vibrate) navigator.vibrate(15); }

  // ---------- Pestañas ----------
  function abrirPestana(nombre) {
    document.querySelectorAll(".tab-panel").forEach(function (p) { p.hidden = p.id !== "tab-" + nombre; });
    document.querySelectorAll("#tabs button").forEach(function (b) { b.classList.toggle("activo", b.dataset.tab === nombre); });
    if (nombre === "ventas") pintarVentas();
    if (nombre === "productos") pintarProductos();
    if (nombre === "fiado") pintarFiados();
    pintarCarrito();
    window.scrollTo(0, 0);
  }
  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tab]");
    if (b) abrirPestana(b.dataset.tab);
  });

  function pintarEncabezado() {
    $("nombre-tienda").textContent = datos.nombre;
    document.title = datos.nombre;
    $("hoy-total").textContent = "Hoy " + dinero(totalDe(ventasDe(hoyISO())));
  }

  // ---------- Vender ----------
  function pintarCategorias() {
    var usadas = {};
    datos.productos.forEach(function (p) { usadas[p.cat] = true; });
    var html = '<button type="button" class="chip' + (catActiva === "todo" ? " activo" : "") + '" data-cat="todo">⭐ Todo</button>';
    CATEGORIAS.forEach(function (c) {
      if (!usadas[c.id]) return;
      html += '<button type="button" class="chip' + (catActiva === c.id ? " activo" : "") + '" data-cat="' + c.id + '">' + c.emoji + " " + esc(c.nombre) + "</button>";
    });
    $("cats-vender").innerHTML = html;
  }
  $("cats-vender").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]");
    if (!b) return;
    catActiva = b.dataset.cat;
    pintarCategorias(); pintarGrid();
  });
  $("buscar").addEventListener("input", pintarGrid);

  function cantEnCarrito(id) {
    for (var i = 0; i < carrito.length; i++) if (carrito[i].id === id) return carrito[i].cant;
    return 0;
  }

  function pintarGrid() {
    var lista = filtrados();
    if (!lista.length) {
      $("grid-productos").innerHTML = '<p class="vacio">No hay productos aquí. Agrégalos en 🍬 Productos.</p>';
      return;
    }
    $("grid-productos").innerHTML = lista.map(function (p) {
      var c = cantEnCarrito(p.id);
      var clase = "prod";
      var stock = "";
      if (p.contar) {
        var queda = p.stock - c;
        if (queda <= 0) clase += " agotado";
        else if (queda <= p.minimo) clase += " poco";
        stock = '<span class="stock">' + (queda <= 0 ? "Se acabó" : "Quedan " + queda) + "</span>";
      }
      return '<button type="button" class="' + clase + '" data-id="' + esc(p.id) + '">' +
        (c ? '<span class="cant">' + c + "</span>" : "") +
        '<span class="emoji">' + esc(p.emoji || catDe(p.cat).emoji) + "</span>" +
        '<span class="nombre">' + esc(p.nombre) + "</span>" +
        '<span class="precio">' + dinero(p.precio) + "</span>" + stock + "</button>";
    }).join("");
  }

  $("grid-productos").addEventListener("click", function (e) {
    var b = e.target.closest(".prod");
    if (!b) return;
    var p = producto(b.dataset.id);
    if (!p) return;
    if (p.contar && p.stock - cantEnCarrito(p.id) <= 0) {
      aviso("Según la cuenta ya no hay " + p.nombre + ". Si sí hay, súmalo en Productos.");
    }
    agregarAlCarrito(p.id, p.nombre, p.precio);
  });

  function agregarAlCarrito(id, nombre, precio) {
    var linea = null;
    for (var i = 0; i < carrito.length; i++) if (carrito[i].id === id && carrito[i].precio === precio) linea = carrito[i];
    if (linea) linea.cant++;
    else carrito.push({ id: id, nombre: nombre, precio: precio, cant: 1 });
    vibrar();
    pintarGrid(); pintarCarrito();
  }

  function totalCarrito() { return carrito.reduce(function (s, l) { return s + l.precio * l.cant; }, 0); }
  function piezasCarrito() { return carrito.reduce(function (s, l) { return s + l.cant; }, 0); }

  function pintarCarrito() {
    var enVender = !$("tab-vender").hidden;
    $("carrito-barra").hidden = !carrito.length || !enVender;
    var n = piezasCarrito();
    $("carrito-cuenta").textContent = n + (n === 1 ? " cosa" : " cosas");
    $("carrito-total").textContent = dinero(totalCarrito());
    pintarListaCarrito();
  }

  // La misma lista se pinta en la ventanita (celular) y en el panel de la derecha (computadora).
  function pintarListaCarrito() {
    var html = carrito.map(function (l, i) {
      return '<li><span class="n">' + esc(l.nombre) + "</span>" +
        '<button type="button" class="menos" data-i="' + i + '" aria-label="Quitar uno">−</button>' +
        '<span class="c">' + l.cant + "</span>" +
        '<button type="button" class="mas" data-i="' + i + '" aria-label="Agregar uno">+</button>' +
        '<span class="s">' + dinero(l.precio * l.cant) + "</span></li>";
    }).join("");
    $("carrito-lista").innerHTML = html || '<li class="vacio">Vacío</li>';
    $("panel-lista").innerHTML = html || '<li class="vacio">Toca un producto para empezar</li>';
    $("carrito-total-2").textContent = $("panel-total").textContent = dinero(totalCarrito());
    $("panel-cobrar").disabled = $("panel-vaciar").disabled = !carrito.length;
  }

  function cambiarCantidad(e) {
    var b = e.target.closest("button[data-i]");
    if (!b) return;
    var l = carrito[+b.dataset.i];
    if (b.classList.contains("mas")) l.cant++;
    else if (--l.cant <= 0) carrito.splice(+b.dataset.i, 1);
    pintarGrid(); pintarCarrito();
    if (!carrito.length && $("dlg-carrito").open) $("dlg-carrito").close();
  }
  function vaciar() {
    carrito = []; pintarGrid(); pintarCarrito();
    if ($("dlg-carrito").open) $("dlg-carrito").close();
  }

  $("carrito-ver").addEventListener("click", function () { $("dlg-carrito").showModal(); });
  $("carrito-lista").addEventListener("click", cambiarCantidad);
  $("panel-lista").addEventListener("click", cambiarCantidad);
  $("btn-vaciar").addEventListener("click", vaciar);
  $("panel-vaciar").addEventListener("click", vaciar);
  $("panel-cobrar").addEventListener("click", abrirCobro);

  // ---------- Teclado (computadora) ----------
  function filtrados() {
    var q = $("buscar").value.trim().toLowerCase();
    return datos.productos.filter(function (p) {
      if (q) return p.nombre.toLowerCase().indexOf(q) !== -1 || (p.codigo && p.codigo === q);
      return catActiva === "todo" || p.cat === catActiva;
    });
  }
  $("buscar").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    var texto = this.value.trim();
    if (/^\d{6,}$/.test(texto)) { escaneado(texto); this.value = ""; return; }
    if (texto) {
      var p = filtrados()[0];
      if (!p) { aviso("No encontré ese producto"); return; }
      this.value = "";
      agregarAlCarrito(p.id, p.nombre, p.precio);
    } else if (carrito.length) {
      abrirCobro();
    }
  });
  // El lector de código de barras "escribe" los números y da Enter, como un teclado.
  function porCodigo(codigo) {
    return datos.productos.filter(function (p) { return p.codigo === codigo; })[0] || null;
  }
  function escaneado(codigo) {
    var p = porCodigo(codigo);
    if (p) { agregarAlCarrito(p.id, p.nombre, p.precio); return; }
    // Código nuevo: se abre "Nuevo producto" con el código ya puesto (Cancelar si fue por error).
    abrirProducto(null, codigo);
    aviso("Código nuevo: ponle nombre y precio");
  }

  document.addEventListener("keydown", function (e) {
    if ($("tab-vender").hidden || document.querySelector("dialog[open]")) return;
    var t = e.target;
    var escribiendo = t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA");
    if (escribiendo || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && carrito.length && !(t && t.tagName === "BUTTON")) { e.preventDefault(); abrirCobro(); return; }
    // Cualquier letra o número empieza a buscar.
    if (e.key.length === 1 && /\S/.test(e.key)) $("buscar").focus();
  });

  // Monto libre
  $("btn-libre").addEventListener("click", function () {
    $("form-libre").reset(); $("dlg-libre").showModal();
    setTimeout(function () { $("libre-precio").focus(); }, 50);
  });
  $("form-libre").addEventListener("submit", function (e) {
    var precio = num($("libre-precio").value);
    if (precio <= 0) { e.preventDefault(); return; }
    var nombre = $("libre-nombre").value.trim() || "Otra cosa";
    agregarAlCarrito("libre:" + nombre, nombre, precio);
  });

  // ---------- Cobrar ----------
  $("carrito-cobrar").addEventListener("click", abrirCobro);
  function abrirCobro() {
    if (!carrito.length) return;
    var total = totalCarrito();
    pagoElegido = null;
    $("cobrar-total").textContent = dinero(total);
    $("cobrar-pago").value = "";
    var opciones = [total];
    [20, 50, 100, 200, 500].forEach(function (b) { if (b > total) opciones.push(b); });
    opciones = opciones.slice(0, 6);
    $("billetes").innerHTML = opciones.map(function (v, i) {
      return '<button type="button" class="billete" data-v="' + v + '">' + (i === 0 ? "Exacto" : dinero(v)) + "</button>";
    }).join("");
    pintarCambio();
    $("dlg-cobrar").showModal();
    if (esCompu()) $("cobrar-pago").focus();
  }
  // Al cerrar una ventana en la compu, el cursor regresa al buscador para seguir escaneando.
  function volverAlBuscador() {
    if (!esCompu() || $("tab-vender").hidden) return;
    setTimeout(function () { $("buscar").blur(); $("buscar").focus(); }, 30);
  }
  function esCompu() { return window.matchMedia("(min-width: 900px) and (pointer: fine)").matches; }
  $("billetes").addEventListener("click", function (e) {
    var b = e.target.closest(".billete");
    if (!b) return;
    pagoElegido = num(b.dataset.v);
    $("cobrar-pago").value = "";
    document.querySelectorAll(".billete").forEach(function (x) { x.classList.toggle("activo", x === b); });
    pintarCambio();
  });
  $("cobrar-pago").addEventListener("input", function () {
    pagoElegido = this.value === "" ? null : num(this.value);
    document.querySelectorAll(".billete").forEach(function (x) { x.classList.remove("activo"); });
    pintarCambio();
  });
  function pintarCambio() {
    var el = $("cobrar-cambio");
    var total = totalCarrito();
    el.className = "cambio";
    if (pagoElegido == null) { el.textContent = ""; return; }
    var dif = pagoElegido - total;
    if (dif >= 0) { el.textContent = dif === 0 ? "Sin cambio 👍" : "Dar cambio: " + dinero(dif); el.classList.add("ok"); }
    else { el.textContent = "Faltan " + dinero(-dif); el.classList.add("falta"); }
  }
  $("btn-cancelar-cobro").addEventListener("click", function () { $("dlg-cobrar").close(); });
  // Enter dentro de la ventana de cobro = "Listo".
  $("form-cobrar").addEventListener("submit", function (e) {
    e.preventDefault();
    $("btn-confirmar-cobro").click();
  });
  $("btn-confirmar-cobro").addEventListener("click", function () {
    if (pagoElegido != null && pagoElegido < totalCarrito()) { aviso("Todavía falta dinero"); return; }
    registrarVenta(null);
    $("dlg-cobrar").close();
  });

  function registrarVenta(fiadoA) {
    var total = totalCarrito();
    var ahora = Date.now();
    var venta = {
      id: nuevoId(), t: ahora, dia: hoyISO(),
      items: carrito.map(function (l) { return { id: l.id, nombre: l.nombre, precio: l.precio, cant: l.cant }; }),
      total: total, pago: pagoElegido, fiadoA: fiadoA || null
    };
    carrito.forEach(function (l) {
      var p = producto(l.id);
      if (p && p.contar) p.stock = Math.max(0, p.stock - l.cant);
    });
    datos.ventas.push(venta);
    if (fiadoA) {
      var per = persona(fiadoA);
      if (per) per.movs.push({ t: ahora, monto: total, nota: resumenItems(venta.items), venta: venta.id });
    }
    guardar();
    carrito = [];
    $("buscar").value = "";
    pintarTodo();
    if (esCompu()) setTimeout(function () { $("buscar").focus(); }, 50);
    aviso(fiadoA ? "📒 Anotado a " + persona(fiadoA).nombre + ": " + dinero(total) : "✔ Venta de " + dinero(total) + " guardada");
  }

  function resumenItems(items) {
    return items.map(function (i) { return (i.cant > 1 ? i.cant + " " : "") + i.nombre; }).join(", ");
  }

  // ---------- Fiar desde el cobro ----------
  var fiarElegido = null;
  $("btn-fiar").addEventListener("click", function () {
    fiarElegido = null;
    $("fiar-nueva").value = "";
    var lista = datos.fiados.slice().sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
    $("fiar-personas").innerHTML = lista.map(function (p) {
      return '<li><button type="button" data-id="' + esc(p.id) + '"><span>' + esc(p.nombre) + "</span><span>debe " + dinero(saldo(p)) + "</span></button></li>";
    }).join("");
    $("dlg-fiar").showModal();
  });
  $("fiar-personas").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-id]");
    if (!b) return;
    fiarElegido = b.dataset.id;
    $("fiar-nueva").value = "";
    document.querySelectorAll("#fiar-personas button").forEach(function (x) { x.classList.toggle("activo", x === b); });
  });
  $("fiar-nueva").addEventListener("input", function () {
    fiarElegido = null;
    document.querySelectorAll("#fiar-personas button").forEach(function (x) { x.classList.remove("activo"); });
  });
  $("btn-cancelar-fiar").addEventListener("click", function () { $("dlg-fiar").close(); });
  $("form-fiar").addEventListener("submit", function (e) {
    var nombre = $("fiar-nueva").value.trim();
    if (!fiarElegido && nombre) fiarElegido = nuevaPersona(nombre).id;
    if (!fiarElegido) { e.preventDefault(); aviso("Elige a la persona o escribe su nombre"); return; }
    pagoElegido = null;
    registrarVenta(fiarElegido);
    $("dlg-cobrar").close();
  });

  // ---------- Ventas ----------
  $("fecha-ventas").addEventListener("change", function () { if (this.value) { fechaVentas = this.value; pintarVentas(); } });
  $("dia-anterior").addEventListener("click", function () { fechaVentas = sumarDias(fechaVentas, -1); pintarVentas(); });
  $("dia-siguiente").addEventListener("click", function () { fechaVentas = sumarDias(fechaVentas, 1); pintarVentas(); });

  function ganancia(lista) {
    var g = 0, sabe = false;
    lista.forEach(function (v) {
      v.items.forEach(function (i) {
        var p = producto(i.id);
        if (p && p.costo != null) { g += (i.precio - p.costo) * i.cant; sabe = true; }
      });
    });
    return sabe ? g : null;
  }

  function pintarVentas() {
    $("fecha-ventas").value = fechaVentas;
    var lista = ventasDe(fechaVentas);
    var total = totalDe(lista);
    var cobrado = totalDe(lista, true);
    var g = ganancia(lista);
    var html = '<div class="dato rosa"><div class="v">' + dinero(total) + '</div><div class="e">Vendido</div></div>' +
      '<div class="dato"><div class="v">' + lista.length + '</div><div class="e">' + (lista.length === 1 ? "Venta" : "Ventas") + "</div></div>";
    if (cobrado !== total) html += '<div class="dato"><div class="v">' + dinero(total - cobrado) + '</div><div class="e">Fiado ese día</div></div>';
    if (g != null) html += '<div class="dato"><div class="v">' + dinero(g) + '</div><div class="e">Ganancia (de lo que tiene costo)</div></div>';
    $("resumen-dia").innerHTML = html;

    // Barras de 7 días terminando en el día elegido
    var dias = [], max = 0;
    for (var k = 6; k >= 0; k--) {
      var iso = sumarDias(fechaVentas, -k);
      var t = totalDe(ventasDe(iso));
      max = Math.max(max, t);
      dias.push({ iso: iso, t: t });
    }
    $("barras-semana").innerHTML = dias.map(function (d) {
      var p = d.iso.split("-");
      var nom = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "");
      var alto = max ? Math.max(2, Math.round(d.t / max * 100)) : 2;
      return '<div class="barra' + (d.iso === fechaVentas ? " hoy" : "") + '"><span class="m">' + (d.t ? dinero(d.t) : "") + "</span>" +
        '<div class="b" style="height:' + alto + '%"></div><span>' + esc(nom) + "</span></div>";
    }).join("");

    // Top
    var cuenta = {};
    lista.forEach(function (v) {
      v.items.forEach(function (i) {
        var c = cuenta[i.nombre] || (cuenta[i.nombre] = { n: i.nombre, cant: 0, din: 0 });
        c.cant += i.cant; c.din += i.precio * i.cant;
      });
    });
    var top = Object.keys(cuenta).map(function (k) { return cuenta[k]; }).sort(function (a, b) { return b.cant - a.cant; }).slice(0, 8);
    $("top-dia").innerHTML = top.map(function (c) {
      return "<li>" + esc(c.n) + " — " + c.cant + " <span>(" + dinero(c.din) + ")</span></li>";
    }).join("") || '<p class="vacio">Todavía no hay ventas este día.</p>';

    $("lista-ventas").innerHTML = lista.slice().reverse().map(function (v) {
      var per = v.fiadoA ? persona(v.fiadoA) : null;
      return '<li><span class="hora">' + horaDe(v.t) + '</span><span class="det">' + esc(resumenItems(v.items)) +
        (v.fiadoA ? '<br><span class="fiado">📒 Fiado a ' + esc(per ? per.nombre : "alguien") + "</span>" : "") +
        '</span><span class="tot">' + dinero(v.total) + '</span>' +
        '<button type="button" class="btn-x" data-id="' + esc(v.id) + '" aria-label="Borrar venta">✕</button></li>';
    }).join("") || '<p class="vacio">Sin ventas.</p>';
  }

  $("lista-ventas").addEventListener("click", function (e) {
    var b = e.target.closest(".btn-x");
    if (!b) return;
    var idx = datos.ventas.findIndex(function (v) { return v.id === b.dataset.id; });
    if (idx < 0) return;
    var v = datos.ventas[idx];
    if (!confirm("¿Borrar esta venta de " + dinero(v.total) + "? (si fue un error)")) return;
    v.items.forEach(function (i) {
      var p = producto(i.id);
      if (p && p.contar) p.stock += i.cant;
    });
    if (v.fiadoA) {
      var per = persona(v.fiadoA);
      if (per) per.movs = per.movs.filter(function (m) { return m.venta !== v.id; });
    }
    datos.ventas.splice(idx, 1);
    guardar(); pintarTodo(); pintarVentas();
    aviso("Venta borrada");
  });

  // ---------- Productos ----------
  function pintarProductos() {
    var bajos = datos.productos.filter(function (p) { return p.contar && p.stock <= p.minimo; });
    $("por-surtir").hidden = !bajos.length;
    $("por-surtir").innerHTML = "<h2>🛍️ Hay que surtir</h2><ul class=\"surtir-lista\">" + bajos.map(function (p) {
      return "<li>" + esc(p.nombre) + " — " + (p.stock <= 0 ? "<strong>se acabó</strong>" : "quedan " + p.stock) + "</li>";
    }).join("") + "</ul>";

    var html = "";
    CATEGORIAS.forEach(function (c) {
      var lista = datos.productos.filter(function (p) { return p.cat === c.id; });
      if (!lista.length) return;
      html += '<div class="grupo"><h2>' + c.emoji + " " + esc(c.nombre) + "</h2>";
      lista.forEach(function (p) {
        var det = [];
        if (p.codigo) det.push("▮▮ " + p.codigo);
        if (p.costo != null) det.push("Costo " + dinero(p.costo) + " · gana " + dinero(p.precio - p.costo));
        var poco = p.contar && p.stock <= p.minimo;
        if (p.contar) det.push("Quedan " + p.stock);
        html += '<div class="fila-prod" data-id="' + esc(p.id) + '"><span class="emoji">' + esc(p.emoji || c.emoji) + "</span>" +
          '<div class="info"><div class="n">' + esc(p.nombre) + '</div><div class="d' + (poco ? " poco" : "") + '">' + esc(det.join(" · ") || "Toca para editar") + "</div></div>" +
          '<span class="p">' + dinero(p.precio) + "</span>" +
          (p.contar ? '<button type="button" class="btn-surtir" data-surtir="' + esc(p.id) + '">＋ Llegó</button>' : "") + "</div>";
      });
      html += "</div>";
    });
    $("lista-productos").innerHTML = html;
  }

  $("lista-productos").addEventListener("click", function (e) {
    var s = e.target.closest("[data-surtir]");
    if (s) { abrirSurtir(s.dataset.surtir); return; }
    var f = e.target.closest(".fila-prod");
    if (f) abrirProducto(f.dataset.id);
  });

  $("prod-cat").innerHTML = CATEGORIAS.map(function (c) { return '<option value="' + c.id + '">' + c.emoji + " " + esc(c.nombre) + "</option>"; }).join("");
  $("prod-contar").addEventListener("change", function () { $("prod-stock-fila").hidden = !this.checked; });
  $("btn-nuevo-producto").addEventListener("click", function () { abrirProducto(null); });

  function abrirProducto(id, codigoNuevo) {
    var p = id ? producto(id) : null;
    productoEditando = p;
    $("producto-titulo").textContent = p ? "Editar producto" : "Nuevo producto";
    $("prod-nombre").value = p ? p.nombre : "";
    $("prod-precio").value = p ? p.precio : "";
    $("prod-costo").value = p && p.costo != null ? p.costo : "";
    $("prod-cat").value = p ? p.cat : (catActiva !== "todo" ? catActiva : "dulces");
    $("prod-emoji").value = p ? p.emoji : "";
    $("prod-codigo").value = p ? (p.codigo || "") : (codigoNuevo || "");
    $("prod-contar").checked = p ? p.contar : false;
    $("prod-stock").value = p ? p.stock : "";
    $("prod-minimo").value = p ? p.minimo : 3;
    $("prod-stock-fila").hidden = !$("prod-contar").checked;
    $("btn-borrar-producto").hidden = !p;
    $("dlg-producto").showModal();
    if (codigoNuevo) $("prod-nombre").focus();
  }
  // El lector manda Enter al final: aquí solo pasa al siguiente campo, no guarda.
  $("prod-codigo").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); $("prod-contar").focus(); }
  });

  $("form-producto").addEventListener("submit", function (e) {
    var codigo = $("prod-codigo").value.trim();
    var otro = codigo ? porCodigo(codigo) : null;
    if (otro && otro !== productoEditando) {
      e.preventDefault();
      aviso("Ese código ya es de " + otro.nombre);
      return;
    }
    var p = productoEditando || { id: nuevoId() };
    p.codigo = codigo || null;
    p.nombre = $("prod-nombre").value.trim() || "Producto";
    p.precio = num($("prod-precio").value);
    p.costo = $("prod-costo").value === "" ? null : num($("prod-costo").value);
    p.cat = $("prod-cat").value;
    p.emoji = $("prod-emoji").value.trim() || catDe(p.cat).emoji;
    p.contar = $("prod-contar").checked;
    p.stock = Math.max(0, Math.round(num($("prod-stock").value)));
    p.minimo = Math.max(0, Math.round(num($("prod-minimo").value)));
    if (!productoEditando) datos.productos.push(p);
    guardar(); pintarTodo(); pintarProductos();
    aviso("Guardado");
    volverAlBuscador();
  });

  $("btn-borrar-producto").addEventListener("click", function () {
    if (!productoEditando || !confirm("¿Borrar " + productoEditando.nombre + "? Las ventas pasadas se quedan.")) return;
    datos.productos = datos.productos.filter(function (p) { return p !== productoEditando; });
    guardar(); $("dlg-producto").close(); pintarTodo(); pintarProductos();
  });

  function abrirSurtir(id) {
    productoSurtiendo = producto(id);
    if (!productoSurtiendo) return;
    $("surtir-titulo").textContent = "Llegó " + productoSurtiendo.nombre;
    $("surtir-info").textContent = "Ahora hay " + productoSurtiendo.stock + ".";
    $("surtir-cant").value = "";
    $("dlg-surtir").showModal();
  }
  $("form-surtir").addEventListener("submit", function (e) {
    var n = Math.round(num($("surtir-cant").value));
    if (n <= 0) { e.preventDefault(); return; }
    productoSurtiendo.stock += n;
    guardar(); pintarProductos(); pintarGrid();
    aviso("Ahora hay " + productoSurtiendo.stock + " " + productoSurtiendo.nombre);
  });

  // ---------- Fiado ----------
  function persona(id) { for (var i = 0; i < datos.fiados.length; i++) if (datos.fiados[i].id === id) return datos.fiados[i]; return null; }
  function saldo(p) { return p.movs.reduce(function (s, m) { return s + m.monto; }, 0); }
  function nuevaPersona(nombre) {
    var existente = datos.fiados.filter(function (p) { return p.nombre.toLowerCase() === nombre.toLowerCase(); })[0];
    if (existente) return existente;
    var p = { id: nuevoId(), nombre: nombre, movs: [] };
    datos.fiados.push(p);
    guardar();
    return p;
  }

  function pintarFiados() {
    var lista = datos.fiados.slice().sort(function (a, b) { return saldo(b) - saldo(a) || a.nombre.localeCompare(b.nombre); });
    var total = lista.reduce(function (s, p) { return s + Math.max(0, saldo(p)); }, 0);
    var deben = lista.filter(function (p) { return saldo(p) > 0; }).length;
    $("resumen-fiado").innerHTML = '<div class="dato rosa"><div class="v">' + dinero(total) + '</div><div class="e">Te deben en total</div></div>' +
      '<div class="dato"><div class="v">' + deben + '</div><div class="e">' + (deben === 1 ? "Persona debe" : "Personas deben") + "</div></div>";
    $("lista-personas").innerHTML = lista.map(function (p) {
      var s = saldo(p);
      return '<li data-id="' + esc(p.id) + '"><span class="n">' + esc(p.nombre) + '</span><span class="s' + (s <= 0 ? " cero" : "") + '">' +
        (s <= 0 ? "Al corriente ✔" : "Debe " + dinero(s)) + "</span></li>";
    }).join("") || '<p class="vacio">Nadie debe nada 🎉</p>';
  }

  $("btn-nueva-persona").addEventListener("click", function () {
    var nombre = (prompt("Nombre de la persona:") || "").trim();
    if (!nombre) return;
    var p = nuevaPersona(nombre);
    pintarFiados(); abrirPersona(p.id);
  });
  $("lista-personas").addEventListener("click", function (e) {
    var li = e.target.closest("li[data-id]");
    if (li) abrirPersona(li.dataset.id);
  });

  function abrirPersona(id) {
    personaAbierta = persona(id);
    if (!personaAbierta) return;
    $("persona-monto").value = ""; $("persona-nota").value = "";
    pintarPersona();
    if (!$("dlg-persona").open) $("dlg-persona").showModal();
  }
  function pintarPersona() {
    var p = personaAbierta, s = saldo(p);
    $("persona-titulo").textContent = p.nombre;
    $("persona-saldo").textContent = s > 0 ? "Debe " + dinero(s) : (s < 0 ? "Tiene a favor " + dinero(-s) : "No debe nada ✔");
    $("persona-historial").innerHTML = p.movs.slice().reverse().map(function (m) {
      return '<li><span class="f">' + fechaCorta(m.t) + '</span><span class="t">' + esc(m.nota || (m.monto > 0 ? "Fiado" : "Pago")) + "</span>" +
        '<span class="' + (m.monto > 0 ? "deuda" : "abono") + '">' + (m.monto > 0 ? "+" : "−") + dinero(Math.abs(m.monto)) + "</span></li>";
    }).join("") || '<p class="vacio">Sin movimientos.</p>';
  }
  function movimiento(signo) {
    var monto = num($("persona-monto").value);
    if (monto <= 0) { aviso("Escribe la cantidad"); $("persona-monto").focus(); return; }
    personaAbierta.movs.push({ t: Date.now(), monto: signo * monto, nota: $("persona-nota").value.trim() });
    guardar();
    $("persona-monto").value = ""; $("persona-nota").value = "";
    pintarPersona(); pintarFiados();
    aviso(signo > 0 ? "Anotado" : "Pago guardado 💵");
  }
  $("btn-agregar-deuda").addEventListener("click", function () { movimiento(1); });
  $("btn-abono").addEventListener("click", function () { movimiento(-1); });
  $("btn-borrar-persona").addEventListener("click", function () {
    if (!confirm("¿Borrar a " + personaAbierta.nombre + " y su historial?")) return;
    datos.fiados = datos.fiados.filter(function (p) { return p !== personaAbierta; });
    guardar(); $("dlg-persona").close(); pintarFiados();
  });

  // ---------- Más ----------
  $("input-nombre").addEventListener("change", function () {
    datos.nombre = this.value.trim() || "La Tiendita";
    guardar(); pintarEncabezado();
  });
  $("btn-exportar").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(datos, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tiendita-" + hoyISO() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $("input-importar").addEventListener("change", function () {
    var f = this.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.productos)) throw new Error("no");
        if (!confirm("Esto reemplaza todo lo que hay ahora en la app. ¿Seguir?")) return;
        localStorage.setItem(CLAVE, JSON.stringify(d));
        datos = cargar(); pintarTodo(); aviso("Copia cargada ✔");
      } catch (e) { aviso("Ese archivo no es una copia de la tiendita"); }
    };
    r.readAsText(f);
    this.value = "";
  });
  $("btn-borrar-ventas").addEventListener("click", function () {
    if (!confirm("¿Seguro? Se borran TODAS las ventas y los fiados.")) return;
    datos.ventas = []; datos.fiados = [];
    guardar(); pintarTodo(); aviso("Listo, empezamos de cero");
  });

  // Botones "Cancelar" genéricos
  document.querySelectorAll("[data-cerrar]").forEach(function (b) {
    b.addEventListener("click", function () { b.closest("dialog").close(); });
  });

  function pintarTodo() {
    pintarEncabezado(); pintarCategorias(); pintarGrid(); pintarCarrito();
    $("input-nombre").value = datos.nombre;
    if (!$("tab-ventas").hidden) pintarVentas();
    if (!$("tab-productos").hidden) pintarProductos();
    if (!$("tab-fiado").hidden) pintarFiados();
  }

  guardar();
  pintarTodo();

  // Si la app se queda abierta y cambia el día, el total de "Hoy" se actualiza.
  setInterval(pintarEncabezado, 60000);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
