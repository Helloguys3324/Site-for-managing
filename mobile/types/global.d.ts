declare module '*.css' {
  const content: { [className: string]: string };
  export default content;
}
declare module './*.css' {
  const content: { [className: string]: string };
  export default content;
}
declare module '*/*.css' {
  const content: { [className: string]: string };
  export default content;
}

declare global {
  var NodeJS: any;
  var gc: any;
  var global: any;
}
export {};
