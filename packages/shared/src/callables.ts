// The shape every domain's callable contract follows (HLD section 8). A contract maps each callable
// name to the input it accepts and the output it returns. The browser adapter and apps/functions both
// import the same contract, so the two sides cannot drift apart.
export type CallableSpec = { input: unknown; output: unknown };
export type CallableContract = Record<string, CallableSpec>;
