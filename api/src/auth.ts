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
        var token = await client.getToken({}).then(accessToken => accessToken.token)
    } catch (error) {
        console.error(error)
    } finally {
        return token;
    }
}