const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mib_technology_system',
  charset: 'utf8mb4',
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10,
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true,
  multipleStatements: false,
  dateStrings: true,
  supportBigNumbers: true,
  bigNumberStrings: true
};

let pool = null;

/**
 * Create database connection pool
 */
const createPool = () => {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
    
    // Handle pool events
    pool.on('connection', (connection) => {
      console.log(`📊 New database connection established as id ${connection.threadId}`);
    });
    
    pool.on('error', (err) => {
      console.error('❌ Database pool error:', err);
      if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.log('🔄 Attempting to reconnect to database...');
        createPool();
      } else {
        throw err;
      }
    });
  }
  
  return pool;
};

/**
 * Connect to database and test connection
 */
const connectDB = async () => {
  try {
    pool = createPool();
    
    // Test the connection
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    
    console.log('✅ Database connection pool created successfully');
    
    // Store pool globally for use in other modules
    global.db = pool;
    
    return pool;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
};

/**
 * Execute a query with parameters
 */
const query = async (sql, params = []) => {
  try {
    if (!pool) {
      throw new Error('Database pool not initialized');
    }
    
    const [rows, fields] = await pool.execute(sql, params);
    return { rows, fields };
  } catch (error) {
    console.error('❌ Database query error:', error);
    throw error;
  }
};

/**
 * Execute a query and return only the first row
 */
const queryOne = async (sql, params = []) => {
  const { rows } = await query(sql, params);
  return rows[0] || null;
};

/**
 * Begin a transaction
 */
const beginTransaction = async () => {
  const connection = await pool.getConnection();
  await connection.beginTransaction();
  return connection;
};

/**
 * Commit a transaction
 */
const commitTransaction = async (connection) => {
  await connection.commit();
  connection.release();
};

/**
 * Rollback a transaction
 */
const rollbackTransaction = async (connection) => {
  await connection.rollback();
  connection.release();
};

/**
 * Execute multiple queries in a transaction
 */
const transaction = async (queries) => {
  const connection = await beginTransaction();
  
  try {
    const results = [];
    
    for (const { sql, params } of queries) {
      const [rows] = await connection.execute(sql, params || []);
      results.push(rows);
    }
    
    await commitTransaction(connection);
    return results;
  } catch (error) {
    await rollbackTransaction(connection);
    throw error;
  }
};

/**
 * Get database statistics
 */
const getStats = async () => {
  try {
    const stats = await query(`
      SELECT 
        table_name,
        table_rows,
        data_length,
        index_length,
        (data_length + index_length) as total_size
      FROM information_schema.tables 
      WHERE table_schema = ?
      ORDER BY total_size DESC
    `, [process.env.DB_NAME]);
    
    return stats.rows;
  } catch (error) {
    console.error('❌ Error getting database stats:', error);
    return [];
  }
};

/**
 * Close database connection pool
 */
const closeDB = async () => {
  if (pool) {
    await pool.end();
    pool = null;
    global.db = null;
    console.log('📊 Database connection pool closed');
  }
};

/**
 * Check if database connection is healthy
 */
const healthCheck = async () => {
  try {
    if (!pool) {
      return { status: 'error', message: 'Database pool not initialized' };
    }
    
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    
    return { status: 'healthy', message: 'Database connection is working' };
  } catch (error) {
    return { status: 'error', message: error.message };
  }
};

/**
 * Escape SQL identifiers (table names, column names)
 */
const escapeId = (identifier) => {
  return mysql.escapeId(identifier);
};

/**
 * Escape SQL values
 */
const escape = (value) => {
  return mysql.escape(value);
};

/**
 * Build WHERE clause from object
 */
const buildWhereClause = (conditions, tableAlias = '') => {
  if (!conditions || Object.keys(conditions).length === 0) {
    return { where: '', params: [] };
  }
  
  const clauses = [];
  const params = [];
  const prefix = tableAlias ? `${tableAlias}.` : '';
  
  Object.entries(conditions).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        clauses.push(`${prefix}${escapeId(key)} IN (${value.map(() => '?').join(', ')})`);
        params.push(...value);
      } else if (typeof value === 'object' && value.operator) {
        clauses.push(`${prefix}${escapeId(key)} ${value.operator} ?`);
        params.push(value.value);
      } else {
        clauses.push(`${prefix}${escapeId(key)} = ?`);
        params.push(value);
      }
    }
  });
  
  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params
  };
};

/**
 * Build pagination clause
 */
const buildPaginationClause = (page = 1, limit = 10) => {
  const offset = (page - 1) * limit;
  return {
    limit: `LIMIT ${limit} OFFSET ${offset}`,
    offset,
    limit: limit
  };
};

module.exports = {
  connectDB,
  closeDB,
  query,
  queryOne,
  beginTransaction,
  commitTransaction,
  rollbackTransaction,
  transaction,
  getStats,
  healthCheck,
  escapeId,
  escape,
  buildWhereClause,
  buildPaginationClause,
  pool: () => pool
};