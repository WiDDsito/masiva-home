# Guía del frontend

Desde esta carpeta, ejecuta `npm ci` para instalar las dependencias y `npm run dev` para iniciar Vite. El [README principal](../README.md) explica la compilación y la integración con WordPress.

Para cambios en el catálogo o el pago, consulta el [flujo de compra](../plan/arquitectura-y-compra.md) y las [actualizaciones recientes](../docs/actualizaciones.md).

## Catálogo y navegación

- `#catalogo` abre todos los productos. `#catalogo?grupo=almacenaje` abre las tarjetas de subcategorías con los conteos de WooCommerce. El enlace «Ver todos los productos» abre la grilla del grupo y permite ordenarla.
- `#catalogo?grupo=mesas-y-sillas&categoria=mesas-de-centro` abre los productos de una subcategoría. Los enlaces existentes como `#catalogo?categoria=mesas-de-centro&q=fabela` siguen funcionando y el catálogo deduce el grupo.
- La búsqueda desde un grupo muestra resultados dentro de ese grupo. Al limpiarla se recupera la vista anterior. La ruta de navegación, el selector y el historial del navegador siguen el filtro activo.
- Las tarjetas usan las fotos del producto padre y consultan el precio y la imagen de una variante al completar una selección. La respuesta se guarda en memoria y «Ver producto» abre la ficha con la variante preseleccionada.

## Showroom y portada

- `#showroom` es la sección de entrada. `#recorrido-3d` monta el recorrido a pantalla completa y carga el módulo 3D bajo demanda. La entrada y el regreso por enlace o Escape posicionan la vista de inmediato.
- El recorrido conecta sala, comedor, dormitorio y baño mediante ocho puntos. Permite girar con el ratón o el dedo y ajustar el zoom con la rueda o un pellizco. Los muebles seleccionables abren su búsqueda en el catálogo. Los controles accesibles y la salida están fuera del lienzo. Si WebGL falla, se ofrecen enlaces al catálogo.
- En escritorio, la sección Tienda se ajusta al alto disponible bajo la cabecera para que las tarjetas destacadas, el acceso al catálogo y la nota queden visibles al hacer snap.
- El footer enlaza a Almacenaje, Mesas y sillas, Dormitorio y Complementos. En Contacto, los iconos de TikTok, Facebook e Instagram enlazan a los perfiles de Masiva Home.

## Historial del frontend

- [Prototipo web de noviembre de 2026](../docs/web-prototipo.md). Entorno local, fuentes de precios, componentes y requisitos comerciales del prototipo.
- [Interacciones y showroom del 12 de noviembre de 2026](../docs/web-interacciones-2026-11-12.md). Interacciones de producto, animaciones, showroom y familias de muebles.
- [Catálogo y navegación del 13 de noviembre de 2026](../docs/web-navegacion-2026-11-13.md). Menús, búsqueda, transiciones, bolsa local y revisión de usabilidad.
- [Mejoras del 16 de noviembre de 2026](../docs/web-mejoras-2026-11-16.md). Mejoras de accesibilidad, movimiento, servicios y nuevos aparadores.
