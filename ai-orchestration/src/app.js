import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import agentRouter from './routes/agent.routes.js';

const app = express();

// Middleware
app.use(morgan('dev'));
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost'],
    credentials: true
}));
app.use(express.json());

// Routes
app.get('/api/status/healthz', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Router

app.use('/api/ai', agentRouter);

export default app;
