import useRandom from './useRandom';

const useSentence = async (properLyrics: string) => {
    console.log(properLyrics)

    // RegExp needed to separate breakLines "\n" from other words 
    const blRegExp = new RegExp(/(\n)/gm)

    const bracketRegExp = new RegExp(/^(\({1}).{1,}\){1}/mgi)

    // Create Sentences Array
    let sentences = properLyrics.replace(blRegExp, "_").replace(bracketRegExp, "").split("_")

    // Get a random integer will be the index of desired first word in random sentence
    let i = useRandom(sentences.length)

    try {
        // The sentence should contain 3 words
        // if (sentences[i].length > 3) {
        console.log(sentences[i])

        // Return random sentence from array
        return sentences[i].split(" ");
        // }

    } catch (error) {
        throw new Error(`Invalid sentence : Sentence length = ${error}`)
    }
}

export default useSentence