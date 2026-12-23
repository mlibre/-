#!/usr/bin/env bash
set -euo pipefail

# Generates a permanent Android release signing keystore (PKCS#12, RSA-4096, valid 30 years).
# Compatible natively with both Java keytool and Android Gradle / apksigner.
# Output is stored in android-signing/ (gitignored — NEVER commit private keys!).

OUT_DIR="${1:-android-signing}"
ALIAS="${ANDROID_KEY_ALIAS:-prophets-release}"
DAYS="${ANDROID_KEY_DAYS:-10950}"
DNAME="${ANDROID_KEY_DNAME:-/CN=Dastanhaye Payambaran/OU=Kids Stories/O=Dastanhaye Payambaran/C=IR}"

mkdir -p "$OUT_DIR"

if [ -f "$OUT_DIR/prophets-release.p12" ]; then
  echo "Keystore already exists at $OUT_DIR/prophets-release.p12 — refusing to overwrite."
  exit 1
fi

PASS="${ANDROID_KEYSTORE_PASSWORD:-$(openssl rand -base64 24 | tr -d '/+=\n' | cut -c1-24)}"

TMP_KEY="$(mktemp)"
TMP_CRT="$(mktemp)"
trap 'rm -f "$TMP_KEY" "$TMP_CRT"' EXIT

openssl req -x509 -newkey rsa:4096 -sha256 -days "$DAYS" -nodes \
  -keyout "$TMP_KEY" \
  -out "$TMP_CRT" \
  -subj "$DNAME" >/dev/null 2>&1

openssl pkcs12 -export \
  -in "$TMP_CRT" \
  -inkey "$TMP_KEY" \
  -name "$ALIAS" \
  -out "$OUT_DIR/prophets-release.p12" \
  -passout "pass:$PASS"

base64 -w 0 "$OUT_DIR/prophets-release.p12" > "$OUT_DIR/prophets-release.p12.base64.txt"
SHA256_FP="$(openssl x509 -in "$TMP_CRT" -noout -fingerprint -sha256 | cut -d= -f2)"
SHA1_FP="$(openssl x509 -in "$TMP_CRT" -noout -fingerprint -sha1 | cut -d= -f2)"

cat > "$OUT_DIR/CREDENTIALS.txt" <<EOF
Android Permanent Release Keystore (KEEP SAFE & NEVER COMMIT TO GIT)
==================================================================
Keystore file : $OUT_DIR/prophets-release.p12
Store type    : PKCS12
Key alias     : $ALIAS
Store password: $PASS
Key password  : $PASS
Validity      : $DAYS days (~30 years)
SHA-256       : $SHA256_FP
SHA-1         : $SHA1_FP

GitHub Repository Secrets to configure (Settings -> Secrets and variables -> Actions):
- ANDROID_KEYSTORE_BASE64  : full single-line contents of $OUT_DIR/prophets-release.p12.base64.txt
- ANDROID_KEYSTORE_PASSWORD: $PASS
- ANDROID_KEY_ALIAS        : $ALIAS
- ANDROID_KEY_PASSWORD     : $PASS
EOF

chmod 600 "$OUT_DIR/prophets-release.p12" "$OUT_DIR/prophets-release.p12.base64.txt" "$OUT_DIR/CREDENTIALS.txt"
echo "Generated permanent keystore at $OUT_DIR/prophets-release.p12"
echo "Alias   : $ALIAS"
echo "SHA-256 : $SHA256_FP"
echo "SHA-1   : $SHA1_FP"
