declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    FACTLY_EDITOR?: string;
    BUCKET?: R2Bucket;
  }
}
