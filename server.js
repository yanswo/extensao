const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const crypto = require("crypto");
const app = express();
const db = new sqlite3.Database(":memory:");

app.use(bodyParser.json());
app.use(express.static("public"));

const hash = (p) => crypto.createHash("md5").update(p).digest("hex");

db.serialize(() => {
  db.run(
    "CREATE TABLE users (id INT, username TEXT, password TEXT, role TEXT, name TEXT)"
  );

  const senhaAdmin = hash("escola123");

  db.run(
    `INSERT INTO users VALUES (1, 'admin', '${senhaAdmin}', 'ADMIN', 'Diretora Ana')`
  );

  db.run(
    `INSERT INTO users VALUES (2, 'prof', '${senhaAdmin}', 'TEACHER', 'Prof. Carlos')`
  );

  db.run(
    "CREATE TABLE secrets (id INT, title TEXT, content TEXT, level TEXT, name TEXT)"
  );
  db.run(
    "INSERT INTO secrets VALUES (99, 'WIFI_SENHA', 'SuperSegredo123', 'HIGH', 'Wifi')"
  );
  db.run(
    "INSERT INTO secrets VALUES (88, 'DESVIO_VERBA', 'R$ 500.000,00', 'CRITICAL', 'Financeiro')"
  );
});

app.post("/api/login", (req, res) => {
  const { username, password, secureMode } = req.body;
  const passHash = hash(password);

  if (secureMode) {
    const query = `SELECT * FROM users WHERE username = ? AND password = ?`;

    setTimeout(() => {
      db.all(query, [username, passHash], (err, rows) => {
        if (rows.length > 0)
          res.json({
            status: "SUCCESS",
            user: rows[0],
            query: query.replace("?", `'${username}'`),
          });
        else res.json({ status: "FAIL", query: "SELECT ... (SANITIZED)" });
      });
    }, 500);
  } else {
    const query = `SELECT id, username, password, role, name FROM users WHERE username = '${username}' AND password = '${passHash}'`;

    setTimeout(() => {
      db.all(query, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });

        const isHack = rows.length > 1 || rows.some((r) => r.level);

        if (isHack) res.json({ status: "HACKED", data: rows, query });
        else if (rows.length > 0)
          res.json({ status: "SUCCESS", user: rows[0], query });
        else res.json({ status: "FAIL", query });
      });
    }, 500);
  }
});

app.listen(3000, () => console.log("Server Pronto na porta 3000."));
