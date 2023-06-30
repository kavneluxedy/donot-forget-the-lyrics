import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import DropWords from './DropWords';
import GetAnySentence from './GetAnySentence';
import useLyrics from '../hooks/useLyrics';

const GetLyrics = () => {

    const urlParams = useParams();
    const [lyrics, setLyrics] = useState<string>("");

    useEffect(() => {

        const parser = new DOMParser();

        const fetchLyrics = async () => {
            const cleanUrl = `http://localhost:8000/${urlParams.url}`;

            await fetch(cleanUrl)
                .then(res => res.text())
                .then(txt => parser.parseFromString(txt, 'text/html'))
                .then(doc => doc.body)
                .then(body => { setLyrics(body.innerHTML); return body.innerHTML }) // .replace(/\\n/g, "<br>")
                .catch(err => console.error(err))
        }

        if (lyrics === "") fetchLyrics();

    }, [urlParams, lyrics])

    return (
        <>
            {(lyrics !== undefined) &&
                < GetAnySentence lyrics={lyrics} />
                // <DropWords lyrics={lyrics} />
            }
        </>
    )
}

export default GetLyrics