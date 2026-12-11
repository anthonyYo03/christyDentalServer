import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { initDB } from './db/db.js';
import userRoutes from './routes/user.routes.js';
import receiptRoutes from './routes/receipt.route.js';
import dentistRoutes from './routes/dentist.route.js';
import workRoutes from './routes/works.routes.js';
import summaryRoutes from './routes/summary.route.js';
import outcomeRoutes from './routes/outcome.route.js';
import incomeRoutes from './routes/income.route.js';
import shareRoutes from './routes/share.route.js';


const app = express();
dotenv.config(); 

app.use(cors({
  origin: process.env.FRONTEND_URL,
  methods: ["GET", "POST", "PUT", "DELETE","OPTIONS"],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use('/api/user', userRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/dentists", dentistRoutes);
app.use("/api/work", workRoutes);
app.use("/api/summary", summaryRoutes);
app.use("/api/outcomes", outcomeRoutes);
app.use("/api/incomes", incomeRoutes);
app.use("/api/shares", shareRoutes);

// On Vercel the app runs as a serverless function: Vercel calls the exported app,
// so we only connect to the database here and never call app.listen or process.exit.
if (process.env.VERCEL) {
  await initDB();
} else {
  try {
    console.log('Connecting to database...');
    await initDB();
    console.log('Database connected!');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT,() => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('Startup error:', err);
    process.exit(1);
  }
}

export default app;