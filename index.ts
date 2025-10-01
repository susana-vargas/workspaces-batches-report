import dotenv from "dotenv";
dotenv.config();

console.log("Hello, World!");
console.log(process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_PORT);

import { Client } from "pg";

const client = new Client({
  host: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_HOST,
  port: Number(process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_PORT),
  user: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_USERNAME,
  password: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_PASSWORD,
  database: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_DATABASE,
});

async function main() {
  await client.connect(); //se conecta a la base de datos
  console.log("Conectado a la base de datos");

  const res = await client.query(
    "select * from sales_representative_calls limit 10"
  );
  console.log("Resultados de la consulta:", res.rows);
  await client.end();
}

main();
