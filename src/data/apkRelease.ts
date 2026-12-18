export interface ApkReleaseMetadata {
  owner: string;
  repo: string;
  version: string; // Semantic version tag, e.g. "v1.0.4"
  fileName: string;
  fileSize: string; // Exact size printed by release workflow, e.g. "6.00 MB"
  minAndroid: string;
  sha256: string; // 64-char lowercase hex printed by `.github/workflows/release-apk.yml`
}

// Automatically updated on `main` by `.github/workflows/release-apk.yml` on every `v*` tag release.
export const APK_VERSION = 'v1.0.7';
export const APK_FILE_SIZE = '6.00 MB';
export const APK_SHA256 = 'e3040dc142ecdaf8e8bc00779014d002ef8cad5208d182b9943910bac0a62da2';

export function buildApkFileName(version: string): string {
  return `imposter-offline-${version}-release.apk`;
}

export const APK_RELEASE: ApkReleaseMetadata = {
  owner: 'MiriyalaMonisahith',
  repo: 'imposter-pass-and-play',
  version: APK_VERSION,
  fileName: buildApkFileName(APK_VERSION),
  fileSize: APK_FILE_SIZE,
  minAndroid: 'Android 12+ (API 31)',
  sha256: APK_SHA256,
};

const GITHUB_RELEASE_ASSET_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/releases\/download\/v[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9_.-]+)?\/[A-Za-z0-9_.-]+\.apk$/;

const SHA256_HEX_PATTERN = /^[a-f0-9]{64}$/;

export function isSha256Published(hash: string): boolean {
  return SHA256_HEX_PATTERN.test(hash.trim().toLowerCase());
}

export function isOwnerConfigured(owner: string): boolean {
  return owner.trim().length > 0 && owner !== 'YOUR_GITHUB_USERNAME';
}

export function getValidatedApkDownloadUrl(meta: ApkReleaseMetadata = APK_RELEASE): string | null {
  if (!isOwnerConfigured(meta.owner)) return null;

  const fileName = buildApkFileName(meta.version);
  const candidate = `https://github.com/${meta.owner}/${meta.repo}/releases/download/${meta.version}/${fileName}`;
  if (!GITHUB_RELEASE_ASSET_PATTERN.test(candidate)) {
    return null;
  }

  return candidate;
}
