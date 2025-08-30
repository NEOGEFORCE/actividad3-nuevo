const { Pool } = require("pg");
require("dotenv").config();

function getPool(user, password) {
  return new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user,
    password
  });
}

module.exports = { getPool };
