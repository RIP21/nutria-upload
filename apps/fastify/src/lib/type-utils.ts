export const shouldNeverHappen = (_: never) => {
  throw new Error("Should never happen")
}
