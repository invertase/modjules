export function julesNextJsHandler(jules: any) {
  const handler = async (req: Request) => {
    return jules.handler(req);
  };

  return {
    GET: handler,
    POST: handler,
  };
}
