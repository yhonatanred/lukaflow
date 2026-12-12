=====================================================
LUKAFLOW — Guía Rápida de Instalación y Despliegue
=====================================================

Estructura modular de la carpeta LukaFlow:
├── index.html          -> Interfaz principal (PC y celular)
├── css/
│   └── styles.css      -> Estilos responsivos mobile-first
├── js/
│   ├── config.js       -> URL del backend, moneda COP y catálogos
│   ├── api.js          -> Sincronización Google Sheets + modo local
│   ├── movimientos.js  -> Compras, gastos, ingresos y medios de pago
│   ├── prestamos.js    -> Motor de préstamos (Colombia, tasas y cuotas)
│   ├── tarjetas.js     -> Tarjetas de crédito y cuotas de manejo por uso
│   └── app.js          -> Dashboard y navegación
├── backend/
│   └── Code.gs         -> Código Google Apps Script para LukaFlow_BD
└── LukaFlow_BD         -> Tu base de datos en Google Sheets

-----------------------------------------------------
PASO 1: Activar la base de datos (Google Apps Script)
-----------------------------------------------------
1. Abre la hoja "LukaFlow_BD" en esta misma carpeta de Drive.
2. En el menú superior ve a: Extensiones > Apps Script.
3. Borra el código que aparece por defecto y pega TODO el contenido de "backend/Code.gs".
4. Guarda el proyecto (Ctrl+S) con el nombre "LukaFlow_API".
5. Haz clic en "Implementar" > "Nueva implementación".
6. En tipo selecciona "Aplicación web".
   - Ejecutar como: "Yo"
   - Quién tiene acceso: "Cualquier persona"
7. Haz clic en "Implementar", autoriza los permisos y COPIA la URL que termina en "/exec".

-----------------------------------------------------
PASO 2: Conectar la App Web
-----------------------------------------------------
Opción A (permanente para cualquier servidor web):
- Abre "js/config.js" y pega tu URL dentro de DEFAULT_API_URL:
  DEFAULT_API_URL: "https://script.google.com/macros/s/TU_URL/exec",

Opción B (desde el celular o PC sin tocar código):
- Abre index.html, toca el ícono ⚙️ (Configurar BD), pega la URL y guarda.

-----------------------------------------------------
PASO 3: Subir a un Servidor Web o Usar en el Celular
-----------------------------------------------------
- Solo copia esta carpeta completa (index.html, css/, js/) a tu hosting (cPanel, Netlify, GitHub Pages o servidor local).
- Ábrela en el navegador de tu celular y selecciona "Agregar a pantalla de inicio" para usarla como app nativa.
