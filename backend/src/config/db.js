/**
 * Azure SQL Database Configuration
 * Uses mssql connection pool for efficient connection management.
 * Supports both Azure SQL and local SQL Server for development.
 */

const sql = require('mssql');
const logger = require('../utils/logger');

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true' || process.env.NODE_ENV === 'production',
    trustServerCertificate: process.env.NODE_ENV !== 'production',
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000,
  },
  pool: {
    max: 20,
    min: 2,
    idleTimeoutMillis: 30000,
    acquireTimeoutMillis: 30000,
  },
};

let pool = null;

/**
 * Initialize and return the SQL connection pool.
 */
const connectDB = async () => {
  try {
    if (!pool) {
      pool = await sql.connect(dbConfig);
      logger.info(`Connected to Azure SQL: ${process.env.DB_SERVER}/${process.env.DB_NAME}`);
    }
    return pool;
  } catch (error) {
    logger.error('Database connection failed:', error.message);
    throw error;
  }
};

/**
 * Get the active connection pool.
 */
const getPool = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return pool;
};

/**
 * Execute a parameterized SQL query.
 * @param {string} query - SQL query string with named parameters (@param)
 * @param {Object} params - Key/value pairs of parameters
 * @param {Object} types - Optional mssql type overrides (e.g., { id: sql.Int })
 */
const executeQuery = async (query, params = {}, types = {}) => {
  const poolInstance = getPool();
  const request = poolInstance.request();

  // Bind parameters with type inference
  for (const [key, value] of Object.entries(params)) {
    if (types[key]) {
      request.input(key, types[key], value);
    } else if (value === null || value === undefined) {
      request.input(key, sql.NVarChar, null);
    } else if (typeof value === 'number' && Number.isInteger(value)) {
      request.input(key, sql.Int, value);
    } else if (typeof value === 'number') {
      request.input(key, sql.Decimal(18, 2), value);
    } else if (typeof value === 'boolean') {
      request.input(key, sql.Bit, value ? 1 : 0);
    } else if (value instanceof Date) {
      request.input(key, sql.DateTime2, value);
    } else {
      request.input(key, sql.NVarChar(sql.MAX), String(value));
    }
  }

  return request.query(query);
};

/**
 * Execute a stored procedure.
 */
const executeStoredProc = async (procName, params = {}) => {
  const poolInstance = getPool();
  const request = poolInstance.request();

  for (const [key, value] of Object.entries(params)) {
    request.input(key, value);
  }

  return request.execute(procName);
};

/**
 * Execute queries within a transaction.
 * @param {Function} callback - async function receiving transaction object
 */
const executeTransaction = async (callback) => {
  const poolInstance = getPool();
  const transaction = new sql.Transaction(poolInstance);

  try {
    await transaction.begin();
    const result = await callback(transaction, sql);
    await transaction.commit();
    return result;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

/**
 * Close the database connection pool (graceful shutdown).
 */
const closeDB = async () => {
  if (pool) {
    await pool.close();
    pool = null;
    logger.info('Database connection pool closed');
  }
};

module.exports = {
  sql,
  connectDB,
  getPool,
  executeQuery,
  executeStoredProc,
  executeTransaction,
  closeDB,
};
