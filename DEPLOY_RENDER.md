# Guía de Despliegue en Render (`app_compania_electrica`)

Este repositorio es un monorepo con 5 módulos:

| Módulo | Tecnología | ¿Se despliega en Render? | Servicio en `render.yaml` |
|---|---|---|---|
| `ms-empresarial-main` | Node.js 20 + Apollo GraphQL + Prisma | Sí (Web Service Docker + PostgreSQL) | `ms-empresarial` + `empresarial-db` |
| `ms-electroAnalisi-main` | Python 3.13 + FastAPI + scikit-learn + Gemini | Sí (Web Service Docker) | `ms-electro-analisis` |
| `ms-documental-main` | Java 17 + Spring Boot + AWS S3/DynamoDB | Sí (Web Service Docker) | `ms-documental` |
| `FronElectro-main` | Angular 18 + Nginx | Sí (Web Service Docker) | `fron-electro-web` |
| `frontMovil-master` | React Native / Expo | No (App móvil, consume las URLs de Render) | — |

---

## Paso 1: Limpiar archivos pesados antes de hacer `git push` (Recomendado)

Actualmente `FronElectro-main/node_modules`, `FronElectro-main/.angular`, `ms-empresarial-main/src/.swp` y `frontMovil-master/.env` estaban rastreados en Git (~68 MB). Para que Render clone rápido y no subas secretos:

```bash
git rm -r --cached FronElectro-main/node_modules FronElectro-main/.angular
git rm --cached ms-empresarial-main/src/.swp frontMovil-master/.env
git add .
git commit -m "chore: prepare monorepo for Render deployment"
git push origin main
```

---

## Paso 2: Desplegar con Render Blueprint (1 clic)

1. Entra a [Render Dashboard](https://dashboard.render.com/).
2. Haz clic en **New + → Blueprint**.
3. Conecta tu repositorio `Limberg03/app_compania_electrica`.
4. Render detectará automáticamente `render.yaml` en la raíz y te pedirá las variables secretas (`sync: false`):

### Variables secretas que debes completar en Render

- **En `ms-electro-analisis`**:
  - `GEMINI_API_KEY`: Tu API key de Google Gemini (**obligatoria**; sin ella `/health` responde `503`).
- **En `ms-empresarial`**:
  - `GEMINI_API_KEY`: Tu API key de Google Gemini.
  - `GROQ_API_KEY`: Tu API key de Groq (si usas funciones con Groq).
- **En `ms-documental`** (requiere AWS real, ya que LocalStack no corre en Render):
  - `AWS_ACCESS_KEY`: Access Key de un usuario IAM con permisos S3 + DynamoDB.
  - `AWS_SECRET_KEY`: Secret Key correspondiente.
  - `AWS_BUCKET_NAME`: Nombre del bucket S3 creado en AWS (con CORS habilitado para tu dominio de Render).
  - Asegúrate de tener creadas en AWS DynamoDB las tablas `dms-documents` y `dms-audit-logs` (mismo esquema que en `ms-documental-main/localstack-init/init-dynamodb.sh`).

---

## Paso 3: Verificar URLs entre servicios

Si Render asignó sufijos aleatorios a los nombres (por ejemplo `https://ms-empresarial-x9k2.onrender.com`), actualiza estas variables de entorno en el Dashboard de Render:

- En **`ms-empresarial`**:
  - `ANALYSIS_SERVICE_URL` → URL real de `ms-electro-analisis`
  - `DMS_SERVICE_URL` → URL real de `ms-documental`
- En **`fron-electro-web`**:
  - `EMPRESARIAL_API_URL` → URL real de `ms-empresarial`
  - `DMS_API_URL` → URL real de `ms-documental`

---

## Paso 4: Sembrar datos iniciales (opcional)

`ms-empresarial` ejecuta `npx prisma db push` automáticamente al iniciar para crear las tablas en PostgreSQL. Si deseas cargar usuarios/datos iniciales, abre el **Shell** de `ms-empresarial` en Render (o ejecuta localmente apuntando al External Database URL de Render):

```bash
node prisma/seed.js
```

---

## Paso 5: Configurar la App Móvil (`frontMovil-master`)

En `frontMovil-master/.env` apunta a tus URLs de Render:

```env
EXPO_PUBLIC_USE_HTTPS=true
EXPO_PUBLIC_HURTOS_GRAPHQL_URL=https://ms-empresarial.onrender.com/graphql
EXPO_PUBLIC_EMPRESARIAL_GRAPHQL_URL=https://ms-empresarial.onrender.com/graphql
EXPO_PUBLIC_DMS_API_URL=https://ms-empresarial.onrender.com/api/dms
```

---

## Notas sobre servicios opcionales / limitaciones del Plan Free

- **Plan Free de Render**: los servicios se duermen tras 15 minutos de inactividad (~30–60s en despertar la primera petición) y la base PostgreSQL gratuita expira a los 30 días.
- **Blockchain (Hardhat) y Firma IA (`:5000`)**: en `ms-empresarial` existen llamadas opcionales a `BLOCKCHAIN_RPC_URL` y `SIGNATURE_AI_URL` (que en local apuntaban a Hardhat `:8545` y a un servicio externo en `:5000` que no está en este repositorio). Si usas esas funciones en producción, configura dichas variables de entorno en `ms-empresarial`.
