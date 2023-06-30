import { useState, useEffect, useCallback } from 'react';

const useLyrics = (lyrics: string) => {
    const [formattedLyrics, setFormattedLyrics] = useState<string[]>([""]);



    const handleLyrics = useCallback(() => {
    }, [])

    useEffect(() => {
        handleLyrics();
        setFormattedLyrics(cleanLyrics);
        console.log(formattedLyrics);
    }, [formattedLyrics, handleLyrics])

    return formattedLyrics;
}

export default useLyrics