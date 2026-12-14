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

  // Lugar.
  lugarNombre: "Aldea de San Esteban",
  direccion: "Calle Real",
  // Opcional: pega aquí un enlace de Google Maps concreto. Si lo dejas vacío,
  // se busca la dirección de arriba.
  mapaUrl: "",
  mostrarMapaIncrustado: true,

  comoLlegar: {
    aparcamiento: "Es un pueblo, así que no hay problema: se aparca sin dificultad en la calle.",
    consejos: [
      "Si venís varios desde la misma ciudad, compartid coche: el camino se hace más corto con compañía.",
      "Busca la puerta redonda… o, en su defecto, el timbre con globos.",
      "Si te pierdes, llama al anfitrión antes de pedir ayuda a las águilas.",
    ],
  },

  // Contacto y firma.
  anfitrion: "Sergio y Angela",
  contactos: [
    { nombre: "Sergio", telefono: "655 200 841" },
    { nombre: "Angela", telefono: "606 836 959" },
  ],
  email: "",

};
