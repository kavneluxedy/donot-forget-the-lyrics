import React, { useState } from 'react'

const GetAnySentence = ({ lyrics }: { lyrics: string }) => {

    const [randomSentence, setRandomSentence] = useState<Array<string>>([""])
    const [randomInt, setRandomInt] = useState<number>(0);

    return (
        <pre>{lyrics}</pre>
    )
}

export default GetAnySentence