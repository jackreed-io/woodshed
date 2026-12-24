declare module 'virtual:chordnet' {
  /** The chord model as base64, in the one-file build; empty elsewhere (it is fetched when first needed). */
  const model: string;
  export default model;
}
