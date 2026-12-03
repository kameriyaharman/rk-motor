<?php
declare(strict_types=1);

/**
 * Replace all automatic ledger rows of one source record.
 * $entries: [[date, 'in'|'out', amount, account_id, purpose], ...] — zero / null-account rows are skipped.
 */
function ledger_sync(string $source, int $sourceId, ?string $ref, array $entries): void {
    q('DELETE FROM ledger WHERE source = ? AND source_id = ?', [$source, $sourceId]);
    foreach ($entries as [$date, $dir, $amount, $accountId, $purpose]) {
        if (!$accountId || $amount <= 0 || !$date) continue;
        insert('ledger', [
            'entry_date' => $date, 'direction' => $dir, 'amount' => $amount, 'account_id' => (int) $accountId,
            'source' => $source, 'source_id' => $sourceId, 'ref' => $ref, 'purpose' => $purpose,
        ]);
    }
}

function ledger_clear(string $source, int $sourceId): void { q('DELETE FROM ledger WHERE source = ? AND source_id = ?', [$source, $sourceId]); }

function cash_account_id(): int { return (int) val("SELECT id FROM accounts WHERE type = 'cash' ORDER BY sort_order, id LIMIT 1"); }

function account_balances(): array {
    return rows("SELECT a.id, a.name, a.type, a.opening_balance +
        COALESCE((SELECT SUM(CASE WHEN l.direction = 'in' THEN l.amount ELSE -l.amount END) FROM ledger l WHERE l.account_id = a.id), 0) AS balance
        FROM accounts a WHERE a.active = 1 ORDER BY a.sort_order, a.id");
}

function require_account($id, string $label = 'Account'): ?int {
    if ($id === null || $id === '') return null;
    if (!val('SELECT id FROM accounts WHERE id = ?', [(int) $id])) fail("$label not found");
    return (int) $id;
}
