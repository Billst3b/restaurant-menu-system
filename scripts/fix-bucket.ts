// scripts/fix-bucket.ts
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("❌ Faltam variáveis de ambiente.");
  console.error("   NEXT_PUBLIC_SUPABASE_URL:", SUPABASE_URL ? "✅" : "❌");
  console.error("   SUPABASE_SERVICE_ROLE_KEY:", SERVICE_KEY ? "✅" : "❌");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
const BUCKET = "profile-images";

async function main() {
  console.log(`\n🔧 A actualizar bucket "${BUCKET}"...\n`);

  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) {
    console.error("❌ Erro ao listar buckets:", listError.message);
    return;
  }

  console.log(`   Buckets: ${buckets?.map((b) => b.name).join(", ") || "nenhum"}`);
  const exists = buckets?.some((b) => b.name === BUCKET);

  if (!exists) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
      fileSizeLimit: 10 * 1024 * 1024,
    });
    if (error) console.error("❌ Erro ao criar:", error.message);
    else console.log("✅ Bucket criado!");
    return;
  }

  const { error } = await supabase.storage.updateBucket(BUCKET, {
    public: true,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
    fileSizeLimit: 10 * 1024 * 1024,
  });

  if (error) console.error("❌ Erro:", error.message);
  else {
    console.log(`✅ Bucket "${BUCKET}" actualizado!`);
    console.log("   • Público: sim");
    console.log("   • MIME types: jpeg, png, webp, gif, avif");
    console.log("   • Limite: 10 MB\n");
  }
}

main().catch(console.error);