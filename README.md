# Dyvion Appweb

Frontend SaaS para el sistema inteligente de clasificacion de documentos PDF.

## Requisitos
- Node.js 18+ y npm
- Backend disponible por gateway en puerto `8080`

## Desarrollo
- Instalar dependencias: npm install
- Servidor local: npm run start
- Servidor visible en red local: npm run start:lan
- Gateway remoto en PowerShell: `$env:API_GATEWAY_URL="http://IP_DEL_GATEWAY:8080"; npm run start:lan`
- Gateway remoto en Linux/macOS: `API_GATEWAY_URL=http://IP_DEL_GATEWAY:8080 npm run start:lan`

## Compilacion
- npm run build

## Pruebas
- npm run test

## Configuracion API
- El frontend llama rutas relativas: `/auth`, `/documents`, `/classification`, `/users`, `/citations`
- En `ng serve`, Angular usa `proxy.conf.cjs` para reenviar esas rutas al gateway
- Por defecto el proxy apunta a `http://localhost:8080`
- Para un gateway distribuido, definir `API_GATEWAY_URL=http://IP_DEL_GATEWAY:8080`
- En Docker/Nginx, `API_GATEWAY_URL` apunta al gateway. Si no se define, usa `http://gateway:8080`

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

### Opcion 2: todos usan el backend distribuido
1. Identificar la IP del nodo donde esta publicado el gateway, por ejemplo `dylan`.
2. En cada maquina levantar frontend apuntando al gateway:
   - PowerShell: `$env:API_GATEWAY_URL="http://IP_DE_DYLAN:8080"; npm run start`
   - Linux/macOS: `API_GATEWAY_URL=http://IP_DE_DYLAN:8080 npm run start`
3. Abrir `http://localhost:4200`

### Opcion 3: una sola maquina comparte front para demo en red local
1. En la maquina host levantar frontend apuntando al gateway distribuido:
   - `cd Dyvion_appweb`
   - `npm install`
   - PowerShell: `$env:API_GATEWAY_URL="http://IP_DE_DYLAN:8080"; npm run start:lan`
   - Linux/macOS: `API_GATEWAY_URL=http://IP_DE_DYLAN:8080 npm run start:lan`
2. Obtener la IP de la maquina host con `ipconfig`
3. Compartir a los demas esta URL:
   - `http://IP_DE_LA_MAQUINA:4200`
4. Si Windows lo pide, permitir en firewall el acceso a `4200`

### Opcion 4: publicar el frontend con Docker/Nginx
1. Generar build:
   - `cd Dyvion_appweb`
   - `npm install`
   - `npm run build`
2. Construir imagen:
   - `docker build -t dyvion-appweb:latest .`
3. Ejecutar apuntando al gateway distribuido:
   - `docker run -p 4200:80 -e API_GATEWAY_URL=http://IP_DE_DYLAN:8080 dyvion-appweb:latest`
4. Abrir `http://localhost:4200`

## Estado
Fase 1 completada: tokens globales y UI kit base (boton, input, card).
Fase 2 completada: modelos y servicios API base.
