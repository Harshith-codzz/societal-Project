require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { testConnection } = require('./config/db');
const locationsRouter = require('./routes/locations');
const complaintsRouter = require('./routes/complaints');
const trackingRouter = require('./routes/tracking');
const adminRouter = require('./routes/admin');
const volunteerRouter = require('./routes/volunteer');
const dashboardRouter = require('./routes/dashboard');
const newsRouter = require('./routes/news');
const storiesRouter = require('./routes/stories');
const mapRouter = require('./routes/map');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Security headers (allow Leaflet/Google Fonts CDNs when needed later)
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded photos and static front-end files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'client')));

// Health check route (verifies server + MySQL connection)
app.get('/api/health', async (req, res) => {
  try {
    await testConnection();
    res.json({
      ok: true,
      service: 'gram-panchayat-portal',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      service: 'gram-panchayat-portal',
      database: 'disconnected',
      error: err.message,
    });
  }
});

// Feature routes
app.use('/api', locationsRouter);
app.use('/api', complaintsRouter);
app.use('/api', trackingRouter);
app.use('/api/admin', adminRouter);
app.use('/api/volunteer', volunteerRouter);
app.use('/api', dashboardRouter);
app.use('/api', newsRouter);
app.use('/api', storiesRouter);
app.use('/api/map', mapRouter);

// Generic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Start the server and log database connectivity
async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connection successful.');
  } catch (err) {
    console.warn('Warning: Could not connect to MySQL on startup:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
