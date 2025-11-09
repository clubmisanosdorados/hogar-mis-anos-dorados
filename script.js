// --- CONFIGURACIÓN CENTRALIZADA ---
const WHATSAPP_NUMBER = '573113234514'; 
const WHATSAPP_LINK_TEXT = 'Hola, estoy interesado(a) en los servicios de Club Geriátrico Mis Años Dorados.';
// URL de Formspree actualizada a la correcta: xpwoglrd
const FORMSPREE_URL = 'https://formspree.io/f/xpwoglrd'; 
const CONTACT_EMAIL = 'clubgeriatricomad1.2@gmail.com'; 
// ----------------------------------

// Variables globales
let currentLang = 'es';
let translations = {};
let itiInstance = null; // Instancia de intlTelInput

// --- FUNCIONES DE IDIOMA ---

/**
 * Obtiene el idioma actual del almacenamiento local o usa 'es' por defecto.
 */
function getCurrentLang() {
    // Si no hay idioma guardado, revisa si el navegador es inglés y usa 'en'
    let defaultLang = 'es';
    if (!localStorage.getItem('lang')) {
        const browserLang = navigator.language.substring(0, 2);
        if (browserLang === 'en') {
            defaultLang = 'en';
        }
    }
    return localStorage.getItem('lang') || defaultLang;
}

/**
 * Cambia la interfaz de usuario al idioma seleccionado.
 * @param {string} lang - El idioma a cargar ('es' o 'en').
 */
function loadLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('lang', lang);

    // Actualiza la clase activa en los botones de idioma
    $('.lang-btn').removeClass('active');
    $(`.lang-btn[data-lang="${lang}"]`).addClass('active');

    // Carga el archivo JSON
    $.getJSON(`lang/${lang}.json`, function(data) {
        translations = data;
        
        // 1. Itera y actualiza TEXTOS, PLACEHOLDERS y ATRIBUTOS.
        $('[data-lang-key]').each(function() {
            const $el = $(this);
            const key = $el.data('lang-key');
            if (translations[key]) {
                // Actualiza el texto si no es un input/textarea (o es el botón)
                if (!$el.is('input') && !$el.is('textarea') || $el.is('button')) {
                    $el.text(translations[key]);
                }
                
                // Actualiza el placeholder si la clave termina en _ph
                if (($el.is('input') || $el.is('textarea')) && key.endsWith('_ph')) {
                    $el.attr('placeholder', translations[key]);
                }
            }
        });
        
        // 2. Actualiza el mensaje de éxito del formulario
        const successKey = 'form_success_message';
        if (translations[successKey]) {
             $('#contactForm').data('success-message', translations[successKey]);
        }
        
        // 3. Actualiza el atributo lang del HTML
        $('html').attr('lang', lang);

    }).fail(function() {
        console.error(`Error al cargar el archivo de idioma: lang/${lang}.json`);
    });
}

// CORRECCIÓN CRÍTICA: La función de carga de idioma se llama aquí para asegurar la carga inicial.
loadLanguage(getCurrentLang()); 


$(document).ready(function() {
    
    // === 1. LISTENERS DE IDIOMA ===
    
    // Listener para los botones de idioma
    $('.lang-btn').on('click', function(e) {
        e.preventDefault();
        const newLang = $(this).data('lang');
        if (newLang !== currentLang) {
             loadLanguage(newLang); // **ESTO SOLUCIONA EL PROBLEMA DE CAMBIO**
        }
        // CORRECCIÓN UX MÓVIL: CERRAR MENÚ TRAS CAMBIAR DE IDIOMA
        $('#navbarResponsive').collapse('hide');
    });

    // === 2. CONFIGURACIÓN DEL WHATSAPP Y LOGO/NAV ===
    
    const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_LINK_TEXT)}`;

    // Enlace flotante y enlaces del footer/contacto
    $('.whatsapp-float').attr('href', whatsappLink);
    $('.whatsapp-link').attr('href', whatsappLink);

    
    
    // Enlace del logo principal y del footer al inicio
    $('.logo-link').on('click', function(e) {
        e.preventDefault();
        const target = $(this).attr('href');
        $('html, body').animate({ scrollTop: $(target).offset().top - $('#mainNav').outerHeight() }, '300');
    });

    // CORRECCIÓN UX: CERRAR MENÚ HAMBURGUESA AL CLICKEAR UN ENLACE (SOLO EN MÓVIL)
    $('#navbarResponsive .nav-link').not('.lang-btn').on('click', function() {
        // Usa el método de Bootstrap para colapsar el menú.
        $('#navbarResponsive').collapse('hide');
    });

    // === 3. INICIALIZACIÓN DE intl-tel-input (UX del Teléfono) ===
const input = document.querySelector("#whatsapp-phone-input");
if (input) {
  // Inicializa la librería
  itiInstance = intlTelInput(input, {
    initialCountry: "co",
    separateDialCode: true,
    preferredCountries: ["co", "es", "us"],
    utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.13/js/utils.js",
  });

  // Aplicar estilos de Bootstrap y ancho completo al input generado
  $(input).addClass("form-control");
  $(input).closest(".iti").addClass("w-100");
}

// === 4. MANEJO DEL FORMULARIO AJAX (Corregido el feedback de éxito/error) ===
$("#contactForm").attr("action", FORMSPREE_URL);

$("#contactForm").submit(function (e) {
  e.preventDefault();
  const $form = $(this);
  const $submitBtn = $form.find('button[type="submit"]');
  const $responseContainer = $form.find(".form-response-container");
  const $responseMessage = $responseContainer.find(".form-response-message");
  const originalBtnText = $submitBtn.text();
  const formData = new FormData(this);

  // Limpia y oculta mensajes anteriores
  $responseMessage
    .removeClass("text-success text-danger animated shake fadeInUp fadeOutUp show")
    .empty();

  // 4a. Validación y adición del número de teléfono formateado
  if (itiInstance) {
    const phoneVal = input ? $(input).val().trim() : "";
    if (phoneVal !== "" && !itiInstance.isValidNumber()) {
      // Usa la clave de idioma si existe; si no, fallback simple
      const validationMsg =
        (typeof translations !== "undefined" && translations["form_phone_validation_error"]) ||
        (currentLang === "en"
          ? "Please enter a valid Phone/WhatsApp number."
          : "Por favor, ingrese un número de Teléfono/WhatsApp válido.");

      // Muestra el mensaje de error
      $responseMessage.text(validationMsg).addClass("text-danger animated shake show");

      // Oculta el mensaje después de 4 segundos
      setTimeout(() => {
        $responseMessage.removeClass("show shake").addClass("fadeOutUp");
        setTimeout(() => {
          $responseMessage.empty().removeClass("fadeOutUp");
        }, 1000);
      }, 4000);
      return; // Detiene el envío
    } else if (itiInstance.isValidNumber()) {
      // Si es válido, adjuntamos el número en formato internacional (E.164)
      const fullNumber = itiInstance.getNumber(intlTelInput.utils.numberFormat.E164);
      formData.append("Teléfono_Completo_E164", fullNumber);

      // También agregamos el nombre del país para contexto (UX)
      const countryData = itiInstance.getSelectedCountryData();
      formData.append("País_Teléfono", countryData.name);
    }
  }

  // 4b. Proceso de envío AJAX
  const sendingTxt = currentLang === "en" ? "Sending..." : "Enviando...";
  $submitBtn.prop("disabled", true).text(sendingTxt);

  $.ajax({
    url: FORMSPREE_URL,
    method: "POST",
    data: formData,
    dataType: "json",
    processData: false,
    contentType: false,
    headers: { Accept: "application/json" }, // robustez con Formspree
    success: function (data) {
      // Mensaje de éxito (data-lang o fallback)
      const successMsg =
        $form.data("success-message") ||
        (currentLang === "en"
          ? "Thanks! We received your message and will contact you soon."
          : "¡Gracias! Hemos recibido tu mensaje y te contactaremos pronto.");

      // Muestra el mensaje de éxito
      $responseMessage.text(successMsg).addClass("text-success animated fadeInUp show");

      // Limpia el formulario y el campo de teléfono
      $form[0].reset();
      if (itiInstance) {
        itiInstance.setNumber(""); // Resetea a la bandera inicial y número vacío
      }

      // Restaura el botón y oculta el mensaje
      setTimeout(() => {
        $submitBtn.prop("disabled", false).text(originalBtnText);
        $responseMessage.removeClass("show fadeInUp").addClass("fadeOutUp");
        setTimeout(() => {
          $responseMessage.empty().removeClass("fadeOutUp");
        }, 1000);
      }, 4000);
    },
    error: function (err) {
      // Mensaje de error (fallback)
      const errorMsg =
        currentLang === "en"
          ? "Error! There was a problem sending the message. Please try again later."
          : "¡Error! Hubo un problema al enviar el mensaje. Intente más tarde.";

      // Muestra el mensaje de error
      $responseMessage.text(errorMsg).addClass("text-danger animated shake show");
      $submitBtn.prop("disabled", false).text(originalBtnText);

      // Oculta el mensaje de error después de 4 segundos
      setTimeout(() => {
        $responseMessage.removeClass("show shake").addClass("fadeOutUp");
        setTimeout(() => {
          $responseMessage.empty().removeClass("fadeOutUp");
        }, 1000);
      }, 4000);
    },
  });
});

    
    // === 5. ANIMACIONES AL HACER SCROLL (slide-up) ===
    const elements = $('.slide-up');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                $(entry.target).css('visibility', 'visible').addClass('animate__fadeInUp');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    elements.each(function() {
        observer.observe(this);
    });
    
    // === 6. SLIDERS (Carruseles) ===
    $('.galeria-slider').slick({
        infinite: true,
        slidesToShow: 4,
        slidesToScroll: 1,
        autoplay: true,
        autoplaySpeed: 3000,
        responsive: [
            { breakpoint: 992, settings: { slidesToShow: 3 } },
            { breakpoint: 768, settings: { slidesToShow: 2 } },
            { breakpoint: 576, settings: { slidesToShow: 1 } }
        ]
    });
    
    $('.testimonios-slider').slick({
        infinite: true,
        slidesToShow: 1,
        slidesToScroll: 1,
        autoplay: true,
        autoplaySpeed: 5000,
        dots: true,
        arrows: true
    });
    
    // === 7. SCROLL TO TOP BUTTON ===
    const scrollToTopBtn = $('#scrollToTopBtn');
    
    $(window).scroll(function() {
        if ($(this).scrollTop() > 300) {
            scrollToTopBtn.addClass('show');
        } else {
            scrollToTopBtn.removeClass('show');
        }
    });

    scrollToTopBtn.on('click', function(e) {
        e.preventDefault();
        $('html, body').animate({scrollTop: 0}, '300');
    });
    
    // === 8. CONFIGURACIÓN LIGHTBOX (Galería - Asegurar el efecto de zoom) ===
    lightbox.option({
      'resizeDuration': 200,
      'wrapAround': true,
      'fitImagesInViewport': true,
      'disableScrolling': true,
      'albumLabel': currentLang === 'es' ? 'Imagen %1 de %2' : 'Image %1 of %2' // Traducción de la etiqueta del álbum
    });

});