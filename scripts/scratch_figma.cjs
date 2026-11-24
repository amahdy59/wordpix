const { loadEnv } = require("./lib/env.cjs");
loadEnv();

async function run() {
  const token = process.env.FIGMA_TOKEN;
  console.log("Token exists:", !!token);
  const fileKey = "VYDjIBBKS9g9pDpbuOZe8M";
  const res = await fetch(`https://api.figma.com/v1/files/${fileKey}`, {
    headers: { "X-Figma-Token": token }
  });
  console.log("Status:", res.status);
  const data = await res.json();
  if (!res.ok) {
    console.error("Error response:", data);
    return;
  }
  console.log("File Name:", data.name);
  console.log("Pages:", data.document?.children?.map(c => ({ id: c.id, name: c.name, type: c.type, childrenCount: c.children?.length })));
}

run().catch(console.error);
