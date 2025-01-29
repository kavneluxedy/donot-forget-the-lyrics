import "dotenv/config";
import authenticate from './src/auth.js';
import cors from 'cors'
import express, { Request, Response } from 'express'
import generateRandomSong from "./src/generateRandomSong.js";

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

const accessTokenObject = await authenticate();

// app.get('/start', async (req: Request, res: Response) => {
// const song = await generateRandomSong();
// const lyrics = getLyrics(song.url)
// console.log(await lyrics)

// return res.send(song);
// })

// app.get('/songs/:id', async (req: Request, res: Response) => {
//     const result = await getSongById(req.params.id, accessTokenObject.token.access_token)
//     res.send(result)
// })

// app.get('/search/:title/:artist', async (req: { params: { artist: any; title: any; }; }, res: { send: (arg0: any) => void; }) => {
//     const result = await searchSong(accessTokenObject.token.access_token, req.params.artist, req.params.title)
//     res.send(result)
// })

app.use('/fetch', async function (req, res, next) {
    console.log(await generateRandomSong());
    next();
});

app.listen(port, () => console.log(`Listen on ${port}`))
