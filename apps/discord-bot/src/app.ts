import express from 'express';
import discordRoutes from './routes/discord.routes';

const app = express();

app.use(express.json());
app.use('/discord', discordRoutes);

export default app;
