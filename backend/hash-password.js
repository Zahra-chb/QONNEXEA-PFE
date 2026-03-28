// backend/hash-password.js
const bcrypt = require('bcryptjs');

async function generateHash() {
  const password = 'employee123';
  const hashedPassword = await bcrypt.hash(password, 10);
  console.log('Password:', password);
  console.log('Hash:', hashedPassword);
  console.log('\nCopy this hash for your SQL INSERT:');
  console.log(hashedPassword);
}

generateHash();