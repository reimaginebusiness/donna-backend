import bcrypt from 'bcrypt';

async function testBcrypt() {
  const password = 'admin123';
  
  // Test the old hash that's showing up
  const oldHash = '$2b$10$hoUpCthKUmFJHhNqWqOSa.M3Zp8C2kU8MBGfhUUAcGrjQP9kO4qxu';
  
  // Test the new hash from our database
  const newHash = '$2b$10$HSM1DHjLEqbWYdXURRso..5dW0ECtq8XpkQ8ULNIMMjZZ9WQtS2hy';
  
  console.log('Testing old hash with admin123:', await bcrypt.compare(password, oldHash));
  console.log('Testing new hash with admin123:', await bcrypt.compare(password, newHash));
  
  // What if the original password was different?
  console.log('Testing old hash with different passwords:');
  const commonPasswords = ['admin', 'password', 'test123', 'donna123', 'kharpuri123'];
  for (const pwd of commonPasswords) {
    const result = await bcrypt.compare(pwd, oldHash);
    if (result) {
      console.log(`✅ Found original password: ${pwd}`);
      return pwd;
    }
  }
  
  console.log('No common passwords matched the old hash');
}

testBcrypt();