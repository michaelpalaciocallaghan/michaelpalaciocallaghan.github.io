import {counts} from './counts.js'
export default {
  fetch(request, env) {
    if(new URL(request.url).pathname==='/api/counts')return counts(request,env.DB)
    return new Response('Not found',{status:404})
  }
}
