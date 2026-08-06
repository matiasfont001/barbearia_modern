const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Conexão com o MySQL (Lê da Nuvem no Render ou Localmente no PC)
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "admin123",
  database: process.env.DB_NAME || "barbearia",
  port: process.env.DB_PORT || 3306,
  ssl: process.env.DB_HOST ? { rejectUnauthorized: false } : false,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Dados fixos
const services = [
  { id: 1, name: "Corte Clássico", duration: 45, price: 35 },
  { id: 2, name: "Corte + Barba", duration: 70, price: 55 },
  { id: 3, name: "Barba", duration: 30, price: 30 },
  { id: 4, name: "Corte + Sobrancelha", duration: 55, price: 45 }
];

const barbers = [
  { id: 1, name: "Lucas", specialty: "Cortes modernos" },
  { id: 2, name: "Rafael", specialty: "Barba e acabamento" },
  { id: 3, name: "Matheus", specialty: "Cortes clássicos" }
];

// --- ROTAS DA API ---

// Buscar serviços
app.get("/api/services", (_, res) => {
  res.json(services);
});

// Buscar barbeiros
app.get("/api/barbers", (_, res) => {
  res.json(barbers);
});

// Listar agendamentos do banco MySQL tratados para o Frontend
app.get("/api/appointments", async (req, res) => {
  const { date, barberId } = req.query;

  try {
    let query = "SELECT * FROM agendamentos WHERE 1=1";
    const params = [];

    if (date) {
      query += " AND data_hora LIKE ?";
      params.push(`${date}%`);
    }

    query += " ORDER BY data_hora ASC";

    const [linhas] = await pool.query(query, params);

    // Mapeia os dados do MySQL para a estrutura que o script.js/painel.html precisa
    const agendamentosFormatados = linhas.map((row) => {
      // row.data_hora pode vir como Date ou String
      const dt = new Date(row.data_hora);
      const dataStr = dt.toISOString().split("T")[0];
      const horaStr = dt.toTimeString().substring(0, 5);

      return {
        id: row.id,
        name: row.nome_cliente,
        service: row.servico,
        date: dataStr,
        time: horaStr,
        // Como 'servico' contém "Serviço com NomeDoBarbeiro", extraímos ou mantemos a busca flexível
        barberId: barberId ? Number(barberId) : null
      };
    });

    res.json(agendamentosFormatados);
  } catch (erro) {
    console.error("Erro ao buscar agendamentos:", erro);
    res.status(500).json({ error: "Erro ao listar agendamentos." });
  }
});

// Salvar agendamento no MySQL
app.post("/api/appointments", async (req, res) => {
  const { name, phone, serviceId, barberId, date, time } = req.body;

  if (!name || !phone || !serviceId || !barberId || !date || !time) {
    return res.status(400).json({ error: "Preencha todos os campos." });
  }

  const dataHoraFormatada = `${date} ${time}:00`;

  try {
    // Verifica se o mesmo horário e dia já está ocupado no banco
    const [existentes] = await pool.query(
      "SELECT id FROM agendamentos WHERE data_hora = ?",
      [dataHoraFormatada]
    );

    if (existentes.length > 0) {
      return res.status(409).json({ error: "Horário já reservado." });
    }

    const service = services.find((s) => s.id === Number(serviceId));
    const barber = barbers.find((b) => b.id === Number(barberId));

    const nomeCliente = `${name} (${phone})`;
    const detalheServico = `${service ? service.name : 'Serviço'} com ${barber ? barber.name : 'Barbeiro'}`;

    const insertQuery =
      "INSERT INTO agendamentos (nome_cliente, servico, data_hora) VALUES (?, ?, ?)";
    const [resultado] = await pool.execute(insertQuery, [
      nomeCliente,
      detalheServico,
      dataHoraFormatada
    ]);

    res.status(201).json({
      id: resultado.insertId,
      name,
      phone,
      service: service?.name,
      barber: barber?.name,
      date,
      time
    });
  } catch (erro) {
    console.error("Erro ao salvar no MySQL:", erro);
    res.status(500).json({ error: "Erro ao realizar agendamento." });
  }
});

// Cancelar agendamento no MySQL
app.delete("/api/appointments/:id", async (req, res) => {
  try {
    await pool.execute("DELETE FROM agendamentos WHERE id = ?", [req.params.id]);
    res.json({ message: "Agendamento cancelado" });
  } catch (erro) {
    console.error("Erro ao deletar:", erro);
    res.status(500).json({ error: "Erro ao cancelar agendamento." });
  }
});

// Fallback para abrir o painel em outras rotas
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "painel.html"));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Barbearia rodando em http://localhost:${PORT}`);
});