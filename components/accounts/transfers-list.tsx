import { EmptyState } from "@/components/cute/empty-state";
import { displayMoney } from "@/lib/calculations/money";
import { LOCALE } from "@/lib/locale";
import type { TransferRow } from "@/services/transfer-service";

const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDay(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : dayFormat.format(date);
}

type Props = {
  transfers: TransferRow[];
  accountNameById: Map<string, string>;
};

/** Recent account-to-account transfers (separate from income/expense). */
export function TransfersList({ transfers, accountNameById }: Props) {
  return (
    <section className="grid min-w-0 gap-3">
      <div>
        <h2 className="font-medium">Переводы между счетами</h2>
        <p className="text-sm text-muted-foreground">
          Это не доход и не расход — деньги просто переехали с одного счёта на
          другой.
        </p>
      </div>
      {transfers.length === 0 ? (
        <EmptyState title="Переводов пока нет">
          Сделай перевод формой выше — он появится здесь.
        </EmptyState>
      ) : (
        <ul className="grid gap-2">
          {transfers.map((transfer) => {
            const from =
              accountNameById.get(transfer.from_account_id) ?? "Счёт";
            const to = accountNameById.get(transfer.to_account_id) ?? "Счёт";
            return (
              <li
                key={transfer.id}
                className="flex min-w-0 items-center justify-between gap-3 card-soft px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {from}
                    <span className="text-muted-foreground"> → </span>
                    {to}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {formatDay(transfer.transfer_date)}
                    {transfer.description ? ` · ${transfer.description}` : ""}
                  </p>
                </div>
                <p className="shrink-0 font-medium tabular-nums">
                  {displayMoney(transfer.amount, transfer.currency)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
