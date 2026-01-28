export function julesTanStackStartHandler(jules: any) {
  return () => ({
    loader: async ({ request }: { request: Request }) => {
      return jules.handler(request);
    },
    action: async ({ request }: { request: Request }) => {
      return jules.handler(request);
    }
  });
}
