import { migrate, db } from './db.js';

migrate();
console.log('Migration complete');
db.close();
