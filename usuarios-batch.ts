import dotenv from "dotenv";
dotenv.config();
import { Client } from "pg";

// Conexión Supervisor
const clientSupervisor = new Client({
  host: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_HOST,
  port: Number(process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_PORT),
  user: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_USERNAME,
  password: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_PASSWORD,
  database: process.env.SUPERVISOR_MANAGEMENT_API_DATABASE_DATABASE,
});

// Conexión Worktogether
const clientWorktogether = new Client({
  host: process.env.WORKTOGETHER_DATABASE_HOST,
  port: Number(process.env.WORKTOGETHER_DATABASE_PORT),
  user: process.env.WORKTOGETHER_DATABASE_USERNAME,
  password: process.env.WORKTOGETHER_DATABASE_PASSWORD,
  database: process.env.WORKTOGETHER_DATABASE_NAME,
});

async function main() {
  try {
    // Conexiones
    await clientSupervisor.connect();
    console.log("✅ Conectado a Supervisor");

    await clientWorktogether.connect();
    console.log("✅ Conectado a Worktogether");

    //const workspaceId = "5642da52-2c1f-4814-8f37-3b7178301c2d"; //maxikash
    const workspaces = {
      Fincomun: "5cd48685-0663-46dc-b416-7480ba1bc595",
      Maxikash: "5642da52-2c1f-4814-8f37-3b7178301c2d",
      Bayport: "10a45fce-9d5a-4dfc-ab7e-a81470447db6",
      Colektia: "18458561-9f75-4d93-b35c-1277f5a992c6",
      Sonda: "101141ee-6bc2-40d8-ada2-4c066173740e",
      Hughes: "53056ec1-d128-414b-89b8-bb0e005d393b",
      Puntualmente: "aca05ae8-4196-47d5-8e01-3849ebbc979e",
      Packsys: "53ed24f6-bdc2-494a-8af2-8d2039040563",
      ContactoKC: "85f01f92-ccec-4d13-a72b-8f1663721b10",
      Increnta: "f3222ca8-c395-4ec4-b968-79f3db14532c",
      AligeSoluciones: "6fe01c86-0632-4e32-9cc3-bd3a652be183",
      Galgo: "352ca4c8-f495-4066-8cde-cf2e2191f436",
    };

    for (const [name, id] of Object.entries(workspaces)) {
      // --- Integraciones Supervisor ---
      const resSupervisor = await clientSupervisor.query(
        `
        select count(distinct sri.id) as total_integraciones_activas,
              max(cb.created_at) as last_batch_date
        from sales_representatives sr
        inner join sales_representative_integrations sri on sri.sales_representative_id = sr.id
        inner join call_batch cb on cb.integration_id = sri.id
        where sr.workspace_id = $1
          and sri.deleted_at is null
          and cb.total_items > 0
        `,
        [id]
      );

      // --- Equipos Worktogether ---
      const resWorktogether = await clientWorktogether.query(
        `
        select count(distinct wt.id) as total_teams
        from team_user_workspaces tuw
        inner join workspace_teams wt on wt.id = tuw.team_id
        where wt.workspace_id = $1
          and tuw.deleted_at is null
        `,
        [id]
      );

      console.log(`\nWorkspace: ${name}`);
      console.log(`- Equipos: ${resWorktogether.rows[0].total_teams}`);
      console.log(
        `- Integraciones activas: ${resSupervisor.rows[0].total_integraciones_activas}`
      );
      console.log(
        `- Último batch creado: ${resSupervisor.rows[0].last_batch_date}`
      );
    }
  } catch (error) {
    console.error("❌ Error en el script:", error);
  } finally {
    await clientWorktogether.end();
    await clientSupervisor.end();
    console.log("🔒 Conexiones cerradas.");
  }
}

main();
