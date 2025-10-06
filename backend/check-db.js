require('dotenv').config();
const { connectDB, healthCheck, closeDB } = require('./src/config/database');

async function checkDatabase() {
  console.log('🔍 Checking database connection...');
  console.log('📋 Configuration:');
  console.log(`   Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`   Port: ${process.env.DB_PORT || 3306}`);
  console.log(`   Database: ${process.env.DB_NAME || 'mib_technology_system'}`);
  console.log(`   User: ${process.env.DB_USER || 'root'}`);
  console.log('');

  try {
    // Test connection
    await connectDB();
    console.log('✅ Database connection successful!');

    // Run health check
    const health = await healthCheck();
    console.log('📊 Database Health Check:');
    console.log(`   Status: ${health.status}`);
    console.log(`   Connection Time: ${health.connectionTime}ms`);
    console.log(`   Active Connections: ${health.activeConnections}`);
    console.log(`   Total Connections: ${health.totalConnections}`);
    console.log('');

    // Test basic queries
    console.log('🧪 Testing basic queries...');
    const db = require('./src/config/database');
    
    // Test companies table
    const companies = await db.query('SELECT COUNT(*) as count FROM companies');
    console.log(`   Companies: ${companies[0].count} records`);
    
    // Test users table
    const users = await db.query('SELECT COUNT(*) as count FROM users');
    console.log(`   Users: ${users[0].count} records`);
    
    // Test roles table
    const roles = await db.query('SELECT COUNT(*) as count FROM roles');
    console.log(`   Roles: ${roles[0].count} records`);

    console.log('\n🎉 All database checks passed!');
    
  } catch (error) {
    console.error('❌ Database check failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Possible solutions:');
      console.log('1. Start MySQL server');
      console.log('2. Run: docker-compose up -d');
      console.log('3. Check database credentials in .env file');
      console.log('4. Ensure database exists: mib_technology_system');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Access denied - check credentials:');
      console.log('1. Verify DB_USER and DB_PASSWORD in .env');
      console.log('2. Ensure user has proper privileges');
      console.log('3. Run database initialization: node ../database/init.js');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('\n💡 Database does not exist:');
      console.log('1. Run database initialization: node ../database/init.js');
      console.log('2. Or manually create database: mib_technology_system');
    }
    
    process.exit(1);
  } finally {
    await closeDB();
  }
}

checkDatabase();