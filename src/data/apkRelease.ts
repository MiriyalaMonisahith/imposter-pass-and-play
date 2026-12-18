export interface ApkReleaseMetadata {
  owner: string;
  repo: string;
  version: string; // Semantic version tag, e.g. "v1.0.0"
  fileName: string;
  fileSize: string; // Exact size printed by release workflow, e.g. "4.8 MB"
  minAndroid: string;
  sha256: string; // 64-char lowercase hex printed by `.github/workflows/release-apk.yml`
}

// Update these values with the exact release tag, file size, and SHA-256 printed by
// `.github/workflows/release-apk.yml` after pushing a `v*` tag.
export const APK_RELEASE: ApkReleaseMetadata = {
  owner: 'MiriyalaMonisahith',
  repo: 'imposter-pass-and-play',
  version: 'v1.0.4',
  fileName: 'imposter-offline-v1.0.4-release.apk',
  fileSize: '6.00 MB',
  minAndroid: 'Android 12+ (API 31)',
  sha256: '281b822951811ddc4c46b074455876bd5ab6e7cbc70b96a470dabbf717fadb69',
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

  const candidate = `https://github.com/${meta.owner}/${meta.repo}/releases/download/${meta.version}/${meta.fileName}`;
  if (!GITHUB_RELEASE_ASSET_PATTERN.test(candidate)) {
    return null;
  }

  return candidate;
}
