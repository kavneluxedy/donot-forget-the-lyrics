import React from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import App from '../App';
import GetLyrics from '../Components/GetLyrics';

const ClientRouter = () => {

    return (
        <BrowserRouter>
            <Routes>
                <Route exact path="/" element={<App />} />

                <Route path="/play/:url" element={<GetLyrics />} />

            </Routes>
        </BrowserRouter>
    )
}

export default ClientRouter