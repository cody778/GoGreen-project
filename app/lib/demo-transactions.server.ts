import type { createSupabaseClient } from "./supabase.server";

type DemoTransaction = {
  id: string;
  merchant: string;
  amount_minor: number;
  currency: string;
  occurred_at: string;
  is_flagged: boolean;
};

// Home and Money use the same existing sample feed.
export async function loadDemoTransactions(supabase: ReturnType<typeof createSupabaseClient>["supabase"]) {
  const { data, error } = await supabase.rpc("load_demo_transactions");
  const transactions = ((data ?? []) as DemoTransaction[]).map((transaction) => ({
    id: transaction.id,
    date: new Date(transaction.occurred_at).toLocaleDateString("en-GB", {
      day: "numeric", month: "short", timeZone: "Europe/Copenhagen",
    }),
    description: transaction.merchant,
    amount: `${(transaction.amount_minor / 100).toFixed(2).replace(/^-/, "−")} ${transaction.currency}`,
    isFlagged: transaction.is_flagged,
  }));
  return { transactions, error };
}
