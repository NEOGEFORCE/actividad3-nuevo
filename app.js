require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");
const path = require("path");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");

// ---- Configuración desde .env ----
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || "northwind",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASS || "123"
});

// ---- Helper para mostrar resultados ----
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
  res.send(`
  <!DOCTYPE html>
  <html lang="es">
  <head>
    <meta charset="UTF-8">
    <title>Menú Consultas</title>
    <link rel="stylesheet" href="/styles.css">
  </head>
  <body>
    <div class="container">
      <h1>Consultas SQL - Northwind</h1>

      <h2>1) Escalonada</h2>
      <p>Producto con el precio máximo</p>
      <a class="btn" href="/consulta1">Ejecutar consulta 1</a>

      <h2>2) Por columna</h2>
      <p>Productos con el precio promedio agregado</p>
      <a class="btn" href="/consulta2">Ejecutar consulta 2</a>

      <h2>3) Por fila</h2>
      <p>Producto más caro dentro de la categoría 1</p>
      <a class="btn" href="/consulta3">Ejecutar consulta 3</a>
    </div>
  </body>
  </html>
  `);
});

// ---- Consultas ----

// Consulta 1: Escalonada
app.get("/consulta1", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT product_name, unit_price
      FROM products
      WHERE unit_price = (SELECT MAX(unit_price) FROM products)
    `);
    res.send(renderTable("Consulta 1 - Producto más caro", result.rows, ["product_name", "unit_price"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Consulta 2: Por columna
app.get("/consulta2", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT product_name, unit_price,
             (SELECT AVG(unit_price) FROM products) AS avg_price
      FROM products
    `);
    res.send(renderTable("Consulta 2 - Productos con promedio global", result.rows, ["product_name", "unit_price", "avg_price"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// Consulta 3: Por fila (categoría 1 fija)
app.get("/consulta3", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT product_name, unit_price, category_id
      FROM products
      WHERE category_id = 1
        AND unit_price = (
          SELECT MAX(unit_price)
          FROM products
          WHERE category_id = 1
        )
    `);
    res.send(renderTable("Consulta 3 - Producto más caro de categoría 1", result.rows, ["product_name", "unit_price", "category_id"]));
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ---- Iniciar servidor ----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
