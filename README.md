# Dyvion Appweb

Frontend SaaS para el sistema inteligente de clasificacion de documentos PDF.

## Requisitos
- Node.js 18+ y npm
- Backend disponible por gateway en puerto `8080`

## Desarrollo
- Instalar dependencias: npm install
- Servidor local: npm run start
- Servidor visible en red local: npm run start:lan

## Compilacion
- npm run build

## Pruebas
- npm run test

## Configuracion API
- En `ng serve`, el frontend usa proxy hacia el gateway
- En desarrollo local: `http://localhost:8080`
- En otras maquinas dentro de la misma red usando `npm run start:lan`, el navegador entra por `http://IP_DE_LA_MAQUINA:4200` y Angular reenvia internamente al gateway de esa misma maquina

## Como compartirlo con el equipo

### Opcion 1: cada quien corre front y back en su propia maquina
1. Compartir el repo por Git.
2. Cada integrante hace `git pull`.
3. Levantar backend local:
   - `cd sistema-analisis-documentos/infrastructure`
   - `docker compose -f docker-compose.local.yml up -d --build`
4. Levantar frontend local:
   - `cd Dyvion_appweb`
   - `npm install`
   - `npm run start`
5. Abrir `http://localhost:4200`

### Opcion 2: una sola maquina comparte front y back para demo en red local
1. En la maquina host levantar backend:
   - `cd sistema-analisis-documentos/infrastructure`
   - `docker compose -f docker-compose.local.yml up -d --build`
2. En la misma maquina levantar frontend:
   - `cd Dyvion_appweb`
   - `npm install`
   - `npm run start:lan`
3. Obtener la IP de la maquina host con `ipconfig`
4. Compartir a los demas esta URL:
   - `http://IP_DE_LA_MAQUINA:4200`
5. Si Windows lo pide, permitir en firewall el acceso a `4200`

### Opcion 3: pasar una build ya compilada
1. Generar build:
   - `cd Dyvion_appweb`
   - `npm install`
   - `npm run build`
2. Compartir la carpeta:
   - `dist/dyvion-appweb/browser`
3. Servir esa carpeta con Nginx o cualquier servidor estatico
4. Mantener el gateway en el mismo host por `:8080`

## Estado
Fase 1 completada: tokens globales y UI kit base (boton, input, card).
Fase 2 completada: modelos y servicios API base.
