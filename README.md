# Encrypter

A standalone browser-based tool that encrypts text into a JSON payload for the Bulletin project.

## Use

Serve this folder from HTTPS or a secure local origin, then open `index.html`. Enter a message and a passphrase (twice), then choose **Encrypt message**. Copy the JSON or download it as a `.txt` file.

For a phone-friendly private workflow, keep the source repository private and run/serve the tool from a trusted private environment. Do not assume that a private GitHub repository makes its GitHub Pages website private.

## Cryptography

- AES-256-GCM with a 128-bit authentication tag
- PBKDF2-HMAC-SHA256 with 600,000 iterations
- Fresh cryptographically random 16-byte salt per message
- Fresh cryptographically random 12-byte IV per message
- UTF-8 input/output (including emoji)

The passphrase is never included in the payload, sent to a server, or persisted by this app. The salt and IV are public metadata, not secrets.

## Important

Use a strong, unique passphrase and keep a copy somewhere safe. There is no recovery mechanism. Anyone who obtains the ciphertext can attempt offline passphrase guesses, so do not use short or predictable phrases.
