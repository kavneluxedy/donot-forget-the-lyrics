import { ClientCredentials } from 'simple-oauth2';

const config = {
    client: {
        id: process.env.GENIUS_CLIENT_ID,
        secret: process.env.GENIUS_CLIENT_SECRET
    },
    auth: {
        tokenHost: process.env.GENIUS_TOKEN_HOST
    }
}

export default async function authenticate() {
    const client = new ClientCredentials(config)
    try {
        return await client.getToken({})
    } catch (error) {
        console.log('Access Token error : ', error.message)
    }
}