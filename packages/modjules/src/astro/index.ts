export function julesAstroHandler(jules: any) {
  return (ctx: any) => jules.handler(ctx.request);
}
