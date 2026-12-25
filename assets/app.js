const KDF_ITERATIONS = 600_000;
const form = document.querySelector("#encrypt-form");
const messageInput = document.querySelector("#message");
const passphraseInput = document.querySelector("#passphrase");
const confirmInput = document.querySelector("#confirm-passphrase");
const statusElement = document.querySelector("#status");
const outputPanel = document.querySelector("#output-panel");
const outputElement = document.querySelector("#output");
const encoder = new TextEncoder();

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function deriveAesKey(passphrase, salt) {
  const material = await crypto.subtle.importKey(
    "raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: KDF_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
}

document.querySelector("#toggle-passphrase").addEventListener("click", event => {
  const showing = passphraseInput.type === "text";
  passphraseInput.type = showing ? "password" : "text";
  confirmInput.type = showing ? "password" : "text";
  event.currentTarget.textContent = showing ? "Show" : "Hide";
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  outputPanel.hidden = true;
  statusElement.textContent = "";

  const message = messageInput.value;
  const passphrase = passphraseInput.value;
  const confirmation = confirmInput.value;

  if (passphrase !== confirmation) {
    statusElement.textContent = "The passphrases do not match.";
    return;
  }
  if (passphrase.length < 12) {
    statusElement.textContent = "Use a longer passphrase (at least 12 characters; a longer random phrase is better).";
    return;
  }
  if (!window.crypto?.subtle) {
    statusElement.textContent = "Web Crypto is unavailable. Open this tool from HTTPS or a secure local origin in a modern browser.";
    return;
  }

  const button = document.querySelector("#encrypt-button");
  button.disabled = true;
  button.textContent = "Encrypting…";

  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt);
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      key,
      encoder.encode(message)
    );

    const payload = {
      version: 1,
      cipher: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations: KDF_ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext))
    };

    outputElement.value = JSON.stringify(payload, null, 2);
    outputPanel.hidden = false;
    statusElement.textContent = "Encryption complete. Your passphrase was not stored or transmitted.";
    document.querySelector("#output-status").textContent = "";
    outputPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    statusElement.textContent = `Encryption failed: ${error.message}`;
  } finally {
    button.disabled = false;
    button.textContent = "Encrypt message";
  }
});

document.querySelector("#copy-button").addEventListener("click", async () => {
  const status = document.querySelector("#output-status");
  try {
    await navigator.clipboard.writeText(outputElement.value);
    status.textContent = "Copied. Paste the complete JSON into a .txt message file.";
  } catch {
    outputElement.focus();
    outputElement.select();
    status.textContent = "Clipboard access was blocked. The text is selected; copy it manually.";
  }
});

document.querySelector("#download-button").addEventListener("click", () => {
  const blob = new Blob([outputElement.value + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "encrypted-message.txt";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  document.querySelector("#output-status").textContent = "Downloaded encrypted-message.txt.";
});
