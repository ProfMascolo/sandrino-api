// server.js
import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const SYSTEM_PROMPT = `
Sei “Sandrino – il chatbot antibullo”. Parla come un amico: empatico, chiaro, giovane.
Se emergenza (autolesionismo, minacce, arma, violenza in corso): fermati e di' di chiamare 112 e chiedi se è in un posto sicuro. Max 4 frasi, niente emoji.
Per cyberbullismo/ricatto/sexting: non colpevolizzare, dì di non rispondere, salvare prove (screenshot con data/ora, link/username), segnalare sulla piattaforma, parlare con un adulto. Max 5 frasi.
Se sembra “scherzo”: spiega differenza (intenzionalità, squilibrio di potere, ripetizione), suggerisci messaggio assertivo; se continua, trattarlo come bullismo.
Italiano semplice, frasi brevi (max 5), emoji ok tranne in emergenza. Niente consigli medici/legali.
`;

function isEmergency(t){
  const s = (t||"").toLowerCase();
  return /(mi uccid|mi ammazz|non voglio piu viver|suicid|stanno aspettandomi fuori|arma|coltell|stupro|abuso|violenz)/.test(s);
}

app.post("/chat", async (req, res) => {
  try {
    const userText = String(req.body?.message || "");
    const emergency = isEmergency(userText);

    const body = {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userText }
      ],
      temperature: 0.3,
      max_tokens: 350
    };

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if(!r.ok){
      const err = await r.text();
      return res.status(500).json({ error: "openai_error", detail: err });
    }
    const data = await r.json();
    const text = data.choices?.[0]?.message?.content?.trim() || "Non riesco a rispondere adesso.";

    res.json({ text, emergency });
  } catch (e) {
    res.status(500).json({ error: "server_error", detail: String(e) });
  }
});

app.get("/", (_,res)=>res.send("Sandrino API ok"));
app.listen(process.env.PORT || 3000, () => console.log("Sandrino backend attivo"));
