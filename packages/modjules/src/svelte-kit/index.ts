export function julesSvelteKitHandler(jules: any, { event, resolve }: any) {
  if (event.url.pathname.startsWith('/api/jules')) {
    return jules.handler(event.request);
  }
  return resolve(event);
}
