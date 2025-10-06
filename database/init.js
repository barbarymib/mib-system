const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');

// Database configuration
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: 'root', // Use root for initial setup
  password: process.env.DB_ROOT_PASSWORD || 'mib_root_password',
  multipleStatements: true
};

const appConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'mib_user',
  password: process.env.DB_PASSWORD || 'mib_password',
  database: process.env.DB_NAME || 'mib_technology_system'
};

async function initializeDatabase() {
  let connection = null;
  
  try {
    console.log('🔄 Connecting to MySQL server...');
    connection = await mysql.createConnection(config);
    console.log('✅ Connected to MySQL server');

    // Read and execute schema
    console.log('📄 Reading schema file...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    console.log('🏗️  Executing schema...');
    await connection.execute(schema);
    console.log('✅ Database schema created successfully');

    // Create application user if not exists
    console.log('👤 Creating application user...');
    await connection.execute(`
      CREATE USER IF NOT EXISTS '${appConfig.user}'@'localhost' IDENTIFIED BY '${appConfig.password}';
      GRANT ALL PRIVILEGES ON ${appConfig.database}.* TO '${appConfig.user}'@'localhost';
      FLUSH PRIVILEGES;
    `);
    console.log('✅ Application user created and privileges granted');

    await connection.end();

    // Test application connection
    console.log('🔍 Testing application database connection...');
    const appConnection = await mysql.createConnection(appConfig);
    
    // Test query
    const [rows] = await appConnection.execute('SELECT COUNT(*) as count FROM companies');
    console.log(`✅ Database connection successful! Found ${rows[0].count} companies`);
    
    // Test default admin user
    const [users] = await appConnection.execute('SELECT email, first_name, last_name FROM users WHERE role_id = 1 LIMIT 1');
    if (users.length > 0) {
      console.log(`👨‍💼 Default admin user: ${users[0].first_name} ${users[0].last_name} (${users[0].email})`);
    }

    await appConnection.end();
    
    console.log('\n🎉 Database initialization completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Start the backend server: cd backend && npm start');
    console.log('2. Login with: admin@mibtechnology.com / password');
    console.log('3. Change the default password immediately!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Troubleshooting:');
      console.log('- Ensure MySQL server is running');
      console.log('- Check if port 3306 is accessible');
      console.log('- Verify MySQL credentials');
      console.log('- Try running: docker-compose up -d (if using Docker)');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run initialization
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };