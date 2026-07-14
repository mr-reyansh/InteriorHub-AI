require('dotenv').config();
const { connectDB, executeQuery } = require('./src/config/db');
async function dumpSchema() {
  await connectDB();
  try {
    const result = await executeQuery(
      "SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' ORDER BY TABLE_NAME, ORDINAL_POSITION"
    );
    const tables = {};
    for (const row of result.recordset) {
      if (!tables[row.TABLE_NAME]) tables[row.TABLE_NAME] = [];
      tables[row.TABLE_NAME].push(row.COLUMN_NAME + ' (' + row.DATA_TYPE + ')');
    }
    console.log(JSON.stringify(tables, null, 2));
  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}
dumpSchema();
