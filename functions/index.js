const { onRequest } = require("firebase-functions/v2/https");
const { GoogleGenerativeAI } = require("@google/generative-ai");

exports.generateReport = onRequest({
  cors: true,
  secrets: ["GEMINI_API_KEY"],
  timeoutSeconds: 120
}, async (req, res) => {
  // CORS extra headers
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).send("");
  }

  try {
    const data = req.body;
    if (!data || !data.prompt) {
      return res.status(400).send({ error: "O campo 'prompt' é obrigatório no corpo do JSON." });
    }

    const apiKey = data.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).send({ 
        error: "Nenhuma chave de API fornecida. Por favor, configure a chave GEMINI_API_KEY no Firebase ou passe sua chave local." 
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = data.model || "gemini-2.5-flash";
    const model = genAI.getGenerativeModel({ model: modelName });

    const result = await model.generateContent(data.prompt);
    const response = await result.response;
    const text = response.text();

    return res.status(200).send({ text });
  } catch (err) {
    return res.status(500).send({ error: err.message || err.toString() });
  }
});
