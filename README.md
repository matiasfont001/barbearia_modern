# Black Beard — Site de Barbearia

Site moderno e responsivo com API REST de agendamentos.

## Como executar

1. Instale Node.js.
2. Abra o terminal nesta pasta.
3. Execute:
   npm install
   npm start
4. Acesse:
   http://localhost:3000

## API

- GET /api/services
- GET /api/barbers
- GET /api/appointments?date=2026-08-01&barberId=1
- POST /api/appointments
- DELETE /api/appointments/:id

## Observação

Os agendamentos deste exemplo ficam em memória e são perdidos quando o servidor reinicia.
Para uso real, substitua o array `appointments` por um banco de dados (MySQL, PostgreSQL, MongoDB etc.).
Também é possível adicionar WhatsApp, login administrativo, pagamentos e confirmação automática.
