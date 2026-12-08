require('dotenv').config();
const express = require('express'), mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), helmet = require('helmet'), cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }));

// ---------- Models ----------
const S = mongoose.Schema;
const model = (n, def, coll) => mongoose.model(n, new S(def, { timestamps: true }), coll);
const Counter = mongoose.model('Counter', new S({ _id: String, n: Number }));
const nextId = async (p) =>
  p + (await Counter.findByIdAndUpdate(p, { $inc: { n: 1 } }, { new: true, upsert: true })).n;

const User = model('User', {
  name: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
}, 'staff');
const Category = model('Category', {
  catId: { type: String, unique: true }, name: { type: String, required: true, unique: true, trim: true },
}, 'item_categories');
const Item = model('Item', {
  itemId: { type: String, unique: true }, name: { type: String, required: true, trim: true },
  category: { type: String, required: true }, quantity: { type: Number, required: true, min: 0 },
  threshold: { type: Number, default: 10, min: 0 }, srp: { type: Number, required: true, min: 0 },
  capital: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['AVAILABLE', 'UNAVAILABLE'], default: 'AVAILABLE' }, addedBy: String,
}, 'inventory_items');
const Sale = model('Sale', {
  tId: { type: String, unique: true },
  items: [{ itemId: String, name: String, price: Number, quantity: Number, returnedQty: { type: Number, default: 0 } }],
  total: Number, payment: Number, change: Number, processedBy: String,
}, 'sales');
const Ret = model('Ret', {
  rId: String, transactionId: String, itemId: String, itemName: String, quantity: Number,
  reason: String, status: { type: String, enum: ['GOOD', 'DAMAGED'] }, processedBy: String,
}, 'returns');
const Restock = model('Restock', {
  rsId: String, itemName: String, category: String, before: Number, added: Number, price: Number,
}, 'restocks');

// ---------- Helpers ----------
const sign = (u) => jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '2h' });
const check = (req, res, next) => {
  const e = validationResult(req);
  if (!e.isEmpty()) return res.status(400).json({ message: e.array()[0].msg });
  next();
};
const revoked = new Set(); // tokens that were logged out
const auth = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').split(' ')[1];
    if (revoked.has(token)) throw new Error('revoked');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    req.token = token;
    next();
  } catch { res.status(401).json({ message: 'Please log in again' }); }
};
const admin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admins only' }));
const h = (fn) => (req, res) => fn(req, res).catch((e) =>
  res.status(e.code === 11000 ? 409 : 400).json({ message: e.code === 11000 ? 'Already exists' : e.message || 'Request failed' }));
const num = (f) => body(f).isFloat({ min: 0 }).withMessage(f + ' must be 0 or more');

// ---------- Auth ----------
app.post('/api/auth/register',
  body('name').trim().isLength({ min: 2 }).withMessage('Name is too short'),
  body('username').trim().toLowerCase().isLength({ min: 3 }).withMessage('Username must be 3+ characters'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  check, h(async (req, res) => {
    const { name, username, password } = req.body;
    if (await User.findOne({ username })) return res.status(409).json({ message: 'Username already taken' });
    const first = (await User.countDocuments()) === 0;
    const u = await User.create({ name, username, password: await bcrypt.hash(password, 12), role: first ? 'admin' : 'staff' });
    res.status(201).json({ token: sign(u), user: { name: u.name, username: u.username, role: u.role } });
  }));

app.post('/api/auth/login',
  body('username').trim().toLowerCase().notEmpty(), body('password').isString().notEmpty(),
  check, h(async (req, res) => {
    const u = await User.findOne({ username: req.body.username });
    if (!u || !(await bcrypt.compare(req.body.password, u.password)))
      return res.status(401).json({ message: 'Invalid username or password' });
    res.json({ token: sign(u), user: { name: u.name, username: u.username, role: u.role } });
  }));

app.post('/api/auth/logout', auth, (req, res) => {
  revoked.add(req.token);
  res.json({ message: 'Logged out successfully' });
});

// ---------- Account / Users ----------
app.get('/api/auth/status', h(async (req, res) =>
  res.json({ setup: (await User.countDocuments()) === 0 })));

// Change my own name, username, password
app.put('/api/users/me', auth, h(async (req, res) => {
  const u = await User.findById(req.user.id);
  if (!u) return res.status(404).json({ message: 'User not found' });
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  if (name.length < 2) throw new Error('Name is too short');
  if (username.length < 3) throw new Error('Username must be 3+ characters');
  if (req.body.newPassword) {
    if (!(await bcrypt.compare(String(req.body.currentPassword || ''), u.password)))
      throw new Error('Current password is incorrect');
    if (String(req.body.newPassword).length < 8) throw new Error('New password must be at least 8 characters');
    u.password = await bcrypt.hash(String(req.body.newPassword), 12);
  }
  u.name = name;
  u.username = username;
  await u.save();
  res.json({ name: u.name, username: u.username });
}));

// Delete my own account (needs username + password)
app.post('/api/auth/delete-account', h(async (req, res) => {
  const u = await User.findOne({ username: String(req.body.username || '').trim().toLowerCase() });
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password)))
    return res.status(401).json({ message: 'Incorrect password' });
  if (u.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1)
    throw new Error('Cannot delete the only admin account');
  await u.deleteOne();
  res.json({ message: 'Account deleted' });
}));

// Admin: manage accounts
const pub = (u) => ({ id: u._id, name: u.name, username: u.username, role: u.role, createdAt: u.createdAt });

app.get('/api/users', auth, admin, h(async (req, res) =>
  res.json((await User.find().sort('createdAt')).map(pub))));

app.post('/api/users', auth, admin,
  body('name').trim().isLength({ min: 2 }).withMessage('Name is too short'),
  body('username').trim().toLowerCase().isLength({ min: 3 }).withMessage('Username must be 3+ characters'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  check, h(async (req, res) => {
    const { name, username, password, role } = req.body;
    const u = await User.create({
      name, username, password: await bcrypt.hash(password, 12), role: role === 'admin' ? 'admin' : 'staff',
    });
    res.status(201).json(pub(u));
  }));

app.put('/api/users/:id', auth, admin, h(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Not found' });
  const role = req.body.role === 'admin' ? 'admin' : 'staff';
  if (u.role === 'admin' && role !== 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1)
    throw new Error('Cannot demote the only admin');
  if (req.body.name && String(req.body.name).trim()) u.name = String(req.body.name).trim();
  if (req.body.username && String(req.body.username).trim()) u.username = String(req.body.username).trim().toLowerCase();
  u.role = role;
  if (req.body.password) {
    if (String(req.body.password).length < 8) throw new Error('Password must be at least 8 characters');
    u.password = await bcrypt.hash(String(req.body.password), 12);
  }
  await u.save();
  res.json(pub(u));
}));

app.delete('/api/users/:id', auth, admin, h(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Not found' });
  if (String(u._id) === String(req.user.id)) throw new Error('Use "Delete my account" for your own account');
  await u.deleteOne();
  res.json({ message: 'Deleted' });
}));

// ---------- Lists ----------
const list = (path, M, sort) => app.get(path, auth, h(async (req, res) => res.json(await M.find().sort(sort))));
list('/api/categories', Category, 'createdAt');
list('/api/items', Item, 'createdAt');
list('/api/sales', Sale, '-createdAt');
list('/api/returns', Ret, '-createdAt');
list('/api/restocks', Restock, '-createdAt');

// ---------- Categories ----------
app.post('/api/categories', auth, body('name').trim().notEmpty().withMessage('Category name required'), check,
  h(async (req, res) => res.status(201).json(await Category.create({ catId: await nextId('IC'), name: req.body.name }))));

app.put('/api/categories/:id', auth, admin, body('name').trim().notEmpty().withMessage('Category name required'), check,
  h(async (req, res) => {
    const c = await Category.findOne({ catId: req.params.id });
    if (!c) return res.status(404).json({ message: 'Not found' });
    const old = c.name;
    c.name = req.body.name;
    await c.save();
    await Item.updateMany({ category: old }, { category: c.name });
    res.json(c);
  }));

app.delete('/api/categories/:id', auth, admin, h(async (req, res) => {
  const c = await Category.findOne({ catId: req.params.id });
  if (!c) return res.status(404).json({ message: 'Not found' });
  if (await Item.countDocuments({ category: c.name })) throw new Error('Cannot delete: items still use this category');
  await c.deleteOne();
  res.json({ message: 'Deleted' });
}));

// ---------- Items ----------
app.post('/api/items', auth,
  body('name').trim().notEmpty().withMessage('Item name required'),
  body('category').trim().notEmpty().withMessage('Category required'),
  num('quantity'), num('threshold'), num('srp'), num('capital'), check,
  h(async (req, res) => {
    const { name, category, quantity, threshold, srp, capital, status } = req.body;
    res.status(201).json(await Item.create({
      itemId: await nextId('IT'), name, category, quantity, threshold, srp, capital,
      status: status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE', addedBy: req.user.name,
    }));
  }));

app.put('/api/items/:id', auth, h(async (req, res) => {
  const u = {};
  for (const k of ['name', 'category']) if (req.body[k] && String(req.body[k]).trim()) u[k] = String(req.body[k]).trim();
  for (const k of ['threshold', 'srp', 'capital']) {
    if (req.body[k] !== '' && req.body[k] != null) {
      const n = Number(req.body[k]);
      if (!(n >= 0)) throw new Error(k + ' must be 0 or more');
      u[k] = n;
    }
  }
  const it = await Item.findOneAndUpdate({ itemId: req.params.id }, u, { new: true });
  it ? res.json(it) : res.status(404).json({ message: 'Not found' });
}));

app.put('/api/items/:id/status', auth, h(async (req, res) => {
  if (!['AVAILABLE', 'UNAVAILABLE'].includes(req.body.status)) throw new Error('Invalid status');
  res.json(await Item.findOneAndUpdate({ itemId: req.params.id }, { status: req.body.status }, { new: true }));
}));

app.post('/api/items/:id/restock', auth, h(async (req, res) => {
  const q = Number(req.body.quantity);
  if (!Number.isInteger(q) || q <= 0) throw new Error('Quantity must be a whole number above 0');
  const it = await Item.findOne({ itemId: req.params.id });
  if (!it) return res.status(404).json({ message: 'Not found' });
  const before = it.quantity;
  it.quantity += q;
  await it.save();
  await Restock.create({ rsId: await nextId('BR'), itemName: it.name, category: it.category, before, added: q, price: it.srp });
  res.json(it);
}));

app.delete('/api/items/:id', auth, admin, h(async (req, res) => {
  await Item.findOneAndDelete({ itemId: req.params.id });
  res.json({ message: 'Deleted' });
}));

// ---------- Transactions (sales) ----------
app.post('/api/sales', auth, h(async (req, res) => {
  const cart = Array.isArray(req.body.items) ? req.body.items : [];
  if (!cart.length) throw new Error('Cart is empty');
  const lines = [];
  for (const c of cart) {
    const q = Number(c.quantity);
    const it = await Item.findOne({ itemId: String(c.itemId) });
    if (!it || it.status !== 'AVAILABLE') throw new Error('Item unavailable');
    if (!Number.isInteger(q) || q <= 0 || q > it.quantity) throw new Error('Not enough stock for ' + it.name);
    lines.push({ it, q });
  }
  const items = lines.map(({ it, q }) => ({ itemId: it.itemId, name: it.name, price: it.srp, quantity: q }));
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const payment = Number(req.body.payment);
  if (!(payment >= total)) throw new Error('Payment is less than the total');
  for (const { it, q } of lines) await Item.updateOne({ _id: it._id }, { $inc: { quantity: -q } });
  res.status(201).json(await Sale.create({
    tId: await nextId('T'), items, total, payment, change: payment - total, processedBy: req.user.name,
  }));
}));

// ---------- Returns ----------
app.post('/api/returns', auth, h(async (req, res) => {
  const { transactionId, itemId, reason, status } = req.body;
  const q = Number(req.body.quantity);
  if (!['GOOD', 'DAMAGED'].includes(status)) throw new Error('Invalid status');
  const t = await Sale.findOne({ tId: String(transactionId) });
  const line = t && t.items.find((i) => i.itemId === String(itemId));
  if (!line) throw new Error('Transaction item not found');
  if (!Number.isInteger(q) || q <= 0 || q > line.quantity - line.returnedQty) throw new Error('Invalid return quantity');
  line.returnedQty += q;
  await t.save();
  if (status === 'GOOD') await Item.updateOne({ itemId: line.itemId }, { $inc: { quantity: q } });
  res.status(201).json(await Ret.create({
    rId: await nextId('RI'), transactionId: t.tId, itemId: line.itemId, itemName: line.name,
    quantity: q, reason: String(reason || '').slice(0, 200), status, processedBy: req.user.name,
  }));
}));

// ---------- Start ----------
mongoose.connect(process.env.MONGO_URI).then(async () => {
  if (!(await Category.countDocuments()))
    for (const n of ['Bars', 'Pipes', 'Rods', 'Sheets', 'Tiles', 'Paint & Coatings', 'Lighting', 'Electrical', 'Sealants', 'Accessories'])
      await Category.create({ catId: await nextId('IC'), name: n });
  app.listen(process.env.PORT || 5000, () => console.log('API running on port', process.env.PORT || 5000));
});