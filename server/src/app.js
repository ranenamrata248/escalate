
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Escalate API is running!",
    status: "success"
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    application: "Escalate",
    timestamp: new Date().toISOString()
  });
});

module.exports = app;
