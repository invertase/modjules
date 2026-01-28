export function julesNuxtHandler(event: any, jules: any) {
  if (event.web?.request) {
    return jules.handler(event.web.request);
  }
  const req = event.toWebRequest?.() || event.request;
  return jules.handler(req);
}
