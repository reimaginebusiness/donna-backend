import bcrypt from 'bcrypt';

async function testBcrypt() {
  const password = 'admin123';
  
  // Hash the password
  const hash = await bcrypt.hash(password, 10);
  console.log('Generated hash:', hash);
  
  // Test comparison with correct password
  const isValid = await bcrypt.compare(password, hash);
  console.log('Password validation (correct):', isValid);
  
  // Test comparison with wrong password
  const isInvalid = await bcrypt.compare('wrongpass', hash);
  console.log('Password validation (wrong):', isInvalid);
  
  // Test with the hash from database (the one showing in logs)
  const dbHash = '$2b$10$hoUKrqbKSqMm5.YtcwADU.2XGw.Sn8kF8iyNZKWoSSF6SBoBZ3i3C';
  const dbValid = await bcrypt.compare(password, dbHash);
  console.log('Database hash validation:', dbValid);
}

testBcrypt();