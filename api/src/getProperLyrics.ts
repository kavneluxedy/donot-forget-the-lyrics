export default async function getProperLyrics({ lyrics }: { lyrics: string; }) {
    // RegExp needed to drop [Intro, Verse, Chorus, Hook, Outro, Extra infos... ] from lyrics
    const utilRegExp = new RegExp(/(\n{0,})(\[)\w+(.{0,}[1-9a-z]{0,})/mig)
    // RegExp needed to separate breakLines "\n" from lyrics
    const blRegExp = new RegExp(/(\n)/gm)

    try {
        let cleanLyrics = (lyrics.replace(utilRegExp, "").replace(blRegExp, ""));
        console.log(cleanLyrics)
        return cleanLyrics;
    } catch (error) {
        console.log(error)
    }
    finally { console.log("clean lyrics finished") }
}