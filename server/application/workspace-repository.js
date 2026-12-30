export class RevisionConflict extends Error {
  constructor(){super("Workspace revision conflict");this.code="REVISION_CONFLICT";}
}

// Repository contract: read() returns {workspace, revision}; compareAndSwap()
// atomically saves only when the expected revision still matches.
