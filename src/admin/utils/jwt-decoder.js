const base64UrlDecode = (str) => {
  try {
    const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad =
      base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    const binaryStr = atob(base64 + pad);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const decodedText = new TextDecoder().decode(bytes);
    return JSON.parse(decodedText);
  } catch (error) {
    const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad =
      base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    return JSON.parse(atob(base64 + pad));
  }
};

export const decodeJWT = (token) => {
  if (!token || typeof token !== "string") {
    throw new Error("Invalid JWT token: token is missing or not a string.");
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT token.");
  }

  const payload = base64UrlDecode(parts[1]);
  return {
    payload,
    exp: payload.exp || null,
  };
};