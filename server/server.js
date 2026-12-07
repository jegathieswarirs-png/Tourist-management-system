import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const port = Number(process.env.PORT) || 5000;

try {
  const jwtSecret = process.env.JWT_SECRET;
  if (
    !jwtSecret ||
    jwtSecret.length < 32 ||
    jwtSecret.toLowerCase().startsWith('replace-with-')
  ) {
    throw new Error('Set a unique JWT_SECRET of at least 32 characters in server/.env.');
  }

  await connectDB();
  app.listen(port, () => {
    console.log(`Tourism Management API listening on port ${port}.`);
  });
} catch (error) {
  console.error(`The API could not start: ${error.message}`);
  process.exitCode = 1;
}
