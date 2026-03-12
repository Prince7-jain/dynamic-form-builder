import express from 'express';
import { createServer as createViteServer } from 'vite';
import mongoose from 'mongoose';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-dev';

app.use(cors());
app.use(express.json());

// --- Database Setup ---
const MONGODB_URI = process.env.MONGODB_URI;
let useMongo = false;

// Mongoose Schemas
const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const formSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  title: String,
  description: String,
  fields: { type: Array, default: [] },
  styles: { type: Object, default: {} },
  isPublished: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const responseSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  formId: { type: String, required: true },
  answers: { type: Object, default: {} },
  submittedAt: { type: Date, default: Date.now }
});

const FormModel = mongoose.model('Form', formSchema);
const ResponseModel = mongoose.model('Response', responseSchema);
const UserModel = mongoose.model('User', userSchema);

// In-Memory Fallback Store
let memoryForms: any[] = [];
let memoryResponses: any[] = [];
let memoryUsers: any[] = [];

if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(() => {
      console.log('Connected to MongoDB Atlas');
      useMongo = true;
    })
    .catch(err => {
      console.error('MongoDB connection error:', err);
      console.log('Falling back to in-memory store.');
    });
} else {
  console.log('MONGODB_URI not provided. Using in-memory store for preview.');
  console.log('To connect to MongoDB Atlas, add MONGODB_URI to your environment variables.');
}

// --- Middleware ---
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- API Routes ---

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: uuidv4(), email, password: hashedPassword, createdAt: new Date() };

    if (useMongo) {
      const existingUser = await UserModel.findOne({ email });
      if (existingUser) return res.status(400).json({ error: 'Email already exists' });
      const user = new UserModel(newUser);
      await user.save();
    } else {
      if (memoryUsers.find(u => u.email === email)) return res.status(400).json({ error: 'Email already exists' });
      memoryUsers.push(newUser);
    }

    const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: newUser.id, email: newUser.email } });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    let user;

    if (useMongo) {
      user = await UserModel.findOne({ email });
    } else {
      user = memoryUsers.find(u => u.email === email);
    }

    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', authenticateToken, (req: any, res: any) => {
  res.json({ user: req.user });
});

// Get all forms
app.get('/api/forms', authenticateToken, async (req: any, res: any) => {
  try {
    if (useMongo) {
      const forms = await FormModel.find({ userId: req.user.id }).sort({ createdAt: -1 });
      res.json(forms);
    } else {
      res.json([...memoryForms].filter(f => f.userId === req.user.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch forms' });
  }
});

// Get a specific form
app.get('/api/forms/:id', async (req, res) => {
  try {
    if (useMongo) {
      const form = await FormModel.findOne({ id: req.params.id });
      if (!form) return res.status(404).json({ error: 'Form not found' });
      res.json(form);
    } else {
      const form = memoryForms.find(f => f.id === req.params.id);
      if (!form) return res.status(404).json({ error: 'Form not found' });
      res.json(form);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch form' });
  }
});

// Create a new form
app.post('/api/forms', authenticateToken, async (req: any, res: any) => {
  try {
    const newForm = {
      id: uuidv4(),
      userId: req.user.id,
      title: req.body.title || 'Untitled Form',
      description: req.body.description || '',
      fields: req.body.fields || [],
      styles: req.body.styles || {
        backgroundColor: '#ffffff',
        textColor: '#000000',
        fontFamily: 'Inter',
        primaryColor: '#3b82f6'
      },
      isPublished: req.body.isPublished || false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (useMongo) {
      const form = new FormModel(newForm);
      await form.save();
      res.status(201).json(form);
    } else {
      memoryForms.push(newForm);
      res.status(201).json(newForm);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to create form' });
  }
});

// Update a form
app.put('/api/forms/:id', authenticateToken, async (req: any, res: any) => {
  try {
    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    if (useMongo) {
      const form = await FormModel.findOneAndUpdate({ id: req.params.id, userId: req.user.id }, updateData, { new: true });
      if (!form) return res.status(404).json({ error: 'Form not found or unauthorized' });
      res.json(form);
    } else {
      const index = memoryForms.findIndex(f => f.id === req.params.id && f.userId === req.user.id);
      if (index === -1) return res.status(404).json({ error: 'Form not found or unauthorized' });
      memoryForms[index] = { ...memoryForms[index], ...updateData };
      res.json(memoryForms[index]);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update form' });
  }
});

// Delete a form
app.delete('/api/forms/:id', authenticateToken, async (req: any, res: any) => {
  try {
    if (useMongo) {
      const form = await FormModel.findOneAndDelete({ id: req.params.id, userId: req.user.id });
      if (!form) return res.status(404).json({ error: 'Form not found or unauthorized' });
      await ResponseModel.deleteMany({ formId: req.params.id });
      res.json({ success: true });
    } else {
      const formExists = memoryForms.some(f => f.id === req.params.id && f.userId === req.user.id);
      if (!formExists) return res.status(404).json({ error: 'Form not found or unauthorized' });
      memoryForms = memoryForms.filter(f => f.id !== req.params.id);
      memoryResponses = memoryResponses.filter(r => r.formId !== req.params.id);
      res.json({ success: true });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete form' });
  }
});

// Duplicate a form
app.post('/api/forms/:id/duplicate', authenticateToken, async (req: any, res: any) => {
  try {
    let originalForm;
    if (useMongo) {
      originalForm = await FormModel.findOne({ id: req.params.id, userId: req.user.id });
    } else {
      originalForm = memoryForms.find(f => f.id === req.params.id && f.userId === req.user.id);
    }

    if (!originalForm) return res.status(404).json({ error: 'Form not found or unauthorized' });

    const newForm = {
      id: uuidv4(),
      userId: req.user.id,
      title: `${originalForm.title} (Copy)`,
      description: originalForm.description,
      fields: originalForm.fields,
      styles: originalForm.styles,
      isPublished: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (useMongo) {
      const form = new FormModel(newForm);
      await form.save();
      res.status(201).json(form);
    } else {
      memoryForms.push(newForm);
      res.status(201).json(newForm);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to duplicate form' });
  }
});

// Submit a response
app.post('/api/responses/:formId', async (req, res) => {
  try {
    const newResponse = {
      id: uuidv4(),
      formId: req.params.formId,
      answers: req.body.answers || {},
      submittedAt: new Date()
    };

    if (useMongo) {
      const response = new ResponseModel(newResponse);
      await response.save();
      res.status(201).json(response);
    } else {
      memoryResponses.push(newResponse);
      res.status(201).json(newResponse);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit response' });
  }
});

// Get responses for a form
app.get('/api/responses/:formId', authenticateToken, async (req: any, res: any) => {
  try {
    // First verify the user owns the form
    let form;
    if (useMongo) {
      form = await FormModel.findOne({ id: req.params.formId, userId: req.user.id });
    } else {
      form = memoryForms.find(f => f.id === req.params.formId && f.userId === req.user.id);
    }
    
    if (!form) return res.status(404).json({ error: 'Form not found or unauthorized' });

    if (useMongo) {
      const responses = await ResponseModel.find({ formId: req.params.formId }).sort({ submittedAt: -1 });
      res.json(responses);
    } else {
      const responses = memoryResponses
        .filter(r => r.formId === req.params.formId)
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
      res.json(responses);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

// --- Vite Middleware ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
