require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
// ONLY ONE declaration of connectDB here:
const connectDB = require('./config/db.js');

const app = express();

// Call the function you imported
connectDB();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

// Import and Use Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/alert', require('./routes/alertRoutes')); 

const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');

if (fs.existsSync(frontendIndexPath)) {
  app.use(express.static(frontendDistPath));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(frontendIndexPath);
  });
} else {
  app.get('/', (req, res) => {
    res.send('SecureHer API is running... Build frontend with "npm run build" in /frontend to serve UI here.');
  });
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});