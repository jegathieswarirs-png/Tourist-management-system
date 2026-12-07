import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import adminBookingRoutes from './routes/adminBookingRoutes.js';
import adminUserRoutes from './routes/adminUserRoutes.js';
import adminReportRoutes from './routes/adminReportRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import checklistRoutes from './routes/checklistRoutes.js';
import emergencyContactRoutes from './routes/emergencyContactRoutes.js';
import hotelRoutes from './routes/hotelRoutes.js';
import tourPackageRoutes from './routes/tourPackageRoutes.js';
import transportRoutes from './routes/transportRoutes.js';
import tripShareRoutes from './routes/tripShareRoutes.js';
import touristPlaceRoutes from './routes/touristPlaceRoutes.js';
import userRoutes from './routes/userRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    message: 'Tourism Management API is running.'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin/bookings', adminBookingRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/reports', adminReportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/places', touristPlaceRoutes);
app.use('/api/packages', tourPackageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/checklist', checklistRoutes);
app.use('/api/emergency-contacts', emergencyContactRoutes);
app.use('/api/hotels', hotelRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/trip-shares', tripShareRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/weather', weatherRoutes);
app.use(errorHandler);

export default app;
