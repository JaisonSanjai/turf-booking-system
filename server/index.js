import app from './app.js';

const PORT = Number(process.env.PORT || 5000);

app.listen(PORT, () => {
  console.log(`Turf Booking System API running at http://localhost:${PORT}`);
});
