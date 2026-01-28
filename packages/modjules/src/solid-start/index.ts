export function julesSolidStartHandler(jules: any) {
  const handler = async (event: any) => {
    return jules.handler(event.request);
  };
  return {
    GET: handler,
    POST: handler,
  };
}
