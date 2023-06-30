import React from 'react';
import ReactDOM from 'react-dom/client';
import './static/css/index.css';
import ClientRouter from './utils/ClientRouter';

const root = ReactDOM.createRoot(
	document.getElementById('root') as HTMLElement
);
root.render(
	<React.StrictMode>
		<ClientRouter />
	</React.StrictMode>
);
