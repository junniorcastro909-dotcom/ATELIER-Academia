ATELIER — EVALUACIÓN AUTOMÁTICA CON IA

CONTENIDO
- index.html: interfaz adaptable a teléfono y computadora.
- server.js: servidor privado que envía la foto a OpenAI y devuelve el informe estructurado.

IMPORTANTE
La evaluación con IA requiere desplegar el servidor y configurar una clave de API. No coloques la clave en index.html ni la compartas en chats o capturas. El archivo HTML por sí solo no puede hacer análisis visual de IA.

REQUISITOS
- Node.js 20 o posterior.
- Una clave de API de OpenAI con facturación/configuración habilitada.

EJECUCIÓN LOCAL (computadora)
1. Coloca index.html y server.js en la misma carpeta.
2. Configura OPENAI_API_KEY como variable de entorno del servidor.
3. Opcional: configura OPENAI_MODEL; por defecto usa gpt-6.2-astra.
4. Ejecuta: node server.js
5. Abre http://localhost:3000

DESPLIEGUE
Publica ambos archivos en un servicio que ejecute Node.js. Configura OPENAI_API_KEY en las variables secretas del servicio, nunca en el código del navegador. Usa HTTPS. Si el hosting sirve el HTML desde otra ruta/dominio, configura un proxy para que /api/evaluate llegue al servidor Node.

PRIVACIDAD Y COSTOS
La fotografía se transmite al proveedor de IA para analizarla. El servicio puede generar costos según el modelo y el uso; revisa los precios y controles de gasto de tu cuenta antes de activarlo. El historial de esta versión queda en el almacenamiento local del navegador del dispositivo; no hay sincronización en nube ni cuentas.

NOTA DE CALIDAD
La IA puede equivocarse, especialmente con fotos oscuras, inclinadas o borrosas. La puntuación es orientativa. Conviene comparar la explicación y las observaciones, no perseguir únicamente la nota.
