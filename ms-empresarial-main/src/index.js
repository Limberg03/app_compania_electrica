require('dotenv').config();
const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const { graphqlUploadExpress } = require('graphql-upload');
const { typeDefs } = require('./schema/typeDefs');
const { resolvers } = require('./schema/resolvers');
const { PrismaClient } = require('@prisma/client');

const { createProxyMiddleware } = require('http-proxy-middleware');

const prisma = new PrismaClient();
const app = express();

const DMS_SERVICE_URL = process.env.DMS_SERVICE_URL || 'http://host.docker.internal:8081';
const S3_PROXY_URL = process.env.S3_PROXY_URL || 'http://host.docker.internal:4566';

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'ms-gestion-empresarial' });
});

app.use('/api/dms', createProxyMiddleware({ target: DMS_SERVICE_URL, changeOrigin: true, pathRewrite: (path, req) => req.originalUrl.replace('/api/dms', '/api') }));
app.use('/api/s3', createProxyMiddleware({ target: S3_PROXY_URL, changeOrigin: true, pathRewrite: (path, req) => req.originalUrl.replace('/api/s3', '') }));

app.use(graphqlUploadExpress({ maxFileSize: 10000000, maxFiles: 1 }));

async function startServer() {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: () => ({ prisma })
  });

  await server.start();
  server.applyMiddleware({ app });

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`🚀 Servidor ERP (Gestión Empresarial) listo en http://localhost:${PORT}${server.graphqlPath}`);
  });
}

startServer().catch(err => {
  console.error("Error al iniciar el servidor", err);
});
