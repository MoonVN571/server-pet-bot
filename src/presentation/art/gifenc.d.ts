declare module 'gifenc' {
  interface FrameOptions {
    palette?: [number, number, number][];
    delay?: number;
    repeat?: number;
    transparent?: boolean;
    transparentIndex?: number;
    dispose?: number;
  }
  function GIFEncoder(): {
    writeFrame(index: Uint8Array, width: number, height: number, options?: FrameOptions): void;
    finish(): void;
    bytes(): Uint8Array;
  };
  const gifenc: { GIFEncoder: typeof GIFEncoder };
  export default gifenc;
}
