import React, { useEffect, useState } from 'react'
import { To, useNavigate } from 'react-router-dom';

type Song = {
    id: number,
    title: string,
    url: string,
    lyrics: string,
    albumArt: string
}

const GenerateRandomList = () => {
    const nav = useNavigate();

    const navigate = (link: To) => {
        nav(link);
    }

    const [data, setData] = useState<Array<Song>>([]);

    useEffect(() => {
        const fetchData = async () => {
            await fetch('http://localhost:8000/fetch')
                .then(json => JSON.parse(JSON.stringify(json)))
                .then(json => setData([...data, json]))
                .then(() => { if (data.length) console.log(data) })
                .catch((error: any) => console.error(error));
        }

        { if (data.length >= 4) { console.log("FETCH FINISHED") } else { fetchData() }; }
    })

    return (
        <div id="main">
            {(data) &&
                <>
                    {
                        data.map((song, i) => {
                            return (
                                <div key={i} className="song-card" >
                                    <h3>{song.title}</h3>
                                    <img src={song.albumArt} alt='' width={250} />
                                    <button onClick={e => navigate(`play/${song.url}`)}>I CHOOSE IT</button>
                                </div>
                            )
                        })
                    }
                </>
            }
        </div>
    )
}

export default GenerateRandomList