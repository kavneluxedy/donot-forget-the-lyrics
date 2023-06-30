import { getSongById } from "genius-lyrics-api";
import authenticate from "./auth.js";

type Song = {
    id: number,
    title: string,
    url: string,
    lyrics: string,
    albumArt: string
}

type SongData = {
    artist?: string;
    date?: string;
    img?: string;
    song: {
        full_title?: string;
        header_image?: string;
        release_date?: string;
        stats?: {
            pageviews?: number;
        },
        lyrics_state?: string;
        title?: string;
        artist: string;
        artist_names?: string;
        header_image_thumbnail_url?: string;
        url?: string;
    };
}

type Resp = {
    title?: string;
    artist?: string;
    img?: string;
    url?: string;
    date?: string;
}

/**
* Generate a pseudo-random between 0 and max, it will be used as an id song 
*/
function generateRandomInt(max = 100000) {
    let id = (Math.random() * max);
    id = Math.floor(id);
    return id;
};

/**
 * Returns the final list of songs
 * @param {number} listLength The maximum number of songs to get, 
 * must to be more than 1 to avoid infinite loop which occurs when the first song found is a song without pageviews stat
 * @returns { Promise<[{}] | string> }
*/
export async function generateRandomSong(): Promise<Song> {
    const accessTokenObject = await authenticate();
    // const response = [{}];

    // try {
    // for (let i = 0; i < listLength; i++) {
    // await getSongById(generateRandomInt(), await accessTokenObject.token.access_token)
    // .then(async (songData: SongData) => {

    //     if (songData?.song?.stats) {

    //         // ? Si il y a un compteur de nombre de vues pour la page de la musique actuelle
    //         if (songData?.song.stats.pageviews) { // ? The filter can be stats.pageviews, lyrics_state or others... 
    //             console.table([`PAGEVIEWS for ${songData?.song?.url}`, songData?.song?.stats.pageviews])
    //             console.log(`${i + 1}/${listLength}`);
    //             // if (songData?.song.language === "fr") {
    //             // }
    //             if (songData?.song.lyrics_state === "complete") {
    //                 const newData = { title: songData.song.title, artist: songData.song.artist || songData.song.artist_names, img: songData.song.header_image_thumbnail_url, url: songData.song.url };

    //                 // ? On ajoute cette musique à la liste des musiques retournées par la réponse
    //                 response.push(newData);
    //             }
    //         } else {
    //             console.error(`\n NOT FOUND PAGEVIEWS STATISTIC for ${songData?.song?.full_title || songData?.song?.title || songData?.song?.url} !!!! \n`)
    //             let song: Resp = {};

    //             if (songData.song.artist_names) {
    //                 song.artist = songData.song.artist_names
    //             }

    //             if (songData.song.release_date) {
    //                 song.date = songData.song.release_date
    //             }

    //             if (songData.song.header_image) {
    //                 song.img = songData.song.header_image_thumbnail_url
    //             }

    //             // }
    //             response.push(song);
    //             // Need to reduce this index while objectif(found pageviewed songs) isn't reached yet
    //             i--;
    //         }
    //     } else {
    //         console.error("\n NO STATS \n")
    //         i--;
    //     }
    // })

    // }

    // if (response.length > 0) {
    //     // ? Quand il y a des résultats renvoyés par getSongById()
    //     return response;
    // } else {
    const result = await getSongById(generateRandomInt(), accessTokenObject.token.access_token);
    if (result)
        return result;
    else
        return await getSongById(generateRandomInt(), accessTokenObject.token.access_token);

    // console.error("Response no contains song");
    // return "Response no contains song"
    // }
    // }

    // } catch (err) {
    //     // console.error(err);
    //     console.error("ERROR");
    // }
    // }
}