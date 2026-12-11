import original from './src/worker.js';
import {withNetwork} from './shared/site-network/network-directory.mjs';
export default {
  ...original,
  fetch(request,env,ctx) {
    return withNetwork({request,waitUntil:promise=>ctx.waitUntil(promise)},()=>original.fetch(request,env,ctx));
  }
};
