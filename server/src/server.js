import express from 'express';
import cors from 'cors';

const app = express();
const port = process.env.PORT ?? 4000;
const origin = process.env.CLIENT_ORIGIN ?? 'http://localhost:3000';

app.use(cors({ origin }));
app.use(express.json());

const messages = [
  {
    id: 'seed-1',
    author: 'Hệ thống',
    text: 'Chào mừng bạn đến với React Chat Space!',
    timestamp: Date.now(),
  },
];

app.get('/health', (_, res) => {
  res.json({ status: 'ok' });
});

app.get('/messages', (_, res) => {
  res.json(messages);
});

app.post('/messages', (req, res) => {
  const { author, text } = req.body ?? {};

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Tin nhắn không hợp lệ.' });
  }

  const trimmedAuthor = typeof author === 'string' && author.trim() ? author.trim() : 'Ẩn danh';
  const message = {
    id: `msg-${crypto.randomUUID?.() ?? Date.now()}`,
    author: trimmedAuthor,
    text: text.trim(),
    timestamp: Date.now(),
  };

  messages.push(message);
  res.status(201).json(message);
});

app.listen(port, () => {
  console.log(`Chat API server running at http://localhost:${port}`);
});
