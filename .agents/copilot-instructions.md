# Proyecto
- App Ionic con Angular. Respeta las versiones de package.json.
- Usa componentes ion-* antes de crear propios.
- Importa desde @ionic/angular/standalone.
- Colores en src/theme/variables.scss con variables --ion-*.
- Diseña para iOS y Android, con modo oscuro y safe areas.
- Si una guía de Angular choca con Ionic (navegación, componentes), sigue la forma de Ionic.
- Antes de crear o cambiar cualquier interfaz, lee la skill frontend-design.
- La aplicacion debe de ser responsive tanto para telefonos, como para tablets y portatiles


# PWA
- La app se entrega como PWA: usa APIs web y no dependas de plugins nativos sin alternativa web.
- Usa el service worker de Angular (ngsw-config.json), no crees uno manual.
- Muestra un aviso cuando no haya conexión y cuando exista una versión nueva.
- Diseña responsive: móvil primero, pero que se vea bien en escritorio.
- Usa carga diferida en las rutas para que abra rápido.
- Mantén actualizados el nombre, los iconos y el color del tema en el manifest.

## Pantallas y componentes
- Todas las pantallas deben permitir desplazamiento vertical y horizontal cuando el contenido lo necesite. Usa `overflow-y: auto` en contenedores largos y `overflow-x: auto` para controles o tablas que excedan el ancho disponible; evita `overflow: hidden` en contenedores de página.
- Los modales, paneles laterales y listas con contenido largo deben usar `max-height`, `overflow-y: auto`, `overscroll-behavior: contain` y tamaño seguro para móviles.
- Separa comportamientos independientes: el catálogo de cortes debe tener su propio componente, la lógica de disponibilidad y creación o edición de reservas debe vivir en otro componente, y las reservas por sucursal deben tener su propio componente.