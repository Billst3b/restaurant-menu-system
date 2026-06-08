import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

// Configuração do Supabase Admin
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function main() {
  console.log("🌱 Starting seed...\n");

  // ============================================================
  // 1. Criar Restaurante
  // ============================================================
  console.log("📦 Creating restaurant...");

  const restaurant = await prisma.restaurant.upsert({
    where: { slug: "sabores-do-mar" },
    update: {},
    create: {
      name: "Sabores do Mar",
      slug: "sabores-do-mar",
      logoUrl: "https://placehold.co/200x200?text=Sabores+do+Mar",
    },
  });

  console.log(`✅ Restaurant created: ${restaurant.name}\n`);

  // ============================================================
  // 2. Criar usuários no Supabase Auth
  // ============================================================
  console.log("👤 Creating users in Supabase Auth...");

  const users = [
    { email: "admin@restaurante.com", password: "admin123456", role: "ADMIN", name: "Administrador" },
    { email: "carlos@restaurante.com", password: "waiter123456", role: "WAITER", name: "Carlos Silva" },
    { email: "ana@restaurante.com", password: "waiter123456", role: "WAITER", name: "Ana Santos" },
    { email: "chef@restaurante.com", password: "chef123456", role: "CHEF", name: "Chef João" },
  ];

  const createdUsers = [];

  for (const userData of users) {
    try {
      // Verificar se usuário já existe
      const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
      const existingUser = existingUsers.users.find(u => u.email === userData.email);
      
      let user;
      if (!existingUser) {
        const { data, error } = await supabaseAdmin.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true,
          user_metadata: { role: userData.role, name: userData.name },
        });
        
        if (error) {
          console.error(`❌ Error creating ${userData.email}:`, error.message);
          continue;
        }
        user = data.user;
        console.log(`✅ User created: ${userData.email}`);
      } else {
        user = existingUser;
        console.log(`ℹ️ User already exists: ${userData.email}`);
      }
      
      createdUsers.push({ ...userData, userId: user.id });
    } catch (error) {
      console.error(`❌ Failed to process ${userData.email}:`, error);
    }
  }

  console.log("");

  // ============================================================
  // 3. Criar Profiles (FORÇAR CRIAÇÃO)
  // ============================================================
  console.log("📝 Creating profiles...");

  for (const user of createdUsers) {
    try {
      const profile = await prisma.profile.upsert({
        where: { id: user.userId },
        update: {
          email: user.email,
          role: user.role as any,
        },
        create: {
          id: user.userId,
          email: user.email,
          role: user.role as any,
        },
      });
      console.log(`✅ Profile: ${profile.email} (${profile.role})`);
    } catch (error) {
      console.error(`❌ Failed to create profile for ${user.email}:`, error);
    }
  }

  console.log("");

  // ============================================================
  // 4. Verificar se os profiles foram criados
  // ============================================================
  const profiles = await prisma.profile.findMany();
  console.log(`📊 Total profiles in database: ${profiles.length}`);
  profiles.forEach(p => {
    console.log(`   - ${p.email} (${p.role})`);
  });

  console.log("");

  // ============================================================
  // 5. Criar Waiters
  // ============================================================
  console.log("👨‍🍳 Creating waiters...");

  const carlosUser = createdUsers.find(u => u.email === "carlos@restaurante.com");
  const anaUser = createdUsers.find(u => u.email === "ana@restaurante.com");

  if (carlosUser) {
    await prisma.waiter.upsert({
      where: { profileId: carlosUser.userId },
      update: {},
      create: {
        profileId: carlosUser.userId,
        restaurantId: restaurant.id,
        name: "Carlos Silva",
        phone: "+351 912 345 678",
        isActive: true,
      },
    });
    console.log("✅ Waiter created: Carlos Silva");
  }

  if (anaUser) {
    await prisma.waiter.upsert({
      where: { profileId: anaUser.userId },
      update: {},
      create: {
        profileId: anaUser.userId,
        restaurantId: restaurant.id,
        name: "Ana Santos",
        phone: "+351 923 456 789",
        isActive: true,
      },
    });
    console.log("✅ Waiter created: Ana Santos");
  }

  console.log("");

  // ============================================================
  // 6. Criar Chef
  // ============================================================
  console.log("👨‍🍳 Creating chef...");

  const chefUser = createdUsers.find(u => u.email === "chef@restaurante.com");
  
  if (chefUser) {
    await prisma.chef.upsert({
      where: { profileId: chefUser.userId },
      update: {},
      create: {
        profileId: chefUser.userId,
        restaurantId: restaurant.id,
        name: "Chef João",
        isActive: true,
      },
    });
    console.log("✅ Chef created: Chef João");
  }

  console.log("");

  // ============================================================
  // 7. Criar Mesas
  // ============================================================
  console.log("🪑 Creating tables...");

  const tables = [];
  for (let i = 1; i <= 6; i++) {
    const table = await prisma.table.upsert({
      where: { slug: `mesa-${i}` },
      update: {},
      create: {
        restaurantId: restaurant.id,
        number: i,
        slug: `mesa-${i}`,
        isActive: true,
        qrCodeUrl: `https://placehold.co/400x400?text=QR+Mesa+${i}`,
      },
    });
    tables.push(table);
    console.log(`✅ Table ${i} created`);
  }

  console.log(`\n🎉 Seed completed successfully!`);
  console.log("\n📋 Credenciais para login:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👑 ADMIN:");
  console.log("   Email: admin@restaurante.com");
  console.log("   Password: admin123456");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👨‍🍳 WAITERS:");
  console.log("   Carlos Silva: carlos@restaurante.com / waiter123456");
  console.log("   Ana Santos: ana@restaurante.com / waiter123456");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👨‍🍳 CHEF:");
  console.log("   Chef João: chef@restaurante.com / chef123456");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });