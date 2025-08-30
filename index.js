import express from "express";
import pg from "pg";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---- Postgres ----
function getClient() {
  return new pg.Client({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, // 🔹 corregido
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT)
  });
}

// ---- Helper para renderizar resultados en tabla ----
function renderTable(title, resultRows, headers) {
  const head = headers.map(h => `<th>${h}</th>`).join("");
  const rows = resultRows
    .map(r => {
      const cols = headers.map(h => `<td>${r[h]}</td>`).join("");
      return `<tr>${cols}</tr>`;
    })
    .join("");

  return `
  <!DOCTYPE html>
  <html lang="es">
  <head>
    <meta charset="UTF-8">
    <title>${title}</title>
    <link rel="stylesheet" href="/styles.css">
  </head>
  <body>
    <div class="container">
      <h2>${title}</h2>
      <table class="styled-table">
        <thead><tr>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <a class="btn" href="/menu">Volver al menú</a>
    </div>
  </body>
  </html>`;
}

// ---- Menú principal ----
app.get("/", (req, res) => res.redirect("/menu"));

app.get("/menu", (req, res) => {
  res.sendFile(path.join(__dirname, "views/menu.html"));
});

// ---- Consultas ----

// Consulta 1: Escalonada → Producto con precio máximo
app.get("/consulta1", async (req, res) => {
  const client = getClient();
  try {
    await client.connect();
    const result = await client.query(`
      SELECT product_name, unit_price
      FROM products
      WHERE unit_price = (SELECT MAX(unit_price) FROM products)
    `);
    await client.end();
    res.send(renderTable("Consulta 1 - Producto más caro", result.rows, ["product_name", "unit_price"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Consulta 2: Por columna → Productos + promedio de precios
app.get("/consulta2", async (req, res) => {
  const client = getClient();
  try {
    await client.connect();
    const result = await client.query(`
      SELECT product_name, unit_price,
             (SELECT AVG(unit_price) FROM products) AS avg_price
      FROM products
    `);
    await client.end();
    res.send(renderTable("Consulta 2 - Productos con promedio global", result.rows, ["product_name", "unit_price", "avg_price"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Consulta 3: Por fila → Producto más caro en categoría 1
app.get("/consulta3", async (req, res) => {
  const client = getClient();
  try {
    await client.connect();
    const result = await client.query(`
      SELECT product_name, unit_price, category_id
      FROM products
      WHERE category_id = 1
        AND unit_price = (
          SELECT MAX(unit_price)
          FROM products
          WHERE category_id = 1
        )
    `);
    await client.end();
    res.send(renderTable("Consulta 3 - Producto más caro de categoría 1", result.rows, ["product_name", "unit_price", "category_id"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ---- Iniciar servidor ----
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
