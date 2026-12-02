const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');
const { notFound, errorHandler } = require('./middlewares/error-handler');
const productRoutes = require('./routes/product-routes');
const orderRoutes = require('./routes/order-routes');
const reportRoutes = require('./routes/report-routes');

const app = express();

// Chỉ FE ở localhost:5173 được gọi API. Dùng dạng mảng: origin không nằm trong danh sách
// thì cors không đặt Access-Control-Allow-Origin (dạng chuỗi thì luôn đặt đúng chuỗi đó).
const ALLOWED_ORIGINS = ['http://localhost:5173'];

app.use(morgan('dev'));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(cors({ origin: ALLOWED_ORIGINS }));

app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
