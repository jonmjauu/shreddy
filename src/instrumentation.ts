export async function register() {
  // Scheduled backups run in the Node.js server only, not at build time or on the edge.
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { startBackupSchedule } = await import("./lib/backup");
    startBackupSchedule();
  }
}
