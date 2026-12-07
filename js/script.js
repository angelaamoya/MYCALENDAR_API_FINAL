
$(".menu-btn").on("click" , function(){
    $(".menu").slideToggle();
    $(this).toggleClass("abierto");
})

$(".acordeon__titulo").on("click" , function(){

    var contenido = ($(this).next());
    $(".acordeon__contenido").not(contenido).slideUp();
    $(".acordeon_titulo").not(this).removeClass("abierto");




    contenido.slideToggle();
    $(this).toggleClass("abierto");
})

