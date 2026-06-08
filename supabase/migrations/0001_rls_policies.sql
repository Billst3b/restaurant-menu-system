-- =============================================================================
-- supabase/migrations/0001_rls_policies.sql
-- Row Level Security para todas as tabelas
-- Execute após o Prisma migration (prisma migrate deploy)
-- =============================================================================

-- ─── HELPER FUNCTIONS ────────────────────────────────────────────────────────

-- Obtém o role do utilizador autenticado a partir da tabela profiles
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Verifica se o utilizador é admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT get_user_role() = 'ADMIN'
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Verifica se o utilizador é garçom (ou admin)
CREATE OR REPLACE FUNCTION public.is_waiter_or_admin()
RETURNS BOOLEAN AS $$
  SELECT get_user_role() IN ('ADMIN', 'WAITER')
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Obtém o waiterId ligado ao auth.uid() actual
CREATE OR REPLACE FUNCTION public.get_waiter_id()
RETURNS TEXT AS $$
  SELECT id FROM public.waiters WHERE profile_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- =============================================================================
-- ENABLE RLS em todas as tabelas
-- =============================================================================

ALTER TABLE public.profiles                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_item_ingredients      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.substitution_options       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waiters                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waiter_table_assignments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_customizations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings                    ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- PROFILES
-- =============================================================================

-- Utilizador vê apenas o seu próprio perfil
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

-- Admin vê todos os perfis
CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT
  USING (is_admin());

-- Qualquer utilizador autenticado pode criar o próprio perfil (no signup)
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- Utilizador actualiza o próprio perfil; Admin actualiza qualquer um
CREATE POLICY "profiles_update"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR is_admin());

-- =============================================================================
-- RESTAURANTS, TABLES, CATEGORIES, ITEMS, INGREDIENTS
-- Leitura pública (cliente sem login pode ver o menu)
-- Escrita apenas para admin
-- =============================================================================

-- RESTAURANTS
CREATE POLICY "restaurants_read_all"    ON public.restaurants FOR SELECT USING (true);
CREATE POLICY "restaurants_write_admin" ON public.restaurants FOR ALL    USING (is_admin());

-- TABLES
CREATE POLICY "tables_read_all"    ON public.tables FOR SELECT USING (true);
CREATE POLICY "tables_write_admin" ON public.tables FOR ALL    USING (is_admin());

-- MENU CATEGORIES
CREATE POLICY "categories_read_all"    ON public.menu_categories FOR SELECT USING (true);
CREATE POLICY "categories_write_admin" ON public.menu_categories FOR ALL    USING (is_admin());

-- MENU ITEMS
CREATE POLICY "items_read_all"    ON public.menu_items FOR SELECT USING (true);
CREATE POLICY "items_write_admin" ON public.menu_items FOR ALL    USING (is_admin());

-- INGREDIENTS
CREATE POLICY "ingredients_read_all"    ON public.ingredients FOR SELECT USING (true);
CREATE POLICY "ingredients_write_admin" ON public.ingredients FOR ALL    USING (is_admin());

-- MENU ITEM INGREDIENTS (pivot)
CREATE POLICY "mii_read_all"    ON public.menu_item_ingredients FOR SELECT USING (true);
CREATE POLICY "mii_write_admin" ON public.menu_item_ingredients FOR ALL    USING (is_admin());

-- SUBSTITUTION OPTIONS
CREATE POLICY "subs_read_all"    ON public.substitution_options FOR SELECT USING (true);
CREATE POLICY "subs_write_admin" ON public.substitution_options FOR ALL    USING (is_admin());

-- STOCK — leitura pública (para mostrar esgotado ao cliente)
CREATE POLICY "stock_read_all"    ON public.stock FOR SELECT USING (true);
CREATE POLICY "stock_write_admin" ON public.stock FOR ALL    USING (is_admin());

-- =============================================================================
-- WAITERS
-- Leitura: qualquer autenticado (garçom vê lista para atribuições, admin tudo)
-- Escrita: apenas admin
-- Garçom vê apenas o próprio registo
-- =============================================================================

CREATE POLICY "waiters_read_own"
  ON public.waiters FOR SELECT
  USING (profile_id = auth.uid() OR is_admin());

CREATE POLICY "waiters_write_admin"
  ON public.waiters FOR ALL
  USING (is_admin());

-- WAITER TABLE ASSIGNMENTS
CREATE POLICY "wta_read_own"
  ON public.waiter_table_assignments FOR SELECT
  USING (waiter_id = get_waiter_id() OR is_admin());

CREATE POLICY "wta_write_admin"
  ON public.waiter_table_assignments FOR ALL
  USING (is_admin());

-- =============================================================================
-- ORDERS
-- Cliente sem login cria pedido com session_id (anónimo)
-- Garçom vê pedidos das suas mesas (ou todas se sem atribuição)
-- Admin vê todos
-- =============================================================================

-- Clientes anónimos podem INSERT (criar pedido)
CREATE POLICY "orders_insert_anon"
  ON public.orders FOR INSERT
  WITH CHECK (true); -- validação extra feita na Server Action

-- Cliente vê o seu pedido pela session_id (cookie/localStorage)
CREATE POLICY "orders_select_session"
  ON public.orders FOR SELECT
  USING (
    session_id = current_setting('app.session_id', true)
    OR is_waiter_or_admin()
  );

-- Garçom actualiza status de pedidos das suas mesas
-- (ou de todas as mesas se não tiver atribuição fixa)
CREATE POLICY "orders_update_waiter"
  ON public.orders FOR UPDATE
  USING (
    is_admin()
    OR (
      is_waiter_or_admin()
      AND (
        -- sem atribuição fixa → vê tudo
        NOT EXISTS (
          SELECT 1 FROM public.waiter_table_assignments wta
          WHERE wta.waiter_id = get_waiter_id()
        )
        OR
        -- tem atribuição → só as suas mesas
        table_id IN (
          SELECT table_id FROM public.waiter_table_assignments
          WHERE waiter_id = get_waiter_id()
        )
      )
    )
  );

-- ORDER ITEMS — INSERT anónimo; leitura pelo dono do pedido / garçom / admin
CREATE POLICY "order_items_insert_anon"
  ON public.order_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "order_items_select"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
      AND (
        o.session_id = current_setting('app.session_id', true)
        OR is_waiter_or_admin()
      )
    )
  );

-- ORDER CUSTOMIZATIONS — mesmo padrão
CREATE POLICY "customizations_insert_anon"
  ON public.order_customizations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "customizations_select"
  ON public.order_customizations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = order_item_id
      AND (
        o.session_id = current_setting('app.session_id', true)
        OR is_waiter_or_admin()
      )
    )
  );

-- =============================================================================
-- RATINGS
-- Cliente (anónimo via session) pode INSERT após entrega
-- Garçom vê as próprias avaliações; Admin vê todas
-- =============================================================================

CREATE POLICY "ratings_insert_anon"
  ON public.ratings FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
      AND o.status = 'DELIVERED'
      AND o.session_id = current_setting('app.session_id', true)
    )
  );

CREATE POLICY "ratings_select_waiter"
  ON public.ratings FOR SELECT
  USING (
    waiter_id = get_waiter_id()
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
      AND o.session_id = current_setting('app.session_id', true)
    )
  );

-- =============================================================================
-- REALTIME — Publicações para Supabase Realtime
-- =============================================================================

-- Permitir Realtime nas tabelas críticas
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ratings;
