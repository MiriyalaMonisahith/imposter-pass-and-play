'use client';

import { useState } from 'react';
import { Check, Copy, Download, FileCheck2, ShieldAlert, ShieldCheck, Terminal } from 'lucide-react';
import {
  APK_RELEASE,
  getValidatedApkDownloadUrl,
  isSha256Published,
} from '@/data/apkRelease';

export function ApkDownloadCard() {
  const [copiedHash, setCopiedHash] = useState(false);

  const downloadUrl = getValidatedApkDownloadUrl(APK_RELEASE);
  const hashReady = isSha256Published(APK_RELEASE.sha256);

  const handleCopyHash = async () => {
    if (!hashReady) return;
    try {
      await navigator.clipboard.writeText(APK_RELEASE.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section className="glass-card mx-auto max-w-2xl rounded-3xl border-purple-400/35 p-6 shadow-glowCyan sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
            <FileCheck2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-sans text-xl font-bold text-white">Verified Android APK</h2>
            <p className="text-xs text-slate-400">
              Signed release binary served directly from GitHub Releases
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          v2/v3 Signed • Zero Permissions
        </span>
      </div>

      {/* Release Specs */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Version
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-white">{APK_RELEASE.version}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            File Size
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-cyan-300">{APK_RELEASE.fileSize}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Requirement
          </p>
          <p className="mt-1 text-xs font-bold text-slate-200">{APK_RELEASE.minAndroid}</p>
        </div>
      </div>

      {/* SHA-256 Checksum Box */}
      <div className="mt-4 rounded-2xl border border-purple-300/15 bg-[#0F051E]/85 p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Official SHA-256 Checksum
          </span>
          <button
            type="button"
            disabled={!hashReady}
            onClick={() => void handleCopyHash()}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copiedHash ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Hash</span>
              </>
            )}
          </button>
        </div>
        <p className="break-all font-mono text-xs text-slate-200">
          {hashReady
            ? APK_RELEASE.sha256
            : 'Update src/data/apkRelease.ts with the SHA-256 printed by the v* GitHub Actions release.'}
        </p>
      </div>

      {/* Official Download Action */}
      <div className="mt-4">
        {downloadUrl ? (
          <a
            href={downloadUrl}
            download={APK_RELEASE.fileName}
            rel="noopener noreferrer"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-6 font-sans text-base font-bold text-white shadow-glowImposter transition hover:brightness-110"
          >
            <Download className="h-5 w-5" />
            <span>Download Official APK ({APK_RELEASE.version})</span>
          </a>
        ) : (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Download button activates once <code>owner</code> and <code>sha256</code> in{' '}
              <code>src/data/apkRelease.ts</code> are set to your official{' '}
              <code>https://github.com/&lt;owner&gt;/&lt;repo&gt;/releases/download/...</code>{' '}
              release asset.
            </span>
          </div>
        )}
      </div>

      {/* User Verification Instructions */}
      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <Terminal className="h-3.5 w-3.5 text-cyan-400" />
          <span>Verify integrity before installing</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Compare your downloaded APK hash against the SHA-256 above using{' '}
          <code className="text-slate-200">sha256sum {APK_RELEASE.fileName}</code> (macOS/Linux)
          or{' '}
          <code className="text-slate-200">certutil -hashfile {APK_RELEASE.fileName} SHA256</code>{' '}
          (Windows). Only install if the 64-character hex string matches identically.
        </p>
      </div>
    </section>
  );
}

export default ApkDownloadCard;
