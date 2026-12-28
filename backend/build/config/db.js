import mysql2 from "mysql2/promise";
const pool = mysql2.createPool({
    host: process.env.DATABASE_HOST || "localhost",
    user: process.env.DATABASE_USER || "root",
    password: process.env.DATABASE_PASSWORD || "",
    database: process.env.DATABASE_NAME || "lms",
});
export { pool };
//# sourceMappingURL=db.js.map