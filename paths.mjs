/* Where a module lives on disk, from its own import.meta.url.

   Not url.pathname. On Windows that pathname is "/C:/Users/dell/...", and joining the rest of the
   path onto it produces "C:\C:\Users\dell\..." — the ENOENT that stopped the server on his laptop
   (Windows 10, Node 26). fileURLToPath also decodes %20, so a folder with a space in its name opens
   instead of turning into "...%20...". */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const dirOf = (moduleUrl) => path.dirname(fileURLToPath(moduleUrl));
