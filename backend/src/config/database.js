const { Sequelize } = require('sequelize');

const dialectOptions = {
  useUTC: false,
  dateStrings: true,
  typeCast: true
};

if (process.env.DB_SOCKET_PATH) {
  dialectOptions.socketPath = process.env.DB_SOCKET_PATH;
}

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: 'mysql',
    logging: false,
    timezone: '+01:00',
    dialectOptions
  }
);

module.exports = { sequelize };
