import "dotenv/config";
import authenticate from './src/auth.js';
import cors from 'cors'
import express from 'express'
import { getSongById, pingGenius, searchSong } from './src/genius.js';

const port = process.env.PORT || 8000;

// Add a list of allowed origins.
// If you have more origins you would like to add, you can add them to the array below.
const allowedOrigins = ["http://localhost:3000", "http://127.0.0.1:3000"];

const options = {
    origin: allowedOrigins
};

const app = express()
app.use(cors(options))
app.use(express.json());

const accessToken = process.env.GENIUS_CLIENT_ACCESS_TOKEN ?? (await authenticate() as { access_token: string }).access_token;

app.get('/genius/ping', async (req, res) => {
    try {
        res.send(await pingGenius(accessToken))
    } catch (error) {
        res.status(502).send(String(error))
    }
})

app.get('/search/:title/:artist', async (req, res) => {
    try {
        res.send(await searchSong(accessToken, req.params.title, req.params.artist))
    } catch (error) {
        res.status(502).send(String(error))
    }
})

app.get('/songs/:id', async (req, res) => {
    try {
        res.send(await getSongById(accessToken, req.params.id))
    } catch (error) {
        res.status(502).send(String(error))
    }
})

app.listen(port, () => console.log(`Listen on ${port}`))
