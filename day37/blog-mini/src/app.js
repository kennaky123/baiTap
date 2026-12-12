const express = require('express');
const healthController = require('./controllers/health.controller');
const authorRoutes = require('./routes/author.route');
const categoryRoutes = require('./routes/category.route');
const postRoutes = require('./routes/post.route');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(express.json());

app.get('/health', healthController.getHealth);
app.use('/authors', authorRoutes);
app.use('/categories', categoryRoutes);
app.use('/posts', postRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
