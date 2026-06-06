const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const db = mongoose.connection.db;
  const result = await db.collection('users').updateMany({}, { $set: { failedPinAttempts: 0 }, $unset: { lockUntil: '' } });
  console.log('Unlocked accounts:', result.modifiedCount);
  process.exit(0);
});
