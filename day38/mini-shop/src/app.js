const express = require('express');
const productRoutes = require('./routes/product.routes');
const orderRoutes = require('./routes/order.routes');
const reportRoutes = require('./routes/report.routes');
const batchRoutes = require('./routes/batch.routes');

const app = express();

app.use(express.json());

app.use('/', productRoutes);
app.use('/', orderRoutes);
app.use('/reports', reportRoutes);
app.use('/batch', batchRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'JSON body không hợp lệ' });
  }

  if (err && err.code === 'P2025') {
    return res.status(404).json({ message: 'Không tìm thấy bản ghi' });
  }
  if (err && err.code === 'P2002') {
    return res.status(409).json({ message: 'Dữ liệu bị trùng lặp' });
  }
  if (err && err.code === 'P2003') {
    return res.status(400).json({ message: 'Tham chiếu khóa ngoại không hợp lệ' });
  }

  console.error(err);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Mini Shop server đang chạy tại http://localhost:${PORT}`);
  });
}

module.exports = app;
