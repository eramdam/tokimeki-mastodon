export class MissingMastoClientError extends Error {
  constructor() {
    super("Mastodon client not initialized yet!");
  }
}
