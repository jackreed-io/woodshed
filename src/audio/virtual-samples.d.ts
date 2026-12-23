declare module 'virtual:samples' {
  /** "piano/A1.mp3" → base64, in the one-file build; empty elsewhere. */
  const inlined: Record<string, string>;
  export default inlined;
}
