var year = new Date().getFullYear(); 
var festivos = [];   
var puentes = [];
var estacion = "";   
var region = "all";  
var mesAbierto = 0; 

/* PEDIMOS DATOS A LA API */
function cargarPagina() {
    mostrarCarga();

    fetch(API + "/PublicHolidays/" + year + "/" + codigoPais)
    .then(function(response) {
        return response.json();
    })

    .then(function(data) {
        console.log(data); 
        festivos = data;
        // Pedimos los findes largos
        return fetch(API + "/LongWeekend/" + year + "/" + codigoPais);
    })

    .then(function(response) {
        return response.json();
    })

    .then(function(data) {
        console.log(data); 
        puentes = data;

        pintarCabecera();
        pintarMeses();
        pintarFunFacts();
        ocultarCarga();
    })
    
    .catch(function() {
        mostrarError("#months", "We couldn't load the holidays for " + nombrePais + ". Check your connection and try again.");
        ocultarCarga();
    });
}

cargarPagina();

/* HEADER PAÍS ELEGIDO */
function pintarCabecera() {
    $("#country-name").text(nombrePais);
    $("#country-flag").attr("src", bandera(codigoPais, 80));
    $("#year-label").text(year);
    $("#facts-year").text(year);
}

function festivosFiltrados() {
    var lista = [];

    for (var i = 0; i < festivos.length; i++) {
        var festivo = festivos[i];

        if (region === "national" && festivo.global === false) {
            continue; 
        }
        if (region === "regional" && festivo.global === true) {
            continue;
        }
        lista.push(festivo);
    }
    return lista;
}

// Esto busca dentro de una lista de festivos, los que caen en un mes concreto
function festivosDelMes(lista, mes) {
    var resultado = [];
    for (var i = 0; i < lista.length; i++) {
        if (mesDe(lista[i].date) === mes) {
            resultado.push(lista[i]);
        }
    }
    return resultado;
}

/* CALENDARIO 12 MESES */
function pintarMeses() {
    var lista = festivosFiltrados();
    $("#months").empty();

    for (var mes = 0; mes < 12; mes++) {
        var cuantos = festivosDelMes(lista, mes).length;

        // Si el mes no tiene festivos, el número sale en gris
        var claseNumero = "month-count";
        if (cuantos === 0) {
            claseNumero = "month-count zero";
        }

        $("#months").append(
            '<button type="button" class="month" data-mes="' + mes + '">' +
                '<span class="' + claseNumero + '">' + cuantos + '</span>' +
                '<span class="month-name">' + MESES_CORTOS[mes] + '</span>' +
            '</button>'
        );
    }

    filtrarEstacion();
}

/* FILTROS */
// Meses 0 = enero ... 11 = diciembre
var ESTACIONES = {
    winter: [11, 0, 1],
    spring: [2, 3, 4],
    summer: [5, 6, 7],
    fall: [8, 9, 10]
};

$(".pill").on("click", function() {
    var elegida = $(this).data("season");

    if (estacion === elegida) {
        estacion = "";
    } else {
        estacion = elegida;
    }

    $(".pill").attr("aria-pressed", "false");
    if (estacion !== "") {
        $(this).attr("aria-pressed", "true");
    }

    filtrarEstacion();
});

// Los meses que no son de la estación elegida son desactivados
function filtrarEstacion() {
    $(".month").each(function() {
        var mes = $(this).data("mes");

        if (estacion === "" || ESTACIONES[estacion].includes(mes)) {
            $(this).removeClass("is-dimmed");
        } else {
            $(this).addClass("is-dimmed");
        }
    });
}

$("#region-filter").on("change", function() {
    region = $(this).val();
    pintarMeses();
});

/* MODAL CALENDARIO */
$("#months").on("click", ".month", function() {
    mesAbierto = $(this).data("mes");
    pintarCalendario();
    abrirModal("#month-modal");
});

function fechaTexto(year, mes, dia) {
    var textoMes = mes + 1;
    if (textoMes < 10) {
        textoMes = "0" + textoMes;
    }
    var textoDia = dia;
    if (dia < 10) {
        textoDia = "0" + dia;
    }
    return year + "-" + textoMes + "-" + textoDia;
}

function pintarCalendario() {
    var lista = festivosFiltrados();
    var delMes = festivosDelMes(lista, mesAbierto);

    // Guarda las fechas de los festivos y puentes
    var fechasFestivos = [];
    for (var i = 0; i < lista.length; i++) {
        fechasFestivos.push(lista[i].date);
    }

    // Reune los días que son puente para poder pintarlos de azul clarito
    var fechasPuentes = [];
    for (var j = 0; j < puentes.length; j++) {
        var diasPuente = puentes[j].bridgeDays || [];
        for (var k = 0; k < diasPuente.length; k++) {
            fechasPuentes.push(diasPuente[k]);
        }
    }

    var hoy = new Date();
    var fechaHoy = fechaTexto(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

    $("#month-title").text(MESES[mesAbierto] + " " + year);
    $("#cal-grid").empty();

    // Días de la semana
    var letras = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
    for (var l = 0; l < letras.length; l++) {
        $("#cal-grid").append('<div class="cal-dow">' + letras[l] + '</div>');
    }

    // Casillas vacías si 1 empieza en otro día que no es lunes (0 = domingo)
    var primerDia = new Date(year, mesAbierto, 1).getDay(); 
    var huecos = primerDia - 1;
    if (huecos < 0) {
        huecos = 6; 
    }
    for (var h = 0; h < huecos; h++) {
        $("#cal-grid").append('<div class="cal-day other-month"></div>');
    }

    // Días del mes
    var diasDelMes = new Date(year, mesAbierto + 1, 0).getDate();

    for (var dia = 1; dia <= diasDelMes; dia++) {
        var fecha = fechaTexto(year, mesAbierto, dia);
        var clase = "cal-day";

        if (fecha === fechaHoy) {
            clase = "cal-day today";
        } else if (fechasFestivos.includes(fecha)) {
            clase = "cal-day holiday";
        } else if (fechasPuentes.includes(fecha)) {
            clase = "cal-day bridge";
        }

        $("#cal-grid").append('<div class="' + clase + '">' + dia + '</div>');
    }

    $("#month-holidays").empty();

    if (delMes.length === 0) {
        $("#month-holidays").append('<li class="empty">No holidays this month with the current filters.</li>');
    }

    for (var f = 0; f < delMes.length; f++) {
        var donde = "Only in some regions";
        if (delMes[f].global) {
            donde = "Whole country";
        }
        $("#month-holidays").append(
            '<li><b>' + delMes[f].name + '</b>' +
            '<span>' + fechaBonita(delMes[f].date) + ' · ' + delMes[f].localName + ' · ' + donde + '</span></li>'
        );
    }
}

$(".cal-prev").on("click", function() {
    mesAbierto = mesAbierto - 1;

    if (mesAbierto < 0) {
        mesAbierto = 11;
        year = year - 1;
        cargarOtroyear();
    } else {
        pintarCalendario();
    }
});

$(".cal-next").on("click", function() {
    mesAbierto = mesAbierto + 1;

    if (mesAbierto > 11) {
        mesAbierto = 0;
        year = year + 1;
        cargarOtroyear();
    } else {
        pintarCalendario();
    }
});

function cargarOtroyear() {
    $("#month-title").text(MESES[mesAbierto] + " " + year);
    $("#cal-grid").html(PUNTOS_CARGA);
    $("#month-holidays").empty();

    fetch(API + "/PublicHolidays/" + year + "/" + codigoPais)
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        festivos = data;
        return fetch(API + "/LongWeekend/" + year + "/" + codigoPais);
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        puentes = data;

        pintarCabecera();
        pintarMeses();
        pintarFunFacts();
        pintarCalendario();
    })
    .catch(function() {
        mostrarError("#cal-grid", "We couldn't load the holidays for " + year + ".");
    });
}


/* FUN FACTS CON LA API */
function pintarFunFacts() {
    var datos = [];

    var nacionales = [];
    for (var i = 0; i < festivos.length; i++) {
        if (festivos[i].global) {
            nacionales.push(festivos[i]);
        }
    }
    var regionales = festivos.length - nacionales.length;

    // Dato 1: cuántos festivos hay
    var texto1 = "All of them are celebrated in the whole country.";
    if (regionales > 0) {
        texto1 = "Plus " + regionales + " more that are only celebrated in some regions.";
    }
    datos.push({
        titulo: nombrePais + " has " + nacionales.length + " national holidays in " + year,
        texto: texto1
    });

    // Dato 2: el próximo festivo (el primero al que le quedan 0 días o más)
    var proximo = null;
    for (var j = 0; j < nacionales.length; j++) {
        if (diasQueFaltan(nacionales[j].date) >= 0) {
            proximo = nacionales[j];
            break; 
        }
    }

    if (proximo !== null) {
        datos.push({
            titulo: "Next holiday: " + proximo.name + " (" + textoDiasQueFaltan(proximo.date).toLowerCase() + ")",
            texto: fechaBonita(proximo.date) + ". Locally it's called \"" + proximo.localName + "\"."
        });
    } else {
        datos.push({
            titulo: "All the national holidays of " + year + " have passed",
            texto: "Use the arrows in the calendar to look at next year."
        });
    }

    // Dato 3: festivos que caen en fin de semana (0 = domingo, 6 = sábado)
    var enFinde = [];
    for (var k = 0; k < nacionales.length; k++) {
        var diaSemana = convertirFecha(nacionales[k].date).getDay();
        if (diaSemana === 0 || diaSemana === 6) {
            enFinde.push(nacionales[k].name + " (" + fechaBonita(nacionales[k].date) + ")");
        }
    }

    var texto3 = "Lucky year: every national holiday is on a weekday.";
    if (enFinde.length > 0) {
        texto3 = enFinde.join(", ") + ".";
    }
    datos.push({
        titulo: enFinde.length + " national holidays fall on a weekend",
        texto: texto3
    });

    // Dato 4: el mes con más festivos nacionales
    var mesMasFestivos = 0;
    for (var mes = 1; mes < 12; mes++) {
        if (festivosDelMes(nacionales, mes).length > festivosDelMes(nacionales, mesMasFestivos).length) {
            mesMasFestivos = mes;
        }
    }

    var festivosDeEseMes = festivosDelMes(nacionales, mesMasFestivos);
    var nombres = [];
    for (var n = 0; n < festivosDeEseMes.length; n++) {
        nombres.push(festivosDeEseMes[n].name);
    }

    if (nombres.length > 0) {
        datos.push({
            titulo: "The busiest month is " + MESES[mesMasFestivos],
            texto: nombres.length + " national holidays: " + nombres.join(", ") + "."
        });
    }

    // Dato 5: el puente más largo
    if (puentes.length > 0) {
        var masLargo = puentes[0];
        for (var p = 1; p < puentes.length; p++) {
            if (puentes[p].dayCount > masLargo.dayCount) {
                masLargo = puentes[p];
            }
        }

        datos.push({
            titulo: "There are " + puentes.length + " long weekends in " + year,
            texto: "The longest one is " + masLargo.dayCount + " days, from " +
                fechaBonita(masLargo.startDate) + " to " + fechaBonita(masLargo.endDate) + "."
        });
    }

    pintarAcordeon(datos);
}

function pintarAcordeon(datos) {
    $("#fun-facts .acordeon__item, #fun-facts .acordeon__item2").remove();

    for (var i = 0; i < datos.length; i++) {
        var clase = "acordeon__item";
        if (i === 0) {
            clase = "acordeon__item2";
        }

        $("#fun-facts").append(
            '<div class="' + clase + '" data-aos="fade-up">' +
                '<button type="button" class="acordeon__titulo">' +
                    datos[i].titulo +
                    '<span class="acordeon__icono">' +
                        '<i data-feather="plus-square" class="icono-cerrado"></i>' +
                        '<i data-feather="minus-square" class="icono-abierto"></i>' +
                    '</span>' +
                '</button>' +
                '<div class="acordeon__contenido"><p>' + datos[i].texto + '</p></div>' +
            '</div>'
        );
    }

    // Primer acordeón abierto
    $("#fun-facts .acordeon__item2 .acordeon__contenido").show();

    feather.replace();
    AOS.refresh();
}

// ACORDEÓN CON JQUERY
$("#fun-facts").on("click", ".acordeon__titulo", function() {
    var tarjeta = $(this).parent();
    var estabaAbierta = tarjeta.hasClass("acordeon__item2");

    var abierta = $("#fun-facts .acordeon__item2");
    abierta.find(".acordeon__contenido").slideUp();
    abierta.removeClass("acordeon__item2").addClass("acordeon__item");

    if (estabaAbierta === false) {
        tarjeta.removeClass("acordeon__item").addClass("acordeon__item2");
        tarjeta.find(".acordeon__contenido").slideDown();
    }
});
