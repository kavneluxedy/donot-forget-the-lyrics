/* eslint-disable no-useless-escape */
import React, { useCallback, useEffect, useState } from 'react'
import useRandom from '../hooks/useRandom';
import useSentence from '../hooks/useSentence';

const DropWords = ({ lyrics }: { lyrics: string }) => {

    const [properLyrics, setProperLyrics] = useState<string>("")
    // const [properLyricsArray, setProperLyricsArray] = useState<Array<string>>([])
    const [randomSentence, setRandomSentence] = useState<Array<string> | undefined>([])
    const [wordsToRetrieve, setWordsToRetrieve] = useState<Array<string | string[] | undefined>>([])
    const [randomInt, setRandomInt] = useState<number>(0);




    useEffect(() => {
        const dropWords = (wordsToDropParameter = 3) => {
            if (randomSentence) {
                if ((randomSentence!.length - wordsToDropParameter) >= 0) {
                    for (let i = 0; i < randomSentence!.length; i++) {

                        // ? Drop 3 randoms and consecutives words
                        if (i === randomInt) {
                            setWordsToRetrieve([...wordsToRetrieve, randomSentence[i], randomSentence[i + 1], randomSentence[i + 2]])
                            return [randomSentence[i], randomSentence[i + 1], randomSentence[i + 2]]
                        }
                    }
                }
            }
        }
        dropWords(3)
    }, [randomInt, randomSentence, wordsToRetrieve])



    useEffect(() => {
        const SetRandomInt = () => {
            setRandomInt(useRandom(randomSentence.length))
        }
        if (randomInt === 0) SetRandomInt()
    }, [randomInt, randomSentence.length])



    useEffect(() => {
        if (wordsToRetrieve.length > 3) console.log(wordsToRetrieve)
    }, [wordsToRetrieve])






    // useEffect(() => {
    //     if (properLyricsArray) console.log(properLyricsArray)
    // }, [properLyricsArray])





    // useEffect(() => {

    // // RegExp needed to separate breakLines "\n" from other words
    //     const blRegExp = new RegExp(/(\n)/gm)

    //     if (properLyrics === "") setProperLyrics(lyrics.replace(utilRegExp, ""))
    //     if (properLyricsArray.length === 0) setProperLyricsArray([...properLyrics.replace(blRegExp, "_").split("_")])
    // }, [lyrics, properLyrics, properLyricsArray.length])

    useEffect(() => {
        const SetSentence = async () => {
            setRandomSentence(await useSentence(properLyrics));
        }

        if (randomSentence!.length === 0) SetSentence()
    }, [properLyrics, randomSentence])

    return (
        <pre>{properLyrics}</pre>
    )
}

export default DropWords