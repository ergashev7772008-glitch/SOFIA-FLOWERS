import type {NextApiRequest, NextApiResponse} from 'next';
import {createAppServer} from '../../server';
const app = createAppServer();
export const config = {api: {bodyParser: false, externalResolver: true}};
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  (await app)(req, res);
}
