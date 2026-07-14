require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, executeQuery } = require('./src/config/db');

async function seedAdmin() {
  await connectDB();
  try {
    const email = 'reyansh.kumar2024@vitstudent.ac.in';
    const password = '123456';
    const hashedPassword = await bcrypt.hash(password, 12);
    
    const exist = await executeQuery('SELECT id FROM Users WHERE email = @email', { email });
    if (exist.recordset.length === 0) {
      await executeQuery(
        "INSERT INTO Users (name, email, password_hash, role, is_verified, is_active) VALUES (@name, @email, @password, 'admin', 1, 1)",
        { name: 'Admin Reyansh', email, password: hashedPassword }
      );
      console.log('Admin account created successfully.');
    } else {
      await executeQuery(
        "UPDATE Users SET password_hash = @password, role = 'admin', is_verified = 1 WHERE email = @email",
        { password: hashedPassword, email }
      );
      console.log('Admin account updated successfully.');
    }
  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}
seedAdmin();
