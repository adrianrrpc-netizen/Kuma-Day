(function () {
  "use strict";

  // ==================== DATOS ====================
  // Todo se guarda en una sola llave de localStorage:
  //   dias:        { "2026-10-23": { animo, animoNota, diario, entrada, salida, gym, gymNota, peso, habitos: { id: true } } }
  //   movimientos: [ { id, fecha, tipo: "ingreso"|"gasto", monto, categoria, nota } ]
  //                  También: dormir, despertar (sueño), skinAm, skinPm (cuidado personal),
  //                  entreno: { rutinaDiaId, nombreDia, ejercicios: { ejId: { nombre, series: [{ kg, reps }] } } }
  //   config:      { habitos: [{id, nombre}], catGasto: [...], catIngreso: [...], presupuestos: { cat: monto },
  //                  tema, metaPeso, recordatorio: { hora, app }, fijos: [...], metas: [...] }
  //   rutina:      { dias: [{ id, nombre, descanso, nota, ejercicios: [{ id, nombre, series, reps, rir, descanso, foco, soloReps }] }], notas: [...] }
  const STORAGE_KEY = "miRegistro_v1";
  const RESPALDO_KEY = "miRegistro_ultimoRespaldo";

  const ANIMOS = [
    { valor: 1, emoji: "😞", texto: "Muy mal" },
    { valor: 2, emoji: "😕", texto: "Mal" },
    { valor: 3, emoji: "😐", texto: "Normal" },
    { valor: 4, emoji: "🙂", texto: "Bien" },
    { valor: 5, emoji: "😄", texto: "Muy bien" }
  ];

  const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  // Íconos de contorno (estilo del osito) para cada categoría. Son trazos SVG en una cuadrícula de 24x24.
  const ICONOS = {
    comida: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 3-3 7h3v11"/>',
    transporte: '<path d="M4 16V11l2-5h12l2 5v5H4zM4 11h16"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
    casa: '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
    servicios: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    salud: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    diversion: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    ropa: '<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3c0 2-1.8 3-4 3S8 5 8 3z"/>',
    educacion: '<path d="M3 9l9-5 9 5-9 5-9-5zM7 11.5V16c2.5 2 7.5 2 10 0v-4.5"/>',
    sueldo: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
    honorarios: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
    dinero: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6v1.5M12 16.5V18"/>',
    otro: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8" r="1.3"/>'
  };

  // Elige el ícono por el nombre de la categoría, así también funciona con las que tú agregues.
  const PALABRAS_ICONO = [
    [/comida|super|despensa|restaurante|caf[eé]/i, "comida"],
    [/transporte|gasolina|uber|auto|carro|cami[oó]n|metro/i, "transporte"],
    [/casa|renta|hogar/i, "casa"],
    [/servicio|luz|agua|internet|tel[eé]fono|celular/i, "servicios"],
    [/salud|doctor|m[eé]dic|farmacia|gym|gimnasio/i, "salud"],
    [/diversi[oó]n|cine|salida|fiesta|juego|spotify|netflix/i, "diversion"],
    [/ropa|zapato/i, "ropa"],
    [/educaci[oó]n|curso|escuela|libro/i, "educacion"],
    [/sueldo|n[oó]mina|salario/i, "sueldo"],
    [/honorario|factura|cliente/i, "honorarios"],
    [/ahorro|inversi[oó]n|venta|pr[eé]stamo/i, "dinero"]
  ];

  function iconoCategoria(categoria, tipo) {
    const hallado = PALABRAS_ICONO.find(function (p) { return p[0].test(categoria); });
    const nombre = hallado ? hallado[1] : (tipo === "ingreso" ? "dinero" : "otro");
    const span = document.createElement("span");
    span.className = "icono-cat";
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[nombre] + "</svg>";
    return span;
  }

  function datosIniciales() {
    return {
      dias: {},
      movimientos: [],
      config: {
        habitos: [
          { id: nuevoId(), nombre: "Tomar agua" },
          { id: nuevoId(), nombre: "Dormir 7 horas" },
          { id: nuevoId(), nombre: "Estudiar el curso" }
        ],
        catGasto: ["Comida", "Transporte", "Casa", "Servicios", "Salud", "Diversión", "Otro"],
        catIngreso: ["Sueldo", "Honorarios", "Otro"],
        presupuestos: {} // { "Comida": 1500 } = máximo por semana
      },
      musica: { porDia: {}, hasta: "", top: {} },
      rutina: programaHombro()
    };
  }

  function nuevoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function cargar() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.dias && d.movimientos && d.config) return completar(d);
      }
    } catch (e) {
      console.error("Error leyendo datos", e);
    }
    return completar(datosIniciales());
  }

  // Datos guardados con una versión anterior de la app no traen los campos nuevos.
  const TARJETAS = {
    animo: "😊 Estado de ánimo", diario: "📖 Diario", foto: "📸 Foto del día", trabajo: "💼 Trabajo",
    sueno: "😴 Sueño", gym: "🏋️ Gimnasio", skin: "🧴 Cuidado personal", habitos: "✅ Hábitos",
    dinero: "💰 Dinero", musica: "🎵 Música (Spotify)"
  };

  function completar(d) {
    d.config.presupuestos = d.config.presupuestos || {};
    // Tiempo de música: milisegundos por día y la última canción ya contada.
    d.musica = d.musica || { porDia: {}, hasta: "" };
    d.musica.top = d.musica.top || {}; // { "2026": { idCancion: { n: nombre, a: artista, c: veces, ms } } }
    d.config.tema = d.config.tema || "auto";
    d.config.recordatorio = d.config.recordatorio || { hora: "21:00", app: true };
    d.config.fijos = d.config.fijos || [];
    d.config.metas = d.config.metas || [];
    d.rutina = d.rutina || programaHombro();
    // Orden de las tarjetas de Hoy (se agregan al final las que falten, p. ej. en versiones nuevas).
    d.config.tarjetas = (d.config.tarjetas || []).filter(function (id) { return TARJETAS[id]; });
    Object.keys(TARJETAS).forEach(function (id) { if (!d.config.tarjetas.includes(id)) d.config.tarjetas.push(id); });
    d.config.tarjetasOcultas = d.config.tarjetasOcultas || [];
    if (d.config.encogerLlenas === undefined) d.config.encogerLlenas = true;
    d.config.wall = Object.assign({ grad: "mar", anio: true, gym: true, rachas: true, peso: true }, d.config.wall);
    return d;
  }

  let datos = cargar();
  if (datos.config.tema === "light" || datos.config.tema === "dark") document.documentElement.dataset.theme = datos.config.tema;

  function guardar() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
  }

  function getDia(fecha) {
    return datos.dias[fecha] || { habitos: {} };
  }

  // Guarda un cambio en el día; si el día queda vacío, lo borra para no acumular basura.
  function setDia(fecha, cambios) {
    const dia = Object.assign({ habitos: {} }, datos.dias[fecha], cambios);
    const vacio = !dia.animo && !dia.animoNota && !dia.diario && !dia.entrada && !dia.salida &&
      !dia.gym && !dia.gymNota && !dia.peso && !Object.values(dia.habitos).some(Boolean) &&
      !dia.dormir && !dia.despertar && !dia.skinAm && !dia.skinPm && !dia.entreno && !dia.foto && !dia.enfermo;
    if (vacio) delete datos.dias[fecha];
    else datos.dias[fecha] = dia;
    guardar();
  }

  // ==================== FECHAS ====================
  // Ojo: NO usar toISOString(), porque convierte a hora UTC y en la noche
  // (en México) daría la fecha de mañana.
  function fechaATexto(d) {
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + dia;
  }

  function textoAFecha(s) {
    const [a, m, d] = s.split("-").map(Number);
    return new Date(a, m - 1, d);
  }

  function sumarDias(s, n) {
    const d = textoAFecha(s);
    d.setDate(d.getDate() + n);
    return fechaATexto(d);
  }

  function hoy() {
    return fechaATexto(new Date());
  }

  // Lunes de la semana a la que pertenece la fecha.
  function lunesDe(s) {
    const d = textoAFecha(s);
    const diaJs = d.getDay(); // 0 = domingo
    const atras = diaJs === 0 ? 6 : diaJs - 1;
    return sumarDias(s, -atras);
  }

  function fechaLarga(s) {
    const t = textoAFecha(s).toLocaleDateString("es-MX", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function fechaCorta(s) {
    return textoAFecha(s).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
  }

  // ==================== CÁLCULOS ====================
  // Horas entre entrada y salida. Si la salida es menor, se asume que cruzó la medianoche.
  function horasTrabajadas(dia) {
    if (!dia.entrada || !dia.salida) return 0;
    const [he, me] = dia.entrada.split(":").map(Number);
    const [hs, ms] = dia.salida.split(":").map(Number);
    let minutos = (hs * 60 + ms) - (he * 60 + me);
    if (minutos < 0) minutos += 24 * 60;
    return minutos / 60;
  }

  function formatoHoras(h) {
    const total = Math.round(h * 60);
    const hh = Math.floor(total / 60);
    const mm = total % 60;
    return mm ? hh + " h " + mm + " min" : hh + " h";
  }

  const fmtDinero = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
  function dinero(n) {
    return fmtDinero.format(n);
  }

  // Saldo acumulado hasta "fecha" (incluida): saldo inicial + todos los ingresos − todos los gastos.
  // Los movimientos anteriores a la fecha del saldo inicial ya están contados dentro de ese saldo.
  function saldoHasta(fecha) {
    const cfg = datos.config;
    const desde = cfg.saldoInicialFecha || "";
    return datos.movimientos.reduce(function (s, m) {
      if (m.fecha > fecha || (desde && m.fecha < desde)) return s;
      return m.tipo === "ingreso" ? s + m.monto : s - m.monto;
    }, cfg.saldoInicial || 0);
  }

  function pintarSaldo(id, valor) {
    $(id).textContent = dinero(valor);
    $(id).className = "valor " + (valor < 0 ? "negativo" : "positivo");
  }

  function movimientosDe(fecha) {
    return datos.movimientos.filter(function (m) { return m.fecha === fecha; });
  }

  // Días seguidos (hacia atrás desde "fecha") en que se cumplió la condición.
  // Si ese día todavía no lo marcas, empieza a contar desde el día anterior,
  // para que la racha no se vea en 0 a media mañana.
  function racha(fecha, cumple) {
    let f = cumple(getDia(fecha)) ? fecha : sumarDias(fecha, -1);
    let n = 0;
    while (cumple(getDia(f))) {
      n++;
      f = sumarDias(f, -1);
    }
    return n;
  }

  function textoRacha(n) {
    return n >= 2 ? "🔥 " + n + " días seguidos" : "";
  }

  // Lo gastado en una categoría durante la semana (lunes a domingo) de "fecha".
  function gastoSemanaCategoria(fecha, categoria) {
    const lunes = lunesDe(fecha);
    const domingo = sumarDias(lunes, 6);
    return datos.movimientos.reduce(function (suma, m) {
      const enSemana = m.fecha >= lunes && m.fecha <= domingo;
      return enSemana && m.tipo === "gasto" && m.categoria === categoria ? suma + m.monto : suma;
    }, 0);
  }

  // ==================== UTILIDADES DOM ====================
  const $ = function (id) { return document.getElementById(id); };

  function el(tag, props, hijos) {
    const e = document.createElement(tag);
    if (props) Object.assign(e, props);
    (hijos || []).forEach(function (h) {
      e.append(h);
    });
    return e;
  }

  // ==================== PESTAÑAS ====================
  function mostrarTab(nombre) {
    document.querySelectorAll(".tab-panel").forEach(function (p) {
      p.hidden = p.id !== "tab-" + nombre;
    });
    document.querySelectorAll(".nav-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tab === nombre);
    });
    if (nombre === "hoy") { colapsoPara = null; renderHoy(); }
    if (nombre === "semana") renderSemana();
    if (nombre === "mes") renderMes();
    if (nombre === "ajustes") renderAjustes();
    if (nombre === "gym") renderGym();
    window.scrollTo(0, 0);
  }

  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.addEventListener("click", function () { mostrarTab(b.dataset.tab); });
  });

  // ==================== HOY ====================
  let fechaActual = hoy();

  function renderHoy() {
    const dia = getDia(fechaActual);
    $("fecha-dia").value = fechaActual;
    $("fecha-texto").textContent = (fechaActual === hoy() ? "Hoy · " : "") + fechaLarga(fechaActual);

    // Ánimo
    const cont = $("animo-opciones");
    cont.innerHTML = "";
    ANIMOS.forEach(function (a) {
      const b = el("button", {
        type: "button",
        className: "animo-btn" + (dia.animo === a.valor ? " seleccionado" : ""),
        title: a.texto,
        textContent: a.emoji
      });
      b.setAttribute("aria-label", a.texto);
      b.addEventListener("click", function () {
        // Tocar la carita ya seleccionada la quita.
        setDia(fechaActual, { animo: dia.animo === a.valor ? null : a.valor });
        renderHoy();
      });
      cont.append(b);
    });
    $("animo-nota").value = dia.animoNota || "";
    renderEnfermo();

    // Diario
    $("diario").value = dia.diario || "";
    infoDiario();

    // Trabajo
    $("trabajo-entrada").value = dia.entrada || "";
    $("trabajo-salida").value = dia.salida || "";
    const h = horasTrabajadas(dia);
    $("trabajo-horas").textContent = h ? "Trabajaste " + formatoHoras(h) : "";

    // Gimnasio
    $("gym-fui").checked = !!dia.gym;
    $("gym-nota").value = dia.gymNota || "";
    $("gym-racha").textContent = textoRacha(racha(fechaActual, function (d) { return d.gym; }));
    $("peso").value = dia.peso || "";

    // Hábitos
    const lista = $("habitos-lista");
    lista.innerHTML = "";
    datos.config.habitos.forEach(function (hab) {
      const cb = el("input", { type: "checkbox", checked: !!dia.habitos[hab.id] });
      const spanRacha = el("span", { className: "racha" });
      const actualizarRacha = function () {
        spanRacha.textContent = textoRacha(racha(fechaActual, function (d) { return d.habitos[hab.id]; }));
      };
      cb.addEventListener("change", function () {
        const habitos = Object.assign({}, getDia(fechaActual).habitos);
        habitos[hab.id] = cb.checked;
        setDia(fechaActual, { habitos: habitos });
        actualizarRacha();
      });
      actualizarRacha();
      lista.append(el("label", { className: "check-grande" }, [cb, " " + hab.nombre + " ", spanRacha]));
    });
    $("habitos-vacio").hidden = datos.config.habitos.length > 0;

    renderCategoriasSelect();
    renderMovimientosDia();
    renderMusica();
    renderHoyExtras();
  }

  function contarPalabras(texto) {
    const t = (texto || "").trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function infoDiario() {
    const n = contarPalabras($("diario").value);
    $("diario-info").textContent = n ? n + (n === 1 ? " palabra" : " palabras") + " · se guarda solo" : "";
  }

  function renderCategoriasSelect() {
    const tipo = document.querySelector('input[name="tipo"]:checked').value;
    const cats = tipo === "ingreso" ? datos.config.catIngreso : datos.config.catGasto;
    const sel = $("mov-categoria");
    const previa = sel.value;
    sel.innerHTML = "";
    cats.forEach(function (c) { sel.append(el("option", { value: c, textContent: c })); });
    if (cats.includes(previa)) sel.value = previa;
  }

  function renderMovimientosDia() {
    const ul = $("movimientos-dia");
    ul.innerHTML = "";
    let ing = 0, gas = 0;
    movimientosDe(fechaActual).forEach(function (m) { if (m.tipo === "ingreso") ing += m.monto; else gas += m.monto; });
    $("dia-ingresos").textContent = dinero(ing);
    $("dia-gastos").textContent = dinero(gas);
    const total = saldoHasta(fechaActual);
    pintarSaldo("saldo-total", total);
    const cfg = datos.config;
    const delDia = "Ingresos y gastos " + (fechaActual === hoy() ? "de hoy" : "de este día") + ". ";
    $("saldo-nota").textContent = delDia + (cfg.saldoInicial
      ? "Saldo total = saldo inicial de " + dinero(cfg.saldoInicial) + " + todos tus ingresos − todos tus gastos" +
        (fechaActual === hoy() ? "." : ", hasta este día.")
      : total < 0
        ? "Tu saldo sale negativo porque aún no registras ingresos. Si ya tenías dinero, ponlo en Ajustes → Saldo inicial."
        : "Saldo total = todos tus ingresos − todos tus gastos" + (fechaActual === hoy() ? "." : ", hasta este día."));
    movimientosDe(fechaActual).forEach(function (m) {
      const borrar = el("button", { type: "button", className: "btn-borrar", textContent: "✕" });
      borrar.setAttribute("aria-label", "Borrar");
      borrar.addEventListener("click", function () {
        if (!confirm("¿Borrar este movimiento de " + dinero(m.monto) + "?")) return;
        datos.movimientos = datos.movimientos.filter(function (x) { return x.id !== m.id; });
        guardar();
        renderMovimientosDia();
      });
      ul.append(el("li", { className: m.tipo }, [
        iconoCategoria(m.categoria, m.tipo),
        el("span", { className: "mov-info" }, [
          el("strong", { textContent: m.categoria }),
          m.nota ? el("small", { textContent: m.nota }) : ""
        ]),
        el("span", {
          className: "mov-monto",
          textContent: (m.tipo === "gasto" ? "−" : "+") + dinero(m.monto)
        }),
        borrar
      ]));
    });
  }

  $("dia-anterior").addEventListener("click", function () {
    fechaActual = sumarDias(fechaActual, -1);
    renderHoy();
  });
  $("dia-siguiente").addEventListener("click", function () {
    fechaActual = sumarDias(fechaActual, 1);
    renderHoy();
  });
  $("fecha-dia").addEventListener("change", function (e) {
    if (e.target.value) { fechaActual = e.target.value; renderHoy(); }
  });

  // Los campos de texto se guardan mientras escribes.
  $("animo-nota").addEventListener("input", function (e) {
    setDia(fechaActual, { animoNota: e.target.value });
  });
  $("diario").addEventListener("input", function (e) {
    setDia(fechaActual, { diario: e.target.value.trim() ? e.target.value : "" });
    infoDiario();
  });
  $("trabajo-entrada").addEventListener("change", function (e) {
    setDia(fechaActual, { entrada: e.target.value });
    renderHoy();
  });
  $("trabajo-salida").addEventListener("change", function (e) {
    setDia(fechaActual, { salida: e.target.value });
    renderHoy();
  });
  $("gym-fui").addEventListener("change", function (e) {
    setDia(fechaActual, { gym: e.target.checked });
    $("gym-racha").textContent = textoRacha(racha(fechaActual, function (d) { return d.gym; }));
  });
  $("peso").addEventListener("change", function (e) {
    const kg = parseFloat(e.target.value);
    setDia(fechaActual, { peso: kg > 0 ? Math.round(kg * 10) / 10 : null });
  });
  $("gym-nota").addEventListener("input", function (e) {
    setDia(fechaActual, { gymNota: e.target.value });
  });

  document.querySelectorAll('input[name="tipo"]').forEach(function (r) {
    r.addEventListener("change", renderCategoriasSelect);
  });

  $("form-movimiento").addEventListener("submit", function (e) {
    e.preventDefault();
    const monto = parseFloat($("mov-monto").value);
    if (!(monto > 0)) return;
    const mov = {
      id: nuevoId(),
      fecha: fechaActual,
      tipo: document.querySelector('input[name="tipo"]:checked').value,
      monto: Math.round(monto * 100) / 100,
      categoria: $("mov-categoria").value,
      nota: $("mov-nota").value.trim()
    };
    datos.movimientos.push(mov);
    guardar();
    $("mov-monto").value = "";
    $("mov-nota").value = "";
    renderMovimientosDia();
    avisarPresupuesto(mov);
  });

  // Después de agregar un gasto, avisa si ya te acercaste o pasaste del presupuesto semanal.
  function avisarPresupuesto(mov) {
    const aviso = $("aviso-presupuesto");
    const limite = datos.config.presupuestos[mov.categoria];
    aviso.hidden = true;
    if (mov.tipo !== "gasto" || !limite) return;
    const gastado = gastoSemanaCategoria(mov.fecha, mov.categoria);
    const texto = mov.categoria + " esta semana: " + dinero(gastado) + " de " + dinero(limite) + ".";
    if (gastado > limite) {
      aviso.textContent = "⚠️ Te pasaste del presupuesto. " + texto;
    } else if (gastado >= limite * 0.8) {
      aviso.textContent = "Ojo, ya vas cerca del límite. " + texto;
    } else {
      return;
    }
    aviso.hidden = false;
  }

  // ==================== SEMANA ====================
  let lunesActual = lunesDe(hoy());

  function renderSemana() {
    const fechas = [];
    for (let i = 0; i < 7; i++) fechas.push(sumarDias(lunesActual, i));
    $("semana-rango").textContent = fechaCorta(fechas[0]) + " – " + fechaCorta(fechas[6]);

    let ingresos = 0, gastos = 0, horas = 0, diasGym = 0, sumaAnimo = 0, diasAnimo = 0;
    const porCategoria = {};
    const conteoHabitos = {};
    const tbody = $("sem-dias");
    tbody.innerHTML = "";

    fechas.forEach(function (f, i) {
      const dia = getDia(f);
      let ingDia = 0, gasDia = 0;
      movimientosDe(f).forEach(function (m) {
        if (m.tipo === "ingreso") ingDia += m.monto;
        else {
          gasDia += m.monto;
          porCategoria[m.categoria] = (porCategoria[m.categoria] || 0) + m.monto;
        }
      });
      ingresos += ingDia;
      gastos += gasDia;
      const h = horasTrabajadas(dia);
      horas += h;
      if (dia.gym) diasGym++;
      if (dia.animo) { sumaAnimo += dia.animo; diasAnimo++; }
      Object.keys(dia.habitos).forEach(function (id) {
        if (dia.habitos[id]) conteoHabitos[id] = (conteoHabitos[id] || 0) + 1;
      });

      const animo = ANIMOS.find(function (a) { return a.valor === dia.animo; });
      const tr = el("tr", { className: f === hoy() ? "es-hoy" : "" }, [
        el("td", { textContent: DIAS_SEMANA[i] + " " + textoAFecha(f).getDate() + (dia.enfermo ? " 🤒" : "") }),
        el("td", { textContent: animo ? animo.emoji : "" }),
        el("td", { textContent: h ? formatoHoras(h) : "" }),
        el("td", { textContent: dia.gym ? "✔" : "" }),
        el("td", { className: "positivo", textContent: ingDia ? dinero(ingDia) : "" }),
        el("td", { className: "negativo", textContent: gasDia ? dinero(gasDia) : "" })
      ]);
      tr.addEventListener("click", function () {
        fechaActual = f;
        mostrarTab("hoy");
      });
      tbody.append(tr);
    });

    $("sem-ingresos").textContent = dinero(ingresos);
    $("sem-gastos").textContent = dinero(gastos);
    const saldo = ingresos - gastos;
    $("sem-saldo").textContent = dinero(saldo);
    $("sem-saldo").className = "valor " + (saldo < 0 ? "negativo" : "positivo");
    pintarSaldo("sem-saldo-total", saldoHasta(fechas[6] < hoy() ? fechas[6] : hoy()));
    $("sem-saldo-total-label").textContent = fechas[6] < hoy() ? "Saldo total al cierre de la semana" : "Saldo total a hoy";

    $("sem-horas").textContent = formatoHoras(horas);
    $("sem-gym").textContent = diasGym + " de 7";
    if (diasAnimo) {
      const prom = sumaAnimo / diasAnimo;
      $("sem-animo").textContent = ANIMOS[Math.round(prom) - 1].emoji + " " + prom.toFixed(1);
    } else {
      $("sem-animo").textContent = "—";
    }

    barrasCategoria($("sem-categorias"), porCategoria, datos.config.presupuestos, "Sin gastos esta semana.");

    // Último peso registrado en la semana, comparado con el último antes de la semana.
    const pesoSemana = ultimoPeso(fechas[0], fechas[6]);
    const pesoAntes = ultimoPeso("0000-01-01", sumarDias(fechas[0], -1));
    let textoPeso = "";
    if (pesoSemana) {
      textoPeso = "Peso: " + pesoSemana + " kg";
      if (pesoAntes) {
        const dif = Math.round((pesoSemana - pesoAntes) * 10) / 10;
        textoPeso += " (" + (dif > 0 ? "+" : "") + dif + " kg vs. antes)";
      }
    }
    $("sem-peso").textContent = textoPeso;

    const msMusica = fechas.reduce(function (s, f) { return s + (datos.musica.porDia[f] || 0); }, 0);
    $("sem-musica").textContent = msMusica ? "Música: ≈ " + formatoHoras(msMusica / 3600000) : "";

    // Entradas del diario de la semana.
    const ulDiario = $("sem-diario");
    ulDiario.innerHTML = "";
    fechas.forEach(function (f, i) {
      const texto = (getDia(f).diario || "").trim();
      if (!texto) return;
      const li = el("li", {}, [
        el("strong", { textContent: DIAS_SEMANA[i] + " " + textoAFecha(f).getDate() }),
        el("p", { textContent: texto.length > 180 ? texto.slice(0, 180).trim() + "…" : texto })
      ]);
      li.addEventListener("click", function () {
        fechaActual = f;
        mostrarTab("hoy");
        $("diario").scrollIntoView({ block: "center" });
      });
      ulDiario.append(li);
    });
    $("sem-diario-vacio").hidden = ulDiario.children.length > 0;

    renderSemanaExtras(fechas);

    const ulHab = $("sem-habitos");
    ulHab.innerHTML = "";
    datos.config.habitos.forEach(function (hab) {
      ulHab.append(el("li", {}, [
        el("span", { textContent: hab.nombre }),
        el("span", { textContent: (conteoHabitos[hab.id] || 0) + " de 7" })
      ]));
    });
  }

  $("semana-anterior").addEventListener("click", function () {
    lunesActual = sumarDias(lunesActual, -7);
    renderSemana();
  });
  $("semana-siguiente").addEventListener("click", function () {
    lunesActual = sumarDias(lunesActual, 7);
    renderSemana();
  });

  function ultimoPeso(desde, hasta) {
    const fechas = Object.keys(datos.dias).filter(function (f) {
      return f >= desde && f <= hasta && datos.dias[f].peso;
    }).sort();
    return fechas.length ? datos.dias[fechas[fechas.length - 1]].peso : null;
  }

  // Barras horizontales de gasto por categoría. Si hay presupuesto, la barra
  // se mide contra el límite y se pone en rosa fuerte cuando te pasas.
  function barrasCategoria(cont, montos, presupuestos, textoVacio) {
    cont.innerHTML = "";
    const cats = Object.keys(montos);
    if (presupuestos) {
      Object.keys(presupuestos).forEach(function (c) { if (!cats.includes(c)) cats.push(c); });
    }
    if (!cats.length) {
      cont.append(el("p", { className: "hint", textContent: textoVacio }));
      return;
    }
    cats.sort(function (a, b) { return (montos[b] || 0) - (montos[a] || 0); });
    const maximo = Math.max.apply(null, cats.map(function (c) { return montos[c] || 0; }));
    cats.forEach(function (c) {
      const monto = montos[c] || 0;
      const limite = presupuestos && presupuestos[c];
      const pasado = limite && monto > limite;
      const ancho = limite ? Math.min(monto / limite, 1) : (maximo ? monto / maximo : 0);
      cont.append(el("div", { className: "barra-fila" + (pasado ? " pasado" : "") }, [
        el("div", { className: "barra-texto" }, [
          el("span", { className: "barra-nombre" }, [iconoCategoria(c, "gasto"), c]),
          el("span", { textContent: dinero(monto) + (limite ? " de " + dinero(limite) : "") })
        ]),
        el("div", { className: "barra-fondo" }, [
          el("div", { className: "barra", style: "width:" + (ancho * 100) + "%" })
        ]),
        pasado ? el("small", { textContent: "⚠️ Te pasaste por " + dinero(monto - limite) }) : ""
      ]));
    });
  }

  // ==================== MES ====================
  let mesActual = hoy().slice(0, 7); // "2026-10"

  function diasDelMes(mes) {
    const [a, m] = mes.split("-").map(Number);
    const total = new Date(a, m, 0).getDate();
    const fechas = [];
    for (let d = 1; d <= total; d++) fechas.push(mes + "-" + String(d).padStart(2, "0"));
    return fechas;
  }

  function cambiarMes(n) {
    const [a, m] = mesActual.split("-").map(Number);
    mesActual = fechaATexto(new Date(a, m - 1 + n, 1)).slice(0, 7);
    renderMes();
  }
  $("mes-anterior").addEventListener("click", function () { cambiarMes(-1); });
  $("mes-siguiente").addEventListener("click", function () { cambiarMes(1); });

  function renderMes() {
    const fechas = diasDelMes(mesActual);
    const nombre = textoAFecha(fechas[0]).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
    $("mes-nombre").textContent = nombre.charAt(0).toUpperCase() + nombre.slice(1);

    let ingresos = 0, gastos = 0, horas = 0, diasGym = 0, sumaAnimo = 0, diasAnimo = 0;
    const porCategoria = {};
    datos.movimientos.forEach(function (m) {
      if (m.fecha.slice(0, 7) !== mesActual) return;
      if (m.tipo === "ingreso") ingresos += m.monto;
      else {
        gastos += m.monto;
        porCategoria[m.categoria] = (porCategoria[m.categoria] || 0) + m.monto;
      }
    });
    const animos = [], horasDia = [], pesos = [], suenos = [];
    fechas.forEach(function (f) {
      const dia = getDia(f);
      const h = horasTrabajadas(dia);
      horas += h;
      if (dia.gym) diasGym++;
      if (dia.animo) { sumaAnimo += dia.animo; diasAnimo++; }
      animos.push(dia.animo || null);
      horasDia.push(h || null);
      pesos.push(dia.peso || null);
      suenos.push(horasSueno(dia) || null);
    });

    $("mes-ingresos").textContent = dinero(ingresos);
    $("mes-gastos").textContent = dinero(gastos);
    const saldo = ingresos - gastos;
    $("mes-saldo").textContent = dinero(saldo);
    $("mes-saldo").className = "valor " + (saldo < 0 ? "negativo" : "positivo");
    const finMes = fechas[fechas.length - 1];
    pintarSaldo("mes-saldo-total", saldoHasta(finMes < hoy() ? finMes : hoy()));
    $("mes-saldo-total-label").textContent = finMes < hoy() ? "Saldo total al cierre del mes" : "Saldo total a hoy";
    $("mes-horas").textContent = formatoHoras(horas);
    $("mes-gym").textContent = diasGym + (diasGym === 1 ? " día" : " días");
    $("mes-animo").textContent = diasAnimo
      ? ANIMOS[Math.round(sumaAnimo / diasAnimo) - 1].emoji + " " + (sumaAnimo / diasAnimo).toFixed(1)
      : "—";

    const enfMes = fechas.filter(function (f) { return getDia(f).enfermo; }).length;
    $("mes-enfermo").textContent = enfMes ? "🤒 " + enfMes : "0";

    barrasCategoria($("graf-categorias"), porCategoria, null, "Sin gastos este mes.");

    graficaDias($("graf-animo"), fechas, animos, {
      tipo: "linea", color: "var(--paja-oscuro)", min: 1, max: 5,
      marcasY: [1, 2, 3, 4, 5],
      etiquetaY: function (v) { return ANIMOS[v - 1].emoji; },
      tip: function (v) { const a = ANIMOS[v - 1]; return a.emoji + " " + a.texto; }
    });

    const maxHoras = Math.max(8, Math.ceil(Math.max.apply(null, horasDia.map(Number)) / 2) * 2);
    graficaDias($("graf-horas"), fechas, horasDia, {
      tipo: "barras", color: "var(--mar-2)", min: 0, max: maxHoras,
      marcasY: [0, maxHoras / 2, maxHoras],
      etiquetaY: function (v) { return v + " h"; },
      tip: formatoHoras
    });

    const maxSueno = Math.max(10, Math.ceil(Math.max.apply(null, suenos.map(Number)) / 2) * 2);
    graficaDias($("graf-sueno"), fechas, suenos, {
      tipo: "barras", color: "var(--robin)", min: 0, max: maxSueno, meta: 7, etiquetaMeta: "7 h",
      marcasY: [0, maxSueno / 2, maxSueno],
      etiquetaY: function (v) { return v + " h"; },
      tip: formatoHoras
    });

    // La meta de peso entra en la escala para que se vea qué tan lejos está.
    const metaPeso = datos.config.metaPeso || null;
    const conPeso = pesos.filter(Boolean).concat(metaPeso && pesos.some(Boolean) ? [metaPeso] : []);
    const pMin = Math.floor(Math.min.apply(null, conPeso) - 1);
    const pMax = Math.ceil(Math.max.apply(null, conPeso) + 1);
    graficaDias($("graf-peso"), fechas, pesos, {
      tipo: "linea", color: "var(--robin)", min: pMin, max: pMax, meta: metaPeso, etiquetaMeta: "Meta",
      marcasY: [pMin, pMax],
      etiquetaY: String,
      tip: function (v) { return v + " kg"; }
    });

    renderMesExtras(fechas, porCategoria, ingresos, gastos);
  }

  // Gráfica de un valor por día del mes, en SVG.
  // valores[i] corresponde a fechas[i]; null = ese día no hay dato.
  // Al tocar (o pasar el mouse sobre) un día, se muestra su valor debajo.
  function graficaDias(cont, fechas, valores, op) {
    cont.innerHTML = "";
    if (!valores.some(function (v) { return v !== null; })) {
      cont.append(el("p", { className: "hint", textContent: "Sin datos este mes." }));
      return;
    }
    const NS = "http://www.w3.org/2000/svg";
    const W = 320, H = 150, izq = 34, der = 6, arriba = 10, abajo = 20;
    const paso = (W - izq - der) / fechas.length;
    const y = function (v) { return arriba + (H - arriba - abajo) * (1 - (v - op.min) / (op.max - op.min)); };
    const x = function (i) { return izq + paso * i + paso / 2; };

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("class", "svg-grafica");
    const nodo = function (tag, attrs, texto) {
      const n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (texto !== undefined) n.textContent = texto;
      svg.append(n);
      return n;
    };

    // Líneas guía y etiquetas del eje Y
    op.marcasY.forEach(function (v) {
      nodo("line", { x1: izq, x2: W - der, y1: y(v), y2: y(v), class: "guia" });
      nodo("text", { x: izq - 5, y: y(v) + 3, "text-anchor": "end", class: "eje" }, op.etiquetaY(v));
    });
    // Línea de meta (punteada)
    if (op.meta !== undefined && op.meta !== null && op.meta >= op.min && op.meta <= op.max) {
      nodo("line", { x1: izq, x2: W - der, y1: y(op.meta), y2: y(op.meta), class: "linea-meta" });
      nodo("text", { x: W - der, y: y(op.meta) - 3, "text-anchor": "end", class: "eje eje-meta" }, op.etiquetaMeta || "Meta");
    }
    // Etiquetas del eje X: días 1, 8, 15, 22, 29
    [0, 7, 14, 21, 28].forEach(function (i) {
      if (i < fechas.length) nodo("text", { x: x(i), y: H - 5, "text-anchor": "middle", class: "eje" }, i + 1);
    });

    const puntos = [];
    valores.forEach(function (v, i) {
      if (v === null) return;
      if (op.tipo === "barras") {
        const ancho = Math.max(paso - 2, 2);
        nodo("rect", {
          x: x(i) - ancho / 2, y: y(v), width: ancho, height: y(op.min) - y(v),
          rx: Math.min(2, ancho / 2), fill: op.color
        });
      } else {
        puntos.push(x(i) + "," + y(v));
      }
    });
    if (op.tipo === "linea") {
      if (puntos.length > 1) {
        nodo("polyline", { points: puntos.join(" "), fill: "none", stroke: op.color, "stroke-width": 2, "stroke-linejoin": "round" });
      }
      valores.forEach(function (v, i) {
        if (v !== null) nodo("circle", { cx: x(i), cy: y(v), r: 3.5, fill: op.color, stroke: "var(--tarjeta)", "stroke-width": 1.5 });
      });
    }

    // Zonas invisibles (una por día, más grandes que la marca) para tocar con el dedo.
    const tip = el("p", { className: "grafica-tip", textContent: "Toca un día para ver su valor." });
    const marca = nodo("line", { x1: 0, x2: 0, y1: arriba, y2: H - abajo, class: "cursor", visibility: "hidden" });
    fechas.forEach(function (f, i) {
      const zona = nodo("rect", { x: izq + paso * i, y: 0, width: paso, height: H - abajo, fill: "transparent" });
      const mostrar = function () {
        const d = textoAFecha(f);
        const etiqueta = DIAS_SEMANA[(d.getDay() + 6) % 7] + " " + d.getDate();
        tip.textContent = etiqueta + ": " + (valores[i] === null ? "sin dato" : op.tip(valores[i]));
        marca.setAttribute("x1", x(i));
        marca.setAttribute("x2", x(i));
        marca.setAttribute("visibility", "visible");
      };
      zona.addEventListener("pointerenter", mostrar);
      zona.addEventListener("pointerdown", mostrar);
    });

    cont.append(svg, tip);
  }

  // ==================== AJUSTES ====================
  function renderListaEditable(ulId, items, textoDe, alBorrar, tipoIcono) {
    const ul = $(ulId);
    ul.innerHTML = "";
    items.forEach(function (item) {
      const borrar = el("button", { type: "button", className: "btn-borrar", textContent: "✕" });
      borrar.setAttribute("aria-label", "Quitar");
      borrar.addEventListener("click", function () {
        if (!confirm("¿Quitar \"" + textoDe(item) + "\"?")) return;
        alBorrar(item);
        guardar();
        renderAjustes();
      });
      const nombre = el("span", { className: "barra-nombre" }, [tipoIcono ? iconoCategoria(textoDe(item), tipoIcono) : "", textoDe(item)]);
      ul.append(el("li", {}, [nombre, borrar]));
    });
  }

  function renderAjustes() {
    const cfg = datos.config;
    // Quitar un hábito no borra lo que ya marcaste en días pasados; solo deja de mostrarse.
    renderListaEditable("cfg-habitos", cfg.habitos, function (h) { return h.nombre; }, function (h) {
      cfg.habitos = cfg.habitos.filter(function (x) { return x.id !== h.id; });
    });
    renderListaEditable("cfg-cat-gasto", cfg.catGasto, String, function (c) {
      cfg.catGasto = cfg.catGasto.filter(function (x) { return x !== c; });
    }, "gasto");
    renderListaEditable("cfg-cat-ingreso", cfg.catIngreso, String, function (c) {
      cfg.catIngreso = cfg.catIngreso.filter(function (x) { return x !== c; });
    }, "ingreso");

    // Presupuestos: un campo por categoría de gasto
    const contPres = $("cfg-presupuestos");
    contPres.innerHTML = "";
    cfg.catGasto.forEach(function (c) {
      const input = el("input", {
        type: "number", min: "0", step: "1", inputMode: "decimal",
        placeholder: "Sin límite", value: cfg.presupuestos[c] || ""
      });
      input.addEventListener("change", function () {
        const monto = parseFloat(input.value);
        if (monto > 0) cfg.presupuestos[c] = monto;
        else delete cfg.presupuestos[c];
        guardar();
      });
      contPres.append(el("label", { className: "fila-presupuesto" }, [
        el("span", { className: "barra-nombre" }, [iconoCategoria(c, "gasto"), c]), input
      ]));
    });

    let ultimo = null;
    try { ultimo = localStorage.getItem(RESPALDO_KEY); } catch (e) { /* sin acceso */ }
    $("ultimo-respaldo").textContent = ultimo
      ? "Último respaldo: " + fechaLarga(ultimo)
      : "Todavía no has descargado ningún respaldo.";

    renderSpotifyAjustes();
    renderAjustesExtras();
  }

  function agregarALista(formId, inputId, alAgregar) {
    $(formId).addEventListener("submit", function (e) {
      e.preventDefault();
      const texto = $(inputId).value.trim();
      if (!texto) return;
      alAgregar(texto);
      guardar();
      $(inputId).value = "";
      renderAjustes();
    });
  }

  agregarALista("form-habito", "nuevo-habito", function (t) {
    datos.config.habitos.push({ id: nuevoId(), nombre: t });
  });
  agregarALista("form-cat-gasto", "nueva-cat-gasto", function (t) {
    if (!datos.config.catGasto.includes(t)) datos.config.catGasto.push(t);
  });
  // Al quitar una categoría de gasto, también se quita su presupuesto.
  $("cfg-cat-gasto").addEventListener("click", function () {
    Object.keys(datos.config.presupuestos).forEach(function (c) {
      if (!datos.config.catGasto.includes(c)) delete datos.config.presupuestos[c];
    });
    guardar();
  });
  agregarALista("form-cat-ingreso", "nueva-cat-ingreso", function (t) {
    if (!datos.config.catIngreso.includes(t)) datos.config.catIngreso.push(t);
  });

  // ==================== DESCARGAS ====================
  function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const a = el("a", { href: URL.createObjectURL(blob), download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  // ==================== EXPORTAR A EXCEL (CSV) ====================
  // Si el texto trae comas, comillas o saltos de línea, va entre comillas
  // y las comillas internas se duplican (así lo pide el formato CSV).
  function campoCsv(v) {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function armarCsv(filas) {
    // El "﻿" al inicio hace que Excel lea bien los acentos y la ñ.
    return "﻿" + filas.map(function (f) { return f.map(campoCsv).join(","); }).join("\r\n");
  }

  $("btn-csv-movimientos").addEventListener("click", function () {
    const movs = datos.movimientos.slice().sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
    const filas = [["Fecha", "Tipo", "Categoría", "Monto", "Nota"]];
    movs.forEach(function (m) {
      filas.push([m.fecha, m.tipo === "ingreso" ? "Ingreso" : "Gasto", m.categoria, m.monto.toFixed(2), m.nota]);
    });
    descargar("kuma-day-dinero-" + hoy() + ".csv", armarCsv(filas), "text/csv");
  });

  $("btn-csv-dias").addEventListener("click", function () {
    const habitos = datos.config.habitos;
    const filas = [["Fecha", "Día", "Ánimo (1-5)", "Nota ánimo", "Entrada", "Salida", "Horas",
      "Gimnasio", "Qué hiciste", "Peso (kg)", "Música (min, aprox.)", "Diario",
      "Me dormí", "Me desperté", "Horas de sueño", "Skincare mañana", "Skincare noche", "Entrenamiento", "Foto", "Enfermo"].concat(habitos.map(function (h) { return h.nombre; }))];
    // Días con algún dato, o solo con música escuchada.
    const todas = Object.keys(Object.assign({}, datos.dias, datos.musica.porDia)).sort();
    todas.forEach(function (f) {
      const d = getDia(f);
      const h = horasTrabajadas(d);
      const ms = datos.musica.porDia[f];
      filas.push([
        f, DIAS_SEMANA[(textoAFecha(f).getDay() + 6) % 7], d.animo || "", d.animoNota || "",
        d.entrada || "", d.salida || "", h ? h.toFixed(2) : "",
        d.gym ? "Sí" : "", d.gymNota || "", d.peso || "", ms ? Math.round(ms / 60000) : "", d.diario || "",
        d.dormir || "", d.despertar || "", horasSueno(d) ? horasSueno(d).toFixed(2) : "",
        d.skinAm ? "Sí" : "", d.skinPm ? "Sí" : "", d.entreno ? d.entreno.nombreDia || "" : "", d.foto ? "Sí" : "", d.enfermo ? "Sí" : ""
      ].concat(habitos.map(function (hab) { return d.habitos[hab.id] ? "Sí" : ""; })));
    });
    descargar("kuma-day-dias-" + hoy() + ".csv", armarCsv(filas), "text/csv");
  });

  // ==================== RESPALDO ====================
  $("btn-exportar").addEventListener("click", function () {
    descargar("kuma-day-" + hoy() + ".json", JSON.stringify(datos, null, 2), "application/json");
    localStorage.setItem(RESPALDO_KEY, hoy());
    renderAjustes();
  });

  $("input-importar").addEventListener("change", function (e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = function () {
      let nuevos;
      try {
        nuevos = JSON.parse(lector.result);
      } catch (err) {
        alert("Ese archivo no es un respaldo válido.");
        return;
      }
      if (!nuevos || !nuevos.dias || !nuevos.movimientos || !nuevos.config) {
        alert("Ese archivo no es un respaldo de Kuma Day.");
        return;
      }
      const fotos = nuevos.fotos;
      delete nuevos.fotos;
      const resumen = Object.keys(nuevos.dias).length + " días y " +
        nuevos.movimientos.length + " movimientos" + (fotos && fotos.length ? " y " + fotos.length + " fotos" : "");
      if (!confirm("Esto REEMPLAZA todo lo que tienes ahora con el respaldo (" + resumen + "). ¿Continuar?")) return;
      datos = completar(nuevos);
      guardar();
      restaurarFotos(fotos).then(sincronizarMarcasFotos).then(function () {
        alert("Respaldo restaurado.");
        mostrarTab("hoy");
      }).catch(function (e) {
        alert("Se restauraron tus datos, pero no las fotos: " + e.message);
        mostrarTab("hoy");
      });
    };
    lector.readAsText(archivo);
  });

  // ==================== REINICIAR ====================
  $("btn-reiniciar").addEventListener("click", function () {
    const resumen = Object.keys(datos.dias).length + " días y " +
      datos.movimientos.length + " movimientos";
    if (!confirm("Esto BORRA todos tus datos (" + resumen + ") y regresa los ajustes a como venían. " +
      "No se puede deshacer. ¿Ya descargaste un respaldo?")) return;
    const texto = prompt('Para confirmar, escribe BORRAR');
    if (texto === null) return;
    if (texto.trim().toUpperCase() !== "BORRAR") {
      alert("No escribiste BORRAR. No se borró nada.");
      return;
    }
    datos = completar(datosIniciales());
    guardar();
    fotosBorrarTodas().catch(function () {});
    alert("Listo, Kuma Day quedó como nuevo.");
    fechaActual = hoy();
    mostrarTab("hoy");
  });

  // ==================== SPOTIFY ====================
  // Conexión con "Authorization Code + PKCE": el método que Spotify recomienda para apps
  // sin servidor. Kuma Day nunca ve tu contraseña: inicias sesión en la página de Spotify
  // y Spotify nos regresa un permiso ("token") que se guarda solo en este celular.
  // El token NO va en el respaldo; si restauras en otro celular, vuelves a conectar.
  const SPOT_KEY = "kumaDay_spotify"; // { clientId, verifier, token, refresh, expira }
  const SPOT_PERMISOS = [
    "user-read-playback-state", "user-modify-playback-state",
    "user-read-currently-playing", "user-read-recently-played"
  ].join(" ");

  function spotLeer() {
    try { return JSON.parse(localStorage.getItem(SPOT_KEY)) || {}; } catch (e) { return {}; }
  }
  function spotGuardar(s) { localStorage.setItem(SPOT_KEY, JSON.stringify(s)); }
  function spotConectado() { return !!spotLeer().refresh; }

  // La dirección a la que Spotify regresa después de iniciar sesión: esta misma página, sin "index.html".
  function spotRedirect() {
    return location.origin + location.pathname.replace(/index\.html$/, "");
  }

  function base64url(bytes) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(bytes)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function spotConectar() {
    const clientId = $("spot-client-id").value.trim();
    if (!clientId) { alert("Primero pega tu Client ID."); return; }
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
    const reto = base64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    spotGuardar({ clientId: clientId, verifier: verifier });
    const params = new URLSearchParams({
      client_id: clientId, response_type: "code", redirect_uri: spotRedirect(),
      code_challenge_method: "S256", code_challenge: reto, scope: SPOT_PERMISOS
    });
    location.href = "https://accounts.spotify.com/authorize?" + params;
  }

  async function spotPedirToken(params) {
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(params)
    });
    if (!r.ok) throw new Error("Spotify rechazó el permiso (" + r.status + ")");
    const t = await r.json();
    const s = spotLeer();
    s.token = t.access_token;
    if (t.refresh_token) s.refresh = t.refresh_token;
    s.expira = Date.now() + (t.expires_in - 60) * 1000;
    delete s.verifier;
    spotGuardar(s);
  }

  // Al regresar de Spotify, la dirección trae "?code=..." (o "?error=..." si cancelaste).
  async function spotAlRegresar() {
    const q = new URLSearchParams(location.search);
    if (!q.has("code") && !q.has("error")) return;
    history.replaceState(null, "", spotRedirect());
    const s = spotLeer();
    if (q.has("error") || !s.verifier) {
      alert("No se conectó Spotify.");
      return;
    }
    try {
      await spotPedirToken({
        grant_type: "authorization_code", code: q.get("code"), redirect_uri: spotRedirect(),
        client_id: s.clientId, code_verifier: s.verifier
      });
    } catch (e) {
      alert(e.message);
    }
  }

  // Llama a Spotify. Renueva el token solo cuando ya venció (dura una hora).
  async function spot(ruta, metodo) {
    let s = spotLeer();
    if (!s.refresh) return null;
    if (!s.token || Date.now() > s.expira) {
      await spotPedirToken({ grant_type: "refresh_token", refresh_token: s.refresh, client_id: s.clientId });
      s = spotLeer();
    }
    const r = await fetch("https://api.spotify.com/v1" + ruta, {
      method: metodo || "GET",
      headers: { Authorization: "Bearer " + s.token }
    });
    if (r.status === 204) return null;
    if (r.status === 404) throw new Error("NO_DEVICE");
    if (r.status === 403) throw new Error("PREMIUM");
    if (!r.ok) throw new Error("Error de Spotify (" + r.status + ")");
    // Al cambiar de canción o pausar, Spotify a veces responde con un texto que no es JSON
    // (aunque la orden sí funcionó). En ese caso no hay nada que leer.
    const texto = await r.text();
    try { return texto ? JSON.parse(texto) : null; } catch (e) { return null; }
  }

  function spotMensajeError(e) {
    if (e.message === "NO_DEVICE") return "Abre Spotify en tu celular o compu y pon algo; luego vuelve a intentar.";
    if (e.message === "PREMIUM") return "Spotify no dejó hacer eso (revisa que tu cuenta sea Premium).";
    return "No se pudo hablar con Spotify: " + e.message;
  }

  let spotSonando = false;

  async function spotActualizarSonando() {
    try {
      const p = await spot("/me/player");
      const item = p && p.item;
      spotSonando = !!(p && p.is_playing);
      $("spot-cancion").textContent = item ? item.name : "No hay nada sonando";
      $("spot-artista").textContent = item && item.artists ? item.artists.map(function (a) { return a.name; }).join(", ") : "";
      const img = item && item.album && item.album.images && item.album.images[item.album.images.length > 1 ? 1 : 0];
      $("spot-portada").hidden = !img;
      if (img) $("spot-portada").src = img.url;
      $("spot-play").textContent = spotSonando ? "⏸" : "▶";
      $("spot-mensaje").textContent = item ? "" : "Abre Spotify y pon algo para controlarlo desde aquí.";
    } catch (e) {
      $("spot-mensaje").textContent = spotMensajeError(e);
    }
  }

  async function spotControl(ruta, metodo) {
    try {
      await spot(ruta, metodo);
      setTimeout(spotActualizarSonando, 500); // Spotify tarda un poco en cambiar de canción
    } catch (e) {
      $("spot-mensaje").textContent = spotMensajeError(e);
    }
  }

  $("spot-play").addEventListener("click", function () {
    spotControl(spotSonando ? "/me/player/pause" : "/me/player/play", "PUT");
  });
  $("spot-siguiente").addEventListener("click", function () { spotControl("/me/player/next", "POST"); });
  $("spot-anterior").addEventListener("click", function () { spotControl("/me/player/previous", "POST"); });

  // Tiempo de música (aproximado): Spotify solo enseña las últimas 50 canciones,
  // así que cada vez que abres la app sumamos las que todavía no habíamos contado.
  let spotUltimaSuma = 0;
  async function spotSumarEscuchas() {
    if (Date.now() - spotUltimaSuma < 60000) return; // máximo una vez por minuto
    spotUltimaSuma = Date.now();
    try {
      const r = await spot("/me/player/recently-played?limit=50");
      if (!r || !r.items) return;
      let hasta = datos.musica.hasta;
      r.items.forEach(function (it) {
        if (it.played_at <= datos.musica.hasta) return;
        const f = fechaATexto(new Date(it.played_at)); // la hora de Spotify viene en UTC; esto la pasa a tu día local
        datos.musica.porDia[f] = (datos.musica.porDia[f] || 0) + it.track.duration_ms;
        contarCancion(f.slice(0, 4), it.track);
        if (it.played_at > hasta) hasta = it.played_at;
      });
      datos.musica.hasta = hasta;
      guardar();
      renderTiempoMusica();
    } catch (e) {
      $("spot-mensaje").textContent = spotMensajeError(e);
    }
  }

  function renderTiempoMusica() {
    const ms = datos.musica.porDia[fechaActual] || 0;
    $("spot-tiempo").textContent = ms
      ? "≈ " + formatoHoras(ms / 3600000) + " de música " + (fechaActual === hoy() ? "hoy" : "este día")
      : "";
  }

  function renderMusica() {
    const conectado = spotConectado();
    $("card-musica").hidden = !conectado;
    if (!conectado) return;
    renderTiempoMusica();
    spotActualizarSonando();
    spotSumarEscuchas();
  }

  // Mientras ves la pestaña Hoy, revisa cada 20 segundos qué está sonando.
  setInterval(function () {
    if (spotConectado() && !$("tab-hoy").hidden && document.visibilityState === "visible") spotActualizarSonando();
  }, 20000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && !$("tab-hoy").hidden) renderMusica();
  });

  function renderSpotifyAjustes() {
    const s = spotLeer();
    $("spot-client-id").value = s.clientId || "";
    $("spot-redirect").textContent = spotRedirect();
    const conectado = spotConectado();
    $("spot-estado").textContent = conectado ? "✔ Conectado" : "";
    $("spot-conectar").hidden = conectado;
    $("spot-desconectar").hidden = !conectado;
    // Spotify no acepta "localhost" como dirección de regreso; hay que usar 127.0.0.1.
    const aviso = $("spot-aviso-localhost");
    aviso.hidden = location.hostname !== "localhost";
    aviso.textContent = "Spotify no acepta \"localhost\". Abre la app en " +
      location.href.replace("localhost", "127.0.0.1").split("?")[0] + " para conectar.";
  }

  $("spot-conectar").addEventListener("click", spotConectar);
  $("spot-desconectar").addEventListener("click", function () {
    if (!confirm("¿Desconectar Spotify? Tu tiempo de música guardado se queda.")) return;
    const s = spotLeer();
    spotGuardar({ clientId: s.clientId });
    renderAjustes();
  });

  // ==================== RUTINA DEL GYM ====================
  // Programa "Especialización de Hombro (Frecuencia 3)". Los id son fijos para que,
  // si vuelves a cargar el programa, tus registros pasados sigan apuntando a sus ejercicios.
  function programaHombro() {
    const ej = function (id, nombre, series, reps, rir, descanso, extra) {
      return Object.assign({ id: id, nombre: nombre, series: series, reps: reps, rir: rir, descanso: descanso }, extra || {});
    };
    const FOCO = { foco: true };
    const FOCO_REPS = { foco: true, soloReps: true }; // deltoides lateral y posterior: primero reps, luego peso
    return {
      dias: [
        { id: "h-d1", nombre: "Día 1 — Pecho, Tríceps & Hombro (lateral en polea)", ejercicios: [
          ej("h-d1-1", "Press Banca Plano (Barra o Mancuernas)", 3, "6-8", "1-2", 150),
          ej("h-d1-2", "Press Inclinado en Multipower (30°)", 3, "8-10", "1-2", 120),
          ej("h-d1-3", "Cruces en Polea Media / Pec Deck", 3, "10-12", "1", 90),
          ej("h-d1-4", "Elevaciones Laterales en Polea (Baja / Media)", 4, "10-12", "0-1", 90, FOCO_REPS),
          ej("h-d1-5", "Press Francés con Mancuernas en Banco Plano", 3, "8-10", "1-2", 90),
          ej("h-d1-6", "Extensiones de Tríceps en Polea Alta (Cuerda)", 3, "10-12", "0-1", 75)
        ] },
        { id: "h-d2", nombre: "Día 2 — Espalda, Bíceps & Hombro (posterior)", ejercicios: [
          ej("h-d2-1", "Jalón al Pecho Neutro o Prono Abierto", 3, "8-10", "1-2", 120),
          ej("h-d2-2", "Remo con Apoyo en Pecho (Chest-Supported Row)", 3, "8-10", "1-2", 120),
          ej("h-d2-3", "Remo Unilateral en Polea o Mancuerna", 3, "10-12", "1", 90),
          ej("h-d2-4", "Pájaros en Pec Deck Invertido o Poleas Cruzadas", 4, "12-15", "0-1", 75, FOCO_REPS),
          ej("h-d2-5", "Curl de Bíceps en Banco Inclinado (Mancuernas)", 3, "8-10", "1", 90),
          ej("h-d2-6", "Curl de Bíceps en Polea Baja con Barra Recta", 3, "10-12", "0-1", 75)
        ] },
        { id: "h-d3", nombre: "Día 3 — Pierna (cuádriceps)", ejercicios: [
          ej("h-d3-1", "Sentadilla Hack o Prensa Inclinada (Profunda)", 3, "6-8", "1-2", 180),
          ej("h-d3-2", "Extensiones de Cuádriceps (1 s de pausa arriba)", 3, "10-12", "1", 90),
          ej("h-d3-3", "Curl Femoral Sentado", 3, "10-12", "1", 90),
          ej("h-d3-4", "Elevación de Talones de Pie (Gemelos)", 4, "12-15", "0", 60)
        ] },
        { id: "h-d4", nombre: "Día 4 — Descanso activo", descanso: true, ejercicios: [],
          nota: "Hidratación, descanso del sistema nervioso y reponer glucógeno antes del Día 5." },
        { id: "h-d5", nombre: "Día 5 — Torso integral & Hombro", ejercicios: [
          ej("h-d5-1", "Press Militar Sentado con Mancuernas (torso recto)", 3, "8-10", "1-2", 150, FOCO),
          ej("h-d5-2", "Elevaciones Laterales Inclinado en Banco (60°)", 4, "10-12", "0-1", 90, FOCO_REPS),
          ej("h-d5-3", "Face Pulls en Polea con Rotación Externa (doble cuerda)", 3, "12-15", "1", 75, FOCO_REPS),
          ej("h-d5-4", "Fondos en Paralelas Lastrados o Press Inclinado con Mancuernas", 3, "8-10", "1-2", 120),
          ej("h-d5-5", "Remo al Mentón Agarre Amplio en Polea", 3, "10-12", "1", 90),
          ej("h-d5-6", "Curl Martillo con Mancuernas", 3, "10-12", "1", 75)
        ] },
        { id: "h-d6", nombre: "Día 6 — Pierna (isquios & glúteo)", ejercicios: [
          ej("h-d6-1", "Peso Muerto Rumano con Barra o Mancuernas (rango profundo)", 3, "8-10", "1-2", 150),
          ej("h-d6-2", "Prensa de Piernas (pies altos y separados)", 3, "10-12", "1-2", 120),
          ej("h-d6-3", "Curl Femoral Tumbado", 3, "10-12", "1", 90),
          ej("h-d6-4", "Zancadas Búlgaras Estáticas con Mancuernas (por pierna)", 3, "10-12", "1", 90),
          ej("h-d6-5", "Elevación de Talones Sentado (sóleo)", 4, "12-15", "0", 60)
        ] },
        { id: "h-d7", nombre: "Día 7 — Descanso total", descanso: true, ejercicios: [],
          nota: "Regeneración, buena comida y preparación para empezar otra semana." }
      ],
      notas: [
        "En deltoides lateral y posterior, primero sube repeticiones estrictas (ej. de 10 a 14) y después el peso.",
        "Baja en 2-3 segundos en todas las elevaciones: el estímulo está en controlar la bajada.",
        "Aislamiento de hombro en RIR 0-1; compuestos pesados (banca, sentadilla, peso muerto) en RIR 1-2."
      ]
    };
  }

  function normalizar(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  }

  function formatoDescanso(seg) {
    if (!seg) return "";
    const m = Math.floor(seg / 60), s = seg % 60;
    return m ? m + ":" + String(s).padStart(2, "0") + " min" : s + " s";
  }

  function textoSerie(s) {
    if (!s || !s.reps) return "";
    return (s.kg || s.kg === 0 ? s.kg + " kg × " : "") + s.reps;
  }

  function seriesHechas(reg) {
    return reg && reg.series ? reg.series.filter(function (s) { return s && s.reps; }) : [];
  }

  function entrenoTieneSeries(ent) {
    return !!ent && Object.keys(ent.ejercicios || {}).some(function (k) { return seriesHechas(ent.ejercicios[k]).length; });
  }

  // La mejor serie: más peso; si empatan, más repeticiones.
  function mejorSerie(series) {
    return series.reduce(function (mejor, s) {
      if (!mejor) return s;
      const kg = s.kg || 0, kgM = mejor.kg || 0;
      return kg > kgM || (kg === kgM && s.reps > mejor.reps) ? s : mejor;
    }, null);
  }

  // Lo último que registraste de este ejercicio (por nombre) antes de "antesDe".
  function ultimaSesion(nombre, antesDe) {
    const clave = normalizar(nombre);
    const fechas = Object.keys(datos.dias).filter(function (f) { return f < antesDe && datos.dias[f].entreno; }).sort().reverse();
    for (let i = 0; i < fechas.length; i++) {
      const ejs = datos.dias[fechas[i]].entreno.ejercicios || {};
      for (const k in ejs) {
        if (normalizar(ejs[k].nombre) === clave && seriesHechas(ejs[k]).length) {
          return { fecha: fechas[i], series: seriesHechas(ejs[k]) };
        }
      }
    }
    return null;
  }

  function rangoReps(reps) {
    const m = String(reps).match(/(\d+)\s*-\s*(\d+)/);
    if (m) return [Number(m[1]), Number(m[2])];
    const n = parseInt(reps, 10);
    return n ? [n, n] : null;
  }

  // Sugerencia de progresión según tu programa.
  function sugerenciaProgresion(ej, previa) {
    const rango = rangoReps(ej.reps);
    if (!previa || !rango) return "";
    const hechas = previa.series;
    if (hechas.length < ej.series) return "";
    const min = rango[0], max = rango[1];
    const todas = function (n) { return hechas.every(function (s) { return s.reps >= n; }); };
    if (ej.soloReps) {
      if (todas(max + 4)) return "💡 Ya hiciste " + (max + 4) + "+ reps limpias en todas las series: ahora sí sube un poco el peso.";
      if (todas(max)) return "💡 Llegaste al tope del rango: sigue sumando reps estrictas (hasta ~" + (max + 4) + ") antes de subir el peso.";
    } else if (todas(max)) {
      return "💡 Hiciste " + max + " reps en todas las series: toca subir el peso (≈ 2.5 kg).";
    }
    if (hechas.some(function (s) { return s.reps < min; })) {
      return "Quedaste debajo de " + min + " reps en alguna serie: mantén el peso hasta completar el rango.";
    }
    return "";
  }

  function diaRutina(id) {
    return datos.rutina.dias.find(function (d) { return d.id === id; }) || null;
  }

  // El día de rutina que toca. Recorre lo que registraste en orden:
  // - Si hiciste el que tocaba, avanzas al siguiente.
  // - Si lo cambiaste por otro (cambioDe), el que tocaba sigue pendiente y el que
  //   adelantaste se salta cuando llegues a él. Ej.: tocaba Día 2 y descansaste (Día 4):
  //   luego Día 2 → Día 3 → Día 5.
  // - Registros viejos sin cambioDe: la rutina sigue después de lo que hiciste.
  function diaSugerido(fecha) {
    const dias = datos.rutina.dias;
    const n = dias.length;
    if (!n) return null;
    const previas = Object.keys(datos.dias).filter(function (f) {
      return f < fecha && datos.dias[f].entreno && datos.dias[f].entreno.rutinaDiaId;
    }).sort();
    if (!previas.length) return { dia: dias[0], despuesDe: null };
    const indice = function (id) { return dias.findIndex(function (d) { return d.id === id; }); };
    const saltar = function (p, adelantados) {
      for (let k = 0; k < n && adelantados.has(dias[p].id); k++) { adelantados.delete(dias[p].id); p = (p + 1) % n; }
      return p;
    };
    let p = 0;
    const adelantados = new Set();
    let ult = null;
    previas.forEach(function (f) {
      const e = datos.dias[f].entreno;
      const i = indice(e.rutinaDiaId);
      if (i < 0) return;
      p = saltar(p, adelantados);
      if (e.rutinaDiaId === dias[p].id) p = (i + 1) % n;
      else if (e.cambioDe) adelantados.add(e.rutinaDiaId);
      else { p = (i + 1) % n; adelantados.clear(); }
      ult = e;
    });
    p = saltar(p, new Set(adelantados));
    return {
      dia: dias[p],
      despuesDe: ult ? ult.nombreDia : null,
      pendiente: !!(ult && ult.cambioDe && ult.rutinaDiaId !== dias[p].id && ult.cambioDe === dias[p].id)
    };
  }


  let gymEleccion = { fecha: "", id: "" }; // día de rutina elegido en pantalla, antes de registrar algo

  function diaElegido() {
    const ent = getDia(fechaActual).entreno;
    if (ent && ent.rutinaDiaId) return ent.rutinaDiaId;
    if (gymEleccion.fecha === fechaActual) return gymEleccion.id;
    const sug = diaSugerido(fechaActual);
    return sug ? sug.dia.id : "";
  }

  function fechaGym(f) {
    const t = textoAFecha(f).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
    return (f === hoy() ? "Hoy · " : "") + t.charAt(0).toUpperCase() + t.slice(1);
  }

  function renderGym() {
    $("gym-fecha").textContent = fechaGym(fechaActual);
    const ent = getDia(fechaActual).entreno;
    const elegido = diaElegido();

    const sel = $("gym-rutina-dia");
    sel.innerHTML = "";
    sel.append(el("option", { value: "", textContent: "— Elige el día de tu rutina —" }));
    datos.rutina.dias.forEach(function (d) { sel.append(el("option", { value: d.id, textContent: d.nombre })); });
    if (elegido && !diaRutina(elegido) && ent) {
      sel.append(el("option", { value: elegido, textContent: ent.nombreDia + " (ya no está en tu rutina)" }));
    }
    sel.value = elegido;

    const sug = diaSugerido(fechaActual);
    $("gym-sugerencia").textContent = !ent && sug && sug.despuesDe && sug.dia.id === elegido
      ? (sug.pendiente ? "Te toca este porque lo cambiaste por " + sug.despuesDe + " la última vez."
        : "Te toca este porque lo último que registraste fue " + sug.despuesDe + ".")
      : "";

    renderEjercicios(elegido);
    renderProgreso();
    renderRutinaEditor();
  }

  function renderEjercicios(id) {
    const cont = $("gym-ejercicios");
    cont.innerHTML = "";
    const rd = diaRutina(id);
    if (!rd) {
      cont.append(el("p", { className: "hint", textContent: datos.rutina.dias.length
        ? "Elige qué día de tu rutina toca."
        : "Todavía no tienes rutina. Agrégala abajo en \"Mi rutina\"." }));
      return;
    }
    if (rd.descanso || !rd.ejercicios.length) {
      cont.append(el("div", { className: "descanso-dia" }, [
        el("strong", { textContent: "😴 Día de descanso" }),
        el("p", { textContent: rd.nota || "Recupérate bien: el músculo crece mientras descansas." })
      ]));
      return;
    }
    const ent = getDia(fechaActual).entreno;
    rd.ejercicios.forEach(function (ej) {
      const reg = ent && ent.rutinaDiaId === rd.id && ent.ejercicios ? ent.ejercicios[ej.id] : null;
      const guardadas = reg ? reg.series : [];
      const previa = ultimaSesion(ej.nombre, fechaActual);
      const filas = Math.max(ej.series, guardadas.length);

      const tabla = el("div", { className: "series" });
      for (let i = 0; i < filas; i++) {
        const g = guardadas[i] || {};
        const p = previa && previa.series[i];
        const kg = el("input", {
          type: "number", min: "0", step: "0.5", inputMode: "decimal",
          placeholder: p && (p.kg || p.kg === 0) ? String(p.kg) : "kg",
          value: g.kg || g.kg === 0 ? g.kg : ""
        });
        const reps = el("input", {
          type: "number", min: "0", step: "1", inputMode: "numeric",
          placeholder: p ? String(p.reps) : ej.reps, value: g.reps || ""
        });
        kg.setAttribute("aria-label", "Kilos serie " + (i + 1));
        reps.setAttribute("aria-label", "Repeticiones serie " + (i + 1));
        const guardarFila = function (empezarDescanso) {
          const valKg = kg.value === "" ? null : Math.round(parseFloat(kg.value) * 100) / 100;
          const valReps = parseInt(reps.value, 10) || null;
          guardarSerie(rd, ej, i, valReps ? { kg: valKg, reps: valReps } : null);
          if (empezarDescanso && valReps && fechaActual === hoy() && ej.descanso) iniciarTimer(ej.descanso);
        };
        kg.addEventListener("change", function () { guardarFila(false); });
        reps.addEventListener("change", function () { guardarFila(true); });
        tabla.append(el("div", { className: "serie-fila" }, [
          el("span", { className: "serie-num", textContent: i + 1 }), kg,
          el("span", { className: "serie-x", textContent: "×" }), reps,
          el("span", { className: "serie-unidad", textContent: "reps" })
        ]));
      }

      const sugerencia = sugerenciaProgresion(ej, previa);
      const btnDescanso = el("button", { type: "button", className: "btn-chip", textContent: "⏱ Descanso " + formatoDescanso(ej.descanso) });
      btnDescanso.addEventListener("click", function () { iniciarTimer(ej.descanso || 90); });

      cont.append(el("div", { className: "ejercicio" + (ej.foco ? " foco" : "") }, [
        el("div", { className: "ej-cabeza" }, [
          ej.foco ? el("span", { className: "tag-foco", textContent: "FOCO" }) : "",
          el("strong", { textContent: ej.nombre })
        ]),
        el("p", { className: "ej-meta", textContent: ej.series + " series · " + ej.reps + " reps" +
          (ej.rir ? " · RIR " + ej.rir : "") + (ej.descanso ? " · descanso " + formatoDescanso(ej.descanso) : "") }),
        previa ? el("p", { className: "ej-pasado", textContent: "La vez pasada (" + fechaCorta(previa.fecha) + "): " +
          previa.series.map(textoSerie).join(" · ") }) : "",
        sugerencia ? el("p", { className: "ej-sugerencia", textContent: sugerencia }) : "",
        tabla,
        ej.descanso ? btnDescanso : ""
      ]));
    });
  }

  function guardarSerie(rd, ej, i, serie) {
    const dia = getDia(fechaActual);
    const ent = dia.entreno && dia.entreno.rutinaDiaId === rd.id
      ? JSON.parse(JSON.stringify(dia.entreno))
      : { ejercicios: {}, cambioDe: gymEleccion.fecha === fechaActual && gymEleccion.id === rd.id ? gymEleccion.cambioDe || null : null };
    ent.rutinaDiaId = rd.id;
    ent.nombreDia = rd.nombre;
    const reg = ent.ejercicios[ej.id] || { nombre: ej.nombre, series: [] };
    reg.nombre = ej.nombre;
    while (reg.series.length < i) reg.series.push(null);
    reg.series[i] = serie;
    while (reg.series.length && !reg.series[reg.series.length - 1]) reg.series.pop();
    if (reg.series.length) ent.ejercicios[ej.id] = reg;
    else delete ent.ejercicios[ej.id];
    const hay = entrenoTieneSeries(ent);
    setDia(fechaActual, hay ? { entreno: ent, gym: true } : { entreno: null });
    renderProgreso();
  }

  $("gym-rutina-dia").addEventListener("change", function (e) {
    const id = e.target.value;
    const ent = getDia(fechaActual).entreno;
    if (ent && entrenoTieneSeries(ent) && ent.rutinaDiaId !== id) {
      if (!confirm("Ya registraste series de " + ent.nombreDia + " este día. ¿Cambiar de día? Lo registrado se borra.")) {
        e.target.value = ent.rutinaDiaId;
        return;
      }
    }
    // Si eliges otro día distinto al que tocaba, se recuerda para dártelo después.
    const sug = diaSugerido(fechaActual);
    const cambioDe = sug && id && sug.dia.id !== id ? sug.dia.id : null;
    const rd = diaRutina(id);
    if (rd && (rd.descanso || !rd.ejercicios.length)) {
      // El descanso se guarda de una vez (no hay series que registrar).
      setDia(fechaActual, { entreno: { rutinaDiaId: rd.id, nombreDia: rd.nombre, ejercicios: {}, descanso: true, cambioDe: cambioDe } });
    } else if (ent) {
      setDia(fechaActual, { entreno: null });
    }
    gymEleccion = { fecha: fechaActual, id: id, cambioDe: cambioDe };
    renderGym();
  });
  $("gym-dia-anterior").addEventListener("click", function () { fechaActual = sumarDias(fechaActual, -1); renderGym(); });
  $("gym-dia-siguiente").addEventListener("click", function () { fechaActual = sumarDias(fechaActual, 1); renderGym(); });
  $("gym-abrir").addEventListener("click", function () { mostrarTab("gym"); });

  // Progreso: primera mejor serie contra la más reciente, por ejercicio.
  function renderProgreso() {
    const porEjercicio = {};
    Object.keys(datos.dias).sort().forEach(function (f) {
      const ent = datos.dias[f].entreno;
      if (!ent) return;
      Object.keys(ent.ejercicios || {}).forEach(function (k) {
        const reg = ent.ejercicios[k];
        const hechas = seriesHechas(reg);
        if (!hechas.length) return;
        const clave = normalizar(reg.nombre);
        const p = porEjercicio[clave] || (porEjercicio[clave] = { nombre: reg.nombre, sesiones: [] });
        p.sesiones.push({ fecha: f, mejor: mejorSerie(hechas) });
      });
    });
    const ul = $("gym-progreso");
    ul.innerHTML = "";
    const lista = Object.values(porEjercicio).sort(function (a, b) {
      return a.sesiones[a.sesiones.length - 1].fecha < b.sesiones[b.sesiones.length - 1].fecha ? 1 : -1;
    });
    if (!lista.length) {
      ul.append(el("li", { className: "hint", textContent: "Cuando registres series aparecerá aquí tu avance." }));
      return;
    }
    lista.forEach(function (p) {
      const primera = p.sesiones[0].mejor, ultima = p.sesiones[p.sesiones.length - 1].mejor;
      const difKg = Math.round(((ultima.kg || 0) - (primera.kg || 0)) * 10) / 10;
      const difReps = ultima.reps - primera.reps;
      let cambio = "";
      if (p.sesiones.length > 1) {
        if (difKg) cambio = (difKg > 0 ? "+" : "") + difKg + " kg";
        else if (difReps) cambio = (difReps > 0 ? "+" : "") + difReps + " reps";
        else cambio = "=";
      }
      ul.append(el("li", {}, [
        el("div", { className: "prog-info" }, [
          el("strong", { textContent: p.nombre }),
          el("small", { textContent: p.sesiones.length + (p.sesiones.length === 1 ? " sesión" : " sesiones") +
            (p.sesiones.length > 1 ? " · " + textoSerie(primera) + " → " + textoSerie(ultima) : " · " + textoSerie(ultima)) })
        ]),
        cambio ? el("span", { className: "prog-cambio" + (difKg > 0 || (!difKg && difReps > 0) ? " positivo" : difKg < 0 || difReps < 0 ? " negativo" : ""), textContent: cambio }) : ""
      ]));
    });
  }

  // Editor de la rutina
  function renderRutinaEditor() {
    const cont = $("rutina-editor");
    cont.innerHTML = "";
    if (datos.rutina.notas && datos.rutina.notas.length) {
      cont.append(el("details", { className: "rutina-notas" }, [
        el("summary", { textContent: "📋 Reglas de tu programa" }),
        el("ul", {}, datos.rutina.notas.map(function (n) { return el("li", { textContent: n }); }))
      ]));
    }
    datos.rutina.dias.forEach(function (rd) {
      const lista = el("ul", { className: "lista-editable" });
      rd.ejercicios.forEach(function (ej) {
        const borrar = el("button", { type: "button", className: "btn-borrar", textContent: "✕" });
        borrar.setAttribute("aria-label", "Quitar ejercicio");
        borrar.addEventListener("click", function () {
          if (!confirm("¿Quitar \"" + ej.nombre + "\" de la rutina? Tus registros pasados se conservan.")) return;
          rd.ejercicios = rd.ejercicios.filter(function (x) { return x !== ej; });
          guardar();
          renderGym();
        });
        lista.append(el("li", {}, [
          el("span", { className: "mov-info" }, [
            el("strong", { textContent: (ej.foco ? "⭐ " : "") + ej.nombre }),
            el("small", { textContent: ej.series + " × " + ej.reps + (ej.rir ? " · RIR " + ej.rir : "") +
              (ej.descanso ? " · " + formatoDescanso(ej.descanso) : "") })
          ]),
          borrar
        ]));
      });

      const nombre = el("input", { type: "text", placeholder: "Ejercicio", required: true });
      const series = el("input", { type: "number", placeholder: "Series", min: "1", step: "1", inputMode: "numeric", value: "3", required: true });
      const reps = el("input", { type: "text", placeholder: "Reps (8-10)", value: "8-10", required: true });
      const rir = el("input", { type: "text", placeholder: "RIR", value: "1" });
      const descanso = el("input", { type: "number", placeholder: "Descanso (s)", min: "0", step: "15", inputMode: "numeric", value: "90" });
      const foco = el("input", { type: "checkbox" });
      const form = el("form", { className: "form-ejercicio" }, [
        nombre,
        el("div", { className: "fila" }, [series, reps, rir]),
        el("div", { className: "fila" }, [
          el("label", {}, ["Descanso (seg)", descanso]),
          el("label", { className: "check-grande" }, [foco, " Foco"])
        ]),
        el("button", { type: "submit", className: "btn btn-ancho", textContent: "Agregar ejercicio" })
      ]);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        rd.ejercicios.push({
          id: nuevoId(), nombre: nombre.value.trim(), series: parseInt(series.value, 10) || 3,
          reps: reps.value.trim(), rir: rir.value.trim(), descanso: parseInt(descanso.value, 10) || 0, foco: foco.checked
        });
        rd.descanso = false;
        guardar();
        renderGym();
      });

      const borrarDia = el("button", { type: "button", className: "btn btn-secundario", textContent: "Quitar este día" });
      borrarDia.addEventListener("click", function () {
        if (!confirm("¿Quitar \"" + rd.nombre + "\" de tu rutina? Tus registros pasados se conservan.")) return;
        datos.rutina.dias = datos.rutina.dias.filter(function (x) { return x !== rd; });
        guardar();
        renderGym();
      });

      cont.append(el("details", { className: "rutina-dia" }, [
        el("summary", { textContent: rd.nombre + (rd.descanso ? " 😴" : " · " + rd.ejercicios.length + " ejercicios") }),
        rd.ejercicios.length ? lista : el("p", { className: "hint", textContent: rd.nota || "Sin ejercicios (día de descanso)." }),
        form,
        borrarDia
      ]));
    });
  }

  $("form-rutina-dia").addEventListener("submit", function (e) {
    e.preventDefault();
    const nombre = $("nuevo-rutina-dia").value.trim();
    if (!nombre) return;
    datos.rutina.dias.push({ id: nuevoId(), nombre: nombre, ejercicios: [] });
    guardar();
    $("nuevo-rutina-dia").value = "";
    renderGym();
  });
  $("cargar-programa").addEventListener("click", function () {
    if (!confirm("¿Reemplazar tu rutina con el programa \"Especialización de Hombro\"? Tus entrenamientos ya registrados se conservan.")) return;
    datos.rutina = programaHombro();
    guardar();
    renderGym();
  });

  // Cronómetro de descanso: cuenta con la hora real, así no se atrasa si cambias de app.
  let timerFin = 0, timerIntervalo = null;
  function iniciarTimer(seg) {
    timerFin = Date.now() + seg * 1000;
    $("timer").hidden = false;
    $("timer").classList.remove("listo");
    clearInterval(timerIntervalo);
    timerIntervalo = setInterval(tickTimer, 250);
    tickTimer();
  }
  function tickTimer() {
    const resta = Math.ceil((timerFin - Date.now()) / 1000);
    if (resta > 0) {
      $("timer-texto").textContent = "⏱ Descanso " + Math.floor(resta / 60) + ":" + String(resta % 60).padStart(2, "0");
      return;
    }
    clearInterval(timerIntervalo);
    $("timer-texto").textContent = "✅ ¡A la siguiente serie!";
    $("timer").classList.add("listo");
    try { if (navigator.vibrate) navigator.vibrate([300, 120, 300]); } catch (e) { /* sin vibración */ }
    pitido();
  }
  function pitido() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [0, 0.25].forEach(function (t) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.25, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
      });
      setTimeout(function () { ctx.close(); }, 800);
    } catch (e) { /* sin sonido */ }
  }
  $("timer-mas").addEventListener("click", function () {
    const resta = Math.max(0, timerFin - Date.now());
    iniciarTimer(Math.ceil(resta / 1000) + 15);
  });
  $("timer-cerrar").addEventListener("click", function () {
    clearInterval(timerIntervalo);
    $("timer").hidden = true;
  });

  // ==================== HOY: EXTRAS ====================
  function horasSueno(d) {
    return d && d.dormir && d.despertar ? horasTrabajadas({ entrada: d.dormir, salida: d.despertar }) : 0;
  }

  const PREGUNTAS = [
    "¿Qué agradeces hoy?",
    "¿Qué te costó trabajo hoy y cómo lo manejaste?",
    "¿Qué fue lo mejor del día?",
    "¿Qué aprendiste hoy?",
    "¿De qué te sientes orgulloso hoy?",
    "¿Qué harías diferente si repitieras el día?",
    "¿Con quién platicaste hoy y cómo te hizo sentir?",
    "¿Qué te preocupa ahorita? ¿Qué sí está en tus manos?",
    "¿Qué hiciste hoy por tu salud?",
    "¿Qué quieres lograr mañana?",
    "¿Qué te hizo reír hoy?",
    "Describe un momento de hoy que quieras recordar."
  ];
  let preguntaActual = "";

  function mismaFechaAntes(f, meses) {
    const d = textoAFecha(f);
    const objetivo = new Date(d.getFullYear(), d.getMonth() - meses, 1);
    const ultimo = new Date(objetivo.getFullYear(), objetivo.getMonth() + 1, 0).getDate();
    objetivo.setDate(Math.min(d.getDate(), ultimo));
    return fechaATexto(objetivo);
  }

  function renderHoyExtras() {
    const dia = getDia(fechaActual);
    // Sueño
    $("sueno-dormir").value = dia.dormir || "";
    $("sueno-despertar").value = dia.despertar || "";
    const hs = horasSueno(dia);
    $("sueno-horas").textContent = hs ? "Dormiste " + formatoHoras(hs) + (hs < 7 ? " 😴 (menos de 7 h)" : "") : "";

    // Cuidado personal
    $("skin-am").checked = !!dia.skinAm;
    $("skin-pm").checked = !!dia.skinPm;
    rachasSkin();

    // Meta de peso
    const meta = datos.config.metaPeso;
    const actual = dia.peso || ultimoPeso("0000-01-01", fechaActual);
    let textoMeta = "";
    if (meta && actual) {
      const dif = Math.round((actual - meta) * 10) / 10;
      textoMeta = Math.abs(dif) < 0.1 ? "🎉 ¡Llegaste a tu meta de " + meta + " kg!"
        : "🎯 Meta: " + meta + " kg · te faltan " + Math.abs(dif) + " kg por " + (dif > 0 ? "bajar" : "subir");
    }
    $("peso-meta").textContent = textoMeta;

    // Resumen del entrenamiento
    const ent = dia.entreno;
    const res = $("gym-resumen");
    res.innerHTML = "";
    if (entrenoTieneSeries(ent)) {
      const rd = diaRutina(ent.rutinaDiaId);
      const hechos = Object.keys(ent.ejercicios).filter(function (k) { return seriesHechas(ent.ejercicios[k]).length; }).length;
      res.append(el("p", { className: "resultado", textContent: "🏋️ " + ent.nombreDia + ": " + hechos +
        (rd && rd.ejercicios.length ? " de " + rd.ejercicios.length : "") + " ejercicios" }));
      $("gym-abrir").textContent = "Ver entrenamiento";
    } else {
      const sug = datos.rutina.dias.length ? diaSugerido(fechaActual) : null;
      if (ent && ent.descanso) res.append(el("p", { className: "resultado", textContent: "😴 " + ent.nombreDia }));
      else if (sug) res.append(el("p", { className: "hint", textContent: "Te toca: " + sug.dia.nombre }));
      $("gym-abrir").textContent = "🏋️ Registrar entrenamiento";
    }
    renderTarjetas(dia);

    // Diario: pregunta guía y recuerdos
    $("diario-pregunta-texto").hidden = !preguntaActual;
    $("diario-pregunta-texto").textContent = preguntaActual ? preguntaActual + "  ✍️ Toca para usarla" : "";
    const rec = $("diario-recuerdos");
    rec.innerHTML = "";
    [[1, "Hace un mes"], [12, "Hace un año"]].forEach(function (par) {
      const f = mismaFechaAntes(fechaActual, par[0]);
      const texto = (getDia(f).diario || "").trim();
      if (!texto) return;
      const b = el("button", { type: "button", className: "recuerdo" }, [
        el("strong", { textContent: "📅 " + par[1] + " (" + fechaCorta(f) + ") escribiste:" }),
        el("span", { textContent: texto.length > 160 ? texto.slice(0, 160).trim() + "…" : texto })
      ]);
      b.addEventListener("click", function () { fechaActual = f; renderHoy(); window.scrollTo(0, 0); });
      rec.append(b);
    });

    renderFotoDia();
    renderAvisos();
  }

  function rachasSkin() {
    $("skin-am-racha").textContent = textoRacha(racha(fechaActual, function (d) { return d.skinAm; }));
    $("skin-pm-racha").textContent = textoRacha(racha(fechaActual, function (d) { return d.skinPm; }));
  }

  ["sueno-dormir", "sueno-despertar"].forEach(function (id) {
    $(id).addEventListener("change", function () {
      setDia(fechaActual, { dormir: $("sueno-dormir").value, despertar: $("sueno-despertar").value });
      renderHoyExtras();
    });
  });
  $("skin-am").addEventListener("change", function (e) { setDia(fechaActual, { skinAm: e.target.checked }); rachasSkin(); });
  $("skin-pm").addEventListener("change", function (e) { setDia(fechaActual, { skinPm: e.target.checked }); rachasSkin(); });

  $("diario-pregunta").addEventListener("click", function () {
    let nueva = preguntaActual;
    while (nueva === preguntaActual) nueva = PREGUNTAS[Math.floor(Math.random() * PREGUNTAS.length)];
    preguntaActual = nueva;
    renderHoyExtras();
  });
  $("diario-pregunta-texto").addEventListener("click", function () {
    const ta = $("diario");
    ta.value = (ta.value.trim() ? ta.value.replace(/\s+$/, "") + "\n\n" : "") + preguntaActual + "\n";
    setDia(fechaActual, { diario: ta.value });
    preguntaActual = "";
    renderHoyExtras();
    infoDiario();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  });

  // ==================== ENFERMO ====================
  // Cuenta cuántos días seguidos (hasta la fecha) llevas marcado como enfermo.
  function rachaEnfermo(fecha) {
    let n = 0;
    while (getDia(sumarDias(fecha, -n)).enfermo) n++;
    return n;
  }
  function renderEnfermo() {
    const on = !!getDia(fechaActual).enfermo;
    const b = $("enfermo");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.classList.toggle("activo", on);
    const info = $("enfermo-info");
    if (on) {
      const n = rachaEnfermo(fechaActual);
      info.textContent = (n > 1 ? "Llevas " + n + " días así. " : "") + "Descansa y toma agua. Este día no cuenta en tus patrones de ánimo.";
    }
    info.hidden = !on;
  }
  $("enfermo").addEventListener("click", function () {
    setDia(fechaActual, { enfermo: !getDia(fechaActual).enfermo });
    renderEnfermo();
  });

  // ==================== FONDO DE PANTALLA ====================
  // Dibuja en un <canvas> del tamaño de tu pantalla un degradado con tus datos.
  // El tercio de arriba se deja libre para el reloj de la pantalla de bloqueo.
  const WALL_GRADS = {
    mar: { nombre: "Mar", colores: ["#0b1a2e", "#1d3a5f", "#7a2430"] },
    atardecer: { nombre: "Atardecer", colores: ["#12263f", "#c62a2f", "#e0701e"] },
    paja: { nombre: "Sombrero", colores: ["#c62a2f", "#e0701e", "#e8b931"] },
    robin: { nombre: "Noche", colores: ["#0b1a2e", "#3b2a63", "#6b4c9a"] }
  };
  const WALL_ANIMO = ["#e0464b", "#f08a3a", "#f2c94c", "#8fd18a", "#3fbf7f"];
  const MESES_LETRA = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  function wallTamano() {
    const dpr = window.devicePixelRatio || 1;
    let w = Math.round(Math.min(screen.width, screen.height) * dpr);
    let h = Math.round(Math.max(screen.width, screen.height) * dpr);
    if (w < 720 || h / w < 1.6) { w = 1080; h = 2400; } // compu o tablet: tamaño de celular típico
    if (w > 1440) { h = Math.round(h * 1440 / w); w = 1440; }
    return { w: w, h: h };
  }

  function rectRedondo(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function dibujarWall(canvas) {
    const op = datos.config.wall;
    const t = wallTamano();
    canvas.width = t.w; canvas.height = t.h;
    const W = t.w, H = t.h, u = W / 1080;
    const c = canvas.getContext("2d");
    const fuente = function (px, peso) { return (peso || "600") + " " + Math.round(px * u) + "px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"; };

    // Degradado diagonal + un brillo suave arriba
    const g = WALL_GRADS[op.grad] || WALL_GRADS.mar;
    const lin = c.createLinearGradient(0, 0, W * 0.35, H);
    lin.addColorStop(0, g.colores[0]); lin.addColorStop(0.55, g.colores[1]); lin.addColorStop(1, g.colores[2]);
    c.fillStyle = lin; c.fillRect(0, 0, W, H);
    const rad = c.createRadialGradient(W * 0.8, H * 0.12, 0, W * 0.8, H * 0.12, W * 0.9);
    rad.addColorStop(0, "rgba(255,255,255,0.16)"); rad.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = rad; c.fillRect(0, 0, W, H);

    const hoyF = hoy();
    const m = 80 * u;
    // Partes del panel: cada una dice su alto y cómo dibujarse.
    const partes = [];

    if (op.anio) {
      const anio = hoyF.slice(0, 4);
      const etiqueta = 34 * u;
      const celda = (W - 2 * m - 2 * 40 * u - etiqueta) / 31;
      const hueco = celda * 0.2;
      partes.push({ alto: 60 * u + 12 * celda + 70 * u, dibujar: function (x, y) {
        c.fillStyle = "#fff"; c.font = fuente(38, "700"); c.textBaseline = "top";
        c.fillText(anio + " · cómo te has sentido", x, y);
        const y0 = y + 64 * u;
        for (let mes = 0; mes < 12; mes++) {
          c.fillStyle = "rgba(255,255,255,0.6)"; c.font = fuente(22, "700"); c.textBaseline = "middle";
          c.fillText(MESES_LETRA[mes], x, y0 + mes * celda + celda / 2);
          const diasMes = new Date(Number(anio), mes + 1, 0).getDate();
          for (let d = 1; d <= diasMes; d++) {
            const f = anio + "-" + String(mes + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
            const a = (datos.dias[f] || {}).animo;
            const cx = x + etiqueta + (d - 1) * celda, cy = y0 + mes * celda;
            c.fillStyle = a ? WALL_ANIMO[a - 1] : f <= hoyF ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)";
            rectRedondo(c, cx, cy, celda - hueco, celda - hueco, (celda - hueco) * 0.28);
            c.fill();
            if (f === hoyF) { c.strokeStyle = "#fff"; c.lineWidth = 3 * u; c.stroke(); }
          }
        }
        // Leyenda
        let lx = x + etiqueta, ly = y0 + 12 * celda + 22 * u;
        c.font = fuente(22, "600"); c.textBaseline = "middle";
        c.fillStyle = "rgba(255,255,255,0.7)"; c.fillText("Mal", lx, ly + 11 * u);
        lx += c.measureText("Mal").width + 12 * u;
        WALL_ANIMO.forEach(function (col) {
          c.fillStyle = col; rectRedondo(c, lx, ly, 22 * u, 22 * u, 6 * u); c.fill(); lx += 30 * u;
        });
        c.fillStyle = "rgba(255,255,255,0.7)"; c.fillText("Bien", lx + 4 * u, ly + 11 * u);
      } });
    }

    const lineas = [];
    if (op.gym && datos.rutina.dias.length) {
      const hizoHoy = !!getDia(hoyF).entreno;
      const sug = diaSugerido(hizoHoy ? sumarDias(hoyF, 1) : hoyF);
      if (sug) lineas.push({ t: "🏋️ " + (hizoHoy ? "Mañana: " : "Hoy toca: ") + sug.dia.nombre, grande: true });
    }
    if (op.rachas) {
      const r = function (fn) { return racha(hoyF, fn); };
      const partesR = [
        ["🔥 Gym", r(function (d) { return d.gym; })],
        ["☀️ Skin", r(function (d) { return d.skinAm; })],
        ["📸 Foto", r(function (d) { return d.foto; })]
      ].map(function (x) { return x[0] + " " + x[1]; });
      lineas.push({ t: partesR.join("   ·   ") });
    }
    let barraPeso = null;
    if (op.peso && datos.config.metaPeso) {
      const actual = ultimoPeso("0000-01-01", hoyF);
      if (actual) {
        const meta = datos.config.metaPeso;
        const fechasPeso = Object.keys(datos.dias).filter(function (f) { return datos.dias[f].peso; }).sort();
        const inicio = datos.dias[fechasPeso[0]].peso;
        const falta = Math.round(Math.abs(actual - meta) * 10) / 10;
        lineas.push({ t: "⚖️ " + actual + " kg  →  meta " + meta + " kg" + (falta ? "  (faltan " + falta + ")" : "  ✔") });
        barraPeso = inicio !== meta ? Math.max(0, Math.min(1, (inicio - actual) / (inicio - meta))) : 1;
      }
    }
    if (lineas.length) {
      // Parte cada línea en renglones que quepan (máximo 2) para que no se corte.
      const anchoTexto = W - 2 * m - 2 * 40 * u;
      const renglones = [];
      lineas.forEach(function (l) {
        c.font = fuente(l.grande ? 36 : 32, l.grande ? "700" : "600");
        const palabras = l.t.split(" ");
        let actual = "";
        const salida = [];
        palabras.forEach(function (w) {
          const prueba = actual ? actual + " " + w : w;
          if (c.measureText(prueba).width > anchoTexto && actual) { salida.push(actual); actual = w; }
          else actual = prueba;
        });
        salida.push(actual);
        if (salida.length > 2) { salida[1] = salida.slice(1).join(" "); salida.length = 2; }
        salida.forEach(function (txt, i) {
          c.font = fuente(l.grande ? 36 : 32, l.grande ? "700" : "600");
          while (c.measureText(txt).width > anchoTexto && txt.length > 4) txt = txt.slice(0, -2) + "…";
          renglones.push({ t: (i ? "      " : "") + txt, grande: l.grande, alto: (i < salida.length - 1 ? 46 : l.grande ? 62 : 54) * u });
        });
      });
      partes.push({ alto: renglones.reduce(function (s, l) { return s + l.alto; }, 0) + (barraPeso !== null ? 34 * u : 0), dibujar: function (x, y, ancho) {
        c.textBaseline = "top";
        renglones.forEach(function (l) {
          c.fillStyle = "#fff"; c.font = fuente(l.grande ? 36 : 32, l.grande ? "700" : "600");
          c.fillText(l.t, x, y);
          y += l.alto;
        });
        if (barraPeso !== null) {
          c.fillStyle = "rgba(255,255,255,0.18)"; rectRedondo(c, x, y, ancho, 14 * u, 7 * u); c.fill();
          c.fillStyle = "#e8b931"; rectRedondo(c, x, y, Math.max(14 * u, ancho * barraPeso), 14 * u, 7 * u); c.fill();
        }
      } });
    }

    // Panel translúcido con todo lo de arriba
    const pad = 40 * u, sep = 36 * u;
    const altoPanel = partes.reduce(function (s, p) { return s + p.alto; }, 0) + sep * Math.max(0, partes.length - 1) + 2 * pad;
    let y = Math.min(H * 0.4, Math.max(H * 0.3, H - altoPanel - H * 0.1));
    if (partes.length) {
      c.fillStyle = "rgba(0,0,0,0.28)";
      rectRedondo(c, m, y, W - 2 * m, altoPanel, 36 * u); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 2 * u; c.stroke();
      let yy = y + pad;
      partes.forEach(function (p) { p.dibujar(m + pad, yy, W - 2 * m - 2 * pad); yy += p.alto + sep; });
      y += altoPanel;
    }
    // Firma
    c.fillStyle = "rgba(255,255,255,0.55)"; c.font = fuente(24, "600"); c.textBaseline = "top"; c.textAlign = "center";
    c.fillText("🐻 Kuma Day · " + fechaCorta(hoyF), W / 2, (partes.length ? y : H * 0.4) + 28 * u);
    c.textAlign = "left";
  }

  function wallBlob() {
    const canvas = document.createElement("canvas");
    dibujarWall(canvas);
    return new Promise(function (ok) { canvas.toBlob(ok, "image/png"); });
  }

  function renderWallAjustes() {
    const op = datos.config.wall;
    const cont = $("wall-grads");
    cont.innerHTML = "";
    Object.keys(WALL_GRADS).forEach(function (k) {
      const g = WALL_GRADS[k];
      const b = el("button", { type: "button", className: "wall-grad" + (op.grad === k ? " activo" : "") }, [
        el("span", { className: "wall-muestra" }), el("small", { textContent: g.nombre })
      ]);
      b.firstChild.style.background = "linear-gradient(160deg," + g.colores.join(",") + ")";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", op.grad === k ? "true" : "false");
      b.addEventListener("click", function () { op.grad = k; guardar(); renderWallAjustes(); });
      cont.append(b);
    });
    ["anio", "gym", "rachas", "peso"].forEach(function (k) { $("wall-" + k).checked = !!op[k]; });
    $("wall-compartir").hidden = !(navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] }));
    dibujarWall($("wall-canvas"));
  }
  ["anio", "gym", "rachas", "peso"].forEach(function (k) {
    $("wall-" + k).addEventListener("change", function (e) {
      datos.config.wall[k] = e.target.checked;
      guardar();
      dibujarWall($("wall-canvas"));
    });
  });
  $("wall-descargar").addEventListener("click", function () {
    wallBlob().then(function (b) { descargar("kuma-day-fondo-" + hoy() + ".png", b, "image/png"); });
  });
  $("wall-compartir").addEventListener("click", function () {
    wallBlob().then(function (b) {
      return navigator.share({ files: [new File([b], "kuma-day-fondo.png", { type: "image/png" })] });
    }).catch(function () { /* cancelaste */ });
  });

  // ==================== TARJETAS DE HOY: ORDEN, OCULTAR Y ENCOGER ====================
  let colapsoPara = null;          // fecha para la que ya se decidió qué tarjetas encoger
  let colapsadas = {};             // { idTarjeta: true }

  // ¿Ya llenaste esta tarjeta hoy?
  function tarjetaLlena(id, dia) {
    switch (id) {
      case "animo": return !!dia.animo;
      case "diario": return !!(dia.diario || "").trim();
      case "foto": return !!dia.foto;
      case "trabajo": return !!(dia.entrada && dia.salida);
      case "sueno": return !!(dia.dormir && dia.despertar);
      case "gym": return !!(dia.gym || entrenoTieneSeries(dia.entreno) || (dia.entreno && dia.entreno.descanso));
      case "skin": return !!(dia.skinAm && dia.skinPm);
      case "habitos": return datos.config.habitos.length > 0 && datos.config.habitos.every(function (h) { return dia.habitos[h.id]; });
      case "dinero": return movimientosDe(fechaActual).length > 0;
      default: return false;
    }
  }

  function renderTarjetas(dia) {
    const cfg = datos.config;
    const panel = $("tab-hoy");
    const fin = $("hoy-ordenar");
    // Al abrir Hoy o cambiar de día: las que ya llenaste empiezan encogidas.
    if (colapsoPara !== fechaActual) {
      colapsadas = {};
      if (cfg.encogerLlenas) cfg.tarjetas.forEach(function (id) { if (tarjetaLlena(id, dia)) colapsadas[id] = true; });
      colapsoPara = fechaActual;
    }
    cfg.tarjetas.forEach(function (id) {
      const card = panel.querySelector('[data-tarjeta="' + id + '"]');
      if (!card) return;
      panel.insertBefore(card, fin);
      card.classList.toggle("oculta", cfg.tarjetasOcultas.includes(id));
      card.classList.toggle("colapsada", !!colapsadas[id]);
      const h2 = card.querySelector("h2");
      let marca = h2.querySelector(".tarjeta-marca");
      if (!marca) {
        marca = el("span", { className: "tarjeta-marca" });
        h2.append(marca);
        h2.setAttribute("role", "button");
        h2.tabIndex = 0;
        const alternar = function (e) {
          if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          colapsadas[id] = !colapsadas[id];
          card.classList.toggle("colapsada", colapsadas[id]);
          h2.setAttribute("aria-expanded", colapsadas[id] ? "false" : "true");
        };
        h2.addEventListener("click", alternar);
        h2.addEventListener("keydown", alternar);
      }
      h2.setAttribute("aria-expanded", colapsadas[id] ? "false" : "true");
      card.classList.toggle("llena", tarjetaLlena(id, dia));
    });
  }

  function renderCfgTarjetas() {
    const cfg = datos.config;
    const ul = $("cfg-tarjetas");
    ul.innerHTML = "";
    cfg.tarjetas.forEach(function (id, i) {
      const visible = el("input", { type: "checkbox", checked: !cfg.tarjetasOcultas.includes(id) });
      visible.setAttribute("aria-label", "Mostrar " + TARJETAS[id]);
      visible.addEventListener("change", function () {
        cfg.tarjetasOcultas = cfg.tarjetasOcultas.filter(function (x) { return x !== id; });
        if (!visible.checked) cfg.tarjetasOcultas.push(id);
        guardar();
        renderCfgTarjetas();
      });
      const mover = function (paso) {
        const j = i + paso;
        if (j < 0 || j >= cfg.tarjetas.length) return;
        cfg.tarjetas.splice(j, 0, cfg.tarjetas.splice(i, 1)[0]);
        guardar();
        renderCfgTarjetas();
        ul.children[j].querySelector(paso < 0 ? ".mover-arriba" : ".mover-abajo").focus();
      };
      const arriba = el("button", { type: "button", className: "btn-icon mover-arriba", textContent: "▲", disabled: i === 0 });
      arriba.setAttribute("aria-label", "Subir " + TARJETAS[id]);
      arriba.addEventListener("click", function () { mover(-1); });
      const abajo = el("button", { type: "button", className: "btn-icon mover-abajo", textContent: "▼", disabled: i === cfg.tarjetas.length - 1 });
      abajo.setAttribute("aria-label", "Bajar " + TARJETAS[id]);
      abajo.addEventListener("click", function () { mover(1); });
      ul.append(el("li", { className: visible.checked ? "" : "apagada" }, [
        el("label", {}, [visible, el("span", { textContent: TARJETAS[id] })]), arriba, abajo
      ]));
    });
    $("cfg-encoger").checked = !!cfg.encogerLlenas;
  }
  $("cfg-encoger").addEventListener("change", function (e) {
    datos.config.encogerLlenas = e.target.checked;
    guardar();
  });
  $("hoy-ordenar").addEventListener("click", function () {
    mostrarTab("ajustes");
    $("cfg-tarjetas-card").scrollIntoView({ block: "start" });
  });

  // Avisos en la parte de arriba de "Hoy"
  const avisosCerrados = {};
  let fijosAgregados = [];
  function renderAvisos() {
    const cont = $("avisos-hoy");
    cont.innerHTML = "";
    const agregar = function (clave, texto, boton, accion) {
      if (avisosCerrados[clave]) return;
      const cerrar = el("button", { type: "button", className: "btn-borrar", textContent: "✕" });
      cerrar.setAttribute("aria-label", "Cerrar aviso");
      cerrar.addEventListener("click", function () { avisosCerrados[clave] = true; renderAvisos(); });
      const hijos = [el("span", { textContent: texto })];
      if (boton) {
        const b = el("button", { type: "button", className: "btn-chip", textContent: boton });
        b.addEventListener("click", accion);
        hijos.push(b);
      }
      cont.append(el("div", { className: "aviso-banner" }, [el("div", { className: "aviso-cuerpo" }, hijos), cerrar]));
    };

    if (fechaActual === hoy()) {
      const r = datos.config.recordatorio;
      const ahora = new Date();
      const hhmm = String(ahora.getHours()).padStart(2, "0") + ":" + String(ahora.getMinutes()).padStart(2, "0");
      const d = getDia(hoy());
      if (r.app && r.hora && hhmm >= r.hora && !d.animo && !(d.diario || "").trim()) {
        agregar("noche", "🌙 ¿Cómo estuvo tu día? Todavía no marcas tu ánimo ni escribes en tu diario.");
      }
    }

    if (fechaActual === hoy() && datos.config.recordatorio.foto !== false && !getDia(hoy()).foto) {
      agregar("foto", "📸 Todavía no tomas tu foto del día.", "📷 Tomar foto", function () { $("foto-camara").click(); });
    }

    const hayDatos = Object.keys(datos.dias).length || datos.movimientos.length;
    let ultimo = null;
    try { ultimo = localStorage.getItem(RESPALDO_KEY); } catch (e) { /* sin acceso */ }
    const diasSin = ultimo ? Math.round((textoAFecha(hoy()) - textoAFecha(ultimo)) / 86400000) : Infinity;
    if (hayDatos && diasSin >= 14) {
      agregar("respaldo", ultimo ? "💾 Hace " + diasSin + " días que no descargas un respaldo." : "💾 Todavía no descargas ningún respaldo de tus datos.",
        "Descargar ahora", function () { $("btn-exportar").click(); renderAvisos(); });
    }

    fijosAgregados.forEach(function (m) {
      agregar("fijo-" + m.id, "📌 Se agregó tu gasto fijo: " + m.nota.replace(" (fijo)", "") + " · " + dinero(m.monto) + " (" + fechaCorta(m.fecha) + ")");
    });
  }

  // ==================== SEMANA: EXTRAS ====================
  function renderSemanaExtras(fechas) {
    let suma = 0, n = 0, am = 0, pm = 0, entrenos = 0;
    fechas.forEach(function (f) {
      const d = getDia(f);
      const h = horasSueno(d);
      if (h) { suma += h; n++; }
      if (d.skinAm) am++;
      if (d.skinPm) pm++;
      if (entrenoTieneSeries(d.entreno)) entrenos++;
    });
    $("sem-sueno").textContent = n ? formatoHoras(suma / n) : "—";
    $("sem-skin").textContent = "☀️ " + am + " · 🌙 " + pm;
    $("sem-entrenos").textContent = entrenos + " de 7";
    const enf = fechas.filter(function (f) { return getDia(f).enfermo; }).length;
    $("sem-enfermo").textContent = enf ? "🤒 " + enf : "0";
    renderFotosRango("semana", "sem-fotos", fechas, true);
    renderBusquedaDiario();
  }

  // Si escribes en el buscador, la lista muestra resultados de todo tu diario.
  function renderBusquedaDiario() {
    const q = normalizar($("diario-buscar").value);
    if (q.length < 2) return;
    const ul = $("sem-diario");
    ul.innerHTML = "";
    const fechas = Object.keys(datos.dias).filter(function (f) {
      return normalizar(datos.dias[f].diario).includes(q);
    }).sort().reverse();
    fechas.slice(0, 50).forEach(function (f) {
      const texto = datos.dias[f].diario.trim();
      const i = normalizar(texto).indexOf(q);
      const desde = Math.max(0, i - 50);
      const p = el("p", {}, [
        desde ? "…" : "",
        texto.slice(desde, i),
        el("mark", { textContent: texto.slice(i, i + q.length) }),
        texto.slice(i + q.length, i + q.length + 110) + (i + q.length + 110 < texto.length ? "…" : "")
      ]);
      const li = el("li", {}, [el("strong", { textContent: fechaLarga(f) }), p]);
      li.addEventListener("click", function () { fechaActual = f; mostrarTab("hoy"); $("diario").scrollIntoView({ block: "center" }); });
      ul.append(li);
    });
    $("sem-diario-vacio").hidden = fechas.length > 0;
    $("sem-diario-vacio").textContent = fechas.length ? "" : "No encontré \"" + $("diario-buscar").value.trim() + "\" en tu diario.";
  }
  $("diario-buscar").addEventListener("input", function () {
    $("sem-diario-vacio").textContent = "No escribiste en tu diario esta semana.";
    renderSemana();
  });

  // ==================== MES: EXTRAS ====================
  function nombreMes(mes) {
    const t = textoAFecha(mes + "-01").toLocaleDateString("es-MX", { month: "long" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function mesAnterior(mes) {
    const [a, m] = mes.split("-").map(Number);
    return fechaATexto(new Date(a, m - 2, 1)).slice(0, 7);
  }

  function renderMesExtras(fechas, porCategoria, ingresos, gastos) {
    // Comparación con el mes anterior
    const previo = mesAnterior(mesActual);
    let gPrev = 0, iPrev = 0;
    const catPrev = {};
    datos.movimientos.forEach(function (m) {
      if (m.fecha.slice(0, 7) !== previo) return;
      if (m.tipo === "ingreso") iPrev += m.monto;
      else { gPrev += m.monto; catPrev[m.categoria] = (catPrev[m.categoria] || 0) + m.monto; }
    });
    const nomPrev = nombreMes(previo);
    let comp = "";
    if (gPrev && gastos) {
      const pct = Math.round((gastos - gPrev) / gPrev * 100);
      comp = pct === 0 ? "Gastaste lo mismo que en " + nomPrev + "."
        : "Gastaste " + Math.abs(pct) + "% " + (pct < 0 ? "menos" : "más") + " que en " + nomPrev + " (" + dinero(gPrev) + ").";
      const difSaldo = (ingresos - gastos) - (iPrev - gPrev);
      if (Math.round(difSaldo)) comp += " Te quedó " + dinero(Math.abs(difSaldo)) + (difSaldo > 0 ? " más." : " menos.");
    }
    $("mes-comparacion").textContent = comp;

    const cambios = [];
    Object.keys(Object.assign({}, porCategoria, catPrev)).forEach(function (c) {
      const a = porCategoria[c] || 0, b = catPrev[c] || 0;
      if (!a && !b) return;
      if (!b) { if (gPrev) cambios.push({ c: c, orden: 1000, texto: c + " (nueva)" }); return; }
      const pct = Math.round((a - b) / b * 100);
      if (Math.abs(pct) >= 10) cambios.push({ c: c, orden: Math.abs(pct), texto: c + " " + (pct > 0 ? "+" : "−") + Math.abs(pct) + "%" });
    });
    cambios.sort(function (x, y) { return y.orden - x.orden; });
    $("mes-cat-comparacion").textContent = cambios.length
      ? "Vs. " + nomPrev + ": " + cambios.slice(0, 4).map(function (x) { return x.texto; }).join(" · ")
      : "";

    // Meta de peso
    const meta = datos.config.metaPeso;
    const ultimo = ultimoPeso("0000-01-01", fechas[fechas.length - 1]);
    $("mes-peso-meta").textContent = meta && ultimo
      ? "🎯 Meta: " + meta + " kg · último registro " + ultimo + " kg (" +
        (Math.abs(ultimo - meta) < 0.1 ? "¡meta cumplida!" : "faltan " + Math.round(Math.abs(ultimo - meta) * 10) / 10 + " kg") + ")"
      : "";

    renderFotosRango("mes", "mes-fotos", fechas, false);
    renderMetas();
    renderInsights();
    renderAnio();
  }

  // Metas de ahorro
  function renderMetas() {
    const cont = $("metas-lista");
    cont.innerHTML = "";
    if (!datos.config.metas.length) {
      cont.append(el("p", { className: "hint", textContent: "Crea una meta (un viaje, un fondo de emergencia...) y ve abonándole." }));
    }
    datos.config.metas.forEach(function (meta) {
      const pct = Math.min(meta.ahorrado / meta.objetivo, 1);
      const abonar = el("button", { type: "button", className: "btn-chip", textContent: "+ Abonar" });
      abonar.addEventListener("click", function () {
        const t = prompt("¿Cuánto le abonas a \"" + meta.nombre + "\"? (Para sacar dinero, escribe un número negativo)");
        const monto = parseFloat(t);
        if (!monto) return;
        meta.ahorrado = Math.max(0, Math.round((meta.ahorrado + monto) * 100) / 100);
        meta.historial = meta.historial || [];
        meta.historial.push({ fecha: hoy(), monto: monto });
        guardar();
        renderMetas();
      });
      const borrar = el("button", { type: "button", className: "btn-borrar", textContent: "✕" });
      borrar.setAttribute("aria-label", "Quitar meta");
      borrar.addEventListener("click", function () {
        if (!confirm("¿Quitar la meta \"" + meta.nombre + "\"?")) return;
        datos.config.metas = datos.config.metas.filter(function (x) { return x !== meta; });
        guardar();
        renderMetas();
      });
      cont.append(el("div", { className: "meta-fila" + (pct >= 1 ? " cumplida" : "") }, [
        el("div", { className: "barra-texto" }, [
          el("strong", { textContent: (pct >= 1 ? "🎉 " : "🎯 ") + meta.nombre }),
          el("span", {}, [abonar, borrar])
        ]),
        el("div", { className: "barra-fondo" }, [el("div", { className: "barra barra-meta", style: "width:" + (pct * 100) + "%" })]),
        el("small", { textContent: dinero(meta.ahorrado) + " de " + dinero(meta.objetivo) + " · " + Math.round(pct * 100) + "%" +
          (pct >= 1 ? " · ¡Meta cumplida!" : " · faltan " + dinero(meta.objetivo - meta.ahorrado)) })
      ]));
    });
  }
  $("form-meta").addEventListener("submit", function (e) {
    e.preventDefault();
    const nombre = $("meta-nombre").value.trim();
    const objetivo = parseFloat($("meta-objetivo").value);
    if (!nombre || !(objetivo > 0)) return;
    datos.config.metas.push({ id: nuevoId(), nombre: nombre, objetivo: objetivo, ahorrado: 0, historial: [] });
    guardar();
    $("meta-nombre").value = "";
    $("meta-objetivo").value = "";
    renderMetas();
  });

  // Tu ánimo y tus hábitos (últimos 90 días)
  function renderInsights() {
    const ul = $("insights");
    ul.innerHTML = "";
    const fin = hoy();
    const fechas = [];
    for (let i = 0; i < 90; i++) fechas.push(sumarDias(fin, -i));
    // Los días enfermo no cuentan: bajan el ánimo por la enfermedad, no por los hábitos.
    const conAnimo = fechas.filter(function (f) { const d = getDia(f); return d.animo && !d.enfermo; });

    const factores = [
      { txt: "vas al gimnasio", f: function (d) { return !!d.gym; } },
      { txt: "escribes en tu diario", f: function (d) { return !!(d.diario || "").trim(); } },
      { txt: "duermes 7 horas o más", f: function (d) { const h = horasSueno(d); return h ? h >= 7 : null; } },
      { txt: "haces tu rutina de skincare de la mañana", f: function (d) { return !!d.skinAm; } },
      { txt: "haces tu rutina de skincare de la noche", f: function (d) { return !!d.skinPm; } },
      { txt: "trabajas más de 9 horas", f: function (d) { const h = horasTrabajadas(d); return h ? h > 9 : null; } },
      { txt: "escuchas 30 min o más de música", f: function (d, f) { return (datos.musica.porDia[f] || 0) >= 30 * 60000; } }
    ].concat(datos.config.habitos.map(function (h) {
      return { txt: "cumples \"" + h.nombre + "\"", f: function (d) { return !!d.habitos[h.id]; } };
    }));

    const resultados = [];
    factores.forEach(function (fac) {
      let sc = 0, nc = 0, ss = 0, ns = 0;
      conAnimo.forEach(function (f) {
        const d = getDia(f);
        const v = fac.f(d, f);
        if (v === null) return;
        if (v) { sc += d.animo; nc++; } else { ss += d.animo; ns++; }
      });
      if (nc < 3 || ns < 3) return;
      const con = sc / nc, sin = ss / ns;
      if (Math.abs(con - sin) >= 0.2) resultados.push({ txt: fac.txt, con: con, sin: sin, dif: con - sin });
    });
    resultados.sort(function (a, b) { return Math.abs(b.dif) - Math.abs(a.dif); });

    if (!resultados.length) {
      ul.append(el("li", { className: "hint", textContent: conAnimo.length < 14
        ? "Necesito más días con tu ánimo marcado (llevas " + conAnimo.length + " en los últimos 90). Sigue registrando y aquí aparecerán tus patrones."
        : "Todavía no hay diferencias claras entre tus hábitos y tu ánimo." }));
      return;
    }
    resultados.slice(0, 6).forEach(function (r) {
      ul.append(el("li", { className: r.dif > 0 ? "sube" : "baja" }, [
        el("span", { className: "insight-flecha", textContent: r.dif > 0 ? "⬆️" : "⬇️" }),
        el("span", { textContent: "Los días que " + r.txt + ", tu ánimo es " + Math.abs(r.dif).toFixed(1) +
          (r.dif > 0 ? " más alto" : " más bajo") + " (" + r.con.toFixed(1) + " vs " + r.sin.toFixed(1) + ")." })
      ]));
    });
    ul.append(el("li", { className: "hint", textContent: "Es una relación, no necesariamente la causa." }));
  }

  // Resumen del año
  let anioActual = Number(hoy().slice(0, 4));
  $("anio-anterior").addEventListener("click", function () { anioActual--; renderAnio(); });
  $("anio-siguiente").addEventListener("click", function () { anioActual++; renderAnio(); });

  function renderAnio() {
    const anio = String(anioActual);
    $("anio-titulo").textContent = "Resumen de " + anio;
    const cont = $("anio-resumen");
    cont.innerHTML = "";

    const fechas = Object.keys(datos.dias).filter(function (f) { return f.slice(0, 4) === anio; }).sort();
    const movs = datos.movimientos.filter(function (m) { return m.fecha.slice(0, 4) === anio; });
    const musicaMs = Object.keys(datos.musica.porDia).reduce(function (s, f) {
      return f.slice(0, 4) === anio ? s + datos.musica.porDia[f] : s;
    }, 0);
    if (!fechas.length && !movs.length && !musicaMs) {
      cont.append(el("p", { className: "hint", textContent: "Sin datos en " + anio + "." }));
      return;
    }

    let ing = 0, gas = 0;
    const porMes = {}, porCat = {};
    movs.forEach(function (m) {
      const k = m.fecha.slice(0, 7);
      porMes[k] = porMes[k] || { ing: 0, gas: 0 };
      if (m.tipo === "ingreso") { ing += m.monto; porMes[k].ing += m.monto; }
      else { gas += m.monto; porMes[k].gas += m.monto; porCat[m.categoria] = (porCat[m.categoria] || 0) + m.monto; }
    });
    const mejorMes = Object.keys(porMes).sort(function (a, b) {
      return (porMes[b].ing - porMes[b].gas) - (porMes[a].ing - porMes[a].gas);
    })[0];
    const topCat = Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; })[0];

    let gym = 0, horas = 0, palabras = 0, entrenos = 0, sumaSueno = 0, nSueno = 0;
    const animoMes = {};
    fechas.forEach(function (f) {
      const d = datos.dias[f];
      if (d.gym) gym++;
      horas += horasTrabajadas(d);
      palabras += contarPalabras(d.diario);
      if (entrenoTieneSeries(d.entreno)) entrenos++;
      const hs = horasSueno(d);
      if (hs) { sumaSueno += hs; nSueno++; }
      if (d.animo) {
        const k = f.slice(0, 7);
        animoMes[k] = animoMes[k] || [0, 0];
        animoMes[k][0] += d.animo; animoMes[k][1]++;
      }
    });
    const mejorAnimo = Object.keys(animoMes).filter(function (k) { return animoMes[k][1] >= 3; }).sort(function (a, b) {
      return animoMes[b][0] / animoMes[b][1] - animoMes[a][0] / animoMes[a][1];
    })[0];

    // Racha más larga de gym en el año
    let mejorRacha = 0, rachaAct = 0;
    for (let f = anio + "-01-01"; f <= anio + "-12-31"; f = sumarDias(f, 1)) {
      rachaAct = getDia(f).gym ? rachaAct + 1 : 0;
      if (rachaAct > mejorRacha) mejorRacha = rachaAct;
    }

    const conPeso = fechas.filter(function (f) { return datos.dias[f].peso; });
    const pesoIni = conPeso.length ? datos.dias[conPeso[0]].peso : null;
    const pesoFin = conPeso.length ? datos.dias[conPeso[conPeso.length - 1]].peso : null;

    const tiles = [
      ["Días registrados", fechas.length],
      ["Ingresos", dinero(ing), "positivo"],
      ["Gastos", dinero(gas), "negativo"],
      ["Te quedó", dinero(ing - gas), ing - gas < 0 ? "negativo" : "positivo"],
      ["Mejor mes", mejorMes ? nombreMes(mejorMes) : "—"],
      ["Más gastaste en", topCat || "—"],
      ["Días de gym", gym],
      ["Entrenos", entrenos],
      ["Racha de gym", mejorRacha ? mejorRacha + (mejorRacha === 1 ? " día" : " días") : "—"],
      ["Mes más feliz", mejorAnimo ? nombreMes(mejorAnimo) : "—"],
      ["Horas trabajo", formatoHoras(horas)],
      ["Sueño promedio", nSueno ? formatoHoras(sumaSueno / nSueno) : "—"],
      ["Palabras diario", palabras.toLocaleString("es-MX")],
      ["Fotos", fechas.filter(function (f) { return datos.dias[f].foto; }).length],
      ["Música", musicaMs ? "≈ " + formatoHoras(musicaMs / 3600000) : "—"],
      ["Peso", pesoIni ? Math.round(pesoIni * 10) / 10 + " → " + Math.round(pesoFin * 10) / 10 + " kg" : "—"]
    ];
    cont.append(el("div", { className: "totales" }, tiles.map(function (t) {
      return el("div", {}, [
        el("span", { className: "label", textContent: t[0] }),
        el("span", { className: "valor" + (t[2] ? " " + t[2] : ""), textContent: String(t[1]) })
      ]);
    })));

    const top = datos.musica.top[anio];
    if (top && Object.keys(top).length) {
      const canciones = Object.values(top).sort(function (a, b) { return b.c - a.c; }).slice(0, 5);
      cont.append(el("h3", { textContent: "Tus canciones más escuchadas" }));
      cont.append(el("ol", { className: "lista-canciones" }, canciones.map(function (c) {
        return el("li", {}, [el("strong", { textContent: c.n }), el("small", { textContent: c.a + " · " + c.c + (c.c === 1 ? " vez" : " veces") })]);
      })));
    } else if (spotConectado()) {
      cont.append(el("p", { className: "hint", textContent: "Tus canciones más escuchadas aparecerán aquí conforme uses la app con Spotify conectado." }));
    }
  }

  function contarCancion(anio, track) {
    if (!track || !track.id) return;
    const top = datos.musica.top[anio] || (datos.musica.top[anio] = {});
    const c = top[track.id] || (top[track.id] = {
      n: track.name, a: (track.artists || []).map(function (x) { return x.name; }).join(", "), c: 0, ms: 0
    });
    c.c++;
    c.ms += track.duration_ms || 0;
  }

  // ==================== AJUSTES: EXTRAS ====================
  function aplicarTema() {
    const t = datos.config.tema;
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
  }
  document.querySelectorAll('input[name="tema"]').forEach(function (r) {
    r.addEventListener("change", function () {
      datos.config.tema = r.value;
      guardar();
      aplicarTema();
    });
  });

  function zonaHoraria() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Mexico_City"; } catch (e) { return "America/Mexico_City"; }
  }

  function enlaceCalendario() {
    const hora = (datos.config.recordatorio.hora || "21:00").replace(":", "") + "00";
    const dia = hoy().replace(/-/g, "");
    const fin = (function () {
      const [h, m] = datos.config.recordatorio.hora.split(":").map(Number);
      const t = h * 60 + m + 10;
      return String(Math.floor(t / 60) % 24).padStart(2, "0") + String(t % 60).padStart(2, "0") + "00";
    })();
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: "🐻 Llenar Kuma Day",
      details: "¿Cómo estuvo tu día? Toma tu foto del día, marca tu ánimo, escribe en tu diario y revisa tus hábitos.",
      dates: dia + "T" + hora + "/" + dia + "T" + fin,
      recur: "RRULE:FREQ=DAILY",
      ctz: zonaHoraria()
    });
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  function archivoIcs() {
    const [h, m] = (datos.config.recordatorio.hora || "21:00").split(":");
    const dia = hoy().replace(/-/g, "");
    const lineas = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kuma Day//ES", "BEGIN:VEVENT",
      "UID:kuma-day-recordatorio@kuma-day",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
      "DTSTART;TZID=" + zonaHoraria() + ":" + dia + "T" + h + m + "00",
      "DURATION:PT10M", "RRULE:FREQ=DAILY",
      "SUMMARY:🐻 Llenar Kuma Day",
      "DESCRIPTION:¿Cómo estuvo tu día? Toma tu foto del día\\, marca tu ánimo\\, escribe en tu diario y revisa tus hábitos.",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Llenar Kuma Day", "TRIGGER:PT0M", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ];
    return lineas.join("\r\n");
  }

  $("recordatorio-hora").addEventListener("change", function (e) {
    if (!e.target.value) return;
    datos.config.recordatorio.hora = e.target.value;
    guardar();
    renderAjustesExtras();
  });
  $("recordatorio-app").addEventListener("change", function (e) {
    datos.config.recordatorio.app = e.target.checked;
    guardar();
  });
  $("recordatorio-foto").addEventListener("change", function (e) {
    datos.config.recordatorio.foto = e.target.checked;
    guardar();
  });
  $("recordatorio-ics").addEventListener("click", function () {
    descargar("kuma-day-recordatorio.ics", archivoIcs(), "text/calendar");
  });
  $("cfg-saldo-inicial").addEventListener("change", function (e) {
    const v = parseFloat(e.target.value);
    datos.config.saldoInicial = isNaN(v) ? 0 : Math.round(v * 100) / 100;
    // Si no eliges fecha, cuenta desde hoy: lo registrado antes ya va incluido en tu saldo inicial.
    if (datos.config.saldoInicial && !datos.config.saldoInicialFecha) {
      datos.config.saldoInicialFecha = hoy();
      $("cfg-saldo-fecha").value = hoy();
    }
    guardar();
  });
  $("cfg-saldo-fecha").addEventListener("change", function (e) {
    datos.config.saldoInicialFecha = e.target.value || "";
    guardar();
  });
  $("cfg-meta-peso").addEventListener("change", function (e) {
    const kg = parseFloat(e.target.value);
    datos.config.metaPeso = kg > 0 ? Math.round(kg * 10) / 10 : null;
    guardar();
  });

  function renderAjustesExtras() {
    const cfg = datos.config;
    renderCfgTarjetas();
    renderWallAjustes();
    document.querySelectorAll('input[name="tema"]').forEach(function (r) { r.checked = r.value === cfg.tema; });
    $("recordatorio-hora").value = cfg.recordatorio.hora || "";
    $("recordatorio-app").checked = !!cfg.recordatorio.app;
    $("recordatorio-foto").checked = cfg.recordatorio.foto !== false;
    renderEspacioFotos();
    $("recordatorio-google").href = enlaceCalendario();
    $("cfg-meta-peso").value = cfg.metaPeso || "";
    $("cfg-saldo-inicial").value = cfg.saldoInicial || "";
    $("cfg-saldo-fecha").value = cfg.saldoInicialFecha || "";

    const sel = $("fijo-categoria");
    const previa = sel.value;
    sel.innerHTML = "";
    cfg.catGasto.forEach(function (c) { sel.append(el("option", { value: c, textContent: c })); });
    if (cfg.catGasto.includes(previa)) sel.value = previa;

    renderListaEditable("cfg-fijos", cfg.fijos, function (f) {
      return f.nombre + " · " + dinero(f.monto) + " · día " + f.dia + " · " + f.categoria;
    }, function (f) {
      cfg.fijos = cfg.fijos.filter(function (x) { return x.id !== f.id; });
    });
  }

  $("form-fijo").addEventListener("submit", function (e) {
    e.preventDefault();
    const nombre = $("fijo-nombre").value.trim();
    const monto = parseFloat($("fijo-monto").value);
    const dia = parseInt($("fijo-dia").value, 10);
    if (!nombre || !(monto > 0) || !(dia >= 1 && dia <= 31)) return;
    // Empieza en la próxima vez que llegue ese día (si ya pasó este mes, desde el siguiente).
    const hoyD = textoAFecha(hoy());
    const desde = dia >= hoyD.getDate() ? hoy().slice(0, 7) : fechaATexto(new Date(hoyD.getFullYear(), hoyD.getMonth() + 1, 1)).slice(0, 7);
    datos.config.fijos.push({
      id: nuevoId(), nombre: nombre, monto: Math.round(monto * 100) / 100,
      categoria: $("fijo-categoria").value, dia: dia, desde: desde, aplicados: []
    });
    aplicarFijos();
    guardar();
    $("fijo-nombre").value = "";
    $("fijo-monto").value = "";
    $("fijo-dia").value = "";
    renderAjustes();
    alert("Listo. \"" + nombre + "\" se agregará solo cada mes el día " + dia + ".");
  });

  // Agrega los gastos fijos que ya tocaban y no se han agregado.
  function aplicarFijos() {
    const hoyTxt = hoy();
    const mesHoy = hoyTxt.slice(0, 7);
    const nuevos = [];
    datos.config.fijos.forEach(function (fijo) {
      fijo.aplicados = fijo.aplicados || [];
      let mes = fijo.desde || mesHoy;
      while (mes <= mesHoy) {
        const [a, m] = mes.split("-").map(Number);
        const ultimo = new Date(a, m, 0).getDate();
        const fecha = mes + "-" + String(Math.min(fijo.dia, ultimo)).padStart(2, "0");
        if (fecha <= hoyTxt && !fijo.aplicados.includes(mes)) {
          const mov = {
            id: nuevoId(), fecha: fecha, tipo: "gasto", monto: fijo.monto,
            categoria: fijo.categoria, nota: fijo.nombre + " (fijo)", fijo: fijo.id
          };
          datos.movimientos.push(mov);
          fijo.aplicados.push(mes);
          nuevos.push(mov);
        }
        mes = fechaATexto(new Date(a, m, 1)).slice(0, 7);
      }
    });
    if (nuevos.length) {
      guardar();
      fijosAgregados = fijosAgregados.concat(nuevos);
    }
  }

  // CSV de entrenamientos
  $("btn-csv-gym").addEventListener("click", function () {
    const filas = [["Fecha", "Día de rutina", "Ejercicio", "Serie", "Kg", "Reps"]];
    Object.keys(datos.dias).sort().forEach(function (f) {
      const ent = datos.dias[f].entreno;
      if (!ent) return;
      Object.keys(ent.ejercicios || {}).forEach(function (k) {
        const reg = ent.ejercicios[k];
        (reg.series || []).forEach(function (s, i) {
          if (s && s.reps) filas.push([f, ent.nombreDia || "", reg.nombre, i + 1, s.kg === null || s.kg === undefined ? "" : s.kg, s.reps]);
        });
      });
    });
    descargar("kuma-day-gym-" + hoy() + ".csv", armarCsv(filas), "text/csv");
  });

  // ==================== FOTO DEL DÍA ====================
  // Las fotos NO van en localStorage (se llenaría en días): viven en IndexedDB,
  // una por fecha: { fecha, img: Blob (máx. 1280 px), mini: Blob (miniatura 320 px) }.
  // En datos.dias[fecha].foto queda un "true" para rachas, resúmenes y Excel.
  let fotosDbPromesa = null;
  function fotosDb() {
    if (!fotosDbPromesa) {
      fotosDbPromesa = new Promise(function (resolver, fallar) {
        const r = indexedDB.open("kumaDayFotos", 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("fotos", { keyPath: "fecha" }); };
        r.onsuccess = function () { resolver(r.result); };
        r.onerror = function () { fotosDbPromesa = null; fallar(r.error); };
      });
    }
    return fotosDbPromesa;
  }
  function fotoTx(modo, accion) {
    return fotosDb().then(function (db) {
      return new Promise(function (resolver, fallar) {
        const tx = db.transaction("fotos", modo);
        const req = accion(tx.objectStore("fotos"));
        tx.oncomplete = function () { resolver(req ? req.result : undefined); };
        tx.onerror = function () { fallar(tx.error); };
        tx.onabort = function () { fallar(tx.error); };
      });
    });
  }
  const fotoGuardarDb = function (reg) { return fotoTx("readwrite", function (st) { return st.put(reg); }); };
  const fotoLeer = function (fecha) { return fotoTx("readonly", function (st) { return st.get(fecha); }); };
  const fotoBorrarDb = function (fecha) { return fotoTx("readwrite", function (st) { return st.delete(fecha); }); };
  const fotosEntre = function (desde, hasta) {
    return fotoTx("readonly", function (st) { return st.getAll(IDBKeyRange.bound(desde, hasta)); });
  };
  const fotosTodas = function () { return fotoTx("readonly", function (st) { return st.getAll(); }); };
  const fotosBorrarTodas = function () { return fotoTx("readwrite", function (st) { return st.clear(); }); };

  // Le pide al navegador que no borre los datos de la app cuando le falte espacio.
  function pedirAlmacenamientoPersistente() {
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    } catch (e) { /* no disponible */ }
  }

  // Reduce la foto para que no ocupe tanto (≈ 150-300 KB) y respeta la orientación.
  function cargarImagen(archivo) {
    if (window.createImageBitmap) {
      return createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(function () { return cargarImagenTag(archivo); });
    }
    return cargarImagenTag(archivo);
  }
  function cargarImagenTag(archivo) {
    return new Promise(function (resolver, fallar) {
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolver(img); };
      img.onerror = function () { URL.revokeObjectURL(url); fallar(new Error("No se pudo leer la imagen")); };
      img.src = url;
    });
  }
  function reducir(img, maximo, calidad) {
    const ancho = img.width, alto = img.height;
    const escala = Math.min(1, maximo / Math.max(ancho, alto));
    const c = document.createElement("canvas");
    c.width = Math.round(ancho * escala);
    c.height = Math.round(alto * escala);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise(function (resolver, fallar) {
      c.toBlob(function (b) { b ? resolver(b) : fallar(new Error("No se pudo comprimir")); }, "image/jpeg", calidad);
    });
  }

  function guardarFoto(fecha, archivo) {
    $("foto-dia").innerHTML = "";
    $("foto-dia").append(el("p", { className: "hint", textContent: "Guardando foto…" }));
    return cargarImagen(archivo).then(function (img) {
      return Promise.all([reducir(img, 1280, 0.82), reducir(img, 320, 0.7)]);
    }).then(function (blobs) {
      return fotoGuardarDb({ fecha: fecha, img: blobs[0], mini: blobs[1] });
    }).then(function () {
      setDia(fecha, { foto: true });
      pedirAlmacenamientoPersistente();
      if (fecha === fechaActual) renderFotoDia();
      renderAvisos();
    }).catch(function (e) {
      alert("No se pudo guardar la foto: " + e.message);
      renderFotoDia();
    });
  }

  ["foto-camara", "foto-galeria"].forEach(function (id) {
    $(id).addEventListener("change", function (e) {
      const archivo = e.target.files[0];
      e.target.value = "";
      if (archivo) guardarFoto(fechaActual, archivo);
    });
  });

  // URLs temporales de las imágenes: se liberan al volver a dibujar cada zona.
  const urlsZona = {};
  function urlDe(zona, blob) {
    const u = URL.createObjectURL(blob);
    (urlsZona[zona] = urlsZona[zona] || []).push(u);
    return u;
  }
  function liberarZona(zona) {
    (urlsZona[zona] || []).forEach(function (u) { URL.revokeObjectURL(u); });
    urlsZona[zona] = [];
  }

  function renderFotoDia() {
    const fecha = fechaActual;
    $("foto-racha").textContent = textoRacha(racha(fecha, function (d) { return d.foto; }));
    fotoLeer(fecha).then(function (reg) {
      if (fecha !== fechaActual) return;
      liberarZona("dia");
      const cont = $("foto-dia");
      cont.innerHTML = "";
      if (!reg) {
        cont.append(el("div", { className: "foto-vacia", textContent: fecha === hoy()
          ? "Todavía no tomas la foto de hoy. Una foto al día y en unos meses vas a poder ver cómo cambiaste."
          : "Sin foto este día." }));
        return;
      }
      const img = el("img", { className: "foto-grande", src: urlDe("dia", reg.img), alt: "Foto del " + fechaLarga(fecha) });
      img.addEventListener("click", function () { abrirVisor([fecha], 0); });
      const borrar = el("button", { type: "button", className: "btn-chip", textContent: "🗑️ Borrar foto" });
      borrar.addEventListener("click", function () {
        if (!confirm("¿Borrar la foto de este día?")) return;
        fotoBorrarDb(fecha).then(function () { setDia(fecha, { foto: false }); renderFotoDia(); renderAvisos(); });
      });
      cont.append(img, borrar);
    }).catch(function () {
      $("foto-dia").textContent = "Este navegador no permite guardar fotos.";
    });

    // Recuerdo: la foto de hace un mes o hace un año
    liberarZona("recuerdo");
    $("foto-recuerdo").innerHTML = "";
    [[12, "Hace un año"], [1, "Hace un mes"]].reduce(function (prom, par) {
      return prom.then(function (hallado) {
        if (hallado) return hallado;
        const f = mismaFechaAntes(fecha, par[0]);
        return fotoLeer(f).then(function (reg) { return reg ? { f: f, reg: reg, txt: par[1] } : null; });
      });
    }, Promise.resolve(null)).then(function (r) {
      if (!r || fecha !== fechaActual) return;
      const b = el("button", { type: "button", className: "recuerdo recuerdo-foto" }, [
        el("img", { src: urlDe("recuerdo", r.reg.mini), alt: "" }),
        el("strong", { textContent: "📅 " + r.txt + " (" + fechaCorta(r.f) + ")" })
      ]);
      b.addEventListener("click", function () { abrirVisor([r.f, fecha], 0); });
      $("foto-recuerdo").append(b);
    }).catch(function () {});
  }

  // Cuadrícula de miniaturas (Semana y Mes)
  function renderFotosRango(zona, contId, fechas, conVacios) {
    const cont = $(contId);
    fotosEntre(fechas[0], fechas[fechas.length - 1]).then(function (regs) {
      liberarZona(zona);
      cont.innerHTML = "";
      const porFecha = {};
      regs.forEach(function (r) { porFecha[r.fecha] = r; });
      const conFoto = fechas.filter(function (f) { return porFecha[f]; });
      if (!conFoto.length) {
        cont.append(el("p", { className: "hint", textContent: "Sin fotos todavía." }));
        return;
      }
      (conVacios ? fechas : conFoto).forEach(function (f) {
        const d = textoAFecha(f);
        const etiqueta = DIAS_SEMANA[(d.getDay() + 6) % 7] + " " + d.getDate();
        const reg = porFecha[f];
        const celda = el("button", { type: "button", className: "foto-celda" + (reg ? "" : " vacia") }, [
          reg ? el("img", { src: urlDe(zona, reg.mini), alt: "Foto del " + etiqueta }) : el("span", { textContent: "—" }),
          el("small", { textContent: etiqueta })
        ]);
        if (reg) celda.addEventListener("click", function () { abrirVisor(conFoto, conFoto.indexOf(f)); });
        cont.append(celda);
      });
    }).catch(function () {
      cont.innerHTML = "";
      cont.append(el("p", { className: "hint", textContent: "Este navegador no permite guardar fotos." }));
    });
  }

  // Visor de pantalla completa
  let visor = { fechas: [], i: 0, auto: null };
  function abrirVisor(fechas, i, automatico) {
    visor.fechas = fechas;
    visor.i = i;
    clearInterval(visor.auto);
    $("visor").hidden = false;
    mostrarFotoVisor();
    if (automatico) {
      visor.auto = setInterval(function () {
        if (visor.i >= visor.fechas.length - 1) { clearInterval(visor.auto); return; }
        visor.i++;
        mostrarFotoVisor();
      }, 900);
    }
  }
  function mostrarFotoVisor() {
    const f = visor.fechas[visor.i];
    $("visor-fecha").textContent = fechaLarga(f) + "  ·  " + (visor.i + 1) + " de " + visor.fechas.length;
    $("visor-anterior").disabled = visor.i === 0;
    $("visor-siguiente").disabled = visor.i === visor.fechas.length - 1;
    fotoLeer(f).then(function (reg) {
      if (visor.fechas[visor.i] !== f) return;
      liberarZona("visor");
      $("visor-img").src = reg ? urlDe("visor", reg.img) : "";
    });
  }
  function cerrarVisor() {
    clearInterval(visor.auto);
    $("visor").hidden = true;
    $("visor-img").removeAttribute("src");
    liberarZona("visor");
  }
  $("visor-cerrar").addEventListener("click", cerrarVisor);
  $("visor-anterior").addEventListener("click", function () { clearInterval(visor.auto); if (visor.i > 0) { visor.i--; mostrarFotoVisor(); } });
  $("visor-siguiente").addEventListener("click", function () { clearInterval(visor.auto); if (visor.i < visor.fechas.length - 1) { visor.i++; mostrarFotoVisor(); } });
  $("visor-abrir").addEventListener("click", function () {
    fechaActual = visor.fechas[visor.i];
    cerrarVisor();
    mostrarTab("hoy");
  });
  document.addEventListener("keydown", function (e) {
    if ($("visor").hidden) return;
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") $("visor-anterior").click();
    if (e.key === "ArrowRight") $("visor-siguiente").click();
  });
  $("fotos-secuencia").addEventListener("click", function () {
    const fechas = diasDelMes(mesActual).filter(function (f) { return getDia(f).foto; });
    if (!fechas.length) { alert("Este mes todavía no tiene fotos."); return; }
    abrirVisor(fechas, 0, true);
  });

  // Respaldo con fotos: el mismo JSON + las fotos en texto (base64).
  function blobATexto(blob) {
    return new Promise(function (resolver, fallar) {
      const r = new FileReader();
      r.onload = function () { resolver(r.result); };
      r.onerror = function () { fallar(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function textoABlob(dataUrl) {
    return fetch(dataUrl).then(function (r) { return r.blob(); });
  }
  $("btn-exportar-fotos").addEventListener("click", function () {
    const btn = $("btn-exportar-fotos");
    btn.disabled = true;
    btn.textContent = "Preparando respaldo…";
    fotosTodas().then(function (regs) {
      return Promise.all(regs.map(function (r) {
        return Promise.all([blobATexto(r.img), blobATexto(r.mini)]).then(function (t) {
          return { fecha: r.fecha, img: t[0], mini: t[1] };
        });
      }));
    }).then(function (fotos) {
      const copia = Object.assign({}, datos, { fotos: fotos });
      descargar("kuma-day-con-fotos-" + hoy() + ".json", JSON.stringify(copia), "application/json");
      localStorage.setItem(RESPALDO_KEY, hoy());
      renderAjustes();
    }).catch(function (e) {
      alert("No se pudo preparar el respaldo con fotos: " + e.message);
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = "Descargar respaldo con fotos";
    });
  });

  function restaurarFotos(fotos) {
    if (!Array.isArray(fotos) || !fotos.length) return Promise.resolve(0);
    return fotosBorrarTodas().then(function () {
      return Promise.all(fotos.map(function (f) {
        return Promise.all([textoABlob(f.img), textoABlob(f.mini || f.img)]).then(function (b) {
          return fotoGuardarDb({ fecha: f.fecha, img: b[0], mini: b[1] });
        });
      }));
    }).then(function () { return fotos.length; });
  }

  function renderEspacioFotos() {
    const n = Object.keys(datos.dias).filter(function (f) { return datos.dias[f].foto; }).length;
    let texto = n ? "Tienes " + n + (n === 1 ? " foto" : " fotos") + ". El respaldo normal no las incluye; usa \"con fotos\" para guardarlas también." : "";
    $("fotos-espacio").textContent = texto;
    if (n && navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) {
        if (e && e.usage) $("fotos-espacio").textContent = texto + " Espacio usado por la app: ≈ " + Math.round(e.usage / 1048576) + " MB.";
      }).catch(function () {});
    }
  }

  // Si las fotos y las marcas de los días no coinciden (por ejemplo, tras restaurar un respaldo sin fotos), se arreglan.
  function sincronizarMarcasFotos() {
    return fotosTodas().then(function (regs) {
      const conFoto = {};
      regs.forEach(function (r) { conFoto[r.fecha] = true; });
      let cambio = false;
      Object.keys(datos.dias).forEach(function (f) {
        if (datos.dias[f].foto && !conFoto[f]) { delete datos.dias[f].foto; cambio = true; }
      });
      Object.keys(conFoto).forEach(function (f) {
        if (!getDia(f).foto) { datos.dias[f] = Object.assign({ habitos: {} }, datos.dias[f], { foto: true }); cambio = true; }
      });
      if (cambio) guardar();
      return cambio;
    }).catch(function () { return false; });
  }

  // ==================== INICIO ====================
  // Si venimos de iniciar sesión en Spotify, primero termina la conexión y luego muestra la app.
  aplicarFijos();
  pedirAlmacenamientoPersistente();
  spotAlRegresar().finally(function () { mostrarTab("hoy"); });
  sincronizarMarcasFotos().then(function (cambio) { if (cambio && !$("tab-hoy").hidden) renderHoy(); });

  // El service worker permite instalar la app y usarla sin internet.
  // Solo funciona cuando la app se sirve desde https (GitHub Pages), no abriendo el archivo directo.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    // Cuando llega una versión nueva de la app, se recarga sola una vez para mostrarla.
    const habiaVersion = !!navigator.serviceWorker.controller;
    let recargando = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!habiaVersion || recargando) return;
      recargando = true;
      location.reload();
    });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      // Al volver a la app, revisa si hay versión nueva.
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") reg.update().catch(function () {});
      });
    });
  }
})();
