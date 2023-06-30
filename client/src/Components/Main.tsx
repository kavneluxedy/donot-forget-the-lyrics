import React from "react";
import GenerateRandomList from "./GenerateRandomList";

const Main = (): JSX.Element => {

    return (
        <>
            <GenerateRandomList />
            {/* <div id='main'>
                <div className="quizz-question">Begin Quizz Lyrics ...</div>
                <div className="quizz-card">1st Word</div>
                <div className="quizz-card">2nd Word</div>
                <div className="quizz-card">3rd Word</div>
                <div className="quizz-card">4th Word</div>
            </div> */}

            HELP US! Category of this song: <button>RAP</button> | <button>ROCK</button> | <button>POP</button> | <button>VARIETY</button>
        </>
    )
}

export default Main
