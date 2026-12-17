import dotenv from 'dotenv';

dotenv.config();

// Env is read when requests arrive, so import order does not matter.
import { createApp } from './app';

const PORT = process.env.PORT || 3001;

createApp().listen(PORT, () => {
  console.log(`Interview Coach API running on http://localhost:${PORT}`);
});
