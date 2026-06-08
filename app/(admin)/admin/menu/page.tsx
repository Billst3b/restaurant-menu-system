// app/(admin)/admin/menu/page.tsx
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AdminMenuClient } from "./admin-menu-client";

export default async function AdminMenuPage() {
  await requireAdmin();

  // Buscar todas as categorias com os seus itens
  const categories = await prisma.menuCategory.findMany({
    orderBy: { position: "asc" },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: {
          stock: true,
          ingredients: {
            include: { ingredient: true }
          }
        },
      },
    },
  });

  // Buscar todos os ingredientes
  const ingredients = await prisma.ingredient.findMany({
    orderBy: { name: "asc" },
  });

  // Converter Decimal para number
  const convertedCategories = categories.map(cat => ({
    ...cat,
    items: cat.items.map(item => ({
      ...item,
      price: Number(item.price),
    }))
  }));

  console.log("📊 Menu Page - Categories found:", categories.length);

  return (
    <div>
      {/* Debug info - remove depois */}
      <div className="bg-yellow-100 text-yellow-800 text-xs p-2 m-2 rounded">
        Debug: {categories.length} categorias encontradas
      </div>
      <AdminMenuClient 
        categories={convertedCategories} 
        allIngredients={ingredients} 
      />
    </div>
  );
}