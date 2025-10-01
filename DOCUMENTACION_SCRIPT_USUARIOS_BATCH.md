# Script de Análisis de Usuarios y Batches

# Crear la base del script

paso 1:
Se inicializa el proyecto de node

```bash
npm init -y
```

Paso 2:
se crea el `nvmrc` para poner la version que se esta

Paso 3.
se instala tipe script y dependencias

```bash
# Dependencias principales
npm install pg dotenv

# Dependencias de desarrollo (TypeScript y tipos)
npm install -D typescript ts-node @types/node @types/pg
```

Para ejecutar el archivo use este comando:

```bash
ts-node usuarios-batch.ts
```

## 📋 Descripción del Script

Este script realiza un análisis de métricas por workspace (espacio de trabajo) conectándose a dos bases de datos diferentes:

- **Base de datos Supervisor**: Analiza las integraciones activas por workspace basándose en la creación de batches
- **Base de datos Worktogether**: Cuenta los equipos por workspace

## 🎯 Objetivo

El script permite obtener un reporte consolidado que muestra para cada workspace:

- Número de equipos en Worktogether
- Número de integraciones activas en Supervisor (basado en la creación de batches)
- Fecha del último batch creado

## 🛠️ Tecnologías Utilizadas

- **Node.js** con **TypeScript**
- **PostgreSQL** (conexión mediante la librería `pg`)
- **dotenv** para manejo de variables de entorno

## 📁 Estructura de Archivos Necesarios

```
proyecto/
├── package.json
├── tsconfig.json
├── .env
├── usuarios-batch.ts
└── node_modules/
```

## 🚀 Configuración e Instalación

### 1. Inicializar el proyecto

```bash
npm init -y
```

### 2. Instalar dependencias

```bash
# Dependencias principales
npm install pg dotenv

# Dependencias de desarrollo
npm install -D typescript ts-node @types/node @types/pg
```

### 3. Configurar TypeScript

Crear el archivo `tsconfig.json`:

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "target": "esnext",
    "types": [],
    "sourceMap": true,
    "declaration": true,
    "declarationMap": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "strict": true,
    "jsx": "react-jsx",
    "verbatimModuleSyntax": false,
    "isolatedModules": true,
    "noUncheckedSideEffectImports": true,
    "moduleDetection": "force",
    "skipLibCheck": true
  }
}
```

### 4. Configurar variables de entorno

Crear el archivo `.env` con las siguientes variables:

```env
# Base de datos Supervisor
SUPERVISOR_MANAGEMENT_API_DATABASE_HOST=tu_host_supervisor
SUPERVISOR_MANAGEMENT_API_DATABASE_PORT=5432
SUPERVISOR_MANAGEMENT_API_DATABASE_USERNAME=tu_usuario_supervisor
SUPERVISOR_MANAGEMENT_API_DATABASE_PASSWORD=tu_password_supervisor
SUPERVISOR_MANAGEMENT_API_DATABASE_DATABASE=tu_db_supervisor

# Base de datos Worktogether
WORKTOGETHER_DATABASE_HOST=tu_host_worktogether
WORKTOGETHER_DATABASE_PORT=5432
WORKTOGETHER_DATABASE_USERNAME=tu_usuario_worktogether
WORKTOGETHER_DATABASE_PASSWORD=tu_password_worktogether
WORKTOGETHER_DATABASE_NAME=tu_db_worktogether
```

## 📝 Código del Script

Crear el archivo `usuarios-batch.ts`:

```typescript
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
    // Establecer conexiones
    await clientSupervisor.connect();
    console.log("✅ Conectado a Supervisor");

    await clientWorktogether.connect();
    console.log("✅ Conectado a Worktogether");

    // Definir los workspaces a analizar
    const workspaces = {
      Fincomun: "",
      Maxikash: "",
      // ... agregar más workspaces según sea necesario
    };

    // Iterar sobre cada workspace
    for (const [name, id] of Object.entries(workspaces)) {
      // Consulta a Supervisor: Integraciones activas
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

      // Consulta a Worktogether: Equipos por workspace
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

      // Mostrar resultados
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
    // Cerrar conexiones
    await clientWorktogether.end();
    await clientSupervisor.end();
    console.log("🔒 Conexiones cerradas.");
  }
}

main();
```

## ⚡ Ejecución del Script

```bash
# Ejecutar directamente con ts-node
npx ts-node usuarios-batch.ts

# O compilar y ejecutar
npx tsc usuarios-batch.ts
node usuarios-batch.js
```

## 📊 Explicación de las Consultas SQL

### Consulta a Supervisor (Integraciones Activas)

```sql
select count(distinct sri.id) as total_integraciones_activas,
       max(cb.created_at) as last_batch_date
from sales_representatives sr
inner join sales_representative_integrations sri on sri.sales_representative_id = sr.id
inner join call_batch cb on cb.integration_id = sri.id
where sr.workspace_id = $1
  and sri.deleted_at is null
  and cb.total_items > 0
```

**Propósito**:

- Cuenta las integraciones únicas que están activas (no eliminadas)
- Solo considera integraciones que han generado batches con elementos (`total_items > 0`)
- Obtiene la fecha del último batch creado

**Lógica**: Una integración se considera "activa" si ha creado al menos un batch con elementos

### Consulta a Worktogether (Equipos por Workspace)

```sql
select count(distinct wt.id) as total_teams
from team_user_workspaces tuw
inner join workspace_teams wt on wt.id = tuw.team_id
where wt.workspace_id = $1
  and tuw.deleted_at is null
```

**Propósito**:

- Cuenta los equipos únicos en un workspace específico
- Solo considera equipos que no han sido eliminados

## 🔧 Personalización

### Agregar nuevos workspaces

Modificar el objeto `workspaces` en el script:

```typescript
const workspaces = {
  NuevoCliente: "nuevo-workspace-id-uuid",
  // ... otros workspaces
};
```

### Modificar consultas

Las consultas SQL pueden ser modificadas según las necesidades específicas de análisis.

## 📋 Salida Esperada

```
✅ Conectado a Supervisor
✅ Conectado a Worktogether

Workspace: Fincomun
- Equipos: 5
- Integraciones activas: 12
- Último batch creado: 2025-09-30T10:30:00.000Z

Workspace: Maxikash
- Equipos: 8
- Integraciones activas: 15
- Último batch creado: 2025-09-30T09:15:00.000Z

🔒 Conexiones cerradas.
```

## ⚠️ Consideraciones Importantes

1. **Seguridad**: Nunca commites el archivo `.env` al repositorio
2. **Conexiones**: El script maneja apropiadamente el cierre de conexiones
3. **Error Handling**: Incluye manejo de errores y limpieza de recursos
4. **Performance**: Las consultas están optimizadas con filtros apropiados

## 🧪 Testing

Para probar el script:

1. Verificar que las variables de entorno estén correctamente configuradas
2. Confirmar conectividad a ambas bases de datos
3. Ejecutar el script en un entorno de desarrollo primero
4. Validar que los resultados sean consistentes con los datos esperados
