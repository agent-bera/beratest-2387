const express = require('express');
const path = require('path');
const store = require('./lib/store');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const users = store.collection('users');
const snippets = store.collection('snippets');
const enquiries = store.collection('enquiries');

const SEED_USERS = [
  { name: 'Alice Johnson', email: 'alice@example.com', password: 'pass123', phone: '555-0101' },
  { name: 'Bob Smith', email: 'bob@example.com', password: 'pass456', phone: '555-0102' },
  { name: 'Carol Davis', email: 'carol@example.com', password: 'pass789', phone: '555-0103' }
];

const SEED_SNIPPETS = [
  { title: 'Hello World', html: '<h1>Hello</h1>', css: 'h1 { color: green; }', js: 'console.log("hello");', ownerEmail: 'alice@example.com' },
  { title: 'Button Demo', html: '<button id="btn">Click</button>', css: 'button { padding: 10px; }', js: 'document.getElementById("btn").onclick = () => alert("clicked");', ownerEmail: 'bob@example.com' },
  { title: 'Counter', html: '<div id="count">0</div><button id="inc">+</button>', css: 'div { font-size: 2em; }', js: 'let c = 0; document.getElementById("inc").onclick = () => { c++; document.getElementById("count").textContent = c; };', ownerEmail: 'alice@example.com' }
];

const SEED_ENQUIRIES = [
  { name: 'Diana', phone: '555-0201', message: 'How do I save snippets?' },
  { name: 'Eve', phone: '555-0202', message: 'Can I share snippets?' },
  { name: 'Frank', phone: '555-0203', message: 'Is there a premium version?' }
];

async function start() {
  await users.init(SEED_USERS);
  await snippets.init(SEED_SNIPPETS);
  await enquiries.init(SEED_ENQUIRIES);

  app.get('/api/health', (req, res) => {
    try {
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.post('/api/users', async (req, res) => {
    try {
      const { name, email, password, phone } = req.body;
      const created = await users.create({ name, email, password, phone });
      const { password: _, ...safe } = created;
      res.status(201).json(safe);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.post('/api/users/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const all = await users.list();
      const user = all.find(u => u.email === email && u.password === password);
      if (!user) {
        res.status(401).json({ error: 'invalid email or password' });
        return;
      }
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.get('/api/users', async (req, res) => {
    try {
      const all = await users.list();
      const safe = all.map(({ password, ...rest }) => rest);
      res.json(safe);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await users.get(Number(req.params.id));
      if (!user) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      const { password, ...safe } = user;
      res.json(safe);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.delete('/api/users/:id', async (req, res) => {
    try {
      const removed = await users.remove(Number(req.params.id));
      if (!removed) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.status(204).end();
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.post('/api/snippets', async (req, res) => {
    try {
      const { title, html, css, js, ownerEmail } = req.body;
      const created = await snippets.create({ title, html, css, js, ownerEmail });
      res.status(201).json(created);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.get('/api/snippets', async (req, res) => {
    try {
      const all = await snippets.list();
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.get('/api/snippets/:id', async (req, res) => {
    try {
      const snippet = await snippets.get(Number(req.params.id));
      if (!snippet) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.json(snippet);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.put('/api/snippets/:id', async (req, res) => {
    try {
      const { title, html, css, js, ownerEmail } = req.body;
      const updated = await snippets.update(Number(req.params.id), { title, html, css, js, ownerEmail });
      if (!updated) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.json(updated);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.delete('/api/snippets/:id', async (req, res) => {
    try {
      const removed = await snippets.remove(Number(req.params.id));
      if (!removed) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.status(204).end();
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.post('/api/enquiries', async (req, res) => {
    try {
      const { name, phone, message } = req.body;
      const created = await enquiries.create({ name, phone, message });
      res.status(201).json(created);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.get('/api/enquiries', async (req, res) => {
    try {
      const all = await enquiries.list();
      res.json(all);
    } catch (e) {
      res.status(500).json({ error: 'internal error' });
    }
  });

  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  app.use((err, req, res, next) => {
    res.status(500).json({ error: 'internal error' });
  });

  app.listen(PORT, () => {
    console.log(`BeraTest server running on port ${PORT}`);
  });
}

start().catch(e => {
  console.error('Failed to start server:', e);
  process.exit(1);
});

// Safety net added by Agent Bera: a throwing handler must not kill the app.
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && e.message); });
