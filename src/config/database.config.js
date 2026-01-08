// Database configuration
// Loads values from environment variables (use `.env` locally). See `.env.example` for keys.
import dotenv from 'dotenv';
dotenv.config();

const parseBool = (v) => String(v).toLowerCase() === 'true';

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'kfc_kiosk_system',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10', 10),
  queueLimit: parseInt(process.env.DB_QUEUE_LIMIT || '0', 10),
  enableKeepAlive: parseBool(process.env.DB_ENABLE_KEEPALIVE ?? 'true'),
  keepAliveInitialDelay: parseInt(process.env.DB_KEEPALIVE_DELAY || '0', 10),
  timezone: process.env.DB_TIMEZONE || '+00:00'
};

export const cacheConfig = {
  enabled: parseBool(process.env.CACHE_ENABLED || 'false'),
  host: process.env.CACHE_HOST || 'localhost',
  port: parseInt(process.env.CACHE_PORT || '6379', 10),
  ttl: parseInt(process.env.CACHE_TTL || '3600', 10)
};