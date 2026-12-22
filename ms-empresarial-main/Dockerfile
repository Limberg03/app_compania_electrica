# Usar una imagen oficial de Node.js ligera como base
FROM node:20-slim

# Instalar OpenSSL para compatibilidad con Prisma
RUN apt-get update -y && apt-get install -y openssl

# Establecer el directorio de trabajo dentro del contenedor
WORKDIR /usr/src/app

# Copiar el package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el resto del código de la aplicación (excluyendo lo del .dockerignore)
COPY . .

# Generar el cliente de Prisma
RUN npx prisma generate

# Exponer el puerto (Render inyecta PORT dinámicamente)
EXPOSE 4000

# Sincronizar esquema Prisma con PostgreSQL e iniciar la aplicación
CMD ["sh", "-c", "npx prisma db push --skip-generate && node src/index.js"]
