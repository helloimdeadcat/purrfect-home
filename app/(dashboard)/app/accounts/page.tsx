import { redirect } from "next/navigation";

import { TransfersList } from "@/components/accounts/transfers-list";
import { EmptyState } from "@/components/cute/empty-state";
import { CreateAccountForm } from "@/components/forms/create-account-form";
import { CreateTransferForm } from "@/components/forms/create-transfer-form";
import { getHouseholdContext } from "@/lib/auth/household";
import { getSessionUser } from "@/lib/auth/session";
import { displayMoney } from "@/lib/calculations/money";
import {
  listAccountsWithBalances,
  summarizeHouseholdWealth,
} from "@/services/account-service";
import { getHouseholdToday } from "@/services/settings-service";
import { listTransfers } from "@/services/transfer-service";

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  bank_account: "Банковский счёт",
  credit_card: "Кредитная карта",
  cash: "Наличные",
  savings: "Сбережения",
  investment: "Инвестиции",
  other: "Другое",
};

export default async function AccountsPage() {
  const { supabase, user } = await getSessionUser();
  if (!user) redirect("/login");

  const { data: ctx } = await getHouseholdContext(supabase, user);
  if (!ctx) redirect("/login");

  const [
    { data: accounts, error: accountsError },
    { today },
    { data: transfers, error: transfersError },
  ] = await Promise.all([
    listAccountsWithBalances(supabase, ctx),
    getHouseholdToday(supabase, ctx),
    listTransfers(supabase, ctx, { limit: 30 }),
  ]);
  const list = accounts ?? [];
  const wealth = summarizeHouseholdWealth(list, ctx.currency);
  const accountNameById = new Map(list.map((account) => [account.id, account.name]));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Счета</h1>
          <p className="text-muted-foreground">
            Баланс считается по операциям и переводам. Конвертации валют
            пока нет.
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-lg font-medium tabular-nums">
            {wealth.baseCurrency}{" "}
            {displayMoney(wealth.baseTotal, wealth.baseCurrency)}
          </p>
          {wealth.otherCurrencies.length > 0 ? (
            <p className="break-words text-sm text-muted-foreground">
              {wealth.otherCurrencies
                .map(
                  (entry) =>
                    `${entry.currency} ${displayMoney(entry.total, entry.currency)}`,
                )
                .join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      {accountsError ? (
        <p className="text-sm text-destructive" role="alert">
          Не удалось загрузить балансы: {accountsError.message}
        </p>
      ) : null}

      <section className="grid min-w-0 gap-3">
        {list.length === 0 && !accountsError ? (
          <EmptyState title="Пока нет счетов">Добавь ниже банковский счёт, карту или кошелёк с наличными.</EmptyState>
        ) : (
          list.map((account) => (
            <div
              key={account.id}
              className="flex min-w-0 items-center justify-between gap-3 card-soft px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {account.name}
                  {!account.is_active ? (
                    <span className="ml-2 text-xs text-muted-foreground">
                      неактивен
                    </span>
                  ) : null}
                </p>
                <p className="text-sm text-muted-foreground">
                  {ACCOUNT_TYPE_LABELS[account.type] ?? account.type} · {account.currency}
                </p>
              </div>
              <p className="shrink-0 text-right font-medium tabular-nums">
                {displayMoney(account.balance, account.currency)}
              </p>
            </div>
          ))
        )}
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <CreateAccountForm defaultCurrency={ctx.currency} />
        <CreateTransferForm accounts={list} defaultDate={today} />
      </div>

      {transfersError ? (
        <p className="text-sm text-destructive" role="alert">
          Не удалось загрузить переводы: {transfersError.message}
        </p>
      ) : (
        <TransfersList
          transfers={transfers ?? []}
          accountNameById={accountNameById}
        />
      )}
    </div>
  );
}
