# Generador de placas

Página web que genera el STL de una placa de trofeo de Distopia Games para impresión 3D.
Se escriben la primera y la última línea, se ve la placa en 3D y se descarga el archivo.

- **Tamaño:** 39,6 × 26,5 × 3,5 mm. La base tiene 1,6 mm y las letras suben 0,8 mm.
- **Impresión:** en resina, o en filamento con boquilla de 0,2 mm.
- **Uso:** abre `index.html` en un navegador, con conexión a internet. No hay que instalar nada.

## Archivos

- `index.html`: la página, con la vista 3D y la descarga.
- `placa.js`: coloca el texto, construye la malla y escribe el STL.
- `placa-datos.js`: la parte fija de la placa y el contorno de las letras.

## Créditos

- Letras: Cinzel y Crimson Text, ambas con licencia SIL Open Font License.
- Vista 3D: three.js 0.128, licencia MIT.
