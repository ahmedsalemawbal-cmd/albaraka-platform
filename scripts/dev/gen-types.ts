/**
 * يولّد أنواع TypeScript لقاعدة البيانات من الترحيلات مباشرة (بدون مشروع Supabase مرتبط)،
 * بنفس بنية `supabase gen types typescript` التي تفهمها مكتبة supabase-js.
 *
 *   pnpm db:types:local
 *
 * بعد ربط مشروع Supabase الحقيقي يمكن استخدام الأمر الرسمي: pnpm db:types
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTestDatabase, repoRoot } from '../../supabase/tests/lib.ts';

type Column = {
  relname: string;
  relkind: 'r' | 'v';
  attname: string;
  typname: string;
  typtype: string;
  typcategory: string;
  elem_typname: string | null;
  elem_typtype: string | null;
  nullable: boolean;
  has_default: boolean;
  attidentity: string;
  attgenerated: string;
};

const SCALARS: Record<string, string> = {
  uuid: 'string', text: 'string', varchar: 'string', bpchar: 'string', citext: 'string', name: 'string',
  date: 'string', timestamptz: 'string', timestamp: 'string', time: 'string', timetz: 'string', interval: 'string',
  int2: 'number', int4: 'number', int8: 'number', float4: 'number', float8: 'number', numeric: 'number', oid: 'number',
  bool: 'boolean', json: 'Json', jsonb: 'Json', bytea: 'string', inet: 'string', void: 'undefined', record: 'Json',
};

function tsType(typname: string, typtype: string, elemName: string | null, elemType: string | null, category: string): string {
  if (category === 'A' && elemName) {
    return `${tsType(elemName, elemType ?? 'b', null, null, '')}[]`;
  }
  if (typtype === 'e') return `Database["public"]["Enums"]["${typname}"]`;
  return SCALARS[typname] ?? 'unknown';
}

const quote = (key: string) => (/^[a-z_][a-z0-9_]*$/i.test(key) ? key : JSON.stringify(key));

const db = await createTestDatabase({ name: 'albaraka_typegen' });
try {
  const { rows: columns } = await db.pool.query<Column>(`
    select c.relname, c.relkind, a.attname, t.typname, t.typtype, t.typcategory,
           et.typname as elem_typname, et.typtype as elem_typtype,
           not a.attnotnull as nullable, a.atthasdef as has_default, a.attidentity, a.attgenerated
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_type t on t.oid = a.atttypid
    left join pg_type et on et.oid = t.typelem and t.typcategory = 'A'
    where n.nspname = 'public' and c.relkind in ('r', 'v') and a.attnum > 0 and not a.attisdropped
    order by c.relname, a.attnum`);

  const { rows: fks } = await db.pool.query<{
    conname: string; relname: string; cols: string[]; ref_table: string; ref_cols: string[]; one_to_one: boolean;
  }>(`
    select con.conname, cl.relname,
           array(select att.attname::text from unnest(con.conkey) with ordinality k(num, ord)
                 join pg_attribute att on att.attrelid = con.conrelid and att.attnum = k.num order by k.ord) as cols,
           fcl.relname as ref_table,
           array(select att.attname::text from unnest(con.confkey) with ordinality k(num, ord)
                 join pg_attribute att on att.attrelid = con.confrelid and att.attnum = k.num order by k.ord) as ref_cols,
           exists (select 1 from pg_index i where i.indrelid = con.conrelid and i.indisunique
                   and i.indkey::int2[] @> con.conkey and array_length(i.indkey::int2[], 1) = array_length(con.conkey, 1)) as one_to_one
    from pg_constraint con
    join pg_class cl on cl.oid = con.conrelid
    join pg_namespace n on n.oid = cl.relnamespace
    join pg_class fcl on fcl.oid = con.confrelid
    join pg_namespace fn on fn.oid = fcl.relnamespace
    where con.contype = 'f' and n.nspname = 'public' and fn.nspname = 'public'
    order by cl.relname, con.conname`);

  const { rows: enums } = await db.pool.query<{ typname: string; labels: string[] }>(`
    select t.typname, array_agg(e.enumlabel::text order by e.enumsortorder) as labels
    from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' group by t.typname order by t.typname`);

  const { rows: functions } = await db.pool.query<{
    proname: string; argnames: string[] | null; argtypes: string[]; argcats: string[]; argelems: (string | null)[];
    argtyptypes: string[]; ndefaults: number; rettype: string; rettyptype: string; retset: boolean;
  }>(`
    select p.proname, p.proargnames::text[] as argnames,
           array(select t.typname::text from unnest(p.proargtypes) with ordinality a(oid, ord) join pg_type t on t.oid = a.oid order by a.ord) as argtypes,
           array(select t.typcategory::text from unnest(p.proargtypes) with ordinality a(oid, ord) join pg_type t on t.oid = a.oid order by a.ord) as argcats,
           array(select et.typname::text from unnest(p.proargtypes) with ordinality a(oid, ord) join pg_type t on t.oid = a.oid
                 left join pg_type et on et.oid = t.typelem and t.typcategory = 'A' order by a.ord) as argelems,
           array(select t.typtype::text from unnest(p.proargtypes) with ordinality a(oid, ord) join pg_type t on t.oid = a.oid order by a.ord) as argtyptypes,
           p.pronargdefaults as ndefaults, rt.typname as rettype, rt.typtype as rettyptype, p.proretset as retset
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_type rt on rt.oid = p.prorettype
    where n.nspname = 'public' and p.prokind = 'f' and rt.typname <> 'trigger'
    order by p.proname`);

  const relations = new Map<string, { kind: 'r' | 'v'; columns: Column[] }>();
  for (const col of columns) {
    const rel = relations.get(col.relname) ?? { kind: col.relkind, columns: [] };
    rel.columns.push(col);
    relations.set(col.relname, rel);
  }

  const relationshipsFor = (table: string) =>
    fks
      .filter((f) => f.relname === table)
      .map(
        (f) => `          {
            foreignKeyName: ${JSON.stringify(f.conname)}
            columns: ${JSON.stringify(f.cols)}
            isOneToOne: ${f.one_to_one}
            referencedRelation: ${JSON.stringify(f.ref_table)}
            referencedColumns: ${JSON.stringify(f.ref_cols)}
          }`,
      )
      .join(',\n');

  const lines: string[] = [];
  lines.push('// ملف مولّد تلقائيًا بواسطة scripts/dev/gen-types.ts — لا تعدّله يدويًا.');
  lines.push('// لإعادة التوليد: pnpm db:types:local (من الترحيلات) أو pnpm db:types (من مشروع Supabase مرتبط).');
  lines.push('');
  lines.push('export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]');
  lines.push('');
  lines.push('export type Database = {');
  lines.push('  public: {');

  for (const [section, kind] of [['Tables', 'r'], ['Views', 'v']] as const) {
    lines.push(`    ${section}: {`);
    for (const [name, rel] of [...relations.entries()].filter(([, r]) => r.kind === kind)) {
      lines.push(`      ${quote(name)}: {`);
      lines.push('        Row: {');
      for (const c of rel.columns) {
        const t = tsType(c.typname, c.typtype, c.elem_typname, c.elem_typtype, c.typcategory);
        const nullable = kind === 'v' || c.nullable;
        lines.push(`          ${quote(c.attname)}: ${t}${nullable ? ' | null' : ''}`);
      }
      lines.push('        }');
      if (kind === 'r') {
        lines.push('        Insert: {');
        for (const c of rel.columns) {
          const t = tsType(c.typname, c.typtype, c.elem_typname, c.elem_typtype, c.typcategory);
          if (c.attidentity === 'a' || c.attgenerated === 's') {
            lines.push(`          ${quote(c.attname)}?: never`);
          } else {
            const optional = c.nullable || c.has_default || c.attidentity === 'd';
            lines.push(`          ${quote(c.attname)}${optional ? '?' : ''}: ${t}${c.nullable ? ' | null' : ''}`);
          }
        }
        lines.push('        }');
        lines.push('        Update: {');
        for (const c of rel.columns) {
          const t = tsType(c.typname, c.typtype, c.elem_typname, c.elem_typtype, c.typcategory);
          if (c.attidentity === 'a' || c.attgenerated === 's') {
            lines.push(`          ${quote(c.attname)}?: never`);
          } else {
            lines.push(`          ${quote(c.attname)}?: ${t}${c.nullable ? ' | null' : ''}`);
          }
        }
        lines.push('        }');
      }
      const rels = kind === 'r' ? relationshipsFor(name) : '';
      lines.push(rels ? `        Relationships: [\n${rels}\n        ]` : '        Relationships: []');
      lines.push('      }');
    }
    lines.push('    }');
  }

  lines.push('    Functions: {');
  for (const f of functions) {
    const names = f.argnames ?? [];
    const required = f.argtypes.length - f.ndefaults;
    const args = f.argtypes.map((t, i) => {
      const ts = tsType(t, f.argtyptypes[i] ?? 'b', f.argelems[i] ?? null, null, f.argcats[i] ?? '');
      return `${quote(names[i] ?? `arg${i}`)}${i >= required ? '?' : ''}: ${ts}`;
    });
    const ret = tsType(f.rettype, f.rettyptype, null, null, '');
    lines.push(`      ${quote(f.proname)}: {`);
    lines.push(args.length ? `        Args: { ${args.join('; ')} }` : '        Args: Record<PropertyKey, never>');
    lines.push(`        Returns: ${f.retset ? `${ret}[]` : ret}`);
    lines.push('      }');
  }
  lines.push('    }');

  lines.push('    Enums: {');
  for (const e of enums) {
    lines.push(`      ${quote(e.typname)}: ${e.labels.map((l) => JSON.stringify(l)).join(' | ')}`);
  }
  lines.push('    }');
  lines.push('    CompositeTypes: {');
  lines.push('      [_ in never]: never');
  lines.push('    }');
  lines.push('  }');
  lines.push('}');
  lines.push('');
  lines.push('type PublicSchema = Database["public"]');
  lines.push('');
  lines.push('export type TableName = keyof PublicSchema["Tables"]');
  lines.push('export type ViewName = keyof PublicSchema["Views"]');
  lines.push('export type RelationName = TableName | ViewName');
  lines.push('export type Tables<T extends TableName> = PublicSchema["Tables"][T]["Row"]');
  lines.push('export type TablesInsert<T extends TableName> = PublicSchema["Tables"][T]["Insert"]');
  lines.push('export type TablesUpdate<T extends TableName> = PublicSchema["Tables"][T]["Update"]');
  lines.push('export type Views<T extends ViewName> = PublicSchema["Views"][T]["Row"]');
  lines.push('export type Row<T extends RelationName> = T extends TableName ? Tables<T> : T extends ViewName ? Views<T> : never');
  lines.push('export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]');
  lines.push('');
  lines.push('export const Constants = {');
  lines.push('  public: {');
  lines.push('    Enums: {');
  for (const e of enums) {
    lines.push(`      ${quote(e.typname)}: [${e.labels.map((l) => JSON.stringify(l)).join(', ')}],`);
  }
  lines.push('    },');
  lines.push('  },');
  lines.push('} as const');
  lines.push('');

  const out = join(repoRoot, 'packages', 'shared', 'src', 'database.types.ts');
  writeFileSync(out, lines.join('\n'));
  console.log(`✓ كُتبت الأنواع: ${out} (${relations.size} جدول/عرض، ${functions.length} دالة)`);
} finally {
  await db.drop();
}
