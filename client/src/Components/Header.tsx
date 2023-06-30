import React from 'react';
import donut from '../static/images/donut.jpg';

const Header = () => {
    return (
        <header id="header">
            <div id="header-title">
                <h1>
                    Don<img id="donut" src={donut} width={30} alt='donut' />t Forget The Lyrics !
                </h1>
            </div>
        </header>
    )
}

export default Header