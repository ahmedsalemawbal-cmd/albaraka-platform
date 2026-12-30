// ينشئ قاعدة اختبار بالترحيلات (والبيانات التجريبية عند --seed) ويتركها لاختبار النسخ والاستعادة
import { createTestDatabase } from '../../../supabase/tests/lib.ts';

const name = process.argv[2];
if (!name) throw new Error('حدد اسم القاعدة');
const db = await createTestDatabase({ seed: process.argv.includes('--seed'), name });
await db.pool.end();
console.log(name);
