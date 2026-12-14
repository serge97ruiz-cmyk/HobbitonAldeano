/* =====================================================================
   CONFIGURACIÓN DE LA FIESTA
   Cambia aquí los datos. Es el único archivo que necesitas tocar.
   (El título y la descripción de la vista previa de WhatsApp están en
   la cabecera <head> de index.html, por si cambias el nombre.)
   ===================================================================== */
window.FIESTA = {
  nombre: "Segundo desayuno en la Comarca",
  antetitulo: "Estás invitado a un",

  // Fecha y hora de inicio, en formato AAAA-MM-DDTHH:MM (hora de España).
  fecha: "2027-05-08T11:00", // provisional: 8 de mayo a las 11:00
  zonaHoraria: "Europe/Madrid",
  duracionHoras: 6, // para el botón "Añadir al calendario"

  // Lugar. TODO: pon el sitio y la dirección reales.
  lugarNombre: "Bolsón Cerrado",
  direccion: "Calle Ejemplo 12, 28000 Madrid",
  // Opcional: pega aquí un enlace de Google Maps concreto. Si lo dejas vacío,
  // se busca la dirección de arriba.
  mapaUrl: "",
  mostrarMapaIncrustado: true,

  comoLlegar: {
    aparcamiento: "Hay sitio para aparcar en la calle y un aparcamiento público a cinco minutos a pie.",
    consejos: [
      "Si vienes en transporte público, la parada más cercana está a diez minutos.",
      "Busca la puerta redonda… o, en su defecto, el timbre con globos.",
      "Si te pierdes, llama al anfitrión antes de pedir ayuda a las águilas.",
    ],
  },

  // Contacto y firma. TODO: pon tus datos reales.
  anfitrion: "Tu anfitrión",
  telefono: "600 000 000",
  email: "",

  // Base de datos (Supabase). Mira el README para obtener estos valores.
  // Si los dejas vacíos, la web funciona en "modo de prueba": las respuestas
  // se guardan solo en el navegador de quien las envía (útil para probar).
  supabase: {
    url: "",      // p. ej. "https://abcdefghijkl.supabase.co"
    anonKey: "",  // la clave "anon" / "publishable" (es pública, no pasa nada)
  },
};
